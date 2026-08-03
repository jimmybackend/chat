<?php
/**
 * Servicio de AWS Bedrock para llamadas a modelos con streaming
 * Usa AWS SDK for PHP v3 con InvokeModelWithResponseStream
 */

require_once __DIR__ . '/../vendor/autoload.php';

use Aws\BedrockRuntime\BedrockRuntimeClient;
use Aws\Exception\AwsException;

class BedrockService
{
    private BedrockRuntimeClient $client;
    private string $region;

    public function __construct()
    {
        $this->region = getenv('AWS_REGION') ?: 'us-east-1';
        
        $this->client = new BedrockRuntimeClient([
            'version' => '2023-09-30',
            'region' => $this->region,
            'credentials' => [
                'key' => getenv('AWS_ACCESS_KEY_ID'),
                'secret' => getenv('AWS_SECRET_ACCESS_KEY'),
            ]
        ]);
    }

    /**
     * Invoca un modelo de Bedrock con streaming de respuesta
     * 
     * @param string $modelId ID del modelo (ej. anthropic.claude-3-sonnet-20240229-v1:0)
     * @param array $messages Array de mensajes [{role, content}]
     * @param array $options Opciones adicionales (temperature, max_tokens, etc.)
     * @return resource Stream de eventos SSE
     */
    public function streamCompletion(
        string $modelId,
        array $messages,
        array $options = []
    ): resource {
        // Preparar body según formato de Anthropic Claude (el más común en Bedrock)
        $body = [
            'anthropic_version' => 'bedrock-2023-05-31',
            'max_tokens' => $options['max_tokens'] ?? 4096,
            'messages' => $messages,
        ];

        if (isset($options['temperature'])) {
            $body['temperature'] = $options['temperature'];
        }

        if (isset($options['system'])) {
            $body['system'] = $options['system'];
        }

        // Crear stream para InvokeModelWithResponseStream
        $stream = \GuzzleHttp\Psr7\Utils::streamFor(json_encode($body));

        try {
            $result = $this->client->invokeModelWithResponseStream([
                'modelId' => $modelId,
                'body' => $stream,
                'contentType' => 'application/json',
                'accept' => 'application/json',
            ]);

            return $result['body'];
        } catch (AwsException $e) {
            throw new Exception("Error calling Bedrock: " . $e->getMessage(), 0, $e);
        }
    }

    /**
     * Parsea un chunk del stream de Bedrock y extrae el texto
     * 
     * @param array $chunk Chunk crudo del stream
     * @return string|null Texto extraído o null si no hay contenido
     */
    public function parseChunk(array $chunk): ?string
    {
        $data = json_decode($chunk['bytes']->getContents(), true);
        
        if (!isset($data['type'])) {
            return null;
        }

        switch ($data['type']) {
            case 'content_block_delta':
                return $data['delta']['text'] ?? '';
            
            case 'message_start':
            case 'content_block_start':
            case 'content_block_stop':
            case 'message_delta':
            case 'message_stop':
                return '';
            
            default:
                return null;
        }
    }

    /**
     * Obtiene metadatos de uso (tokens) del stream final
     * 
     * @param array $chunks Array de todos los chunks procesados
     * @return array ['input_tokens' => int, 'output_tokens' => int]
     */
    public function extractUsage(array $chunks): array
    {
        $usage = ['input_tokens' => 0, 'output_tokens' => 0];

        foreach ($chunks as $chunk) {
            $data = json_decode($chunk['bytes']->getContents(), true);
            
            if (isset($data['type']) && $data['type'] === 'message_delta') {
                if (isset($data['usage']['output_tokens'])) {
                    $usage['output_tokens'] = $data['usage']['output_tokens'];
                }
            }
        }

        return $usage;
    }
}
