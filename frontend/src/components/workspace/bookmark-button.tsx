import { Bookmark, BookmarkCheck } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useBookmarks } from '@/hooks/use-bookmarks';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/cn';

function labelForPath(pathname: string): string {
  if (pathname === '/' || pathname === '') return 'Home';
  if (pathname === '/admin') return 'Admin dashboard';
  const parts = pathname.split('/').filter(Boolean);
  const last = parts[parts.length - 1] || pathname;
  return last
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function BookmarkButton({
  className,
  label,
  compact = false,
}: {
  className?: string;
  label?: string;
  compact?: boolean;
}) {
  const location = useLocation();
  const toast = useToast();
  const { enabled, has, toggle } = useBookmarks();
  const path = `${location.pathname}${location.search}` || '/';
  const bookmarked = has(path);
  const displayLabel = label || document.title.replace(/\s·\sInfralyze$/i, '') || labelForPath(location.pathname);

  if (!enabled) return null;

  return (
    <button
      type="button"
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-full border border-line bg-white text-sm font-semibold text-ink hover:bg-slate-50',
        compact ? 'h-10 w-10' : 'h-10 px-3',
        bookmarked && 'border-brand/30 bg-blue-50 text-brand',
        className,
      )}
      title={bookmarked ? 'Remove bookmark' : 'Bookmark this page'}
      aria-label={bookmarked ? 'Remove bookmark' : 'Bookmark this page'}
      aria-pressed={bookmarked}
      onClick={() => {
        const result = toggle(path, displayLabel);
        toast(result.added ? 'Page bookmarked' : 'Bookmark removed');
      }}
    >
      {bookmarked ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}
      {compact ? null : <span>{bookmarked ? 'Bookmarked' : 'Bookmark'}</span>}
    </button>
  );
}
