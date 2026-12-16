import { marked } from 'marked';
import { sanitizeHtml } from './sanitize';

marked.setOptions({ breaks: true, gfm: true });

/**
 * Renders Markdown to sanitized HTML. Shared by AI answer rendering and the
 * uploaded-document viewer so both paths use the same sanitization policy.
 */
export function renderMarkdown(markdown: string): string {
  return sanitizeHtml(marked.parse(markdown) as string);
}
