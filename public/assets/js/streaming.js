/**
 * Cliente de streaming para comunicación con el backend
 * Maneja la conexión SSE y eventos del stream
 */

class StreamingClient {
    constructor() {
        this.eventSource = null;
        this.listeners = {};
        this.currentAbortController = null;
        this.isStreaming = false;
    }

    /**
     * Registra un listener para un tipo de evento
     * @param {string} event Tipo de evento ('content', 'status', 'error', 'complete')
     * @param {Function} callback Función callback
     */
    on(event, callback) {
        if (!this.listeners[event]) {
            this.listeners[event] = [];
        }
        this.listeners[event].push(callback);
    }

    /**
     * Remueve un listener
     * @param {string} event Tipo de evento
     * @param {Function} callback Función callback a remover
     */
    off(event, callback) {
        if (this.listeners[event]) {
            this.listeners[event] = this.listeners[event].filter(cb => cb !== callback);
        }
    }

    /**
     * Emite un evento a todos los listeners
     * @param {string} event Tipo de evento
     * @param {any} data Datos del evento
     */
    emit(event, data) {
        if (this.listeners[event]) {
            this.listeners[event].forEach(callback => {
                try {
                    callback(data);
                } catch (error) {
                    console.error(`Error in ${event} listener:`, error);
                }
            });
        }
    }

    /**
     * Inicia una nueva conexión de streaming
     * @param {Object} params Parámetros del stream
     * @param {number} params.session_id ID de la sesión
     * @param {number} params.user_id ID del usuario
     * @param {string} params.model_id ID del modelo
     * @param {Array} params.messages Historial de mensajes
     * @param {Object} params.options Opciones adicionales
     */
    async start({ session_id, user_id, model_id, messages, options = {} }) {
        // Cancelar stream anterior si existe
        this.stop();

        this.isStreaming = true;
        this.currentAbortController = new AbortController();
        
        let accumulatedContent = '';

        try {
            const response = await fetch('/backend/api/chat/stream.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    session_id,
                    user_id,
                    model_id,
                    messages,
                    options: {
                        temperature: 0.7,
                        max_tokens: 4096,
                        ...options
                    }
                }),
                signal: this.currentAbortController.signal
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            if (!response.body) {
                throw new Error('ReadableStream not supported');
            }

            this.emit('status', { status: 'started' });

            const reader = response.body.getReader();
            const decoder = new TextDecoder();

            while (true) {
                const { done, value } = await reader.read();
                
                if (done) {
                    break;
                }

                const chunk = decoder.decode(value, { stream: true });
                const lines = chunk.split('\n');

                for (const line of lines) {
                    if (line.startsWith('data: ')) {
                        try {
                            const data = JSON.parse(line.slice(6));
                            
                            if (data.type === 'content' && data.content) {
                                accumulatedContent += data.content;
                                this.emit('content', { 
                                    content: data.content,
                                    accumulated: accumulatedContent 
                                });
                            } else if (data.type === 'usage') {
                                this.emit('complete', { usage: data.usage });
                            } else if (data.type === 'error') {
                                this.emit('error', { error: data });
                            }
                        } catch (e) {
                            // Ignorar líneas que no son JSON válido
                            console.warn('Failed to parse SSE data:', line);
                        }
                    }
                }
            }

            // Stream completado exitosamente
            this.emit('complete', { 
                accumulated: accumulatedContent,
                finished: true 
            });

        } catch (error) {
            if (error.name === 'AbortError') {
                // Cancelado intencionalmente
                this.emit('status', { status: 'aborted' });
            } else {
                console.error('Streaming error:', error);
                this.emit('error', { 
                    error: {
                        message: error.message || 'Error desconocido',
                        type: error.name
                    }
                });
            }
        } finally {
            this.isStreaming = false;
            this.currentAbortController = null;
        }
    }

    /**
     * Detiene el stream actual
     */
    stop() {
        if (this.currentAbortController) {
            this.currentAbortController.abort();
            this.currentAbortController = null;
        }
        
        if (this.eventSource) {
            this.eventSource.close();
            this.eventSource = null;
        }
        
        this.isStreaming = false;
    }

    /**
     * Verifica si hay un stream activo
     * @returns {boolean}
     */
    isActive() {
        return this.isStreaming;
    }
}

// Exportar instancia singleton
export const streamingClient = new StreamingClient();
