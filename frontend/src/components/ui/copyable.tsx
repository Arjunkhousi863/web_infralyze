import { Check, Copy } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/cn';
import { copyText } from '@/lib/clipboard';

export function Copyable({
  value,
  children,
  className,
  label = 'Copy',
}: {
  value: string;
  children?: ReactNode;
  className?: string;
  label?: string;
}) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const text = value?.trim() ?? '';

  async function onCopy() {
    if (!text) return;
    const ok = await copyText(text);
    if (!ok) {
      toast('Could not copy', 'error');
      return;
    }
    setCopied(true);
    toast('Copied');
    window.setTimeout(() => setCopied(false), 1200);
  }

  return (
    <span className={cn('group inline-flex max-w-full items-center gap-1.5', className)}>
      <span className="min-w-0 truncate" data-copy={text} data-copyable="">
        {children ?? (text || '—')}
      </span>
      <button
        type="button"
        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted opacity-70 transition hover:bg-slate-100 hover:text-ink group-hover:opacity-100"
        aria-label={label}
        title={label}
        disabled={!text}
        onClick={() => void onCopy()}
      >
        {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
      </button>
    </span>
  );
}
