/**
 * Módulo de renderizado Markdown con resaltado de código
 * Usa marked.js y highlight.js desde CDN
 */

import { marked } from 'https://cdn.jsdelivr.net/npm/marked@12/+esm';
import hljs from 'https://cdn.jsdelivr.net/npm/highlight.js@11/+esm';

// Configurar marked con highlight.js
marked.setOptions({
    highlight: function(code, lang) {
        if (lang && hljs.getLanguage(lang)) {
            return hljs.highlight(code, { language: lang }).value;
        }
        return hljs.highlightAuto(code).value;
    },
    breaks: true,
    gfm: true
});

/**
 * Renderiza texto markdown a HTML con resaltado de código
 * @param {string} markdown Texto en formato markdown
 * @returns {string} HTML renderizado
 */
export function renderMarkdown(markdown) {
    if (!markdown) return '';
    return marked.parse(markdown);
}

/**
 * Renderiza markdown y lo inserta en un elemento DOM
 * @param {HTMLElement} element Elemento donde insertar el HTML
 * @param {string} markdown Texto en formato markdown
 */
export function renderMarkdownToElement(element, markdown) {
    if (!element) return;
    element.innerHTML = renderMarkdown(markdown);
    
    // Aplicar clases de highlight.js a los bloques de código
    element.querySelectorAll('pre code').forEach((block) => {
        hljs.highlightElement(block);
    });
}

/**
 * Crea un elemento DOM con markdown renderizado
 * @param {string} markdown Texto en formato markdown
 * @param {string} tagName Tag HTML a usar (default: 'div')
 * @returns {HTMLElement}
 */
export function createMarkdownElement(markdown, tagName = 'div') {
    const element = document.createElement(tagName);
    renderMarkdownToElement(element, markdown);
    return element;
}

/**
 * Escapa HTML para prevenir XSS en contenido no-markdown
 * @param {string} text Texto plano
 * @returns {string} Texto escapado
 */
export function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

/**
 * Extrae bloques de código de un texto markdown
 * @param {string} markdown Texto en formato markdown
 * @returns {Array<{language: string, code: string}>}
 */
export function extractCodeBlocks(markdown) {
    const codeBlocks = [];
    const regex = /```(\w+)?\n([\s\S]*?)```/g;
    let match;
    
    while ((match = regex.exec(markdown)) !== null) {
        codeBlocks.push({
            language: match[1] || 'text',
            code: match[2].trim()
        });
    }
    
    return codeBlocks;
}

// Exportar marked y hljs para uso directo si es necesario
export { marked, hljs };
