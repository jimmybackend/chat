/**
 * Módulo del sidebar para gestión de sesiones de chat
 * Maneja lista de sesiones, búsqueda y navegación
 */

export class SidebarManager {
    /**
     * @param {Object} config Configuración del sidebar
     */
    constructor(config = {}) {
        this.config = {
            endpoint: config.endpoint || '/backend/api/sessions.php',
            searchDebounce: 300,
            ...config
        };

        this.sidebarElement = null;
        this.searchInput = null;
        this.sessionsList = null;
        this.currentSessionId = null;
        this.sessions = [];
        
        this.init();
    }

    /**
     * Inicializa el sidebar
     */
    init() {
        // Esperar a que el DOM esté listo
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.setup());
        } else {
            this.setup();
        }
    }

    /**
     * Configura los elementos del sidebar
     */
    setup() {
        this.sidebarElement = document.getElementById('chat-sidebar');
        this.searchInput = document.getElementById('session-search');
        this.sessionsList = document.getElementById('sessions-list');

        if (this.searchInput) {
            this.searchInput.addEventListener('input', (e) => this.handleSearch(e));
        }

        // Botón de nueva sesión
        const newSessionBtn = document.getElementById('new-session-btn');
        if (newSessionBtn) {
            newSessionBtn.addEventListener('click', () => this.createSession());
        }

        // Cargar sesiones iniciales
        this.loadSessions();
    }

    /**
     * Carga las sesiones desde el backend
     */
    async loadSessions() {
        try {
            const response = await fetch(this.config.endpoint);
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            const data = await response.json();
            this.sessions = data.sessions || [];
            this.renderSessions(this.sessions);
        } catch (error) {
            console.error('Error loading sessions:', error);
            this.showError('No se pudieron cargar las sesiones');
        }
    }

    /**
     * Renderiza la lista de sesiones en el sidebar
     * @param {Array} sessions Lista de sesiones
     */
    renderSessions(sessions) {
        if (!this.sessionsList) return;

        if (sessions.length === 0) {
            this.sessionsList.innerHTML = `
                <div class="empty-state">
                    <p>No hay sesiones aún</p>
                    <button id="create-first-session" class="btn-primary">
                        Crear primera sesión
                    </button>
                </div>
            `;

            const createBtn = document.getElementById('create-first-session');
            if (createBtn) {
                createBtn.addEventListener('click', () => this.createSession());
            }
            return;
        }

        this.sessionsList.innerHTML = sessions.map(session => `
            <div class="session-item ${session.id_ === this.currentSessionId ? 'active' : ''}" 
                 data-session-id="${session.id_}">
                <div class="session-title">${this.escapeHtml(session.title)}</div>
                <div class="session-meta">
                    <span class="session-model">${this.getModelDisplayName(session.model_id)}</span>
                    <span class="session-date">${this.formatDate(session.updated_at)}</span>
                </div>
            </div>
        `).join('');

        // Agregar listeners de click a cada sesión
        this.sessionsList.querySelectorAll('.session-item').forEach(item => {
            item.addEventListener('click', () => {
                const sessionId = parseInt(item.dataset.sessionId);
                this.selectSession(sessionId);
            });
        });
    }

    /**
     * Maneja la búsqueda en el sidebar
     * @param {Event} event Evento de input
     */
    handleSearch(event) {
        const query = event.target.value.toLowerCase().trim();
        
        // Debounce
        clearTimeout(this.searchTimeout);
        this.searchTimeout = setTimeout(() => {
            if (query.length < 2) {
                this.renderSessions(this.sessions);
                return;
            }

            const filtered = this.sessions.filter(session => 
                session.title.toLowerCase().includes(query) ||
                (session.meta && session.meta.toLowerCase().includes(query))
            );

            this.renderSessions(filtered);
        }, this.config.searchDebounce);
    }

    /**
     * Selecciona una sesión y navega a ella
     * @param {number} sessionId ID de la sesión
     */
    selectSession(sessionId) {
        if (sessionId === this.currentSessionId) return;

        this.currentSessionId = sessionId;
        
        // Actualizar UI
        this.renderSessions(this.sessions);

        // Navegar a la sesión (cambiar URL o disparar evento)
        window.dispatchEvent(new CustomEvent('session-selected', {
            detail: { sessionId }
        }));

        // Guardar en localStorage
        localStorage.setItem('currentSessionId', sessionId.toString());
    }

    /**
     * Crea una nueva sesión
     */
    async createSession() {
        const title = prompt('Título de la nueva sesión:', 'Nueva conversación');
        if (!title) return;

        try {
            const response = await fetch(this.config.endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    action: 'create',
                    title: title,
                    model_id: 'anthropic.claude-3-sonnet-20240229-v1:0'
                })
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            const data = await response.json();
            
            if (data.session) {
                // Recargar lista y seleccionar nueva sesión
                await this.loadSessions();
                this.selectSession(data.session.id_);
            }
        } catch (error) {
            console.error('Error creating session:', error);
            alert('No se pudo crear la sesión');
        }
    }

    /**
     * Obtiene el nombre display de un modelo
     * @param {string} modelId ID del modelo
     * @returns {string}
     */
    getModelDisplayName(modelId) {
        const modelMap = {
            'anthropic.claude-3-5-sonnet': 'Claude 3.5 Sonnet',
            'anthropic.claude-3-opus': 'Claude 3 Opus',
            'anthropic.claude-3-sonnet': 'Claude 3 Sonnet',
            'anthropic.claude-3-haiku': 'Claude 3 Haiku',
            'amazon.titan-text': 'Titan Text'
        };

        for (const [key, name] of Object.entries(modelMap)) {
            if (modelId.includes(key)) {
                return name;
            }
        }

        return modelId.split('.').pop() || modelId;
    }

    /**
     * Formatea una fecha para mostrar
     * @param {string} dateString Fecha ISO
     * @returns {string}
     */
    formatDate(dateString) {
        if (!dateString) return '';
        
        const date = new Date(dateString);
        const now = new Date();
        const diffMs = now - date;
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

        if (diffDays === 0) {
            return 'Hoy';
        } else if (diffDays === 1) {
            return 'Ayer';
        } else if (diffDays < 7) {
            return `${diffDays} días`;
        } else {
            return date.toLocaleDateString('es-ES', { 
                day: 'numeric', 
                month: 'short' 
            });
        }
    }

    /**
     * Escapa HTML para prevenir XSS
     * @param {string} text Texto a escapar
     * @returns {string}
     */
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    /**
     * Muestra un mensaje de error en el sidebar
     * @param {string} message Mensaje de error
     */
    showError(message) {
        if (this.sessionsList) {
            this.sessionsList.innerHTML = `
                <div class="error-state">
                    <p>${this.escapeHtml(message)}</p>
                    <button onclick="location.reload()">Reintentar</button>
                </div>
            `;
        }
    }

    /**
     * Actualiza el título de una sesión en la lista
     * @param {number} sessionId ID de la sesión
     * @param {string} newTitle Nuevo título
     */
    updateSessionTitle(sessionId, newTitle) {
        const session = this.sessions.find(s => s.id_ === sessionId);
        if (session) {
            session.title = newTitle;
            this.renderSessions(this.sessions);
        }
    }

    /**
     * Elimina una sesión de la lista
     * @param {number} sessionId ID de la sesión
     */
    async deleteSession(sessionId) {
        if (!confirm('¿Estás seguro de eliminar esta sesión?')) return;

        try {
            const response = await fetch(this.config.endpoint, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    action: 'delete',
                    session_id: sessionId
                })
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            // Remover de la lista local
            this.sessions = this.sessions.filter(s => s.id_ !== sessionId);
            this.renderSessions(this.sessions);

            // Si era la sesión actual, limpiar
            if (sessionId === this.currentSessionId) {
                this.currentSessionId = null;
                window.dispatchEvent(new CustomEvent('session-deleted', {
                    detail: { sessionId }
                }));
            }
        } catch (error) {
            console.error('Error deleting session:', error);
            alert('No se pudo eliminar la sesión');
        }
    }
}

// Exportar instancia singleton opcional
export const sidebarManager = new SidebarManager();
