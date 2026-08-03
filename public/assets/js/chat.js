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

        // Ocultar empty state cuando hay foco en el input
        this.setupEmptyState();
    }

    /**
     * Configura el empty state con sugerencias
     */
    setupEmptyState() {
        const emptyState = document.getElementById('empty-state');
        if (!emptyState) return;

        // Escuchar cambios en el input para ocultar/mostrar empty state
        if (this.inputElement) {
            this.inputElement.addEventListener('input', () => {
                if (this.inputElement.value.trim()) {
                    emptyState.style.display = 'none';
                } else if (this.messagesContainer.querySelectorAll('.message').length === 0) {
                    emptyState.style.display = 'flex';
                }
            });
        }

        // Manejar clicks en las sugerencias
        document.querySelectorAll('.suggestion-chip').forEach(chip => {
            chip.addEventListener('click', () => {
                const prompt = chip.dataset.prompt;
                if (prompt && this.inputElement) {
                    this.inputElement.value = prompt;
                    this.inputElement.focus();
                    this.inputElement.dispatchEvent(new Event('input'));
                }
            });
        });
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

        // Ocultar empty state
        const emptyState = document.getElementById('empty-state');
        if (emptyState) {
            emptyState.style.display = 'none';
        }

        // Limpiar input si se usó
        if (this.inputElement && !customMessage) {
            this.inputElement.value = '';
            this.inputElement.style.height = 'auto';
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
            // Remover cursor parpadeante si existe
            const existingCursor = contentElement.querySelector('.streaming-cursor');
            if (existingCursor) {
                existingCursor.remove();
            }

            // Renderizar markdown con el contenido acumulado
            renderMarkdownToElement(contentElement, data.accumulated || data.content);

            // Agregar cursor parpadeante al final
            const cursor = document.createElement('span');
            cursor.className = 'streaming-cursor';
            contentElement.appendChild(cursor);
            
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

        // Remover cursor parpadeante
        this.removeStreamingCursor();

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

        // Remover cursor parpadeante
        this.removeStreamingCursor();

        // Actualizar metadatos si están disponibles
        if (data.usage) {
            console.log('Token usage:', data.usage);
        }
    }

    /**
     * Remueve el cursor parpadeante de todos los mensajes
     */
    removeStreamingCursor() {
        if (!this.messagesContainer) return;
        
        const cursors = this.messagesContainer.querySelectorAll('.streaming-cursor');
        cursors.forEach(cursor => cursor.remove());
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

        // Avatar solo para assistant
        if (role === 'assistant') {
            const avatarEl = document.createElement('div');
            avatarEl.className = 'message-avatar';
            avatarEl.textContent = '🤖';
            messageEl.appendChild(avatarEl);

            // Contenedor del contenido
            const contentWrapper = document.createElement('div');
            contentWrapper.className = 'message-content-wrapper';
            contentWrapper.style.flex = '1';
            contentWrapper.style.minWidth = '0';

            // Nombre del asistente
            const nameEl = document.createElement('div');
            nameEl.className = 'message-assistant-name';
            nameEl.innerHTML = `
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <circle cx="6" cy="6" r="5" stroke="currentColor" stroke-width="1"/>
                    <path d="M6 3.5V6M6 8.5H6.01" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                </svg>
                Claude
            `;
            contentWrapper.appendChild(nameEl);

            // Contenido
            const contentEl = document.createElement('div');
            contentEl.className = 'message-content';
            
            if (role === 'system') {
                contentEl.textContent = content;
                contentEl.classList.add('system-message');
            } else if (content) {
                renderMarkdownToElement(contentEl, content);
            }

            contentWrapper.appendChild(contentEl);
            messageEl.appendChild(contentWrapper);
        } else if (role === 'user') {
            const contentEl = document.createElement('div');
            contentEl.className = 'message-content';
            contentEl.textContent = content;
            messageEl.appendChild(contentEl);
        } else {
            // System message
            const contentEl = document.createElement('div');
            contentEl.className = 'message-content system-message';
            contentEl.textContent = content;
            messageEl.appendChild(contentEl);
        }

        const metaEl = document.createElement('div');
        metaEl.className = 'message-meta';
        metaEl.innerHTML = `<span class="timestamp">${new Date().toLocaleTimeString()}</span>`;

        if (role !== 'system') {
            messageEl.appendChild(metaEl);
        }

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
            <div class="message-avatar">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                    <circle cx="7" cy="7" r="6" stroke="white" stroke-width="1"/>
                    <path d="M7 4V7M7 10H7.01" stroke="white" stroke-width="1.5" stroke-linecap="round"/>
                </svg>
            </div>
            <div class="thinking-indicator">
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
            // Mantener solo el empty state
            const emptyState = document.getElementById('empty-state');
            this.messagesContainer.innerHTML = '';
            if (emptyState) {
                this.messagesContainer.appendChild(emptyState);
                emptyState.style.display = 'flex';
            }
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
