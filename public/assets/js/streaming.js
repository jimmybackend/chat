/**
 * Módulo de streaming SSE para conexiones con el backend
 * Maneja EventSource y reconexión automática
 */

export class StreamingClient {
    /**
     * @param {string} endpoint URL del endpoint de streaming
     * @param {Object} options Configuración del stream
     */
    constructor(endpoint, options = {}) {
        this.endpoint = endpoint;
        this.options = {
            reconnectInterval: 3000,
            maxReconnects: 5,
            ...options
        };
        
        this.eventSource = null;
        this.reconnectAttempts = 0;
        this.listeners = {
            content: [],
            status: [],
            error: [],
            complete: []
        };
        
        this.fullContent = '';
        this.isStreaming = false;
    }

    /**
     * Inicia la conexión SSE
     * @param {Object} requestData Datos a enviar en el POST
     */
    start(requestData) {
        return new Promise((resolve, reject) => {
            // Limpiar estado previo
            this.fullContent = '';
            this.isStreaming = true;
            this.reconnectAttempts = 0;

            // Crear conexión fetch para POST con streaming
            fetch(this.endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'text/event-stream'
                },
                body: JSON.stringify(requestData)
            })
            .then(response => {
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                }

                const reader = response.body.getReader();
                const decoder = new TextDecoder('utf-8');
                let buffer = '';

                const processStream = () => {
                    reader.read().then(({ done, value }) => {
                        if (done) {
                            this.isStreaming = false;
                            this.emit('complete', { 
                                content: this.fullContent 
                            });
                            resolve({ content: this.fullContent });
                            return;
                        }

                        // Decodificar chunk y procesar eventos SSE
                        buffer += decoder.decode(value, { stream: true });
                        const events = buffer.split('\n\n');
                        buffer = events.pop() || '';

                        events.forEach(eventText => {
                            this.parseEvent(eventText);
                        });

                        processStream();
                    }).catch(error => {
                        this.isStreaming = false;
                        reject(error);
                        this.emit('error', { error });
                    });
                };

                processStream();
            })
            .catch(error => {
                this.isStreaming = false;
                reject(error);
                this.emit('error', { error });
                
                // Intentar reconectar
                if (this.reconnectAttempts < this.options.maxReconnects) {
                    setTimeout(() => {
                        this.reconnectAttempts++;
                        this.start(requestData);
                    }, this.options.reconnectInterval);
                }
            });
        });
    }

    /**
     * Parsea un evento SSE crudo
     * @param {string} eventText Texto del evento
     */
    parseEvent(eventText) {
        const lines = eventText.split('\n');
        let eventType = 'message';
        let data = null;

        lines.forEach(line => {
            if (line.startsWith('event:')) {
                eventType = line.slice(6).trim();
            } else if (line.startsWith('data:')) {
                try {
                    data = JSON.parse(line.slice(5).trim());
                } catch (e) {
                    data = line.slice(5).trim();
                }
            }
        });

        if (data) {
            this.emit(eventType, data);

            // Acumular contenido si es un evento de contenido
            if (eventType === 'content' && data.content) {
                this.fullContent += data.content;
            }
        }
    }

    /**
     * Registra un listener para un tipo de evento
     * @param {string} event Tipo de evento ('content', 'status', 'error', 'complete')
     * @param {Function} callback Función a ejecutar
     */
    on(event, callback) {
        if (this.listeners[event]) {
            this.listeners[event].push(callback);
        }
        return this;
    }

    /**
     * Elimina un listener
     * @param {string} event Tipo de evento
     * @param {Function} callback Función a eliminar
     */
    off(event, callback) {
        if (this.listeners[event]) {
            this.listeners[event] = this.listeners[event].filter(cb => cb !== callback);
        }
        return this;
    }

    /**
     * Emite un evento a todos los listeners
     * @param {string} event Tipo de evento
     * @param {any} data Datos del evento
     */
    emit(event, data) {
        if (this.listeners[event]) {
            this.listeners[event].forEach(callback => callback(data));
        }
    }

    /**
     * Detiene la conexión actual
     */
    stop() {
        this.isStreaming = false;
        this.reconnectAttempts = this.options.maxReconnects;
    }

    /**
     * Obtiene el contenido acumulado hasta el momento
     * @returns {string}
     */
    getContent() {
        return this.fullContent;
    }
}

// Exportar instancia singleton para uso global
export const streamingClient = new StreamingClient('/backend/api/chat/stream.php');
