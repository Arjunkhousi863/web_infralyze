const allowed = new Set([
  'P',
  'BR',
  'STRONG',
  'B',
  'EM',
  'I',
  'U',
  'S',
  'UL',
  'OL',
  'LI',
  'BLOCKQUOTE',
  'H2',
  'H3',
  'TABLE',
  'THEAD',
  'TBODY',
  'TR',
  'TD',
  'TH',
  'A',
  'SPAN',
  'IMG',
  'DIV',
]);

function safeHref(value: string) {
  const trimmed = value.trim();
  if (/^(https?:|mailto:|\/)/i.test(trimmed)) return trimmed;
  return '';
}

function clean(node: Node, doc: Document): Node | null {
  if (node.nodeType === Node.TEXT_NODE) return doc.createTextNode(node.textContent ?? '');
  if (!(node instanceof HTMLElement)) return null;
  if (!allowed.has(node.tagName)) {
    const fragment = doc.createDocumentFragment();
    Array.from(node.childNodes).forEach((child) => {
      const next = clean(child, doc);
      if (next) fragment.appendChild(next);
    });
    return fragment;
  }
  const element = doc.createElement(node.tagName.toLowerCase());
  if (node.tagName === 'A') {
    const href = safeHref(node.getAttribute('href') ?? '');
    if (href) {
      element.setAttribute('href', href);
      element.setAttribute('rel', 'noreferrer');
      element.setAttribute('target', '_blank');
    }
  }
  if (node.tagName === 'IMG') {
    const src = safeHref(node.getAttribute('src') ?? '');
    if (!src) return null;
    element.setAttribute('src', src);
    element.setAttribute('alt', node.getAttribute('alt') ?? '');
  }
  if (node.tagName === 'TD' || node.tagName === 'TH') {
    const span = Number(node.getAttribute('colspan') ?? '1');
    if (span > 1) element.setAttribute('colspan', String(span));
  }
  const style = node.getAttribute('style');
  if (style) {
    const kept = style
      .split(';')
      .map((part) => part.trim())
      .filter((part) => /^(color|background-color|font-size|font-family|text-align)\s*:/i.test(part))
      .filter((part) => !/url\s*\(|expression|javascript/i.test(part));
    if (kept.length) element.setAttribute('style', kept.join('; '));
  }
  Array.from(node.childNodes).forEach((child) => {
    const next = clean(child, doc);
    if (next) element.appendChild(next);
  });
  return element;
}

export function sanitizeHtml(html: string): string {
  const parsed = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
  const root = parsed.body.firstElementChild;
  if (!(root instanceof HTMLElement)) return '';
  const output = parsed.createElement('div');
  Array.from(root.childNodes).forEach((child) => {
    const next = clean(child, parsed);
    if (next) output.appendChild(next);
  });
  return output.innerHTML;
}
