import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Eraser,
  Image as ImageIcon,
  IndentDecrease,
  IndentIncrease,
  Italic,
  Link,
  List,
  ListOrdered,
  Quote,
  Table,
  Underline,
} from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';

const fonts = ['Manrope', 'Arial', 'Georgia', 'Times New Roman', 'Courier New'];
const sizes = [
  { label: 'Small', value: '2' },
  { label: 'Normal', value: '3' },
  { label: 'Large', value: '5' },
  { label: 'Huge', value: '6' },
];

export function RichTextEditor({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const last = useRef(value);

  useEffect(() => {
    if (!ref.current) return;
    if (ref.current.innerHTML === (value || '')) {
      last.current = value;
      return;
    }
    if (value === last.current && ref.current.innerHTML) return;
    last.current = value;
    ref.current.innerHTML = value || '';
  }, [value]);

  function emit() {
    const html = ref.current?.innerHTML ?? '';
    last.current = html;
    onChange(html);
  }

  function run(command: string, commandValue?: string) {
    ref.current?.focus();
    document.execCommand(command, false, commandValue);
    emit();
  }

  function insertLink() {
    const href = window.prompt('Link URL');
    if (!href) return;
    run('createLink', href);
  }

  function insertImage() {
    const src = window.prompt('Image URL');
    if (!src) return;
    run('insertImage', src);
  }

  function insertTable() {
    ref.current?.focus();
    document.execCommand(
      'insertHTML',
      false,
      '<table><tbody><tr><td>&nbsp;</td><td>&nbsp;</td></tr><tr><td>&nbsp;</td><td>&nbsp;</td></tr></tbody></table><p></p>',
    );
    emit();
  }

  return (
    <div className="overflow-hidden rounded-md border border-line bg-white">
      <div className="flex flex-wrap items-center gap-0.5 border-b border-line bg-slate-50 px-1.5 py-1">
        <Tool label="Quote" onClick={() => run('formatBlock', 'blockquote')}>
          <Quote size={14} />
        </Tool>
        <select
          aria-label="Font"
          className="h-7 rounded border border-line bg-white px-1 text-xs"
          defaultValue=""
          onChange={(event) => run('fontName', event.target.value)}
        >
          <option value="">Font</option>
          {fonts.map((font) => (
            <option key={font} value={font}>
              {font}
            </option>
          ))}
        </select>
        <select
          aria-label="Font size"
          className="h-7 rounded border border-line bg-white px-1 text-xs"
          defaultValue=""
          onChange={(event) => run('fontSize', event.target.value)}
        >
          <option value="">Size</option>
          {sizes.map((size) => (
            <option key={size.value} value={size.value}>
              {size.label}
            </option>
          ))}
        </select>
        <label
          className="relative grid h-7 w-7 cursor-pointer place-items-center rounded text-xs font-bold hover:bg-white"
          title="Text color"
        >
          <span className="border-b-2 border-rose-500 leading-none">A</span>
          <input
            type="color"
            aria-label="Text color"
            className="sr-only"
            defaultValue="#0f172a"
            onChange={(event) => run('foreColor', event.target.value)}
          />
        </label>
        <Tool label="Bold" onClick={() => run('bold')}>
          <Bold size={14} />
        </Tool>
        <Tool label="Italic" onClick={() => run('italic')}>
          <Italic size={14} />
        </Tool>
        <Tool label="Underline" onClick={() => run('underline')}>
          <Underline size={14} />
        </Tool>
        <Tool label="Align left" onClick={() => run('justifyLeft')}>
          <AlignLeft size={14} />
        </Tool>
        <Tool label="Align center" onClick={() => run('justifyCenter')}>
          <AlignCenter size={14} />
        </Tool>
        <Tool label="Align right" onClick={() => run('justifyRight')}>
          <AlignRight size={14} />
        </Tool>
        <Tool label="Justify" onClick={() => run('justifyFull')}>
          <AlignJustify size={14} />
        </Tool>
        <Tool label="Bulleted list" onClick={() => run('insertUnorderedList')}>
          <List size={14} />
        </Tool>
        <Tool label="Numbered list" onClick={() => run('insertOrderedList')}>
          <ListOrdered size={14} />
        </Tool>
        <Tool label="Decrease indent" onClick={() => run('outdent')}>
          <IndentDecrease size={14} />
        </Tool>
        <Tool label="Increase indent" onClick={() => run('indent')}>
          <IndentIncrease size={14} />
        </Tool>
        <Tool label="Insert table" onClick={insertTable}>
          <Table size={14} />
        </Tool>
        <Tool label="Insert image" onClick={insertImage}>
          <ImageIcon size={14} />
        </Tool>
        <Tool label="Insert link" onClick={insertLink}>
          <Link size={14} />
        </Tool>
        <Tool label="Clear formatting" onClick={() => run('removeFormat')}>
          <Eraser size={14} />
        </Tool>
      </div>
      <div
        ref={ref}
        role="textbox"
        aria-multiline="true"
        aria-label={placeholder || 'Acceptance criteria'}
        contentEditable
        data-placeholder={placeholder}
        className="rich-editor min-h-28 max-h-52 overflow-auto px-3 py-2 text-sm leading-6 outline-none [&_blockquote]:border-l-2 [&_blockquote]:border-line [&_blockquote]:pl-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_table]:w-full [&_table]:border-collapse [&_td]:border [&_td]:border-line [&_td]:px-2 [&_td]:py-1 [&_th]:border [&_th]:border-line [&_th]:bg-slate-50 [&_th]:px-2 [&_th]:py-1 [&_ul]:list-disc [&_ul]:pl-5"
        onInput={emit}
        suppressContentEditableWarning
      />
    </div>
  );
}

function Tool({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      className="grid h-7 w-7 place-items-center rounded text-slate-600 hover:bg-white hover:text-ink"
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
