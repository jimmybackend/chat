/**
 * Módulo de renderizado Markdown con resaltado de código
 * Usa marked.js y highlight.js desde CDN
 */

import { marked } from 'https://cdn.jsdelivr.net/npm/marked@11/+esm';
import hljs from 'https://cdn.jsdelivr.net/npm/highlight.js@11/lib/core';

// Cargar lenguajes comunes para highlight.js
import javascript from 'https://cdn.jsdelivr.net/npm/highlight.js@11/lib/languages/javascript';
import python from 'https://cdn.jsdelivr.net/npm/highlight.js@11/lib/languages/python';
import typescript from 'https://cdn.jsdelivr.net/npm/highlight.js@11/lib/languages/typescript';
import bash from 'https://cdn.jsdelivr.net/npm/highlight.js@11/lib/languages/bash';
import json from 'https://cdn.jsdelivr.net/npm/highlight.js@11/lib/languages/json';
import xml from 'https://cdn.jsdelivr.net/npm/highlight.js@11/lib/languages/xml';
import css from 'https://cdn.jsdelivr.net/npm/highlight.js@11/lib/languages/css';
import sql from 'https://cdn.jsdelivr.net/npm/highlight.js@11/lib/languages/sql';
import markdown from 'https://cdn.jsdelivr.net/npm/highlight.js@11/lib/languages/markdown';
import yaml from 'https://cdn.jsdelivr.net/npm/highlight.js@11/lib/languages/yaml';

// Registrar lenguajes
hljs.registerLanguage('javascript', javascript);
hljs.registerLanguage('js', javascript);
hljs.registerLanguage('python', python);
hljs.registerLanguage('py', python);
hljs.registerLanguage('typescript', typescript);
hljs.registerLanguage('ts', typescript);
hljs.registerLanguage('bash', bash);
hljs.registerLanguage('shell', bash);
hljs.registerLanguage('sh', bash);
hljs.registerLanguage('json', json);
hljs.registerLanguage('xml', xml);
hljs.registerLanguage('html', xml);
hljs.registerLanguage('css', css);
hljs.registerLanguage('sql', sql);
hljs.registerLanguage('markdown', markdown);
hljs.registerLanguage('md', markdown);
hljs.registerLanguage('yaml', yaml);
hljs.registerLanguage('yml', yaml);

// Configurar marked
marked.setOptions({
    breaks: true,
    gfm: true,
    headerIds: false,
    mangle: false,
    highlight: function(code, lang) {
        const language = hljs.getLanguage(lang) ? lang : 'plaintext';
        return hljs.highlight(code, { language }).value;
    },
    langPrefix: 'hljs language-'
});

/**
 * Escapa HTML para prevenir XSS
 * @param {string} text Texto a escapar
 * @returns {string}
 */
export function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

/**
 * Obtiene el nombre legible de un lenguaje
 * @param {string} lang Lenguaje en formato corto
 * @returns {string}
 */
export function getLanguageDisplayName(lang) {
    const langMap = {
        'js': 'JavaScript',
        'ts': 'TypeScript',
        'py': 'Python',
        'jsx': 'React JSX',
        'tsx': 'React TSX',
        'html': 'HTML',
        'css': 'CSS',
        'scss': 'SCSS',
        'sh': 'Shell',
        'bash': 'Bash',
        'md': 'Markdown',
        'yml': 'YAML'
    };
    
    return langMap[lang] || (lang.charAt(0).toUpperCase() + lang.slice(1));
}

/**
 * Crea el HTML para un bloque de código con header y botón de copiar
 * @param {string} code Código fuente
 * @param {string} lang Lenguaje del código
 * @returns {string} HTML del bloque de código
 */
export function createCodeBlock(code, lang = '') {
    const language = lang || 'text';
    const displayName = getLanguageDisplayName(language.toLowerCase());
    const escapedCode = escapeHtml(code);
    const highlightedCode = hljs.getLanguage(language.toLowerCase()) 
        ? hljs.highlight(code, { language: language.toLowerCase() }).value 
        : escapedCode;

    return `
<div class="code-block-wrapper">
    <div class="code-block-header">
        <span class="code-language">${displayName}</span>
        <button class="copy-code-btn" data-code="${encodeURIComponent(code)}">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <rect x="3" y="3" width="8" height="8" rx="1.5" stroke="currentColor" stroke-width="1"/>
                <path d="M5 5H4C3.44772 5 3 5.44772 3 6V10C3 10.5523 3.44772 11 4 11H8C8.55228 11 9 10.5523 9 10V9" stroke="currentColor" stroke-width="1" stroke-linecap="round"/>
            </svg>
            Copiar
        </button>
    </div>
    <pre><code class="hljs language-${language.toLowerCase()}">${highlightedCode}</code></pre>
</div>`;
}

/**
 * Configura los listeners para los botones de copiar código
 * @param {HTMLElement} container Contenedor donde buscar los botones
 */
export function setupCopyButtons(container) {
    if (!container) return;

    container.querySelectorAll('.copy-code-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            const code = decodeURIComponent(btn.dataset.code);
            
            try {
                await navigator.clipboard.writeText(code);
                
                // Mostrar estado "copiado"
                btn.classList.add('copied');
                btn.innerHTML = `
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                        <path d="M3.5 7L5.5 9L10.5 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>
                    Copiado
                `;
                
                // Restaurar después de 2 segundos
                setTimeout(() => {
                    btn.classList.remove('copied');
                    btn.innerHTML = `
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                            <rect x="3" y="3" width="8" height="8" rx="1.5" stroke="currentColor" stroke-width="1"/>
                            <path d="M5 5H4C3.44772 5 3 5.44772 3 6V10C3 10.5523 3.44772 11 4 11H8C8.55228 11 9 10.5523 9 10V9" stroke="currentColor" stroke-width="1" stroke-linecap="round"/>
                        </svg>
                        Copiar
                    `;
                }, 2000);
            } catch (err) {
                console.error('Error al copiar:', err);
                
                // Fallback para navegadores antiguos
                const textarea = document.createElement('textarea');
                textarea.value = code;
                textarea.style.position = 'fixed';
                textarea.style.opacity = '0';
                document.body.appendChild(textarea);
                textarea.select();
                document.execCommand('copy');
                document.body.removeChild(textarea);
                
                btn.classList.add('copied');
                btn.innerHTML = `Copiado`;
                
                setTimeout(() => {
                    btn.classList.remove('copied');
                    btn.innerHTML = `
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                            <rect x="3" y="3" width="8" height="8" rx="1.5" stroke="currentColor" stroke-width="1"/>
                            <path d="M5 5H4C3.44772 5 3 5.44772 3 6V10C3 10.5523 3.44772 11 4 11H8C8.55228 11 9 10.5523 9 10V9" stroke="currentColor" stroke-width="1" stroke-linecap="round"/>
                        </svg>
                        Copiar
                    `;
                }, 2000);
            }
        });
    });
}

/**
 * Renderiza markdown a HTML
 * @param {string} markdown Texto en formato markdown
 * @returns {string} HTML renderizado
 */
export function renderMarkdown(markdown) {
    return marked.parse(markdown);
}

/**
 * Renderiza markdown dentro de un elemento DOM
 * @param {HTMLElement} element Elemento donde renderizar
 * @param {string} markdown Texto en formato markdown
 */
export function renderMarkdownToElement(element, markdown) {
    if (!element || !markdown) return;
    
    element.innerHTML = renderMarkdown(markdown);
    
    // Configurar botones de copiar
    setupCopyButtons(element);
}

/**
 * Procesa bloques de código manualmente (alternativa si marked no funciona bien)
 * @param {string} html HTML con posibles bloques de código
 * @returns {string} HTML procesado con bloques de código mejorados
 */
export function processCodeBlocks(html) {
    // Regex para encontrar bloques <pre><code>
    const codeBlockRegex = /<pre><code(?:\s+class="[^"]*language-([^"]+)")?>([\s\S]*?)<\/code><\/pre>/g;
    
    return html.replace(codeBlockRegex, (match, lang, code) => {
        // Decodificar entidades HTML
        const decodedCode = decodeHtmlEntities(code);
        return createCodeBlock(decodedCode, lang || '');
    });
}

/**
 * Decodifica entidades HTML básicas
 * @param {string} text Texto con entidades HTML
 * @returns {string} Texto decodificado
 */
function decodeHtmlEntities(text) {
    const entities = {
        '&amp;': '&',
        '&lt;': '<',
        '&gt;': '>',
        '&quot;': '"',
        '&#39;': "'",
        '&nbsp;': ' '
    };
    
    let result = text;
    for (const [entity, char] of Object.entries(entities)) {
        result = result.split(entity).join(char);
    }
    return result;
}

// Custom renderer para marked
const renderer = new marked.Renderer();

// Override del renderer para código
renderer.code = function(code, lang) {
    return createCodeBlock(code, lang || '');
};

// Aplicar custom renderer
marked.use({ renderer });

// Exportar marked y hljs para uso directo si es necesario
export { marked, hljs };
