type Mark = {
  type: string;
  value?: string;
  attrs?: Record<string, unknown>;
};

type InlineNode = {
  type?: string;
  text?: string;
  src?: string;
  marks?: Mark[];
  content?: InlineNode[];
};

type CriteriaCell = {
  isHeader?: boolean;
  colSpan?: number;
  content?: InlineNode[];
};

type CriteriaBlock = {
  type?: string;
  content?: InlineNode[];
  align?: string;
  rows?: Array<{ cells?: CriteriaCell[] }>;
  items?: Array<{ content?: InlineNode[] }>;
  src?: string;
  level?: number;
};

type CriteriaDoc = {
  type?: string;
  content?: CriteriaBlock[];
};

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function markValue(mark: Mark) {
  if (typeof mark.value === 'string') return mark.value;
  const attrs = mark.attrs ?? {};
  const value = attrs.color ?? attrs.value ?? attrs.href ?? attrs.fontSize;
  return typeof value === 'string' ? value : '';
}

function safeUrl(value: string) {
  const trimmed = value.trim();
  if (/^(https?:|mailto:|\/)/i.test(trimmed)) return trimmed;
  return '';
}

function renderInline(nodes: InlineNode[] | undefined): string {
  return (nodes ?? [])
    .map((node) => {
      if (node.type === 'hardBreak') return '<br>';
      if (node.type === 'image') {
        const src = safeUrl(node.src ?? '');
        return src ? `<img src="${escapeHtml(src)}" alt="">` : '';
      }
      if (node.type && node.type !== 'text' && node.content) return renderInline(node.content);
      let html = escapeHtml(node.text ?? '');
      for (const mark of node.marks ?? []) {
        if (mark.type === 'bold') html = `<strong>${html}</strong>`;
        else if (mark.type === 'italic') html = `<em>${html}</em>`;
        else if (mark.type === 'underline') html = `<u>${html}</u>`;
        else if (mark.type === 'strike') html = `<s>${html}</s>`;
        else if (mark.type === 'color' && markValue(mark)) {
          html = `<span style="color:${escapeHtml(markValue(mark))}">${html}</span>`;
        } else if (mark.type === 'bg' && markValue(mark)) {
          html = `<span style="background-color:${escapeHtml(markValue(mark))}">${html}</span>`;
        } else if (mark.type === 'size' && markValue(mark)) {
          html = `<span style="font-size:${escapeHtml(markValue(mark))}">${html}</span>`;
        } else if (mark.type === 'font' && markValue(mark)) {
          html = `<span style="font-family:${escapeHtml(markValue(mark))}">${html}</span>`;
        } else if (mark.type === 'link') {
          const href = safeUrl(markValue(mark));
          if (href) html = `<a href="${escapeHtml(href)}">${html}</a>`;
        }
      }
      return html;
    })
    .join('');
}

function alignStyle(align?: string) {
  return align && align !== 'left' ? ` style="text-align:${escapeHtml(align)}"` : '';
}

export function documentToHtml(doc: CriteriaDoc | null): string {
  if (!doc?.content?.length) return '';
  return doc.content
    .map((block) => {
      if (block.type === 'table') {
        const rows = (block.rows ?? [])
          .map((row) => {
            const cells = (row.cells ?? [])
              .map((cell) => {
                const tag = cell.isHeader ? 'th' : 'td';
                const span = cell.colSpan && cell.colSpan > 1 ? ` colspan="${cell.colSpan}"` : '';
                return `<${tag}${span}>${renderInline(cell.content) || '&nbsp;'}</${tag}>`;
              })
              .join('');
            return `<tr>${cells}</tr>`;
          })
          .join('');
        return `<table><tbody>${rows}</tbody></table>`;
      }
      if (block.type === 'bulletList' || block.type === 'orderedList') {
        const tag = block.type === 'orderedList' ? 'ol' : 'ul';
        const items = (block.items ?? [])
          .map((item) => `<li>${renderInline(item.content)}</li>`)
          .join('');
        return `<${tag}>${items}</${tag}>`;
      }
      if (block.type === 'blockquote') {
        return `<blockquote>${renderInline(block.content)}</blockquote>`;
      }
      if (block.type === 'heading') {
        const tag = block.level === 3 ? 'h3' : 'h2';
        return `<${tag}${alignStyle(block.align)}>${renderInline(block.content)}</${tag}>`;
      }
      if (block.type === 'image') {
        const src = safeUrl(block.src ?? '');
        return src ? `<p><img src="${escapeHtml(src)}" alt=""></p>` : '';
      }
      return `<p${alignStyle(block.align)}>${renderInline(block.content) || '<br>'}</p>`;
    })
    .join('');
}

function inlineText(nodes: InlineNode[] | undefined): string {
  return (nodes ?? [])
    .map((node) => {
      if (node.type === 'hardBreak') return ' ';
      if (node.text) return node.text;
      if (node.content) return inlineText(node.content);
      return '';
    })
    .join('');
}

export function documentToText(doc: CriteriaDoc | null): string {
  if (!doc?.content?.length) return '';
  return doc.content
    .map((block) => {
      if (block.type === 'table') {
        return (block.rows ?? [])
          .flatMap((row) => (row.cells ?? []).map((cell) => inlineText(cell.content)))
          .join(' ');
      }
      if (block.type === 'bulletList' || block.type === 'orderedList') {
        return (block.items ?? []).map((item) => inlineText(item.content)).join(' ');
      }
      return inlineText(block.content);
    })
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function asDoc(value: unknown): CriteriaDoc | null {
  if (!value) return null;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return null;
    try {
      return asDoc(JSON.parse(trimmed));
    } catch {
      return null;
    }
  }
  if (typeof value === 'object' && Array.isArray((value as CriteriaDoc).content)) {
    return value as CriteriaDoc;
  }
  return null;
}

export function readCriteria(criteriaJson: unknown, criteriaText: unknown) {
  const doc = asDoc(criteriaJson) ?? asDoc(criteriaText);
  if (doc) {
    return { html: documentToHtml(doc), text: documentToText(doc) };
  }
  const raw = typeof criteriaText === 'string' ? criteriaText : '';
  if (/<[a-z][\s\S]*>/i.test(raw)) {
    return { html: raw, text: raw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() };
  }
  const html = raw
    ? raw
        .split(/\n+/)
        .map((line) => `<p>${escapeHtml(line)}</p>`)
        .join('')
    : '';
  return { html, text: raw.replace(/\s+/g, ' ').trim() };
}

function marksFrom(element: HTMLElement): Mark[] {
  const marks: Mark[] = [];
  const tag = element.tagName;
  if (tag === 'STRONG' || tag === 'B') marks.push({ type: 'bold' });
  if (tag === 'EM' || tag === 'I') marks.push({ type: 'italic' });
  if (tag === 'U') marks.push({ type: 'underline' });
  if (tag === 'S' || tag === 'STRIKE' || tag === 'DEL') marks.push({ type: 'strike' });
  if (tag === 'A') {
    const href = safeUrl(element.getAttribute('href') ?? '');
    if (href) marks.push({ type: 'link', value: href });
  }
  const color = element.style.color || element.getAttribute('color') || '';
  const background = element.style.backgroundColor || '';
  const size = element.style.fontSize || '';
  const font = element.style.fontFamily || element.getAttribute('face') || '';
  if (color) marks.push({ type: 'color', value: color });
  if (background) marks.push({ type: 'bg', value: background });
  if (size) marks.push({ type: 'size', value: size });
  if (font) marks.push({ type: 'font', value: font.replace(/['"]/g, '') });
  if (tag === 'FONT') {
    const fontSize = element.getAttribute('size');
    if (fontSize && !size) {
      const mapped: Record<string, string> = {
        '1': '10px',
        '2': '13px',
        '3': '14px',
        '4': '16px',
        '5': '18px',
        '6': '24px',
        '7': '32px',
      };
      marks.push({ type: 'size', value: mapped[fontSize] ?? '14px' });
    }
  }
  return marks;
}

function collectInline(node: Node, marks: Mark[]): InlineNode[] {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent ?? '';
    if (!text) return [];
    return [{ type: 'text', text, ...(marks.length ? { marks } : {}) }];
  }
  if (!(node instanceof HTMLElement)) return [];
  if (node.tagName === 'BR') return [{ type: 'hardBreak' }];
  if (node.tagName === 'IMG') {
    const src = safeUrl(node.getAttribute('src') ?? '');
    return src ? [{ type: 'image', src }] : [];
  }
  const next = [...marks, ...marksFrom(node)];
  return Array.from(node.childNodes).flatMap((child) => collectInline(child, next));
}

function alignOf(element: HTMLElement) {
  const align = element.style.textAlign;
  return align && align !== 'start' ? align : undefined;
}

function isBlock(element: HTMLElement) {
  return [
    'P',
    'DIV',
    'H1',
    'H2',
    'H3',
    'H4',
    'BLOCKQUOTE',
    'UL',
    'OL',
    'TABLE',
    'PRE',
  ].includes(element.tagName);
}

function blockFrom(element: HTMLElement): CriteriaBlock[] {
  if (element.tagName === 'TABLE') {
    return [
      {
        type: 'table',
        rows: Array.from(element.querySelectorAll('tr')).map((row) => ({
          cells: Array.from(row.children)
            .filter((cell) => cell.tagName === 'TD' || cell.tagName === 'TH')
            .map((cell) => {
              const htmlCell = cell as HTMLTableCellElement;
              return {
                ...(htmlCell.tagName === 'TH' ? { isHeader: true } : {}),
                ...(htmlCell.colSpan > 1 ? { colSpan: htmlCell.colSpan } : {}),
                content: collectInline(htmlCell, []),
              };
            }),
        })),
      },
    ];
  }
  if (element.tagName === 'UL' || element.tagName === 'OL') {
    return [
      {
        type: element.tagName === 'OL' ? 'orderedList' : 'bulletList',
        items: Array.from(element.children)
          .filter((child) => child.tagName === 'LI')
          .map((item) => ({ content: collectInline(item, []) })),
      },
    ];
  }
  if (element.tagName === 'BLOCKQUOTE') {
    return [{ type: 'blockquote', content: collectInline(element, []) }];
  }
  if (element.tagName === 'H1' || element.tagName === 'H2' || element.tagName === 'H3' || element.tagName === 'H4') {
    return [
      {
        type: 'heading',
        level: element.tagName === 'H3' || element.tagName === 'H4' ? 3 : 2,
        content: collectInline(element, []),
        ...(alignOf(element) ? { align: alignOf(element) } : {}),
      },
    ];
  }
  if (
    element.tagName === 'DIV' &&
    Array.from(element.children).some((child) => child instanceof HTMLElement && isBlock(child))
  ) {
    return blocksFrom(element);
  }
  const align = alignOf(element);
  return [
    {
      type: 'paragraph',
      content: collectInline(element, []),
      ...(align ? { align } : {}),
    },
  ];
}

function blocksFrom(root: HTMLElement): CriteriaBlock[] {
  const blocks: CriteriaBlock[] = [];
  let inline: Node[] = [];
  const flush = () => {
    if (!inline.length) return;
    const content = inline.flatMap((node) => collectInline(node, []));
    if (content.length) blocks.push({ type: 'paragraph', content });
    inline = [];
  };
  for (const child of Array.from(root.childNodes)) {
    if (child instanceof HTMLElement && isBlock(child)) {
      flush();
      blocks.push(...blockFrom(child));
    } else {
      inline.push(child);
    }
  }
  flush();
  return blocks;
}

export function htmlToCriteriaText(html: string): string {
  const parsed = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
  const root = parsed.body.firstElementChild;
  const content = root instanceof HTMLElement ? blocksFrom(root) : [];
  return JSON.stringify({
    type: 'doc',
    content: content.length ? content : [{ type: 'paragraph', content: [] }],
  });
}

export function criteriaPlainText(html: string): string {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}
