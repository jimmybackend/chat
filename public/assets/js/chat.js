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
        this.setupThinkingSelector();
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

    setupThinkingSelector() {
        const pill = document.getElementById('pill-thinking');
        const trigger = pill?.querySelector('.pill-btn');
        const label = document.getElementById('thinking-label');
        const options = pill?.querySelectorAll('[data-thinking]');
        const labels = {
            quick: 'Rápido',
            balanced: 'Balanceado',
            deep: 'Profundo'
        };

        if (!pill || !trigger || !label || !options?.length) return;

        const updateVisibleState = (mode) => {
            label.textContent = labels[mode] || labels.balanced;
            options.forEach((option) => {
                option.classList.toggle('active', option.dataset.thinking === mode);
            });
        };

        const closeMenu = () => {
            pill.classList.remove('is-open');
            trigger.setAttribute('aria-expanded', 'false');
        };

        const initialMode = this.loadThinkingMode();
        updateVisibleState(initialMode);
        trigger.setAttribute('aria-expanded', 'false');

        trigger.addEventListener('click', (e) => {
            e.stopPropagation();
            const isOpen = pill.classList.toggle('is-open');
            trigger.setAttribute('aria-expanded', String(isOpen));
        });

        options.forEach((option) => {
            option.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const mode = option.dataset.thinking;
                if (!['quick', 'balanced', 'deep'].includes(mode)) return;
                this.setThinkingMode(mode);
                updateVisibleState(mode);
                closeMenu();
                trigger.blur();
            });
        });

        document.addEventListener('click', (e) => {
            if (!pill.contains(e.target)) closeMenu();
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') closeMenu();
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

        // Cerrar sidebar en móvil si está abierto
        if (window.sidebarManager?.closeSidebarMobile) {
            window.sidebarManager.closeSidebarMobile();
        }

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
        // Recopilar el historial de mensajes DESDE el inicio HASTA ese mensaje (inclusive)
        const messages = this.messagesContainer?.querySelectorAll('.message') || [];
        const history = [];

        messages.forEach(msg => {
            const role = msg.classList.contains('user') ? 'user' : 'assistant';
            const content = msg.querySelector('.message-body')?.textContent || '';
            history.push({ role, content });
        });

        // Obtener el título actual
        const currentTitle = document.getElementById('chat-title')?.textContent || 'Conversación';
        const newTitle = currentTitle + ' (rama)';

        let newSessionId = null;

        // Intentar crear sesión nueva en backend
        try {
            const response = await fetch('backend/api/sessions.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'create',
                    title: newTitle,
                    user_id: 1
                })
            });

            if (response.ok) {
                const data = await response.json();
                if (data.session && data.session.id) {
                    newSessionId = data.session.id;

                    // Guardar historial en backend (si existe endpoint)
                    try {
                        await fetch('backend/api/sessions.php', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                action: 'save_history',
                                sessionId: newSessionId,
                                history: history
                            })
                        });
                    } catch (e) {
                        // Ignorar si no existe endpoint
                    }
                }
            }
        } catch (e) {
            // Backend no disponible, usar localStorage
        }

        // Si no hay backend, crear en localStorage
        if (!newSessionId) {
            newSessionId = 'local_branch_' + Date.now();
            const sessions = JSON.parse(localStorage.getItem('local_sessions') || '[]');
            sessions.unshift({
                id: newSessionId,
                title: newTitle,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            });
            localStorage.setItem('local_sessions', JSON.stringify(sessions));

            // Guardar historial en localStorage
            localStorage.setItem('branch_history_' + newSessionId, JSON.stringify(history));
        }

        // Recargar sidebar para mostrar la nueva sesión
        if (window.sidebarManager) {
            await window.sidebarManager.loadSessions();
        }

        // Cambiar UI a la nueva sesión
        localStorage.setItem('currentSessionId', newSessionId);
        this.updateConfig({ sessionId: newSessionId });

        const chatTitle = document.getElementById('chat-title');
        if (chatTitle) chatTitle.textContent = newTitle;

        // Limpiar y renderizar historial copiado
        this.clearMessages();

        // Renderizar mensajes del historial
        if (this.messagesContainer) {
            history.forEach(msg => {
                this.appendMessage(msg.role, msg.content);
            });
        }

        const hero = document.getElementById('chat-hero');
        if (hero) hero.style.display = 'none';
        this.updateComposerState();

        this.showToast('Rama creada en nuevo chat');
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
            toast.className = 'toast-notification';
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
                        // Obtener el textContent real del mensaje (no HTML)
                        const messageBody = messageDiv.querySelector('.message-body');
                        const textToCopy = messageBody ? messageBody.textContent : originalContent;
                        this.copyText(textToCopy, btn);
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
     * Copiar texto al portapapeles con fallback robusto
     */
    async copyText(text, button) {
        if (!text || !text.trim()) return false;

        try {
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(text);
                this.showCopyFeedback(button);
                return true;
            }
            throw new Error('clipboard no disponible');
        } catch (e) {
            // Fallback: usar textarea temporal
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.className = 'clipboard-fallback';
            document.body.appendChild(ta);
            ta.focus();
            ta.select();
            const ok = document.execCommand('copy');
            ta.remove();
            if (ok) {
                this.showCopyFeedback(button);
            }
            return ok;
        }
    }

    /**
     * Mostrar feedback visual de "Copiado"
     */
    showCopyFeedback(button) {
        const originalHTML = button.innerHTML;
        button.innerHTML = `
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M3 7L5.5 9.5L11 3.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            ¡Copiado!
        `;
        button.classList.add('copied');

        setTimeout(() => {
            button.innerHTML = originalHTML;
            button.classList.remove('copied');
        }, 2000);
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
