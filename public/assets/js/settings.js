/**
 * Módulo de Preferencias de Usuario
 * Maneja tema, instrucciones personalizadas y modelo por defecto
 */

export class SettingsManager {
    constructor() {
        this.defaultPreferences = {
            instructions: '',
            theme: 'dark',
            model: 'anthropic.claude-3-sonnet-20240229-v1:0'
        };
        
        this.modal = null;
        this.instructionsInput = null;
        this.themeSelect = null;
        this.modelSelect = null;
        this.saveBtn = null;
        this.cancelBtn = null;
        this.closeBtns = null;
        this.backdrop = null;
        
        this.init();
    }
    
    init() {
        this.cacheElements();
        this.loadPreferences();
        this.setupListeners();
        this.applyTheme();
        this.setupSystemThemeListener();
    }
    
    cacheElements() {
        this.modal = document.getElementById('settings-modal');
        this.instructionsInput = document.getElementById('pref-instructions');
        this.themeSelect = document.getElementById('pref-theme');
        this.modelSelect = document.getElementById('pref-model');
        this.saveBtn = document.getElementById('save-settings');
        this.cancelBtn = document.getElementById('cancel-settings');
        this.closeBtns = this.modal?.querySelectorAll('.modal-close');
        this.backdrop = this.modal?.querySelector('.modal-backdrop');
    }
    
    setupListeners() {
        // Abrir modal desde sidebar
        const userSettingsBtn = document.getElementById('user-settings-btn');
        userSettingsBtn?.addEventListener('click', () => this.openModal());
        
        // Guardar
        this.saveBtn?.addEventListener('click', () => this.savePreferences());
        
        // Cancelar
        this.cancelBtn?.addEventListener('click', () => this.closeModal());
        
        // Cerrar con X
        this.closeBtns?.forEach(btn => {
            btn.addEventListener('click', () => this.closeModal());
        });
        
        // Cerrar con backdrop
        this.backdrop?.addEventListener('click', () => this.closeModal());
        
        // Cerrar con ESC
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.modal?.classList.contains('visible')) {
                this.closeModal();
            }
        });
        
        // Cambio de tema en tiempo real
        this.themeSelect?.addEventListener('change', () => {
            this.applyTheme(this.themeSelect.value);
        });
    }
    
    openModal() {
        if (!this.modal) return;
        
        // Cargar valores actuales
        const prefs = this.getPreferences();
        
        if (this.instructionsInput) {
            this.instructionsInput.value = prefs.instructions || '';
        }
        if (this.themeSelect) {
            this.themeSelect.value = prefs.theme || 'dark';
        }
        if (this.modelSelect) {
            this.modelSelect.value = prefs.model || this.defaultPreferences.model;
        }
        
        this.modal.classList.add('visible');
    }
    
    closeModal() {
        this.modal?.classList.remove('visible');
    }
    
    savePreferences() {
        const preferences = {
            instructions: this.instructionsInput?.value || '',
            theme: this.themeSelect?.value || 'dark',
            model: this.modelSelect?.value || this.defaultPreferences.model
        };
        
        localStorage.setItem('user_preferences', JSON.stringify(preferences));
        
        // Aplicar tema
        this.applyTheme(preferences.theme);
        
        // Cerrar modal
        this.closeModal();
        
        // Feedback visual
        this.showSaveFeedback();
    }
    
    getPreferences() {
        try {
            const stored = localStorage.getItem('user_preferences');
            if (stored) {
                return { ...this.defaultPreferences, ...JSON.parse(stored) };
            }
        } catch (e) {
            console.error('Error loading preferences:', e);
        }
        return this.defaultPreferences;
    }
    
    loadPreferences() {
        const prefs = this.getPreferences();
        
        if (this.instructionsInput) {
            this.instructionsInput.value = prefs.instructions || '';
        }
        if (this.themeSelect) {
            this.themeSelect.value = prefs.theme || 'dark';
        }
        if (this.modelSelect) {
            this.modelSelect.value = prefs.model || this.defaultPreferences.model;
        }
    }
    
    applyTheme(themeValue) {
        const theme = themeValue || this.getPreferences().theme;
        const html = document.documentElement;
        
        if (theme === 'system') {
            const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
            html.setAttribute('data-theme', systemDark ? 'dark' : 'light');
        } else {
            html.setAttribute('data-theme', theme);
        }
    }
    
    setupSystemThemeListener() {
        const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
        
        const handleChange = (e) => {
            const prefs = this.getPreferences();
            if (prefs.theme === 'system') {
                document.documentElement.setAttribute('data-theme', e.matches ? 'dark' : 'light');
            }
        };
        
        // Listener moderno
        if (mediaQuery.addEventListener) {
            mediaQuery.addEventListener('change', handleChange);
        } else if (mediaQuery.addListener) {
            // Fallback para navegadores antiguos
            mediaQuery.addListener(handleChange);
        }
    }
    
    getDefaultModel() {
        return this.getPreferences().model || this.defaultPreferences.model;
    }
    
    showSaveFeedback() {
        // Podría mostrar un toast aquí
        console.log('Preferencias guardadas');
    }
}

// Hacer disponible globalmente
window.settingsManager = null;

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    window.settingsManager = new SettingsManager();
});
