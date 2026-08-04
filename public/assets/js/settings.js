/**
 * Módulo de preferencias de usuario
 * Maneja configuración personalizada del usuario
 */

export class SettingsManager {
    constructor() {
        this.storageKey = 'user_preferences';
        this.defaultPreferences = {
            instructions: '',
            theme: 'dark',
            model: 'anthropic.claude-3-sonnet-20240229-v1:0'
        };
        
        this.init();
    }
    
    init() {
        this.setupModalListeners();
        this.loadPreferences();
    }
    
    /**
     * Configura listeners del modal de preferencias
     */
    setupModalListeners() {
        const settingsBtn = document.getElementById('user-settings-btn');
        const settingsModal = document.getElementById('settings-modal');
        const modalClose = document.querySelector('.modal-close');
        const modalBackdrop = document.querySelector('.modal-backdrop');
        const cancelBtn = document.getElementById('cancel-settings');
        const saveBtn = document.getElementById('save-settings');
        
        // Abrir modal
        settingsBtn?.addEventListener('click', () => {
            this.openModal();
        });
        
        // Cerrar modal con botón X
        modalClose?.addEventListener('click', () => {
            this.closeModal();
        });
        
        // Cerrar modal con backdrop
        modalBackdrop?.addEventListener('click', () => {
            this.closeModal();
        });
        
        // Cancelar
        cancelBtn?.addEventListener('click', () => {
            this.closeModal();
        });
        
        // Guardar
        saveBtn?.addEventListener('click', () => {
            this.savePreferences();
        });
        
        // Cerrar con ESC
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && settingsModal?.classList.contains('visible')) {
                this.closeModal();
            }
        });
    }
    
    /**
     * Abre el modal de preferencias
     */
    openModal() {
        const modal = document.getElementById('settings-modal');
        const prefInstructions = document.getElementById('pref-instructions');
        const prefTheme = document.getElementById('pref-theme');
        const prefModel = document.getElementById('pref-model');
        
        const prefs = this.getPreferences();
        
        if (prefInstructions) prefInstructions.value = prefs.instructions || '';
        if (prefTheme) prefTheme.value = prefs.theme || 'dark';
        if (prefModel) prefModel.value = prefs.model || this.defaultPreferences.model;
        
        modal?.classList.add('visible');
    }
    
    /**
     * Cierra el modal de preferencias
     */
    closeModal() {
        const modal = document.getElementById('settings-modal');
        modal?.classList.remove('visible');
    }
    
    /**
     * Guarda las preferencias en localStorage
     */
    savePreferences() {
        const prefInstructions = document.getElementById('pref-instructions');
        const prefTheme = document.getElementById('pref-theme');
        const prefModel = document.getElementById('pref-model');
        
        const preferences = {
            instructions: prefInstructions?.value || '',
            theme: prefTheme?.value || 'dark',
            model: prefModel?.value || this.defaultPreferences.model
        };
        
        localStorage.setItem(this.storageKey, JSON.stringify(preferences));
        
        // Aplicar tema
        this.applyTheme(preferences.theme);
        
        this.closeModal();
        
        console.log('Preferencias guardadas:', preferences);
    }
    
    /**
     * Carga las preferencias guardadas
     */
    loadPreferences() {
        const prefs = this.getPreferences();
        this.applyTheme(prefs.theme);
    }
    
    /**
     * Obtiene las preferencias actuales
     * @returns {Object} Preferencias del usuario
     */
    getPreferences() {
        try {
            const stored = localStorage.getItem(this.storageKey);
            if (stored) {
                return { ...this.defaultPreferences, ...JSON.parse(stored) };
            }
        } catch (e) {
            console.error('Error loading preferences:', e);
        }
        return this.defaultPreferences;
    }
    
    /**
     * Aplica el tema seleccionado
     * @param {string} theme - 'dark', 'light', o 'system'
     */
    applyTheme(theme) {
        const html = document.documentElement;
        
        if (theme === 'system') {
            const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
            html.setAttribute('data-theme', systemDark ? 'dark' : 'light');
        } else {
            html.setAttribute('data-theme', theme);
        }
    }
    
    /**
     * Obtiene el modelo por defecto
     * @returns {string} ID del modelo
     */
    getDefaultModel() {
        return this.getPreferences().model;
    }
    
    /**
     * Obtiene las instrucciones personalizadas
     * @returns {string} Instrucciones
     */
    getInstructions() {
        return this.getPreferences().instructions || '';
    }
}

// Exportar instancia singleton
export const settingsManager = new SettingsManager();
