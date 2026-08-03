/**
 * Módulo principal de chat
 * Coordina la UI del chat, envío de mensajes y renderizado
 */

import { streamingClient } from './streaming.js';
import { renderMarkdownToElement, escapeHtml } from './markdown-render.js';

export class ChatManager {
    /**
     * @param {Object} config Configuración del chat
     */
    constructor(config = {}) {
        this.config = {
            sessionId: config.sessionId || null,
            userId: config.userId || null,
            modelId: config.modelId || 'anthropic.claude-3-sonnet-20240229-v1:0',
            endpoint: config.endpoint || '/backend/api/chat/stream.php',
            ...config
        };

        this.messagesContainer = null;
        this.inputElement = null;
        this.sendButton = null;
        this.isStreaming = false;
        
        this.initStreaming();
    }

    /**
     * Inicializa los listeners del streaming client
     */
    initStreaming() {
        streamingClient.on('content', (data) => {
            this.handleContentChunk(data);
        });

        streamingClient.on('status', (data) => {
            this.handleStatusUpdate(data);
        });

        streamingClient.on('error', (data) => {
            this.handleError(data);
        });

        streamingClient.on('complete', (data) => {
            this.handleComplete(data);
        });
    }

    /**
     * Configura los elementos DOM del chat
     * @param {HTMLElement} messagesContainer Contenedor de mensajes
     * @param {HTMLInputElement} inputElement Input de texto
     * @param {HTMLButtonElement} sendButton Botón de enviar
     */
    setupUI(messagesContainer, inputElement, sendButton) {
        this.messagesContainer = messagesContainer;
        this.inputElement = inputElement;
        this.sendButton = sendButton;

        // Listener para botón de enviar
        if (this.sendButton) {
            this.sendButton.addEventListener('click', () => this.sendMessage());
        }

        // Listener para Enter en el input
        if (this.inputElement) {
            this.inputElement.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    this.sendMessage();
                }
            });
        }
    }

    /**
     * Envía un mensaje al backend
     * @param {string} [customMessage] Mensaje personalizado (opcional)
     */
    async sendMessage(customMessage = null) {
        if (this.isStreaming) return;

        const messageText = customMessage || this.inputElement?.value.trim();
        if (!messageText) return;

        if (!this.config.sessionId) {
            console.error('No session ID configured');
            return;
        }

        // Limpiar input si se usó
        if (this.inputElement && !customMessage) {
            this.inputElement.value = '';
        }

        // Agregar mensaje del usuario a la UI
        this.appendMessage('user', messageText);

        // Preparar historial de mensajes (últimos 20 para contexto)
        const messages = this.getMessagesHistory(20);
        
        // Agregar mensaje actual
        messages.push({
            role: 'user',
            content: messageText
        });

        // Iniciar streaming
        this.isStreaming = true;
        this.setStreamingState(true);

        // Crear mensaje placeholder del asistente
        const assistantMessageEl = this.appendMessage('assistant', '');
        const contentElement = assistantMessageEl.querySelector('.message-content');

        try {
            await streamingClient.start({
                session_id: this.config.sessionId,
                user_id: this.config.userId,
                model_id: this.config.modelId,
                messages: messages,
                options: {
                    temperature: 0.7,
                    max_tokens: 4096
                }
            });
        } catch (error) {
            console.error('Streaming error:', error);
            this.isStreaming = false;
            this.setStreamingState(false);
        }
    }

    /**
     * Maneja chunks de contenido del streaming
     * @param {Object} data Datos del chunk
     */
    handleContentChunk(data) {
        if (!this.messagesContainer) return;

        const lastMessage = this.messagesContainer.querySelector('.message.assistant:last-child');
        if (!lastMessage) return;

        const contentElement = lastMessage.querySelector('.message-content');
        if (contentElement) {
            // Renderizar markdown con el contenido acumulado
            renderMarkdownToElement(contentElement, data.accumulated || data.content);
            
            // Auto-scroll hacia abajo
            this.scrollToBottom();
        }
    }

    /**
     * Maneja actualizaciones de estado
     * @param {Object} data Datos de estado
     */
    handleStatusUpdate(data) {
        console.log('Stream status:', data);
        
        if (data.status === 'started') {
            // Mostrar indicador de "pensando..."
            this.showThinkingIndicator();
        }
    }

    /**
     * Maneja errores del streaming
     * @param {Object} data Datos del error
     */
    handleError(data) {
        console.error('Stream error:', data);
        this.isStreaming = false;
        this.setStreamingState(false);
        this.hideThinkingIndicator();

        // Mostrar mensaje de error en la UI
        this.appendMessage('system', `Error: ${data.error?.message || 'Error desconocido'}`);
    }

    /**
     * Maneja la finalización del streaming
     * @param {Object} data Datos finales
     */
    handleComplete(data) {
        console.log('Stream complete:', data);
        this.isStreaming = false;
        this.setStreamingState(false);
        this.hideThinkingIndicator();

        // Actualizar metadatos si están disponibles
        if (data.usage) {
            console.log('Token usage:', data.usage);
        }
    }

    /**
     * Agrega un mensaje a la UI
     * @param {string} role Rol del mensaje ('user', 'assistant', 'system')
     * @param {string} content Contenido del mensaje
     * @returns {HTMLElement} Elemento del mensaje creado
     */
    appendMessage(role, content) {
        if (!this.messagesContainer) return;

        const messageEl = document.createElement('div');
        messageEl.className = `message ${role}`;
        messageEl.dataset.role = role;

        const avatarEl = document.createElement('div');
        avatarEl.className = 'message-avatar';
        avatarEl.textContent = role === 'user' ? '👤' : role === 'assistant' ? '🤖' : '⚙️';

        const contentEl = document.createElement('div');
        contentEl.className = 'message-content';
        
        if (role === 'system') {
            contentEl.textContent = content;
            contentEl.classList.add('system-message');
        } else if (content) {
            renderMarkdownToElement(contentEl, content);
        }

        const metaEl = document.createElement('div');
        metaEl.className = 'message-meta';
        metaEl.innerHTML = `<span class="timestamp">${new Date().toLocaleTimeString()}</span>`;

        messageEl.appendChild(avatarEl);
        messageEl.appendChild(contentEl);
        messageEl.appendChild(metaEl);

        this.messagesContainer.appendChild(messageEl);
        this.scrollToBottom();

        return messageEl;
    }

    /**
     * Obtiene el historial de mensajes de la UI
     * @param {number} limit Máximo número de mensajes a retornar
     * @returns {Array<{role: string, content: string}>}
     */
    getMessagesHistory(limit = 20) {
        if (!this.messagesContainer) return [];

        const messages = [];
        const messageElements = this.messagesContainer.querySelectorAll('.message.user, .message.assistant');

        messageElements.forEach(el => {
            const role = el.dataset.role;
            const contentEl = el.querySelector('.message-content');
            const content = contentEl?.textContent || '';

            if (content.trim()) {
                messages.push({ role, content });
            }
        });

        return messages.slice(-limit);
    }

    /**
     * Muestra indicador de "pensando..."
     */
    showThinkingIndicator() {
        if (!this.messagesContainer) return;

        const indicatorEl = document.createElement('div');
        indicatorEl.className = 'message assistant thinking';
        indicatorEl.id = 'thinking-indicator';
        indicatorEl.innerHTML = `
            <div class="message-avatar">🤖</div>
            <div class="message-content">
                <div class="thinking-dots">
                    <span></span><span></span><span></span>
                </div>
            </div>
        `;

        this.messagesContainer.appendChild(indicatorEl);
        this.scrollToBottom();
    }

    /**
     * Oculta indicador de "pensando..."
     */
    hideThinkingIndicator() {
        const indicatorEl = document.getElementById('thinking-indicator');
        if (indicatorEl) {
            indicatorEl.remove();
        }
    }

    /**
     * Establece el estado de streaming en la UI
     * @param {boolean} isStreaming 
     */
    setStreamingState(isStreaming) {
        if (this.inputElement) {
            this.inputElement.disabled = isStreaming;
        }
        if (this.sendButton) {
            this.sendButton.disabled = isStreaming;
            this.sendButton.textContent = isStreaming ? 'Enviando...' : 'Enviar';
        }
    }

    /**
     * Hace scroll al fondo del contenedor de mensajes
     */
    scrollToBottom() {
        if (this.messagesContainer) {
            this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
        }
    }

    /**
     * Limpia todos los mensajes de la UI
     */
    clearMessages() {
        if (this.messagesContainer) {
            this.messagesContainer.innerHTML = '';
        }
    }

    /**
     * Actualiza la configuración del chat
     * @param {Object} newConfig Nueva configuración
     */
    updateConfig(newConfig) {
        this.config = { ...this.config, ...newConfig };
    }
}

// Exportar instancia singleton opcional
export const chatManager = new ChatManager();
