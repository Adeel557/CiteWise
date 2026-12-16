// DOM highlight utilities for locating a cited chunk inside rendered markdown.
// Extracted from the original DocumentViewer so the viewer can reuse it cleanly.

function stripMarkdown(md: string): string {
  return md
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\*{1,2}([^*\n]+)\*{1,2}/g, '$1')
    .replace(/_{1,2}([^_\n]+)_{1,2}/g, '$1')
    .replace(/`{1,3}([^`\n]+)`{1,3}/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^\s*[-*+>]\s+/gm, '')
    .replace(/^\s*\d+\.\s+/gm, '')
    .replace(/\|[-:\s|]+\|/g, '')
    .replace(/\|/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const escRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

interface NodeEntry {
  node: Text;
  start: number;
  end: number;
}

function collectTextNodes(container: HTMLElement): { entries: NodeEntry[]; full: string } {
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  const entries: NodeEntry[] = [];
  let cursor = 0;
  let n: Node | null;
  while ((n = walker.nextNode())) {
    const text = (n as Text).textContent ?? '';
    entries.push({ node: n as Text, start: cursor, end: cursor + text.length });
    cursor += text.length;
  }
  return { entries, full: entries.map(e => e.node.textContent ?? '').join('') };
}

function findInFull(fullText: string, needle: string): [number, number] | null {
  const words = needle.split(/\s+/).filter(Boolean);
  if (!words.length) return null;
  const pattern = words.map(escRe).join('[\\s\\S]{0,10}');
  const re = new RegExp(pattern, 'i');
  const m = fullText.match(re);
  if (!m || m.index === undefined) return null;
  return [m.index, m.index + m[0].length];
}

function markRange(
  entries: NodeEntry[],
  absStart: number,
  absEnd: number,
): HTMLElement | null {
  let firstMark: HTMLElement | null = null;

  for (const entry of entries) {
    if (entry.end <= absStart || entry.start >= absEnd) continue;

    const text = entry.node.textContent ?? '';
    const rawStart = Math.max(0, absStart - entry.start);
    const rawEnd = Math.min(text.length, absEnd - entry.start);
    const selected = text.slice(rawStart, rawEnd);
    // Skip whitespace-only fragments between block elements so empty pills
    // are never rendered; keep leading/trailing whitespace outside the mark.
    if (!selected.trim()) continue;

    const leading = selected.length - selected.trimStart().length;
    const trailing = selected.length - selected.trimEnd().length;
    const localStart = rawStart + leading;
    const localEnd = rawEnd - trailing;

    const frag = document.createDocumentFragment();
    if (localStart > 0) frag.appendChild(document.createTextNode(text.slice(0, localStart)));
    const mark = document.createElement('mark');
    mark.className = 'hl';
    mark.textContent = text.slice(localStart, localEnd);
    frag.appendChild(mark);
    if (localEnd < text.length) frag.appendChild(document.createTextNode(text.slice(localEnd)));
    entry.node.parentNode?.replaceChild(frag, entry.node);

    if (!firstMark) firstMark = mark;
  }

  return firstMark;
}

/**
 * Strips markdown from chunk_text, tries progressively shorter substrings in
 * the rendered text, and wraps the matching range in <mark class="hl">.
 * Returns true if at least one mark was placed.
 */
export function highlightChunk(
  container: HTMLElement,
  chunkText: string,
  isTable: boolean,
): boolean {
  container.querySelectorAll('mark.hl').forEach(m => {
    m.replaceWith(document.createTextNode(m.textContent ?? ''));
  });

  const plain = isTable
    ? (() => {
        for (const line of chunkText.split('\n')) {
          if (line.includes('|') && !/^[\s|:–\-]+$/.test(line)) {
            const cells = line.split('|').map(c => c.trim()).filter(Boolean);
            if (cells.length) return cells[0];
          }
        }
        return stripMarkdown(chunkText);
      })()
    : stripMarkdown(chunkText);

  if (plain.length < 10) return false;

  const { entries, full } = collectTextNodes(container);

  const attempts = [plain, plain.slice(0, 120), plain.slice(0, 60)]
    .map(s => s.trim())
    .filter((s, i, a) => s.length >= 12 && a.indexOf(s) === i);

  for (const attempt of attempts) {
    const range = findInFull(full, attempt);
    if (!range) continue;
    const [absStart, absEnd] = range;
    const firstMark = markRange(entries, absStart, absEnd);
    if (firstMark) {
      const markEl = firstMark;
      requestAnimationFrame(() => {
        markEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
      return true;
    }
  }

  return false;
}
