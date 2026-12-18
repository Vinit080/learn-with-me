import DOMPurify from 'dompurify';
import { marked } from 'marked';

const ALLOWED_TAGS = [
  'h1',
  'h2',
  'h3',
  'h4',
  'p',
  'br',
  'ul',
  'ol',
  'li',
  'strong',
  'em',
  'code',
  'pre',
  'blockquote',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
  'a',
  'hr',
];

/**
 * Renders Markdown to sanitized HTML with raw inline HTML escaped/stripped
 * and external links hardened with rel="noopener noreferrer".
 */
export function renderSafeMarkdownHtml(markdown: string): string {
  // Escape raw HTML angle brackets outside fenced/inline code by pre-configuring renderer
  const renderer = new marked.Renderer();
  renderer.html = () => '';
  renderer.link = ({ href, title, text }) => {
    const safeHref = href && /^https:\/\//i.test(href.trim()) ? href.trim() : '#';
    const titleAttr = title ? ` title="${escapeAttr(title)}"` : '';
    return `<a href="${escapeAttr(safeHref)}" target="_blank" rel="noopener noreferrer"${titleAttr}>${text}</a>`;
  };

  const rawHtml = marked.parse(markdown, {
    async: false,
    gfm: true,
    breaks: false,
    renderer,
  }) as string;

  return DOMPurify.sanitize(rawHtml, {
    ALLOWED_TAGS: [...ALLOWED_TAGS, '#text'],
    ALLOWED_ATTR: ['href', 'target', 'rel', 'title', 'class'],
    ALLOW_ARIA_ATTR: false,
    ALLOW_DATA_ATTR: false,
    KEEP_CONTENT: false,
  });
}

function escapeAttr(val: string): string {
  return val
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}
