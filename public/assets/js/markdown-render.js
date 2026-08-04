/**
 * Módulo de renderizado Markdown
 * Convierte texto markdown a HTML con highlight.js para código
 */

export class MarkdownRenderer {
    constructor() {
        this.setupCopyListeners();
    }
    
    /**
     * Renderiza markdown a HTML
     */
    render(markdown) {
        if (!markdown) return '';
        
        let html = markdown;
        
        // Escapar HTML primero (pero preservar bloques de código)
        const codeBlocks = [];
        let codeBlockIndex = 0;
        
        // Extraer bloques de código
        html = html.replace(/```(\w*)\n([\s\S]*?)```/g, (match, lang, code) => {
            const placeholder = `%%CODEBLOCK_${codeBlockIndex}%%`;
            codeBlocks.push({ lang, code: this.escapeHtml(code.trim()) });
            codeBlockIndex++;
            return placeholder;
        });
        
        // Escapar el resto del contenido
        html = this.escapeHtml(html);
        
        // Restaurar bloques de código con formato
        codeBlocks.forEach((block, index) => {
            const placeholder = `%%CODEBLOCK_${index}%%`;
            html = html.replace(placeholder, this.createCodeBlock(block.lang, block.code));
        });
        
        // Inline code (después de escapar)
        html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
        
        // Headers
        html = html.replace(/^### (.+)$/gm, '<h3>$1</h3>');
        html = html.replace(/^## (.+)$/gm, '<h2>$1</h2>');
        html = html.replace(/^# (.+)$/gm, '<h1>$1</h1>');
        
        // Bold
        html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
        
        // Italic
        html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');
        
        // Links
        html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
        
        // Listas desordenadas
        html = html.replace(/^\s*[-*+]\s+(.+)$/gm, '<li>$1</li>');
        html = html.replace(/(<li>.+<\/li>\n?)+/g, '<ul>$&</ul>');
        
        // Listas ordenadas
        html = html.replace(/^\s*\d+\.\s+(.+)$/gm, '<li>$1</li>');
        
        // Saltos de línea
        html = html.replace(/\n/g, '<br>');
        
        // Limpiar listas anidadas incorrectas
        html = html.replace(/<\/ul><br><ul>/g, '');
        
        return html;
    }
    
    /**
     * Crea un bloque de código formateado
     */
    createCodeBlock(language, code) {
        const lang = language || 'plaintext';
        const highlightedCode = this.highlightCode(code, lang);
        
        return `
<div class="code-block-wrapper">
    <div class="code-block-header">
        <span class="code-language">${lang}</span>
        <button class="copy-code-btn" data-code="${this.escapeAttr(code)}">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <rect x="4" y="4" width="6" height="6" rx="1" stroke="currentColor" stroke-width="1"/>
                <rect x="2" y="2" width="6" height="6" rx="1" stroke="currentColor" stroke-width="1"/>
            </svg>
            Copiar
        </button>
    </div>
    <pre><code class="language-${lang}">${highlightedCode}</code></pre>
</div>`;
    }
    
    /**
     * Aplica syntax highlighting al código
     */
    highlightCode(code, language) {
        if (typeof hljs !== 'undefined' && hljs.getLanguage(language)) {
            try {
                return hljs.highlight(code, { language }).value;
            } catch (e) {
                console.warn('Highlight error:', e);
            }
        }
        return code;
    }
    
    /**
     * Configura listeners para botones de copiar código
     */
    setupCopyListeners() {
        // Delegación de eventos para botones de copiar
        document.addEventListener('click', (e) => {
            const copyBtn = e.target.closest('.copy-code-btn');
            if (copyBtn) {
                this.copyCode(copyBtn);
            }
        });
    }
    
    /**
     * Copia el código al portapapeles
     */
    async copyCode(button) {
        const code = button.dataset.code;
        if (!code) return;
        
        try {
            await navigator.clipboard.writeText(code);
            
            // Feedback visual
            const originalText = button.innerHTML;
            button.classList.add('copied');
            button.innerHTML = `
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                    <path d="M3 7L5.5 9.5L11 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
                ¡Copiado!
            `;
            
            setTimeout(() => {
                button.classList.remove('copied');
                button.innerHTML = originalText;
            }, 2000);
        } catch (error) {
            console.error('Copy failed:', error);
        }
    }
    
    /**
     * Escapa caracteres HTML
     */
    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    /**
     * Escapa atributos HTML
     */
    escapeAttr(text) {
        if (!text) return '';
        return text
            .replace(/&/g, '&amp;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/\n/g, '\\n')
            .replace(/\r/g, '\\r');
    }
}
