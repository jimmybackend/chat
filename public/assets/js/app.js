/**
 * Aplicación principal de Chat IA Premium
 * Inicializa todos los módulos y maneja la integración
 */

import { SidebarManager } from './sidebar.js';
import { ChatManager } from './chat.js';
import { SettingsManager } from './settings.js';
import { AttachmentsManager } from './attachments.js';
import { ProjectsManager } from './projects.js';

class App {
    constructor() {
        this.sidebar = null;
        this.chat = null;
        this.settings = null;
        this.attachments = null;
        this.projects = null;
        
        this.init();
    }
    
    async init() {
        // Mostrar HTML una vez cargadas las preferencias
        document.documentElement.removeAttribute('style');
        
        // Inicializar managers
        this.settings = new SettingsManager();
        this.attachments = new AttachmentsManager();
        this.projects = new ProjectsManager();
        this.chat = new ChatManager({
            sessionId: localStorage.getItem('currentSessionId'),
            userId: 1,
            modelId: this.settings.getDefaultModel(),
            endpoint: 'backend/api/chat/stream.php'
        });
        
        // Setup UI del chat
        const messagesContainer = document.getElementById('messages-container');
        const messageInput = document.getElementById('message-input');
        const sendButton = document.getElementById('send-button');
        
        this.chat.setupUI(messagesContainer, messageInput, sendButton);
        
        // Inicializar sidebar (después del chat para que exista el container)
        this.sidebar = new SidebarManager({
            endpoint: 'backend/api/sessions.php',
            projectsEndpoint: 'backend/api/projects.php'
        });

        window.settingsManager = this.settings;
        window.attachmentsManager = this.attachments;
        window.projectsManager = this.projects;
        window.sidebarManager = this.sidebar;
        
        // Configurar listeners globales
        this.setupGlobalListeners();
        
        // Cargar sugerencias del hero
        this.setupHeroSuggestions();
        

    }
    
    setupGlobalListeners() {
        // Escuchar selección de sesión desde el sidebar
        window.addEventListener('session-selected', (e) => {
            const { sessionId } = e.detail;
            this.loadSession(sessionId);
        });
        
        // Escuchar cambios en el selector de modelo
        const modelSelector = document.getElementById('model-selector');
        modelSelector?.addEventListener('change', (e) => {
            this.chat.updateConfig({ modelId: e.target.value });
        });
        
        // Sincronizar selector con preferencias
        const prefs = this.settings.getPreferences();
        if (prefs.model && modelSelector) {
            modelSelector.value = prefs.model;
            this.chat.updateConfig({ modelId: prefs.model });
        }
    }
    
    setupHeroSuggestions() {
        const suggestionChips = document.querySelectorAll('.suggestion-chip');
        suggestionChips.forEach(chip => {
            chip.addEventListener('click', () => {
                const prompt = chip.dataset.prompt;
                const input = document.getElementById('message-input');
                if (input && prompt) {
                    input.value = prompt;
                    input.focus();
                    // Auto-resize
                    input.style.height = 'auto';
                    input.style.height = Math.min(input.scrollHeight, 200) + 'px';
                }
            });
        });
    }
    
    async loadSession(sessionId) {
        try {
            // Actualizar configuración del chat
            this.chat.updateConfig({ sessionId });
            
            // Limpiar mensajes actuales
            this.chat.clearMessages();
            
            // Cargar historial de la sesión
            const response = await fetch(`backend/api/sessions.php?id=${sessionId}`);
            const data = await response.json();
            
            if (data.success && data.messages) {
                data.messages.forEach(msg => {
                    const role = msg.role === 'user' ? 'user' : 'assistant';
                    this.chat.appendMessage(role, msg.content, false);
                });
            }
            
            // Actualizar título
            const chatTitle = document.getElementById('chat-title');
            if (chatTitle && data.session) {
                chatTitle.textContent = data.session.title || 'Conversación';
            }
            
            // Actualizar estado del composer
            this.chat.updateComposerState();
            
        } catch (error) {
            console.error('Error loading session:', error);
        }
    }
}

// Iniciar aplicación cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    window.app = new App();
});
