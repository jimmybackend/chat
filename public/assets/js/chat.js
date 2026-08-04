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
        
        // Modo de pensamiento (quick/balanced/deep)
        this.currentThinking = 'balanced';
        
        // Speech synthesis para leer en voz alta
        this.currentUtterance = null;
        this.isSpeaking = false;
        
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
        
        // Cancelar cualquier lectura en curso
        this.stopSpeaking();
        
        const contentDiv = messageElement.querySelector('.message-body');
        let fullContent = '';
        
        // Preparar opciones según modo de pensamiento
        const thinkingOptions = this.getThinkingOptions();
        
        try {
            const response = await fetch(this.config.endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    sessionId: this.config.sessionId,
                    userId: this.config.userId,
                    modelId: this.config.modelId,
                    message: userMessage,
                    options: thinkingOptions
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
     * Obtiene las opciones según el modo de pensamiento seleccionado
     */
    getThinkingOptions() {
        switch (this.currentThinking) {
            case 'quick':
                return { temperature: 0.3, thinking: 'off' };
            case 'deep':
                return { temperature: 0.7, thinking: 'deep' };
            case 'balanced':
            default:
                return { temperature: 0.7, thinking: 'off' };
        }
    }
    
    /**
     * Establece el modo de pensamiento
     */
    setThinkingMode(mode) {
        this.currentThinking = mode;
        localStorage.setItem('thinking_mode', mode);
    }
    
    /**
     * Carga el modo de pensamiento guardado
     */
    loadThinkingMode() {
        const saved = localStorage.getItem('thinking_mode');
        if (saved && ['quick', 'balanced', 'deep'].includes(saved)) {
            this.currentThinking = saved;
        }
        return this.currentThinking;
    }
    
    /**
     * Detener lectura en voz alta
     */
    stopSpeaking() {
        if (window.speechSynthesis) {
            window.speechSynthesis.cancel();
        }
        this.isSpeaking = false;
        this.currentUtterance = null;
    }
    
    /**
     * Leer mensaje en voz alta
     */
    speakText(text, button) {
        if (!window.speechSynthesis) return;
        
        // Si ya está hablando, detener
        if (this.isSpeaking) {
            this.stopSpeaking();
            button.classList.remove('listening');
            button.innerHTML = `🔊 Escuchar`;
            return;
        }
        
        // Cancelar lecturas anteriores
        window.speechSynthesis.cancel();
        
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'es-ES';
        utterance.rate = 1.0;
        utterance.pitch = 1.0;
        
        utterance.onstart = () => {
            this.isSpeaking = true;
            this.currentUtterance = utterance;
            button.classList.add('listening');
            button.innerHTML = `⏹ Detener`;
        };
        
        utterance.onend = () => {
            this.isSpeaking = false;
            this.currentUtterance = null;
            button.classList.remove('listening');
            button.innerHTML = `🔊 Escuchar`;
        };
        
        utterance.onerror = () => {
            this.isSpeaking = false;
            this.currentUtterance = null;
            button.classList.remove('listening');
            button.innerHTML = `🔊 Escuchar`;
        };
        
        window.speechSynthesis.speak(utterance);
    }
    
    /**
     * Compartir mensaje
     */
    async shareMessage(text) {
        // Intentar usar Web Share API
        if (navigator.share) {
            try {
                await navigator.share({
                    title: 'Mensaje de IA',
                    text: text
                });
                return;
            } catch (e) {
                // Si el usuario cancela o falla, usar fallback
            }
        }
        
        // Fallback: copiar al portapapeles
        try {
            await navigator.clipboard.writeText(text);
            this.showToast('Copiado para compartir');
        } catch (e) {
            console.error('Error al compartir:', e);
        }
    }
    
    /**
     * Ramificar chat desde un mensaje
     */
    async branchToNewChat(messageId) {
        // Simular creación de nueva rama (lista para conectar con backend)
        const newSessionId = 'session_' + Date.now();
        
        // Intentar llamar al endpoint del backend si existe
        try {
            const response = await fetch('backend/api/sessions.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'branch',
                    parent_message_id: messageId
                })
            });
            
            if (response.ok) {
                const data = await response.json();
                if (data.sessionId) {
                    this.navigateToSession(data.sessionId);
                    return;
                }
            }
        } catch (e) {
            // Backend no disponible, usar simulación en localStorage
        }
        
        // Simulación en localStorage
        const sessionData = {
            id: newSessionId,
            title: 'Rama desde mensaje',
            branchedFrom: messageId,
            createdAt: new Date().toISOString()
        };
        
        let sessions = JSON.parse(localStorage.getItem('sessions') || '[]');
        sessions.push(sessionData);
        localStorage.setItem('sessions', JSON.stringify(sessions));
        
        // Disparar evento para que el sidebar actualice
        window.dispatchEvent(new CustomEvent('session-selected', {
            detail: { sessionId: newSessionId }
        }));
        
        this.showToast('Rama creada en nuevo chat');
        this.navigateToSession(newSessionId);
    }
    
    /**
     * Navegar a una sesión
     */
    navigateToSession(sessionId) {
        localStorage.setItem('currentSessionId', sessionId);
        this.updateConfig({ sessionId });
        document.getElementById('chat-title').textContent = `Sesión ${sessionId}`;
        this.clearMessages();
        const hero = document.getElementById('chat-hero');
        if (hero) hero.style.display = 'flex';
        this.updateComposerState();
    }
    
    /**
     * Mostrar toast notification
     */
    showToast(message, duration = 2000) {
        // Crear toast si no existe
        let toast = document.getElementById('toast-notification');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'toast-notification';
            toast.style.cssText = `
                position: fixed;
                bottom: 80px;
                left: 50%;
                transform: translateX(-50%);
                background: var(--bg-elevated);
                color: var(--text-primary);
                padding: 12px 24px;
                border-radius: 8px;
                border: 1px solid var(--border-subtle);
                box-shadow: 0 8px 32px rgba(0,0,0,0.35);
                font-size: 14px;
                z-index: 9999;
                opacity: 0;
                transition: opacity 200ms;
            `;
            document.body.appendChild(toast);
        }
        
        toast.textContent = message;
        toast.style.opacity = '1';
        
        setTimeout(() => {
            toast.style.opacity = '0';
        }, duration);
    }
    
    /**
     * Agrega un mensaje al contenedor con las 4 acciones: Copiar, Escuchar, Compartir, Ramificar
     */
    appendMessage(role, content) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${role}`;
        
        if (role === 'assistant') {
            // Extraer texto plano para las acciones
            const textContent = this.escapeHtml(content);
            
            messageDiv.innerHTML = `
                <div class="message-header">
                    <div class="assistant-avatar">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <path d="M8 3L11 7L8 11L5 7L8 3Z" fill="currentColor"/>
                        </svg>
                    </div>
                    <span class="assistant-name">Claude</span>
                </div>
                <div class="message-body">${textContent}</div>
                <div class="message-actions">
                    <button class="action-btn" data-action="copy" title="Copiar">
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                            <rect x="4" y="4" width="8" height="8" rx="1.5" stroke="currentColor" stroke-width="1"/>
                            <rect x="2" y="2" width="8" height="8" rx="1.5" stroke="currentColor" stroke-width="1"/>
                        </svg>
                        Copiar
                    </button>
                    <button class="action-btn" data-action="speak" title="Escuchar">
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                            <path d="M3 5L6 5L9 2L9 12L6 9L3 9L3 5Z" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/>
                            <path d="M10.5 8C10.5 8 12 9 12 11" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/>
                        </svg>
                        Escuchar
                    </button>
                    <button class="action-btn" data-action="share" title="Compartir">
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                            <circle cx="3" cy="3" r="1.5" stroke="currentColor" stroke-width="1"/>
                            <circle cx="11" cy="7" r="1.5" stroke="currentColor" stroke-width="1"/>
                            <circle cx="3" cy="11" r="1.5" stroke="currentColor" stroke-width="1"/>
                            <path d="M4.2 4.2L9.8 6.3M4.2 9.8L9.8 7.7" stroke="currentColor" stroke-width="1"/>
                        </svg>
                        Compartir
                    </button>
                    <button class="action-btn" data-action="branch" title="Ramificar">
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                            <circle cx="3" cy="3" r="1.5" stroke="currentColor" stroke-width="1"/>
                            <circle cx="3" cy="11" r="1.5" stroke="currentColor" stroke-width="1"/>
                            <path d="M4.5 3H7C8.5 3 9 4 9 5.5V8.5C9 10 8.5 11 7 11H4.5" stroke="currentColor" stroke-width="1" stroke-linecap="round"/>
                        </svg>
                        Ramificar
                    </button>
                </div>
            `;
            
            // Configurar listeners para las acciones
            this.setupMessageActions(messageDiv, content);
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
     * Configura los listeners para las acciones del mensaje
     */
    setupMessageActions(messageDiv, originalContent) {
        const actions = messageDiv.querySelectorAll('.action-btn');
        
        actions.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const action = btn.dataset.action;
                
                switch (action) {
                    case 'copy':
                        navigator.clipboard.writeText(originalContent).then(() => {
                            this.showToast('Copiado al portapapeles');
                        });
                        break;
                        
                    case 'speak':
                        // Extraer solo el texto (sin HTML)
                        const textToSpeak = messageDiv.querySelector('.message-body').innerText;
                        this.speakText(textToSpeak, btn);
                        break;
                        
                    case 'share':
                        this.shareMessage(originalContent);
                        break;
                        
                    case 'branch':
                        // Usar un ID único basado en el contenido
                        const messageId = 'msg_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
                        this.branchToNewChat(messageId);
                        break;
                }
            });
        });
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
