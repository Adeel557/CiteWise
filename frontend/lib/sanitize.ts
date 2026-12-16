import createDOMPurify from 'dompurify';

const ALLOWED_TAGS = [
  'p', 'br', 'hr', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'strong', 'b', 'em', 'i', 'u', 's', 'del', 'mark', 'sup', 'sub',
  'ul', 'ol', 'li', 'blockquote', 'pre', 'code', 'a', 'span', 'div',
  'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'caption',
];

const ALLOWED_ATTR = [
  'href', 'title', 'colspan', 'rowspan', 'start', 'align', 'type',
];

let purifier: ReturnType<typeof createDOMPurify> | null = null;

function getPurifier(): ReturnType<typeof createDOMPurify> | null {
  if (typeof window === 'undefined') return null;
  if (!purifier) {
    const instance = createDOMPurify(window);
    instance.addHook('afterSanitizeAttributes', node => {
      if (node.tagName === 'A' && node.hasAttribute('href')) {
        node.setAttribute('target', '_blank');
        node.setAttribute('rel', 'noopener noreferrer nofollow');
      }
    });
    purifier = instance;
  }
  return purifier;
}

/**
 * Sanitizes HTML produced by `marked` before rendering. Uses DOMPurify with a
 * tight allowlist of tags and attributes, removing scripts, iframes, SVGs,
 * event handlers, inline styles, and unsafe URLs. Runs in the browser only.
 */
export function sanitizeHtml(html: string): string {
  const clean = getPurifier();
  if (!clean) return '';

  return clean.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ALLOW_DATA_ATTR: false,
    ALLOW_ARIA_ATTR: false,
    ALLOW_UNKNOWN_PROTOCOLS: false,
  });
}
