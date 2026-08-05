/**
 * Módulo del Sidebar
 * Maneja proyectos, sesiones y navegación
 */

export class SidebarManager {
    constructor(config = {}) {
        this.config = {
            endpoint: 'backend/api/sessions.php',
            projectsEndpoint: 'backend/api/projects.php',
            ...config
        };

        this.projects = [];
        this.sessions = [];
        this.collapsed = localStorage.getItem('sidebar-collapsed') === 'true';
        this.currentUser = { name: 'Jimmy Backend', role: 'Administración' };

        this.init();
    }

    init() {
        this.cacheElements();
        this.loadProjects();
        this.loadSessions();
        this.setupListeners();
        this.applyCollapsedState();
        this.syncResponsiveState();
    }

    cacheElements() {
        this.sidebar = document.getElementById('chat-sidebar');
        this.newSessionBtn = document.getElementById('new-session-btn');
        this.sessionSearch = document.getElementById('session-search');
        this.sessionsList = document.getElementById('sessions-list');
        this.projectsList = document.getElementById('projects-list');
        this.createProjectBtn = document.getElementById('create-project-btn');
        this.sidebarToggle = document.getElementById('sidebar-toggle');
        this.sidebarToggleMobile = document.getElementById('sidebar-toggle-mobile');
        this.sidebarBackdrop = document.getElementById('sidebar-backdrop');
        this.userSettingsBtn = document.getElementById('user-settings-btn');
        this.mobileMediaQuery = window.matchMedia('(max-width: 900px)');
    }

    setupListeners() {
        // Nueva sesión
        this.newSessionBtn?.addEventListener('click', () => this.createNewSession());

        // Búsqueda de sesiones
        this.sessionSearch?.addEventListener('input', (e) => {
            this.filterSessions(e.target.value);
        });

        // Crear proyecto
        this.createProjectBtn?.addEventListener('click', () => this.showCreateProjectForm());

        // Navegación renderizada dinámicamente sin handlers inline
        this.projectsList?.addEventListener('click', (e) => {
            const header = e.target.closest('.project-folder-header');
            if (header?.dataset.projectId) {
                this.toggleProjectFolder(header.dataset.projectId);
            }
            const session = e.target.closest('.session-item');
            if (session?.dataset.sessionId) {
                this.selectSession(session.dataset.sessionId);
            }
        });

        this.sessionsList?.addEventListener('click', (e) => {
            const session = e.target.closest('.session-item');
            if (session?.dataset.sessionId) {
                this.selectSession(session.dataset.sessionId);
            }
        });

        const handleKeyboardActivate = (e) => {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            const interactive = e.target.closest('.session-item, .project-folder-header');
            if (!interactive) return;
            e.preventDefault();
            interactive.click();
        };
        this.projectsList?.addEventListener('keydown', handleKeyboardActivate);
        this.sessionsList?.addEventListener('keydown', handleKeyboardActivate);

        // Toggle sidebar desktop
        this.sidebarToggle?.addEventListener('click', (event) => {
            event.stopPropagation();
            this.toggleSidebar();
            setTimeout(() => this.closeStuckOverlays(), 0);
        });

        // Toggle sidebar móvil - abre O cierra
        this.sidebarToggleMobile?.addEventListener('click', (event) => {
            event.stopPropagation();
            this.toggleSidebarMobile();
            setTimeout(() => this.closeStuckOverlays(), 0);
        });

        // Cerrar sidebar móvil al hacer click en backdrop
        this.sidebarBackdrop?.addEventListener('click', () => this.closeSidebarMobile());

        // Cerrar sidebar con Escape
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.isMobileViewport() && this.sidebar?.classList.contains('open')) {
                this.closeSidebarMobile();
            }
        });

        // Evitar que el backdrop quede activo al cambiar a escritorio
        this.mobileMediaQuery?.addEventListener('change', () => this.syncResponsiveState());

        // Resize handler para limpiar estado responsive
        window.addEventListener('resize', () => this.syncResponsiveState(), { passive: true });

        // Abrir modal de settings
        this.userSettingsBtn?.addEventListener('click', () => {
            const modal = document.getElementById('settings-modal');
            if (modal) {
                modal.classList.add('visible');
                // Cerrar sidebar en móvil al abrir modal de settings
                this.closeSidebarMobile();
            }
        });
    }

    isMobileViewport() {
        return this.mobileMediaQuery?.matches ?? window.innerWidth <= 900;
    }

    syncResponsiveState() {
        if (!this.isMobileViewport()) {
            // Forzar cierre completo en desktop
            this.sidebar?.classList.remove('open');
            this.sidebarBackdrop?.classList.remove('visible');
        }
        // Reaplicar estado "collapsed" según el viewport actual, para que no
        // quede compitiendo con "open" al cambiar entre desktop y móvil
        this.applyCollapsedState();
    }

    toggleSidebar() {
        this.collapsed = !this.collapsed;
        localStorage.setItem('sidebar-collapsed', this.collapsed);
        this.applyCollapsedState();
        this.closeStuckOverlays();
    }

    closeStuckOverlays() {
        const settingsModal = document.getElementById('settings-modal');

        if (settingsModal) {
            settingsModal.classList.remove('visible');
        }

        if (!this.isMobileViewport()) {
            this.sidebarBackdrop?.classList.remove('visible');
            this.sidebar?.classList.remove('open');
        }
    }

    applyCollapsedState() {
        // "collapsed" es un estado exclusivo de escritorio: en móvil el sidebar
        // usa "open"/"closed" mediante un drawer, y ambas clases no deben coexistir
        if (this.collapsed && !this.isMobileViewport()) {
            this.sidebar?.classList.add('collapsed');
        } else {
            this.sidebar?.classList.remove('collapsed');
        }
    }

    openSidebarMobile() {
        if (!this.isMobileViewport()) return;
        this.sidebar?.classList.remove('collapsed');
        this.sidebar?.classList.add('open');
        this.sidebarBackdrop?.classList.add('visible');
    }

    closeSidebarMobile() {
        this.sidebar?.classList.remove('open');
        this.sidebarBackdrop?.classList.remove('visible');
    }

    toggleSidebarMobile() {
        if (!this.isMobileViewport()) return;
        const isOpen = this.sidebar?.classList.contains('open');
        if (isOpen) {
            this.closeSidebarMobile();
        } else {
            this.openSidebarMobile();
        }
    }

    async loadProjects() {
        // Intentar cargar desde backend, fallback a localStorage
        try {
            const response = await fetch(this.config.projectsEndpoint);
            const data = await response.json();

            if (data.success && data.projects) {
                this.projects = data.projects;
            } else {
                throw new Error('No projects data');
            }
        } catch (error) {
            // Fallback a localStorage
            const stored = localStorage.getItem('local_projects');
            this.projects = stored ? JSON.parse(stored) : [];
        }

        this.renderProjects();
    }

    renderProjects() {
        if (!this.projectsList) return;

        if (this.projects.length === 0) {
            this.projectsList.innerHTML = `
                <div class="empty-state-sidebar">
                    No hay proyectos aún. Crea uno nuevo.
                </div>
            `;
            return;
        }

        this.projectsList.innerHTML = this.projects.map(project => `
            <div class="project-folder" data-project-id="${project.id}">
                <div class="project-folder-header" data-project-id="${project.id}" role="button" tabindex="0">
                    <div class="project-folder-label">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <path d="M2 3C2 2.44772 2.44772 2 3 2H5.5L7.5 4H13C13.5523 4 14 4.44772 14 5V12C14 12.5523 13.5523 13 13 13H3C2.44772 13 2 12.5523 2 12V3Z" stroke="currentColor" stroke-width="1"/>
                        </svg>
                        <span>${this.escapeHtml(project.name)}</span>
                    </div>
                    <svg class="chevron" width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path d="M6 4L10 8L6 12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                    </svg>
                </div>
                <div class="project-folder-sessions" id="project-sessions-${project.id}">
                    ${this.renderProjectSessions(project)}
                </div>
            </div>
        `).join('');
    }

    renderProjectSessions(project) {
        const projectSessions = this.sessions.filter(s => s.project_id === project.id);

        if (projectSessions.length === 0) {
            return '<div class="empty-state-sidebar">Sin conversaciones</div>';
        }

        return projectSessions.map(session => `
            <div class="session-item" data-session-id="${session.id}" role="button" tabindex="0">
                <div class="session-title">${this.escapeHtml(session.title || 'Sin título')}</div>
                <div class="session-meta">
                    <span>${this.formatDate(session.updated_at)}</span>
                </div>
            </div>
        `).join('');
    }

    toggleProjectFolder(projectId) {
        const folder = document.querySelector(`[data-project-id="${projectId}"]`);
        if (folder) {
            folder.classList.toggle('expanded');
            // Cerrar sidebar en móvil al seleccionar proyecto
            this.closeSidebarMobile();
        }
    }

    async loadSessions() {
        try {
            const response = await fetch(this.config.endpoint);
            const data = await response.json();

            if (data.success && data.sessions) {
                this.sessions = data.sessions;
            } else {
                throw new Error('No sessions data');
            }
        } catch (error) {
            // Fallback a localStorage
            const stored = localStorage.getItem('local_sessions');
            this.sessions = stored ? JSON.parse(stored) : [];
        }

        this.renderSessions();
    }

    renderSessions() {
        if (!this.sessionsList) return;

        const sessionsWithoutProject = this.sessions.filter(s => !s.project_id);

        if (sessionsWithoutProject.length === 0) {
            this.sessionsList.innerHTML = `
                <div class="empty-state-sidebar">
                    No hay conversaciones recientes
                </div>
            `;
            return;
        }

        // Agrupar por fecha
        const groups = this.groupSessionsByDate(sessionsWithoutProject);

        this.sessionsList.innerHTML = Object.entries(groups).map(([label, sessions]) => `
            <div class="sessions-group">
                <div class="group-label">${label}</div>
                ${sessions.map(session => `
                    <div class="session-item" data-session-id="${session.id}" role="button" tabindex="0">
                        <div class="session-title">${this.escapeHtml(session.title || 'Sin título')}</div>
                        <div class="session-meta">
                            <span>${this.formatDate(session.updated_at)}</span>
                        </div>
                    </div>
                `).join('')}
            </div>
        `).join('');
    }

    groupSessionsByDate(sessions) {
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        const weekAgo = new Date(today);
        weekAgo.setDate(weekAgo.getDate() - 7);

        const groups = {
            'Hoy': [],
            'Ayer': [],
            'Últimos 7 días': [],
            'Anteriores': []
        };

        sessions.forEach(session => {
            const sessionDate = new Date(session.updated_at || session.created_at);

            if (sessionDate >= today) {
                groups['Hoy'].push(session);
            } else if (sessionDate >= yesterday) {
                groups['Ayer'].push(session);
            } else if (sessionDate >= weekAgo) {
                groups['Últimos 7 días'].push(session);
            } else {
                groups['Anteriores'].push(session);
            }
        });

        // Filtrar grupos vacíos
        return Object.fromEntries(
            Object.entries(groups).filter(([_, sessions]) => sessions.length > 0)
        );
    }

    filterSessions(query) {
        const items = this.sessionsList.querySelectorAll('.session-item');
        query = query.toLowerCase();

        items.forEach(item => {
            const title = item.querySelector('.session-title').textContent.toLowerCase();
            item.style.display = title.includes(query) ? '' : 'none';
        });
    }

    selectSession(sessionId) {
        localStorage.setItem('currentSessionId', sessionId);

        // Marcar como activo
        this.sessionsList.querySelectorAll('.session-item').forEach(item => {
            item.classList.toggle('active', item.dataset.sessionId === sessionId);
        });

        // Cerrar sidebar en móvil
        this.closeSidebarMobile();

        // Disparar evento para que app.js cargue la sesión
        window.dispatchEvent(new CustomEvent('session-selected', { detail: { sessionId } }));
    }

    async createNewSession() {
        // Guard anti doble-click
        if (this.isCreatingSession) return;
        this.isCreatingSession = true;

        // Cerrar sidebar en móvil al crear nueva sesión
        this.closeSidebarMobile();

        try {
            const response = await fetch(this.config.endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'create',
                    title: 'Nueva conversación',
                    user_id: 1
                })
            });

            const data = await response.json();

            if (data.success && data.session) {
                localStorage.setItem('currentSessionId', data.session.id);

                // Actualizar UI
                document.getElementById('chat-title').textContent = 'Nueva conversación';

                // Limpiar mensajes
                const messagesContainer = document.getElementById('messages-container');
                const hero = document.getElementById('chat-hero');
                messagesContainer.innerHTML = '';
                messagesContainer.appendChild(hero);
                hero.style.display = 'flex';

                // Recargar lista de sesiones DESDE backend (única fuente de verdad)
                await this.loadSessions();

                // Disparar evento
                window.dispatchEvent(new CustomEvent('session-selected', {
                    detail: { sessionId: data.session.id }
                }));
            }
        } catch (error) {
            console.error('Error creating session:', error);
            // Fallback local
            const newSession = {
                id: 'local_' + Date.now(),
                title: 'Nueva conversación',
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            };

            const sessions = JSON.parse(localStorage.getItem('local_sessions') || '[]');
            sessions.unshift(newSession);
            localStorage.setItem('local_sessions', JSON.stringify(sessions));

            localStorage.setItem('currentSessionId', newSession.id);
            await this.loadSessions();
        } finally {
            this.isCreatingSession = false;
        }
    }

    showCreateProjectForm() {
        if (window.projectsManager?.openModal) {
            window.projectsManager.openModal();
            // Cerrar sidebar en móvil al abrir modal de proyecto
            this.closeSidebarMobile();
        }
    }

    async createProject(name, description = '') {
        try {
            const response = await fetch(this.config.projectsEndpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'create',
                    name,
                    description,
                    user_id: 1
                })
            });

            const data = await response.json();

            if (data.success && data.project) {
                this.projects.push(data.project);
                localStorage.setItem('local_projects', JSON.stringify(this.projects));
                this.renderProjects();
            }
        } catch (error) {
            console.error('Error creating project:', error);
            // Fallback local
            const newProject = {
                id: 'local_' + Date.now(),
                name,
                description,
                created_at: new Date().toISOString()
            };

            this.projects.push(newProject);
            localStorage.setItem('local_projects', JSON.stringify(this.projects));
            this.renderProjects();
        }
    }

    formatDate(dateString) {
        if (!dateString) return '';

        const date = new Date(dateString);
        const now = new Date();
        const diff = now - date;
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));

        if (days === 0) {
            return date.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
        } else if (days === 1) {
            return 'Ayer';
        } else if (days < 7) {
            return date.toLocaleDateString('es-ES', { weekday: 'short' });
        } else {
            return date.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
        }
    }

    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}
