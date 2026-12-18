import { sanitizeHtml } from '@/lib/sanitize-html';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function looksLikeHtml(value: string): boolean {
  return /<\/?[a-z][\s\S]*>/i.test(value);
}

/** Turn `[label|acceptance criteria name]` into an in-page table trigger. Input should already be escaped. */
export function applyCriteriaLinks(value: string): string {
  return value.replace(/\[([^\]|]+)\|([^\]]+)\]/g, (_match, label: string, name: string) => {
    const text = label.trim();
    const query = name.trim();
    if (!text || !query) return _match;
    return `<a href="#see-table" data-criteria-name="${query.replace(/"/g, '&quot;')}">${text}</a>`;
  });
}

/** Turn `**text**` (and `**_text_**`) into bold markup. Input should already be escaped or plain. */
export function applyMarkdownBold(value: string): string {
  return value.replace(/\*\*([\s\S]+?)\*\*/g, (_match, inner: string) => {
    const leading = inner.match(/^\s*/)?.[0] ?? '';
    const trailing = inner.match(/\s*$/)?.[0] ?? '';
    const trimmed = inner.trim();
    if (!trimmed) return inner;
    const unwrapped =
      trimmed.startsWith('_') && trimmed.endsWith('_') && trimmed.length > 2
        ? trimmed.slice(1, -1).trim()
        : trimmed;
    return `${leading}<strong>${unwrapped}</strong>${trailing}`;
  });
}

function applyBoldInHtml(html: string): string {
  const parsed = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
  const root = parsed.body.firstElementChild;
  if (!(root instanceof HTMLElement)) return html;

  const walk = (node: Node) => {
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType === Node.TEXT_NODE) {
        const raw = child.textContent ?? '';
        if (!raw.includes('**') && !raw.includes('[') && !/see table/i.test(raw)) continue;
        const holder = parsed.createElement('span');
        holder.innerHTML = applyCriteriaLinks(applyMarkdownBold(escapeHtml(raw)));
        child.replaceWith(...Array.from(holder.childNodes));
      } else {
        walk(child);
      }
    }
  };

  walk(root);
  return root.innerHTML;
}

/** Safe HTML for user-facing notes: sanitizes HTML and renders `**bold**` markers. */
export function formatRichHtml(value?: string | null): string {
  const text = value?.trim() ?? '';
  if (!text) return '';
  if (looksLikeHtml(text)) return applyBoldInHtml(sanitizeHtml(text));
  return applyCriteriaLinks(applyMarkdownBold(escapeHtml(text))).replace(/\n/g, '<br />');
}

/** Inline HTML snippet (no wrapping) for table cells and short labels. */
export function formatInlineRichHtml(value?: string | null): string {
  const text = value?.trim() ?? '';
  if (!text) return '';
  if (looksLikeHtml(text)) return applyBoldInHtml(sanitizeHtml(text));
  return applyCriteriaLinks(applyMarkdownBold(escapeHtml(text)));
}
