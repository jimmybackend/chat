/**
 * Módulo principal del chat
 * Maneja mensajes, streaming y UI del composer
 */

import { MarkdownRenderer } from './markdown-render.js';

export class ChatManager {
    constructor(config = {}) {
        this.config = {
            sessionId: config.sessionId || null,
            userId: config.userId || 1,
            modelId: config.modelId || 'anthropic.claude-3-sonnet-20240229-v1:0',
            endpoint: config.endpoint || 'backend/api/chat/stream.php',
            ...config
        };
        
        this.messagesContainer = null;
        this.messageInput = null;
        this.sendButton = null;
        this.isStreaming = false;
        this.currentMessageElement = null;
        
        this.markdownRenderer = new MarkdownRenderer();
    }
    
    /**
     * Configura la UI del chat
     */
    setupUI(messagesContainer, messageInput, sendButton) {
        this.messagesContainer = messagesContainer;
        this.messageInput = messageInput;
        this.sendButton = sendButton;
        
        this.setupEventListeners();
        this.updateComposerState();
    }
    
    setupEventListeners() {
        // Enviar mensaje con click
        this.sendButton?.addEventListener('click', () => this.sendMessage());
        
        // Enviar mensaje con Enter (Shift+Enter para nueva línea)
        this.messageInput?.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });
        
        // Auto-resize del textarea
        this.messageInput?.addEventListener('input', () => {
            this.messageInput.style.height = 'auto';
            this.messageInput.style.height = Math.min(this.messageInput.scrollHeight, 200) + 'px';
            
            // Mostrar/ocultar hint
            const hint = document.querySelector('.input-hint');
            if (hint) {
                hint.style.opacity = this.messageInput.value.trim() ? '0' : '1';
            }
        });
    }
    
    /**
     * Actualiza el estado del composer (centrado vs footer)
     */
    updateComposerState() {
        const chatMain = document.getElementById('chat-main');
        const hasMessages = this.messagesContainer?.querySelectorAll('.message').length > 0;
        
        if (chatMain) {
            chatMain.classList.toggle('is-empty', !hasMessages);
        }
        
        // Mostrar/ocultar hero
        const hero = document.getElementById('chat-hero');
        if (hero) {
            hero.style.display = hasMessages ? 'none' : 'flex';
        }
    }
    
    /**
     * Envía un mensaje
     */
    async sendMessage() {
        const content = this.messageInput?.value.trim();
        if (!content || this.isStreaming) return;
        
        // Limpiar input
        this.messageInput.value = '';
        this.messageInput.style.height = 'auto';
        
        // Agregar mensaje del usuario
        this.appendMessage('user', content);
        this.updateComposerState();
        
        // Crear mensaje del asistente (vacío inicialmente)
        const assistantMessageEl = this.appendMessage('assistant', '');
        this.currentMessageElement = assistantMessageEl;
        
        // Iniciar streaming
        await this.startStreaming(content, assistantMessageEl);
    }
    
    /**
     * Inicia el streaming de respuesta
     */
    async startStreaming(userMessage, messageElement) {
        this.isStreaming = true;
        this.sendButton.disabled = true;
        
        const contentDiv = messageElement.querySelector('.message-body');
        let fullContent = '';
        
        try {
            const response = await fetch(this.config.endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    sessionId: this.config.sessionId,
                    userId: this.config.userId,
                    modelId: this.config.modelId,
                    message: userMessage
                })
            });
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            
            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            
            while (true) {
                const { done, value } = await reader.read();
                
                if (done) break;
                
                const chunk = decoder.decode(value, { stream: true });
                fullContent += chunk;
                
                // Renderizar markdown
                contentDiv.innerHTML = this.markdownRenderer.render(fullContent) + '<span class="streaming-cursor"></span>';
                
                // Scroll al final
                this.scrollToBottom();
            }
            
            // Remover cursor parpadeante
            const cursor = contentDiv.querySelector('.streaming-cursor');
            cursor?.remove();
            
            // Guardar sessionId si es nueva sesión
            if (!this.config.sessionId) {
                // Extraer sessionId de la respuesta si está disponible
                // O mantener temporal
            }
            
        } catch (error) {
            console.error('Streaming error:', error);
            contentDiv.innerHTML = '<span class="system-message">Error al obtener respuesta. Inténtalo de nuevo.</span>';
        } finally {
            this.isStreaming = false;
            this.sendButton.disabled = false;
            this.messageInput?.focus();
        }
    }
    
    /**
     * Agrega un mensaje al contenedor
     */
    appendMessage(role, content) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${role}`;
        
        if (role === 'assistant') {
            messageDiv.innerHTML = `
                <div class="message-header">
                    <div class="assistant-avatar">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <path d="M8 3L11 7L8 11L5 7L8 3Z" fill="currentColor"/>
                        </svg>
                    </div>
                    <span class="assistant-name">Claude</span>
                </div>
                <div class="message-body">${this.escapeHtml(content)}</div>
                <div class="message-actions">
                    <button class="action-btn" data-action="copy">
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                            <rect x="4" y="4" width="8" height="8" rx="1.5" stroke="currentColor" stroke-width="1"/>
                            <rect x="2" y="2" width="8" height="8" rx="1.5" stroke="currentColor" stroke-width="1"/>
                        </svg>
                        Copiar
                    </button>
                </div>
            `;
        } else {
            messageDiv.innerHTML = `
                <div class="message-body">${this.escapeHtml(content)}</div>
            `;
        }
        
        this.messagesContainer?.appendChild(messageDiv);
        this.scrollToBottom();
        
        return messageDiv;
    }
    
    /**
     * Limpia todos los mensajes
     */
    clearMessages() {
        // Mantener solo el hero
        const hero = document.getElementById('chat-hero');
        this.messagesContainer.innerHTML = '';
        if (hero) {
            this.messagesContainer.appendChild(hero);
        }
        this.updateComposerState();
    }
    
    /**
     * Actualiza configuración
     */
    updateConfig(newConfig) {
        this.config = { ...this.config, ...newConfig };
    }
    
    /**
     * Scroll al final del chat
     */
    scrollToBottom() {
        if (this.messagesContainer) {
            this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
        }
    }
    
    /**
     * Escapa HTML para prevenir XSS
     */
    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}
