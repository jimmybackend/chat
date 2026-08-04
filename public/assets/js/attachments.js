/**
 * Módulo de Adjuntos Inteligentes
 * Maneja pegado de texto largo, imágenes, drag & drop y file picker
 */

export class AttachmentsManager {
    constructor() {
        this.attachments = new Map(); // id -> { type, name, size, content/dataUrl }
        this.previewContainer = null;
        this.input = null;
        this.attachBtn = null;
        this.fileInput = null;
        this.inputCard = null;
        this.dragOverlay = null;
        this.pastePreviewModal = null;
        
        this.init();
    }
    
    init() {
        this.cacheElements();
        this.setupPasteListener();
        this.setupFilePicker();
        this.setupDragAndDrop();
        this.setupPastePreviewModal();
    }
    
    cacheElements() {
        this.previewContainer = document.getElementById('attachments-preview');
        this.input = document.getElementById('message-input');
        this.attachBtn = document.getElementById('attach-button');
        this.fileInput = document.getElementById('file-input');
        this.inputCard = this.input?.closest('.input-card');
        this.dragOverlay = this.inputCard?.querySelector('.drag-overlay');
        this.pastePreviewModal = document.getElementById('paste-preview-modal');
    }
    
    setupPasteListener() {
        if (!this.input) return;
        
        this.input.addEventListener('paste', (e) => {
            const items = e.clipboardData?.items;
            if (!items) return;
            
            let handled = false;
            
            for (let i = 0; i < items.length; i++) {
                const item = items[i];
                
                // Imagen pegada
                if (item.type.startsWith('image/')) {
                    e.preventDefault();
                    const file = item.getAsFile();
                    if (file) {
                        this.handleImageFile(file);
                        handled = true;
                    }
                    break;
                }
                
                // Texto pegado
                if (item.type === 'text/plain') {
                    item.getAsString((text) => {
                        if (text.length > 1000) {
                            e.preventDefault();
                            this.createTextChip(text);
                            handled = true;
                        }
                    });
                }
            }
            
            if (handled) {
                this.updatePreviewContainer();
            }
        });
    }
    
    setupFilePicker() {
        if (!this.attachBtn || !this.fileInput) return;
        
        this.attachBtn.addEventListener('click', () => {
            this.fileInput.click();
        });
        
        this.fileInput.addEventListener('change', (e) => {
            const files = Array.from(e.target.files || []);
            files.forEach(file => this.handleFile(file));
            this.updatePreviewContainer();
            // Reset para permitir seleccionar el mismo archivo nuevamente
            this.fileInput.value = '';
        });
    }
    
    setupDragAndDrop() {
        if (!this.inputCard) return;
        
        ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
            this.inputCard.addEventListener(eventName, (e) => {
                e.preventDefault();
                e.stopPropagation();
            }, true);
        });
        
        this.inputCard.addEventListener('dragenter', () => {
            this.dragOverlay?.classList.add('active');
        }, true);
        
        this.inputCard.addEventListener('dragleave', (e) => {
            // Solo quitar overlay si salimos completamente del card
            if (e.target === this.inputCard || !this.inputCard.contains(e.relatedTarget)) {
                this.dragOverlay?.classList.remove('active');
            }
        }, true);
        
        this.inputCard.addEventListener('drop', (e) => {
            this.dragOverlay?.classList.remove('active');
            
            const files = Array.from(e.dataTransfer?.files || []);
            files.forEach(file => this.handleFile(file));
            this.updatePreviewContainer();
        }, true);
    }
    
    setupPastePreviewModal() {
        if (!this.pastePreviewModal) return;
        
        const closeBtn = this.pastePreviewModal.querySelector('.modal-close');
        const backdrop = this.pastePreviewModal.querySelector('.modal-backdrop');
        const previewContent = document.getElementById('paste-preview-content');
        
        closeBtn?.addEventListener('click', () => {
            this.pastePreviewModal.classList.remove('visible');
        });
        
        backdrop?.addEventListener('click', () => {
            this.pastePreviewModal.classList.remove('visible');
        });
        
        // Cerrar con ESC
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.pastePreviewModal.classList.contains('visible')) {
                this.pastePreviewModal.classList.remove('visible');
            }
        });
    }
    
    handleFile(file) {
        if (file.type.startsWith('image/')) {
            this.handleImageFile(file);
        } else {
            this.handleOtherFile(file);
        }
    }
    
    handleImageFile(file) {
        const id = 'img_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        // Usar URL.createObjectURL para miniaturas rápidas (sin FileReader)
        const objectUrl = URL.createObjectURL(file);
        
        this.attachments.set(id, {
            type: 'image',
            name: file.name,
            size: file.size,
            dataUrl: objectUrl,
            objectUrl: objectUrl
        });
    }
    
    handleOtherFile(file) {
        const id = 'file_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        
        // Para archivos no imagen, guardamos metadata y leemos contenido si es texto
        const attachment = {
            type: 'file',
            name: file.name,
            size: file.size
        };
        
        // Si es un archivo de texto, leer contenido
        if (file.type.startsWith('text/') || 
            file.name.endsWith('.txt') || 
            file.name.endsWith('.md') ||
            file.name.endsWith('.json') ||
            file.name.endsWith('.js') ||
            file.name.endsWith('.py') ||
            file.name.endsWith('.php') ||
            file.name.endsWith('.html') ||
            file.name.endsWith('.css')) {
            
            const reader = new FileReader();
            reader.onload = (e) => {
                attachment.content = e.target.result;
                this.attachments.set(id, attachment);
            };
            reader.readAsText(file);
        } else {
            // Archivos binarios (PDF, etc.) - solo metadata por ahora
            this.attachments.set(id, attachment);
        }
    }
    
    createTextChip(text) {
        const id = 'text_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        const wordCount = text.trim().split(/\s+/).length;
        
        this.attachments.set(id, {
            type: 'pasted_text',
            name: `Texto pegado`,
            size: text.length,
            content: text,
            wordCount
        });
    }
    
    updatePreviewContainer() {
        if (!this.previewContainer) return;
        
        if (this.attachments.size === 0) {
            this.previewContainer.innerHTML = '';
            return;
        }
        
        this.previewContainer.innerHTML = Array.from(this.attachments.entries()).map(([id, attachment]) => {
            return this.renderChip(id, attachment);
        }).join('');
        
        // Setup listeners para los chips
        this.setupChipListeners();
    }
    
    renderChip(id, attachment) {
        const sizeStr = this.formatSize(attachment.size);
        
        if (attachment.type === 'image') {
            return `
                <div class="attachment-chip" data-attachment-id="${id}">
                    <img src="${attachment.dataUrl}" alt="${attachment.name}" class="attachment-chip-thumbnail">
                    <div class="attachment-chip-info">
                        <div class="attachment-chip-name">${this.escapeHtml(attachment.name)}</div>
                        <div class="attachment-chip-size">${sizeStr}</div>
                    </div>
                    <button class="attachment-chip-remove" data-attachment-id="${id}" aria-label="Eliminar">
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                            <path d="M2 2L12 12M12 2L2 12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                        </svg>
                    </button>
                </div>
            `;
        } else if (attachment.type === 'pasted_text') {
            return `
                <div class="attachment-chip" data-attachment-id="${id}">
                    <div class="attachment-chip-icon">
                        <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                            <path d="M3 3H15V15H3V3Z" stroke="currentColor" stroke-width="1.5"/>
                            <path d="M6 6H12M6 9H12M6 12H9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                        </svg>
                    </div>
                    <div class="attachment-chip-info">
                        <div class="attachment-chip-name">${attachment.name} · ${attachment.wordCount} palabras</div>
                        <div class="attachment-chip-size">${sizeStr} caracteres</div>
                    </div>
                    <button class="attachment-chip-remove" data-attachment-id="${id}" aria-label="Eliminar">
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                            <path d="M2 2L12 12M12 2L2 12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                        </svg>
                    </button>
                </div>
            `;
        } else {
            // Archivo genérico
            const icon = this.getFileIcon(attachment.name);
            return `
                <div class="attachment-chip" data-attachment-id="${id}">
                    <div class="attachment-chip-icon">
                        ${icon}
                    </div>
                    <div class="attachment-chip-info">
                        <div class="attachment-chip-name">${this.escapeHtml(attachment.name)}</div>
                        <div class="attachment-chip-size">${sizeStr}</div>
                    </div>
                    <button class="attachment-chip-remove" data-attachment-id="${id}" aria-label="Eliminar">
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                            <path d="M2 2L12 12M12 2L2 12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                        </svg>
                    </button>
                </div>
            `;
        }
    }
    
    getFileIcon(filename) {
        const ext = filename.split('.').pop()?.toLowerCase();
        
        const icons = {
            pdf: '<svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M4.5 2.25H13.5C14.1213 2.25 14.625 2.75368 14.625 3.375V14.625C14.625 15.2463 14.1213 15.75 13.5 15.75H4.5C3.87868 15.75 3.375 15.2463 3.375 14.625V3.375C3.375 2.75368 3.87868 2.25 4.5 2.25Z" stroke="currentColor" stroke-width="1.5"/><path d="M6.75 6.75H11.25M6.75 9H11.25M6.75 11.25H9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
            json: '<svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M6.75 4.5L3.375 7.875L6.75 11.25M11.25 4.5L14.625 7.875L11.25 11.25" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
            js: '<svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M4.5 2.25H13.5C14.1213 2.25 14.625 2.75368 14.625 3.375V14.625C14.625 15.2463 14.1213 15.75 13.5 15.75H4.5C3.87868 15.75 3.375 15.2463 3.375 14.625V3.375C3.375 2.75368 3.87868 2.25 4.5 2.25Z" stroke="currentColor" stroke-width="1.5"/><text x="9" y="12" text-anchor="middle" fill="currentColor" font-size="6" font-family="monospace">JS</text></svg>',
            py: '<svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M4.5 2.25H13.5C14.1213 2.25 14.625 2.75368 14.625 3.375V14.625C14.625 15.2463 14.1213 15.75 13.5 15.75H4.5C3.87868 15.75 3.375 15.2463 3.375 14.625V3.375C3.375 2.75368 3.87868 2.25 4.5 2.25Z" stroke="currentColor" stroke-width="1.5"/><text x="9" y="12" text-anchor="middle" fill="currentColor" font-size="6" font-family="monospace">PY</text></svg>',
            php: '<svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M4.5 2.25H13.5C14.1213 2.25 14.625 2.75368 14.625 3.375V14.625C14.625 15.2463 14.1213 15.75 13.5 15.75H4.5C3.87868 15.75 3.375 15.2463 3.375 14.625V3.375C3.375 2.75368 3.87868 2.25 4.5 2.25Z" stroke="currentColor" stroke-width="1.5"/><text x="9" y="12" text-anchor="middle" fill="currentColor" font-size="6" font-family="monospace">PHP</text></svg>',
            html: '<svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M4.5 2.25H13.5C14.1213 2.25 14.625 2.75368 14.625 3.375V14.625C14.625 15.2463 14.1213 15.75 13.5 15.75H4.5C3.87868 15.75 3.375 15.2463 3.375 14.625V3.375C3.375 2.75368 3.87868 2.25 4.5 2.25Z" stroke="currentColor" stroke-width="1.5"/><text x="9" y="12" text-anchor="middle" fill="currentColor" font-size="6" font-family="monospace">&lt;/&gt;</text></svg>'
        };
        
        return icons[ext] || icons.pdf;
    }
    
    setupChipListeners() {
        // Eliminar adjunto
        document.querySelectorAll('.attachment-chip-remove').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const id = btn.dataset.attachmentId;
                this.removeAttachment(id);
            });
        });
        
        // Abrir vista previa al hacer click en el chip (no en el botón eliminar)
        document.querySelectorAll('.attachment-chip').forEach(chip => {
            chip.addEventListener('click', (e) => {
                if (e.target.closest('.attachment-chip-remove')) return;
                
                const id = chip.dataset.attachmentId;
                const attachment = this.attachments.get(id);
                
                if (attachment?.type === 'pasted_text') {
                    this.showPastePreview(attachment.content);
                } else if (attachment?.type === 'image') {
                    // Podría abrir un modal con la imagen en grande
                    console.log('Imagen:', attachment.name);
                }
            });
        });
    }
    
    removeAttachment(id) {
        this.attachments.delete(id);
        this.updatePreviewContainer();
    }
    
    showPastePreview(content) {
        const previewContent = document.getElementById('paste-preview-content');
        if (previewContent) {
            previewContent.textContent = content;
        }
        this.pastePreviewModal?.classList.add('visible');
    }
    
    formatSize(bytes) {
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
    
    getAttachmentsArray() {
        return Array.from(this.attachments.values());
    }
    
    clearAttachments() {
        this.attachments.clear();
        this.updatePreviewContainer();
    }
}

// Hacer disponible globalmente
window.attachmentsManager = null;

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    window.attachmentsManager = new AttachmentsManager();
});
