<?php
/**
 * Endpoint de streaming para respuestas de chat
 * Implementa SSE (Server-Sent Events) con text/event-stream
 */

header('Content-Type: text/event-stream');
header('Cache-Control: no-cache');
header('Connection: keep-alive');
header('X-Accel-Buffering: no');

// Desactivar buffering de PHP explícitamente
if (ob_get_level()) {
    ob_end_clean();
}
ob_implicit_flush(true);

require_once __DIR__ . '/../../lib/Database.php';
require_once __DIR__ . '/../../services/BedrockService.php';

use Aws\Exception\AwsException;

// Configurar manejo de errores para JSON
set_error_handler(function($severity, $message, $file, $line) {
    throw new ErrorException($message, 0, $severity, $file, $line);
});

/**
 * Envía un evento SSE al cliente
 */
function sendEvent(string $data, string $event = 'message'): void
{
    echo "event: {$event}\n";
    echo "data: {$data}\n\n";
    flush();
}

/**
 * Envía un error como evento SSE
 */
function sendError(string $message, string $code = 'ERROR'): void
{
    $error = json_encode([
        'error' => [
            'code' => $code,
            'message' => $message
        ]
    ], JSON_UNESCAPED_UNICODE);
    
    sendEvent($error, 'error');
}

try {
    // Validar método HTTP
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        throw new Exception('Method not allowed', 405);
    }

    // Obtener input JSON
    $input = file_get_contents('php://input');
    $request = json_decode($input, true);

    if (json_last_error() !== JSON_ERROR_NONE) {
        throw new Exception('Invalid JSON in request body', 400);
    }

    // Validar campos requeridos
    $requiredFields = ['session_id', 'messages', 'model_id'];
    foreach ($requiredFields as $field) {
        if (!isset($request[$field])) {
            throw new Exception("Missing required field: {$field}", 400);
        }
    }

    $sessionId = (int)$request['session_id'];
    $messages = $request['messages'];
    $modelId = $request['model_id'];
    $userId = $request['user_id'] ?? null;
    $options = $request['options'] ?? [];

    // Validar que messages sea un array no vacío
    if (!is_array($messages) || empty($messages)) {
        throw new Exception('Messages must be a non-empty array', 400);
    }

    // Inicializar servicios
    $db = Database::getInstance();
    $bedrock = new BedrockService();

    // Insertar mensaje del usuario en la BD si existe user_id
    $userMessageId = null;
    if ($userId && isset($messages[count($messages) - 1])) {
        $lastMessage = $messages[count($messages) - 1];
        if ($lastMessage['role'] === 'user') {
            $stmt = $db->getConnection()->prepare("
                INSERT INTO ChatMessages (session_id_, user_id_, role, content, content_type, model_id)
                VALUES (:session_id, :user_id, :role, :content, 'text', :model_id)
            ");
            $stmt->execute([
                ':session_id' => $sessionId,
                ':user_id' => $userId,
                ':role' => 'user',
                ':content' => $lastMessage['content'],
                ':model_id' => $modelId
            ]);
            $userMessageId = (int)$db->getConnection()->lastInsertId();
        }
    }

    // Enviar evento de inicio
    sendEvent(json_encode(['status' => 'started', 'timestamp' => time()]), 'status');

    // Ejecutar streaming con Bedrock
    $stream = $bedrock->streamCompletion($modelId, $messages, $options);

    $fullResponse = '';
    $chunks = [];
    $startTime = microtime(true);

    // Leer el stream chunk por chunk
    while (!$stream->eof()) {
        $chunk = $stream->read(1024);
        
        if ($chunk === '') {
            continue;
        }

        // Parsear el chunk (formato AWS Event Stream)
        // AWS envía chunks binarios con headers + payload
        // Necesitamos extraer el JSON del payload
        
        // Intentar decodificar como JSON directo (si viene sin wrapping binario)
        $decoded = @json_decode($chunk, true);
        
        if (is_array($decoded)) {
            $chunks[] = $decoded;
            
            // Extraer texto del chunk
            if (isset($decoded['type']) && $decoded['type'] === 'content_block_delta') {
                $deltaText = $decoded['delta']['text'] ?? '';
                $fullResponse .= $deltaText;
                
                // Enviar chunk al frontend
                sendEvent(json_encode([
                    'content' => $deltaText,
                    'accumulated' => $fullResponse
                ]), 'content');
            }
        }
    }

    // Calcular métricas
    $endTime = microtime(true);
    $latencyMs = (int)(($endTime - $startTime) * 1000);

    // Extraer uso de tokens (si está disponible en los chunks finales)
    $usage = ['input_tokens' => 0, 'output_tokens' => 0];
    foreach ($chunks as $chunk) {
        if (isset($chunk['type']) && $chunk['type'] === 'message_delta' && isset($chunk['usage'])) {
            $usage['output_tokens'] = $chunk['usage']['output_tokens'] ?? 0;
        }
    }

    // Estimar input tokens (aproximación: ~4 chars por token)
    $totalInputChars = array_sum(array_map(fn($m) => strlen($m['content'] ?? ''), $messages));
    $usage['input_tokens'] = (int)($totalInputChars / 4);

    // Insertar respuesta del asistente en la BD
    $assistantMessageId = null;
    if ($userId && $sessionId) {
        $stmt = $db->getConnection()->prepare("
            INSERT INTO ChatMessages (
                session_id_, user_id_, role, content, content_type, 
                model_id, prompt_tokens, completion_tokens, latency_ms, stop_reason
            )
            VALUES (
                :session_id, :user_id, :role, :content, 'text',
                :model_id, :prompt_tokens, :completion_tokens, :latency_ms, :stop_reason
            )
        ");
        $stmt->execute([
            ':session_id' => $sessionId,
            ':user_id' => $userId,
            ':role' => 'assistant',
            ':content' => $fullResponse,
            ':model_id' => $modelId,
            ':prompt_tokens' => $usage['input_tokens'],
            ':completion_tokens' => $usage['output_tokens'],
            ':latency_ms' => $latencyMs,
            ':stop_reason' => 'end_turn'
        ]);
        $assistantMessageId = (int)$db->getConnection()->lastInsertId();

        // Registrar uso de tokens
        $stmt = $db->getConnection()->prepare("
            INSERT INTO TokenUsage (
                session_id_, message_id_, phase, model_id, 
                input_tokens, output_tokens, duration_ms
            )
            VALUES (
                :session_id, :message_id, 'respond', :model_id,
                :input_tokens, :output_tokens, :duration_ms
            )
        ");
        $stmt->execute([
            ':session_id' => $sessionId,
            ':message_id' => $assistantMessageId,
            ':model_id' => $modelId,
            ':input_tokens' => $usage['input_tokens'],
            ':output_tokens' => $usage['output_tokens'],
            ':duration_ms' => $latencyMs
        ]);
    }

    // Actualizar timestamp de la sesión
    $stmt = $db->getConnection()->prepare("
        UPDATE ChatSessions SET updated_at = CURRENT_TIMESTAMP WHERE id_ = :session_id
    ");
    $stmt->execute([':session_id' => $sessionId]);

    // Enviar evento final con metadatos
    sendEvent(json_encode([
        'status' => 'completed',
        'message_id' => $assistantMessageId,
        'usage' => $usage,
        'latency_ms' => $latencyMs,
        'model' => $modelId
    ]), 'status');

} catch (Exception $e) {
    sendError($e->getMessage(), get_class($e));
} finally {
    // Asegurar que se envíe el buffer final
    flush();
}
