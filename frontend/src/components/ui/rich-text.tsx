import { formatInlineRichHtml, formatRichHtml } from '@/lib/format-rich-text';
import { cn } from '@/lib/cn';

export function RichText({
  value,
  className,
  empty = '—',
}: {
  value?: string | null;
  className?: string;
  empty?: string;
}) {
  const html = formatRichHtml(value);
  if (!html) {
    return <p className={cn('text-sm text-muted', className)}>{empty}</p>;
  }
  return (
    <div
      className={cn(
        'prose prose-sm max-w-none text-sm leading-6 text-ink [&_a]:text-brand [&_p]:my-2 [&_strong]:font-bold',
        className,
      )}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

export function InlineRichText({
  value,
  className,
  empty = '—',
}: {
  value?: string | null;
  className?: string;
  empty?: string;
}) {
  const html = formatInlineRichHtml(value);
  if (!html) {
    return <span className={cn('text-muted', className)}>{empty}</span>;
  }
  return (
    <span
      className={cn('[&_strong]:font-bold', className)}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
