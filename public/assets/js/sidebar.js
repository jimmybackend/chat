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
            this.renderSessionsGrouped(this.sessions);
        } catch (error) {
            console.error('Error loading sessions:', error);
            this.showError('No se pudieron cargar las sesiones');
        }
    }

    /**
     * Agrupa las sesiones por fecha
     * @param {Array} sessions Lista de sesiones
     * @returns {Object} Sesiones agrupadas por período
     */
    groupSessionsByDate(sessions) {
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        const sevenDaysAgo = new Date(today);
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

        const groups = {
            today: [],
            yesterday: [],
            lastSevenDays: [],
            older: []
        };

        sessions.forEach(session => {
            if (!session.updated_at) {
                groups.older.push(session);
                return;
            }

            const sessionDate = new Date(session.updated_at);
            const sessionDay = new Date(sessionDate.getFullYear(), sessionDate.getMonth(), sessionDate.getDate());

            if (sessionDay.getTime() === today.getTime()) {
                groups.today.push(session);
            } else if (sessionDay.getTime() === yesterday.getTime()) {
                groups.yesterday.push(session);
            } else if (sessionDay >= sevenDaysAgo) {
                groups.lastSevenDays.push(session);
            } else {
                groups.older.push(session);
            }
        });

        return groups;
    }

    /**
     * Obtiene la etiqueta para un grupo de fecha
     * @param {string} groupName Nombre del grupo
     * @returns {string}
     */
    getGroupLabel(groupName) {
        const labels = {
            today: 'Hoy',
            yesterday: 'Ayer',
            lastSevenDays: 'Últimos 7 días',
            older: 'Anteriores'
        };
        return labels[groupName] || groupName;
    }

    /**
     * Renderiza la lista de sesiones agrupadas por fecha
     * @param {Array} sessions Lista de sesiones
     */
    renderSessionsGrouped(sessions) {
        if (!this.sessionsList) return;

        if (sessions.length === 0) {
            this.sessionsList.innerHTML = `
                <div class="empty-state-sidebar">
                    <p>No hay sesiones aún</p>
                    <button id="create-first-session" class="btn-new-session">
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

        const groups = this.groupSessionsByDate(sessions);
        let html = '';

        for (const [groupName, groupSessions] of Object.entries(groups)) {
            if (groupSessions.length === 0) continue;

            html += `
                <div class="sessions-group">
                    <div class="group-label">${this.getGroupLabel(groupName)}</div>
                    ${groupSessions.map(session => this.renderSessionItem(session)).join('')}
                </div>
            `;
        }

        this.sessionsList.innerHTML = html;

        // Agregar listeners de click a cada sesión
        this.sessionsList.querySelectorAll('.session-item').forEach(item => {
            item.addEventListener('click', () => {
                const sessionId = parseInt(item.dataset.sessionId);
                this.selectSession(sessionId);
            });
        });
    }

    /**
     * Renderiza un item de sesión individual
     * @param {Object} session Sesión
     * @returns {string} HTML del item
     */
    renderSessionItem(session) {
        const isActive = session.id_ === this.currentSessionId ? 'active' : '';
        const modelDisplay = this.getModelDisplayName(session.model_id);
        const dateDisplay = this.formatDate(session.updated_at);

        return `
            <div class="session-item ${isActive}" data-session-id="${session.id_}">
                <div class="session-title">${this.escapeHtml(session.title)}</div>
                <div class="session-meta">
                    <span class="session-model">${this.escapeHtml(modelDisplay)}</span>
                    <span class="session-date">${dateDisplay}</span>
                </div>
            </div>
        `;
    }

    /**
     * Renderiza la lista de sesiones en el sidebar (método legacy)
     * @param {Array} sessions Lista de sesiones
     */
    renderSessions(sessions) {
        this.renderSessionsGrouped(sessions);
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
                this.renderSessionsGrouped(this.sessions);
                return;
            }

            const filtered = this.sessions.filter(session => 
                session.title.toLowerCase().includes(query) ||
                (session.meta && session.meta.toLowerCase().includes(query))
            );

            this.renderSessionsGrouped(filtered);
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
        this.renderSessionsGrouped(this.sessions);

        // Navegar a la sesión (cambiar URL o disparar evento)
        window.dispatchEvent(new CustomEvent('session-selected', {
            detail: { sessionId }
        }));

        // Guardar en localStorage
        localStorage.setItem('currentSessionId', sessionId.toString());

        // En móvil, cerrar el sidebar al seleccionar
        if (window.innerWidth <= 768) {
            this.sidebarElement?.classList.remove('open');
            document.getElementById('sidebar-backdrop')?.classList.remove('visible');
        }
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
            return `hace ${diffDays}d`;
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
            this.renderSessionsGrouped(this.sessions);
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
            this.renderSessionsGrouped(this.sessions);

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
