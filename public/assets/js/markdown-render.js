/**
 * Módulo de Renderizado Markdown
 * Convierte texto markdown a HTML con soporte para bloques de código mejorados
 */

export class MarkdownRenderer {
    constructor() {
        this.codeBlockCounter = 0;
    }
    
    render(markdown) {
        if (!markdown) return '';
        
        let html = markdown;
        
        // Escapar HTML primero para seguridad
        html = this.escapeHtml(html);
        
        // Bloques de código (debe ir antes que otras transformaciones)
        html = this.renderCodeBlocks(html);
        
        // Saltos de línea dobles -> párrafos
        html = html.replace(/\n\n+/g, '</p><p>');
        html = '<p>' + html + '</p>';
        
        // Saltos de línea simples -> <br>
        html = html.replace(/\n/g, '<br>');
        
        // Encabezados
        html = html.replace(/^### (.*$)/gm, '<h3>$1</h3>');
        html = html.replace(/^## (.*$)/gm, '<h2>$1</h2>');
        html = html.replace(/^# (.*$)/gm, '<h1>$1</h1>');
        
        // Negrita
        html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
        html = html.replace(/__(.+?)__/g, '<strong>$1</strong>');
        
        // Cursiva
        html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');
        html = html.replace(/_(.+?)_/g, '<em>$1</em>');
        
        // Código inline
        html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
        
        // Enlaces
        html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
        
        // Listas desordenadas
        html = html.replace(/^\s*[-*+]\s+(.*$)/gm, '<li>$1</li>');
        html = html.replace(/(<li>.*<\/li>\n?)+/g, '<ul>$&</ul>');
        
        // Listas ordenadas
        html = html.replace(/^\s*\d+\.\s+(.*$)/gm, '<li>$1</li>');
        
        // Citas
        html = html.replace(/^>\s+(.*$)/gm, '<blockquote>$1</blockquote>');
        
        // Línea horizontal
        html = html.replace(/^---$/gm, '<hr>');
        
        // Limpiar párrafos vacíos
        html = html.replace(/<p><\/p>/g, '');
        html = html.replace(/<p>(<h[1-3]>)/g, '$1');
        html = html.replace(/(<\/h[1-3]>)<\/p>/g, '$1');
        html = html.replace(/<p>(<ul>)/g, '$1');
        html = html.replace(/(<\/ul>)<\/p>/g, '$1');
        html = html.replace(/<p>(<blockquote>)/g, '$1');
        html = html.replace(/(<\/blockquote>)<\/p>/g, '$1');
        html = html.replace(/<p>(<hr>)<\/p>/g, '$1');
        
        return html;
    }
    
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    renderCodeBlocks(html) {
        // Encontrar todos los bloques de código ```language ... ```
        return html.replace(/```(\w*)\n([\s\S]*?)```/g, (match, language, code) => {
            const blockId = 'code-block-' + (++this.codeBlockCounter);
            const langName = language || 'plaintext';
            const trimmedCode = code.trim();
            
            // Resaltar sintaxis si highlight.js está disponible
            let highlightedCode = this.escapeHtml(trimmedCode);
            if (window.hljs) {
                try {
                    const highlighted = window.hljs.highlight(trimmedCode, { language: langName });
                    highlightedCode = highlighted.value;
                } catch (e) {
                    // Fallback si el lenguaje no está disponible
                }
            }
            
            // Contar líneas para mostrar "Mostrar más" si es largo
            const lineCount = trimmedCode.split('\n').length;
            const isLong = lineCount > 20;
            
            return `
<div class="code-block-wrapper" id="${blockId}">
    <div class="code-block-header">
        <span class="code-language">${langName}</span>
        <button class="copy-code-btn" data-target="${blockId}-content">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <rect x="4" y="4" width="6" height="6" rx="1" stroke="currentColor" stroke-width="1"/>
                <rect x="2" y="2" width="6" height="6" rx="1" stroke="currentColor" stroke-width="1"/>
            </svg>
            Copiar
        </button>
    </div>
    <pre${isLong ? ' style="max-height: 320px; overflow-y: auto;"' : ''}><code id="${blockId}-content" class="language-${langName}">${highlightedCode}</code></pre>
    ${isLong ? '<button class="show-more-btn" onclick="document.getElementById(\'' + blockId + '\').classList.toggle(\'maximized\'); this.textContent = this.textContent === \'Mostrar más\' ? \'Mostrar menos\' : \'Mostrar más\'">Mostrar más</button>' : ''}
</div>
`;
        });
    }
    
    setupCopyButtons(container = document) {
        container.querySelectorAll('.copy-code-btn').forEach(btn => {
            btn.addEventListener('click', async () => {
                const targetId = btn.dataset.target;
                const codeElement = document.getElementById(targetId);
                
                if (!codeElement) return;
                
                const code = codeElement.textContent;
                
                try {
                    await navigator.clipboard.writeText(code);
                    
                    // Feedback visual
                    const originalHTML = btn.innerHTML;
                    btn.innerHTML = `
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                            <path d="M3 7L5.5 9.5L11 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                        </svg>
                        ¡Copiado!
                    `;
                    btn.classList.add('copied');
                    
                    setTimeout(() => {
                        btn.innerHTML = originalHTML;
                        btn.classList.remove('copied');
                    }, 2000);
                } catch (e) {
                    console.error('Failed to copy code:', e);
                }
            });
        });
    }
}

// Hacer disponible globalmente
window.markdownRenderer = null;

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    window.markdownRenderer = new MarkdownRenderer();
    
    // Setup copy buttons para bloques existentes
    window.markdownRenderer.setupCopyButtons();
});
