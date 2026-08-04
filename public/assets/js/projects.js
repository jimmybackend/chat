/**
 * Módulo de Proyectos
 * Maneja creación y gestión de proyectos con modal
 */

export class ProjectsManager {
    constructor() {
        this.projects = [];
        this.modal = null;
        this.init();
    }
    
    init() {
        this.cacheElements();
        this.loadProjects();
        this.setupListeners();
    }
    
    cacheElements() {
        this.createProjectBtn = document.getElementById('create-project-btn');
        this.projectsList = document.getElementById('projects-list');
        this.modal = document.getElementById('project-modal');
    }
    
    setupListeners() {
        // Click en "Nuevo proyecto"
        this.createProjectBtn?.addEventListener('click', () => this.openModal());
        
        // Cerrar modal con ESC
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.modal?.classList.contains('visible')) {
                this.closeModal();
            }
        });
    }
    
    openModal() {
        if (!this.modal) {
            this.createModal();
        }
        this.modal.classList.add('visible');
        
        // Focus en el primer input
        setTimeout(() => {
            const nameInput = document.getElementById('project-name-input');
            nameInput?.focus();
        }, 100);
    }
    
    closeModal() {
        this.modal?.classList.remove('visible');
        this.clearForm();
    }
    
    createModal() {
        const modalHTML = `
            <div id="project-modal" class="settings-modal">
                <div class="modal-backdrop"></div>
                <div class="modal-content">
                    <div class="modal-header">
                        <h3 class="modal-title">Nuevo proyecto</h3>
                        <button class="modal-close" aria-label="Cerrar modal">
                            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                                <path d="M5 5L15 15M15 5L5 15" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                            </svg>
                        </button>
                    </div>
                    <div class="modal-body">
                        <div class="form-group">
                            <label for="project-name-input" class="form-label">Nombre del proyecto *</label>
                            <input type="text" id="project-name-input" class="form-input" placeholder="Ej. Mi Aplicación Web">
                        </div>
                        
                        <div class="form-group">
                            <label for="project-description-input" class="form-label">Descripción</label>
                            <textarea id="project-description-input" class="form-textarea" rows="2" placeholder="Breve descripción del proyecto..."></textarea>
                        </div>
                        
                        <div class="form-group">
                            <label class="form-label">Fuentes del proyecto</label>
                            <div class="file-upload-area" id="project-file-upload">
                                <input type="file" id="project-file-input" hidden multiple accept=".zip,.php,.js,.py,.html,.css,.json,.md,.txt">
                                <button type="button" class="btn-upload" id="project-upload-btn">
                                    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                                        <path d="M9 3.75V12M9 3.75L6.5 6.25M9 3.75L11.5 6.25" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                                        <path d="M3.75 12.75H14.25" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                                    </svg>
                                    Subir archivos
                                </button>
                                <span class="upload-hint">o arrastra archivos aquí</span>
                            </div>
                            <div id="project-files-preview" class="files-preview"></div>
                        </div>
                        
                        <div class="form-group">
                            <label for="project-instructions-input" class="form-label">Instrucciones del proyecto</label>
                            <textarea id="project-instructions-input" class="form-textarea" rows="4" placeholder="Ej. Este proyecto usa PHP 8 con PDO. Responde con ejemplos de código..."></textarea>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button class="btn-ghost" id="project-cancel-btn">Cancelar</button>
                        <button class="btn-accent" id="project-create-btn">Crear proyecto</button>
                    </div>
                </div>
            </div>
        `;
        
        document.body.insertAdjacentHTML('beforeend', modalHTML);
        this.modal = document.getElementById('project-modal');
        
        // Setup listeners del modal
        this.setupModalListeners();
    }
    
    setupModalListeners() {
        const backdrop = this.modal?.querySelector('.modal-backdrop');
        const closeBtn = this.modal?.querySelector('.modal-close');
        const cancelBtn = document.getElementById('project-cancel-btn');
        const createBtn = document.getElementById('project-create-btn');
        const uploadBtn = document.getElementById('project-upload-btn');
        const fileInput = document.getElementById('project-file-input');
        const uploadArea = document.getElementById('project-file-upload');
        
        backdrop?.addEventListener('click', () => this.closeModal());
        closeBtn?.addEventListener('click', () => this.closeModal());
        cancelBtn?.addEventListener('click', () => this.closeModal());
        createBtn?.addEventListener('click', () => this.createProject());
        
        // File picker
        uploadBtn?.addEventListener('click', () => fileInput?.click());
        
        fileInput?.addEventListener('change', (e) => {
            const files = Array.from(e.target.files || []);
            files.forEach(file => this.addFileToPreview(file));
            fileInput.value = '';
        });
        
        // Drag & drop
        uploadArea?.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadArea.classList.add('dragover');
        });
        
        uploadArea?.addEventListener('dragleave', () => {
            uploadArea.classList.remove('dragover');
        });
        
        uploadArea?.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('dragover');
            const files = Array.from(e.dataTransfer?.files || []);
            files.forEach(file => this.addFileToPreview(file));
        });
    }
    
    addFileToPreview(file) {
        const preview = document.getElementById('project-files-preview');
        if (!preview) return;
        
        const sizeStr = this.formatSize(file.size);
        const chip = document.createElement('div');
        chip.className = 'file-chip';
        chip.innerHTML = `
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M3 3H13V13H3V3Z" stroke="currentColor" stroke-width="1.5"/>
                <path d="M6 6H10M6 9H10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
            </svg>
            <span>${this.escapeHtml(file.name)}</span>
            <span class="file-size">${sizeStr}</span>
            <button type="button" class="file-remove" data-file="${this.escapeHtml(file.name)}">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                    <path d="M2 2L12 12M12 2L2 12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                </svg>
            </button>
        `;
        
        chip.querySelector('.file-remove')?.addEventListener('click', () => {
            chip.remove();
        });
        
        preview.appendChild(chip);
    }
    
    getSelectedFiles() {
        const chips = document.querySelectorAll('#project-files-preview .file-chip');
        const files = [];
        chips.forEach(chip => {
            const name = chip.querySelector('span')?.textContent;
            const sizeEl = chip.querySelector('.file-size');
            const sizeStr = sizeEl?.textContent || '0 B';
            files.push({ name, size: sizeStr });
        });
        return files;
    }
    
    async createProject() {
        const nameInput = document.getElementById('project-name-input');
        const descriptionInput = document.getElementById('project-description-input');
        const instructionsInput = document.getElementById('project-instructions-input');
        
        const name = nameInput?.value.trim();
        if (!name) {
            alert('El nombre del proyecto es obligatorio');
            nameInput?.focus();
            return;
        }
        
        const description = descriptionInput?.value.trim() || '';
        const instructions = instructionsInput?.value.trim() || '';
        const sources = this.getSelectedFiles();
        
        const project = {
            id: 'local_proj_' + Date.now(),
            name,
            slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
            description,
            instructions,
            sources,
            created_at: new Date().toISOString()
        };
        
        // Intentar guardar en backend
        try {
            const response = await fetch('backend/api/projects.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'create',
                    ...project
                })
            });
            
            if (response.ok) {
                const data = await response.json();
                if (data.project) {
                    project.id = data.project.id;
                }
            }
        } catch (e) {
            // Backend no disponible, usar localStorage
        }
        
        // Guardar en localStorage
        const projects = JSON.parse(localStorage.getItem('local_projects') || '[]');
        projects.push(project);
        localStorage.setItem('local_projects', JSON.stringify(projects));
        
        // Recargar lista de proyectos
        if (window.sidebarManager) {
            window.sidebarManager.projects = projects;
            window.sidebarManager.renderProjects();
        }
        
        this.showToast('Proyecto creado');
        this.closeModal();
    }
    
    clearForm() {
        const nameInput = document.getElementById('project-name-input');
        const descriptionInput = document.getElementById('project-description-input');
        const instructionsInput = document.getElementById('project-instructions-input');
        const preview = document.getElementById('project-files-preview');
        
        if (nameInput) nameInput.value = '';
        if (descriptionInput) descriptionInput.value = '';
        if (instructionsInput) instructionsInput.value = '';
        if (preview) preview.innerHTML = '';
    }
    
    loadProjects() {
        // Intentar cargar desde backend
        fetch('backend/api/projects.php')
            .then(res => res.json())
            .then(data => {
                if (data.success && data.projects) {
                    this.projects = data.projects;
                    this.renderProjects();
                    return;
                }
                throw new Error('No projects');
            })
            .catch(() => {
                // Fallback a localStorage
                const stored = localStorage.getItem('local_projects');
                this.projects = stored ? JSON.parse(stored) : [];
                this.renderProjects();
            });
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
                <div class="project-folder-header" onclick="window.sidebarManager?.toggleProjectFolder('${project.id}')">
                    <div style="display:flex;align-items:center;gap:8px;">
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
                    <div style="font-size:12px;color:var(--text-tertiary);padding:8px 12px;">Sin conversaciones</div>
                </div>
            </div>
        `).join('');
    }
    
    formatSize(bytes) {
        if (typeof bytes === 'string') return bytes;
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    }
    
    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    showToast(message, duration = 2000) {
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
}

// Hacer disponible globalmente
window.projectsManager = null;

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    window.projectsManager = new ProjectsManager();
});
