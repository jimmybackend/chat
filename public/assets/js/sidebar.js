/**
 * Módulo del sidebar
 * Maneja navegación, sesiones y proyectos
 */

export class SidebarManager {
    constructor(config = {}) {
        this.config = {
            endpoint: config.endpoint || 'backend/api/sessions.php',
            projectsEndpoint: config.projectsEndpoint || 'backend/api/projects.php',
            ...config
        };
        
        this.CURRENT_USER = {
            name: 'Jimmy Backend',
            role: 'Administración'
        };
        
        this.projects = [];
        this.sessions = [];
        
        this.init();
    }
    
    init() {
        this.setupEventListeners();
        this.loadSidebarState();
        this.loadProjects();
        this.loadSessions();
    }
    
    setupEventListeners() {
        // Botón nueva sesión
        const newSessionBtn = document.getElementById('new-session-btn');
        newSessionBtn?.addEventListener('click', () => this.createNewSession());
        
        // Botón crear proyecto
        const createProjectBtn = document.getElementById('create-project-btn');
        createProjectBtn?.addEventListener('click', () => this.showCreateProjectForm());
        
        // Búsqueda de sesiones
        const searchInput = document.getElementById('session-search');
        searchInput?.addEventListener('input', (e) => this.filterSessions(e.target.value));
    }
    
    loadSidebarState() {
        const sidebar = document.getElementById('chat-sidebar');
        const isCollapsed = localStorage.getItem('sidebar-collapsed') === 'true';
        
        if (isCollapsed && window.innerWidth > 768) {
            sidebar?.classList.add('collapsed');
        }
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
            
            if (data.success && Array.isArray(data.sessions)) {
                this.sessions = data.sessions;
                this.renderSessions();
            }
        } catch (error) {
            console.error('Error loading sessions:', error);
            // Fallback: mostrar empty state
            this.renderEmptySessions();
        }
    }
    
    /**
     * Renderiza las sesiones agrupadas por fecha
     */
    renderSessions() {
        const container = document.getElementById('sessions-list');
        if (!container) return;
        
        if (this.sessions.length === 0) {
            this.renderEmptySessions();
            return;
        }
        
        // Agrupar por fecha
        const groups = this.groupSessionsByDate(this.sessions);
        
        container.innerHTML = Object.entries(groups).map(([label, sessions]) => `
            <div class="sessions-group">
                <div class="group-label">${label}</div>
                ${sessions.map(session => this.createSessionItem(session)).join('')}
            </div>
        `).join('');
        
        // Agregar listeners a las sesiones
        container.querySelectorAll('.session-item').forEach(item => {
            item.addEventListener('click', () => {
                const sessionId = item.dataset.sessionId;
                this.selectSession(sessionId);
            });
        });
    }
    
    /**
     * Agrupa sesiones por fecha
     */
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
            const sessionDate = new Date(session.created_at || session.date);
            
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
    
    /**
     * Crea HTML para un item de sesión
     */
    createSessionItem(session) {
        const date = session.created_at || session.date || '';
        const time = this.formatTime(date);
        const isActive = session.id === localStorage.getItem('currentSessionId');
        
        return `
            <div class="session-item ${isActive ? 'active' : ''}" data-session-id="${session.id}">
                <div class="session-title">${this.escapeHtml(session.title || 'Sin título')}</div>
                <div class="session-meta">
                    <span>${time}</span>
                </div>
            </div>
        `;
    }
    
    /**
     * Renderiza estado vacío de sesiones
     */
    renderEmptySessions() {
        const container = document.getElementById('sessions-list');
        if (!container) return;
        
        container.innerHTML = `
            <div class="empty-state-sidebar">
                <p>No hay conversaciones aún</p>
            </div>
        `;
    }
    
    /**
     * Selecciona una sesión
     */
    selectSession(sessionId) {
        localStorage.setItem('currentSessionId', sessionId);
        
        // Actualizar UI
        document.querySelectorAll('.session-item').forEach(item => {
            item.classList.toggle('active', item.dataset.sessionId === sessionId);
        });
        
        // Disparar evento
        window.dispatchEvent(new CustomEvent('session-selected', {
            detail: { sessionId }
        }));
        
        // En móvil, cerrar sidebar
        if (window.innerWidth <= 768) {
            const sidebar = document.getElementById('chat-sidebar');
            const backdrop = document.getElementById('sidebar-backdrop');
            sidebar?.classList.remove('open');
            backdrop?.classList.remove('visible');
        }
    }
    
    /**
     * Crea nueva sesión
     */
    async createNewSession() {
        try {
            const response = await fetch(this.config.endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'create' })
            });
            
            const data = await response.json();
            
            if (data.success) {
                this.selectSession(data.sessionId);
                this.loadSessions();
            }
        } catch (error) {
            console.error('Error creating session:', error);
            // Fallback local
            const tempId = 'temp_' + Date.now();
            localStorage.setItem('currentSessionId', tempId);
            window.dispatchEvent(new CustomEvent('session-selected', {
                detail: { sessionId: tempId }
            }));
        }
    }
    
    /**
     * Filtra sesiones por búsqueda
     */
    filterSessions(query) {
        const items = document.querySelectorAll('.session-item');
        const lowerQuery = query.toLowerCase();
        
        items.forEach(item => {
            const title = item.querySelector('.session-title')?.textContent || '';
            item.style.display = title.toLowerCase().includes(lowerQuery) ? '' : 'none';
        });
    }
    
    /**
     * Carga proyectos desde el backend
     */
    async loadProjects() {
        try {
            const response = await fetch(this.config.projectsEndpoint);
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            
            const data = await response.json();
            
            if (data.success && Array.isArray(data.projects)) {
                this.projects = data.projects;
                this.renderProjects();
            }
        } catch (error) {
            console.error('Error loading projects:', error);
            // Intentar cargar de localStorage
            this.loadProjectsFromStorage();
        }
    }
    
    /**
     * Carga proyectos de localStorage (fallback)
     */
    loadProjectsFromStorage() {
        try {
            const stored = localStorage.getItem('local_projects');
            if (stored) {
                this.projects = JSON.parse(stored);
                this.renderProjects();
            }
        } catch (e) {
            console.error('Error loading projects from storage:', e);
        }
    }
    
    /**
     * Renderiza la lista de proyectos
     */
    renderProjects() {
        const container = document.getElementById('projects-list');
        if (!container) return;
        
        if (this.projects.length === 0) {
            container.innerHTML = '<div class="empty-state-sidebar"><p>Sin proyectos</p></div>';
            return;
        }
        
        container.innerHTML = this.projects.map(project => `
            <div class="project-folder" data-project-id="${project.id}">
                <div class="project-folder-header">
                    <div style="display:flex;align-items:center;gap:8px;">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <path d="M2.5 3.5L4.5 3.5L6.5 6.5L13.5 6.5L13.5 12.5L2.5 12.5L2.5 3.5Z" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/>
                        </svg>
                        <span>${this.escapeHtml(project.name)}</span>
                    </div>
                    <svg class="chevron" width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path d="M6 4L10 8L6 12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                    </svg>
                </div>
                <div class="project-folder-sessions">
                    ${project.sessions?.map(s => `<div class="session-item" data-session-id="${s.id}"><div class="session-title">${this.escapeHtml(s.title)}</div></div>`).join('') || ''}
                </div>
            </div>
        `).join('');
        
        // Agregar listeners para colapsar/expandir
        container.querySelectorAll('.project-folder-header').forEach(header => {
            header.addEventListener('click', () => {
                const folder = header.closest('.project-folder');
                folder?.classList.toggle('expanded');
            });
        });
    }
    
    /**
     * Muestra formulario para crear proyecto
     */
    showCreateProjectForm() {
        const container = document.getElementById('projects-list');
        if (!container) return;
        
        const formHtml = `
            <div class="create-project-form" style="padding:8px;">
                <input type="text" id="new-project-name" placeholder="Nombre del proyecto" 
                       style="width:100%;padding:8px;margin-bottom:8px;border:1px solid var(--border-subtle);border-radius:6px;background:var(--bg-base);color:var(--text-primary);font-size:13px;">
                <textarea id="new-project-desc" placeholder="Descripción (opcional)" 
                          style="width:100%;padding:8px;margin-bottom:8px;border:1px solid var(--border-subtle);border-radius:6px;background:var(--bg-base);color:var(--text-primary);font-size:13px;resize:vertical;"></textarea>
                <div style="display:flex;gap:8px;justify-content:flex-end;">
                    <button id="cancel-project" style="padding:6px 12px;background:transparent;border:1px solid var(--border-subtle);border-radius:6px;color:var(--text-secondary);font-size:12px;cursor:pointer;">Cancelar</button>
                    <button id="save-project" style="padding:6px 12px;background:var(--accent);border:none;border-radius:6px;color:white;font-size:12px;cursor:pointer;">Crear</button>
                </div>
            </div>
        `;
        
        container.insertAdjacentHTML('afterbegin', formHtml);
        
        document.getElementById('cancel-project')?.addEventListener('click', () => {
            container.querySelector('.create-project-form')?.remove();
        });
        
        document.getElementById('save-project')?.addEventListener('click', () => {
            this.createProject();
        });
    }
    
    /**
     * Crea un nuevo proyecto
     */
    async createProject() {
        const nameInput = document.getElementById('new-project-name');
        const descInput = document.getElementById('new-project-desc');
        
        const name = nameInput?.value.trim();
        const description = descInput?.value.trim();
        
        if (!name) {
            alert('El nombre es requerido');
            return;
        }
        
        try {
            const response = await fetch(this.config.projectsEndpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'create',
                    name,
                    description
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                this.projects.unshift({
                    id: data.projectId,
                    name,
                    description,
                    sessions: []
                });
                this.renderProjects();
            }
        } catch (error) {
            console.error('Error creating project:', error);
            // Fallback a localStorage
            const newProject = {
                id: 'proj_' + Date.now(),
                name,
                description,
                sessions: []
            };
            this.projects.unshift(newProject);
            localStorage.setItem('local_projects', JSON.stringify(this.projects));
            this.renderProjects();
        }
        
        // Limpiar formulario
        document.querySelector('.create-project-form')?.remove();
    }
    
    /**
     * Formatea hora para display
     */
    formatTime(dateString) {
        if (!dateString) return '';
        const date = new Date(dateString);
        return date.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
    }
    
    /**
     * Escapa HTML para prevenir XSS
     */
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Exportar instancia singleton
export const sidebarManager = new SidebarManager();
