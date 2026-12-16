import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', {
  url: 'http://localhost',
});
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.Node = dom.window.Node;
globalThis.Element = dom.window.Element;

const { sanitizeHtml } = await import('../lib/sanitize.ts');
const { renderMarkdown } = await import('../lib/markdown.ts');

function assertSafe(html, forbidden, expectedText = []) {
  for (const pattern of forbidden) {
    assert.doesNotMatch(html, pattern, `unexpected ${pattern} in: ${html}`);
  }
  for (const text of expectedText) {
    assert.ok(html.includes(text), `expected ${text} in: ${html}`);
  }
}

test('unknown tags containing malicious images with event handlers are neutralized', () => {
  const out = sanitizeHtml(
    '<p>Before</p><x><img src="x" onerror="alert(1)"></x><p>After</p>',
  );
  assertSafe(out, [/<img/i, /onerror/i, /alert\(1\)/i], ['Before', 'After']);
});

test('nested unknown elements around SVG onload handlers are neutralized', () => {
  const out = sanitizeHtml(
    '<outer><inner><svg onload="alert(1)"><circle r="1" /></svg></inner></outer><p>Safe</p>',
  );
  assertSafe(out, [/<svg/i, /<circle/i, /onload/i, /alert\(1\)/i], ['Safe']);
});

test('script and iframe elements are removed', () => {
  const out = sanitizeHtml(
    '<script>alert(1)</script><iframe src="https://evil.example"></iframe><p>Hello</p>',
  );
  assertSafe(out, [/<script/i, /<iframe/i, /alert\(1\)/i], ['Hello']);
});

test('nested unknown elements containing dangerous descendants are neutralized', () => {
  const out = sanitizeHtml(
    '<wrapper><span><unknown><img src="x" onerror="alert(1)"><a href="javascript:alert(1)">bad</a></unknown></span></wrapper>',
  );
  assertSafe(out, [/<img/i, /onerror/i, /javascript:/i, /<unknown/i]);
});

test('event handlers and unsafe URLs on allowed elements are removed', () => {
  const out = sanitizeHtml(
    '<p onclick="alert(1)">Safe</p><a href="javascript:alert(1)" onmouseover="alert(2)">link</a>',
  );
  assertSafe(out, [/onclick/i, /onmouseover/i, /javascript:/i], ['Safe', 'link']);
});

test('safe formatting tags, tables, and links continue to work', () => {
  const out = sanitizeHtml(
    '<h2>Heading</h2><p><strong>Bold</strong> and <em>italic</em> with <code>code</code> and <a href="https://example.com">link</a></p><ul><li>item</li></ul><table><thead><tr><th>H</th></tr></thead><tbody><tr><td colspan="2">C</td></tr></tbody></table>',
  );
  assert.match(out, /<h2>Heading<\/h2>/);
  assert.match(out, /<strong>Bold<\/strong>/);
  assert.match(out, /<em>italic<\/em>/);
  assert.match(out, /<code>code<\/code>/);
  assert.match(out, /<ul><li>item<\/li><\/ul>/);
  assert.match(out, /<table>/);
  assert.match(out, /<th>H<\/th>/);
  assert.match(out, /<td colspan="2">C<\/td>/);
  assert.match(out, /<a [^>]*href="https:\/\/example\.com"/);
  assert.match(out, /target="_blank"/);
  assert.match(out, /rel="noopener noreferrer nofollow"/);
});

test('AI answer markdown rendering sanitizes embedded raw HTML', () => {
  const out = renderMarkdown(
    '**Grounded** answer.\n\n<x><img src=x onerror="alert(1)"></x>\n\n- point one',
  );
  assertSafe(out, [/<img/i, /onerror/i, /alert\(1\)/i]);
  assert.match(out, /<strong>Grounded<\/strong>/);
  assert.match(out, /<li>point one<\/li>/);
});

test('uploaded-document markdown rendering sanitizes embedded raw HTML', () => {
  const out = renderMarkdown(
    '# Title\n\n<unknown><svg onload="alert(1)"></svg></unknown>\n\n<script>alert(2)</script><iframe src="https://evil.example"></iframe>\n\n<em>kept</em>',
  );
  assertSafe(out, [/<svg/i, /onload/i, /<script/i, /<iframe/i, /alert\(/i]);
  assert.match(out, /<h1>Title<\/h1>/);
  assert.match(out, /<em>kept<\/em>/);
});

test('markdown links are sanitized and opened safely', () => {
  const out = renderMarkdown('[docs](https://example.com/docs) [bad](javascript:alert(1))');
  assertSafe(out, [/javascript:/i]);
  assert.match(out, /href="https:\/\/example\.com\/docs"/);
  assert.match(out, /target="_blank"/);
  assert.match(out, /rel="noopener noreferrer nofollow"/);
});

test('sanitizing returns an empty string without a browser window', () => {
  const originalWindow = globalThis.window;
  delete globalThis.window;
  try {
    assert.equal(sanitizeHtml('<p>test</p>'), '');
  } finally {
    globalThis.window = originalWindow;
  }
});
