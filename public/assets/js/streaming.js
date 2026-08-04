/**
 * Cliente de Streaming SSE para AWS Bedrock
 * NO MODIFICAR - Solo ajustar rutas si son absolutas
 */

class StreamingClient {
    constructor() {
        this.eventSource = null;
        this.listeners = new Map();
        this.isConnected = false;
    }
    
    on(event, callback) {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, []);
        }
        this.listeners.get(event).push(callback);
        return this;
    }
    
    off(event, callback) {
        if (!this.listeners.has(event)) return this;
        
        const callbacks = this.listeners.get(event);
        const index = callbacks.indexOf(callback);
        if (index > -1) {
            callbacks.splice(index, 1);
        }
        return this;
    }
    
    emit(event, data) {
        if (!this.listeners.has(event)) return;
        
        this.listeners.get(event).forEach(callback => {
            try {
                callback(data);
            } catch (e) {
                console.error('Error in event listener:', event, e);
            }
        });
    }
    
    async start(config) {
        return new Promise((resolve, reject) => {
            // Cerrar conexión anterior si existe
            this.stop();
            
            const endpoint = config.endpoint || 'backend/api/chat/stream.php';
            
            // Construir URL con parámetros
            const url = new URL(endpoint, window.location.origin);
            url.searchParams.append('session_id', config.session_id || '');
            url.searchParams.append('user_id', config.user_id || 1);
            url.searchParams.append('model_id', config.model_id || '');
            url.searchParams.append('parent_msg_id', config.parent_msg_id || '');
            
            // Enviar mensajes y opciones via POST
            fetch(url.toString(), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    messages: config.messages || [],
                    options: config.options || {},
                    attachments: config.attachments || []
                })
            })
            .then(response => {
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                }
                
                this.isConnected = true;
                this.emit('connected');
                resolve();
                
                // Leer stream
                const reader = response.body.getReader();
                const decoder = new TextDecoder();
                
                function read() {
                    return reader.read().then(({ done, value }) => {
                        if (done) {
                            this.isConnected = false;
                            this.emit('complete');
                            return;
                        }
                        
                        const chunk = decoder.decode(value, { stream: true });
                        const lines = chunk.split('\n');
                        
                        lines.forEach(line => {
                            if (line.startsWith('data: ')) {
                                try {
                                    const data = JSON.parse(line.slice(6));
                                    
                                    if (data.type === 'content') {
                                        this.emit('content', { content: data.content });
                                    } else if (data.type === 'error') {
                                        this.emit('error', { error: data.error });
                                    } else if (data.type === 'usage') {
                                        this.emit('usage', data.usage);
                                    } else if (data.type === 'metadata') {
                                        this.emit('metadata', data.metadata);
                                    }
                                } catch (e) {
                                    console.error('Error parsing SSE data:', e);
                                }
                            }
                        });
                        
                        return read();
                    });
                }
                
                read().catch(err => {
                    this.isConnected = false;
                    this.emit('error', { error: err });
                });
            })
            .catch(err => {
                this.isConnected = false;
                this.emit('error', { error: err });
                reject(err);
            });
        });
    }
    
    stop() {
        if (this.eventSource) {
            this.eventSource.close();
            this.eventSource = null;
        }
        this.isConnected = false;
    }
}

// Exportar instancia única
export const streamingClient = new StreamingClient();
