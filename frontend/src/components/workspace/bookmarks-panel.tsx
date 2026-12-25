import { Bookmark, BookmarkX, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useBookmarks } from '@/hooks/use-bookmarks';
import { cn } from '@/lib/cn';

export function BookmarksPanel({
  title = 'Bookmarked sections',
  emptyHint = 'Bookmark pages you use often. They are saved in this browser for quick return.',
  compact = false,
}: {
  title?: string;
  emptyHint?: string;
  compact?: boolean;
}) {
  const { items, remove, enabled } = useBookmarks();

  if (!enabled) return null;

  return (
    <section
      className={cn(
        'rounded-2xl border border-line bg-white p-4 sm:p-5',
        compact && 'shadow-[0_1px_2px_rgba(15,23,42,0.04)]',
      )}
    >
      <div className="flex items-center gap-2">
        <Bookmark size={18} className="text-brand" />
        <h2 className="text-base font-extrabold text-navy">{title}</h2>
        {compact && items.length ? (
          <span className="ml-auto rounded-full bg-surface px-2 py-0.5 text-xs font-semibold text-muted ring-1 ring-line">
            {items.length}
          </span>
        ) : null}
      </div>
      <p className="mt-1 text-xs text-muted">
        Stored in this browser (local cache). Not synced across devices.
      </p>

      {items.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-line bg-surface px-4 py-8 text-center">
          {compact ? (
            <span className="mx-auto mb-3 grid h-10 w-10 place-items-center rounded-full bg-white text-brand ring-1 ring-line">
              <Bookmark size={18} />
            </span>
          ) : null}
          <p className="text-sm leading-6 text-muted">{emptyHint}</p>
        </div>
      ) : (
        <ul
          className={cn(
            'mt-4 grid gap-2',
            compact ? 'max-h-[28rem] overflow-y-auto' : 'sm:grid-cols-2 xl:grid-cols-3',
          )}
        >
          {items.map((item) => (
            <li
              key={item.path}
              className="flex items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2"
            >
              <Link
                to={item.path}
                className="min-w-0 flex-1 truncate text-sm font-semibold text-navy hover:text-brand"
                title={item.path}
              >
                {item.label}
              </Link>
              <Link
                to={item.path}
                className="grid h-8 w-8 place-items-center rounded-md text-muted hover:bg-white hover:text-ink"
                aria-label={`Open ${item.label}`}
                title="Open"
              >
                <ExternalLink size={14} />
              </Link>
              <button
                type="button"
                className="grid h-8 w-8 place-items-center rounded-md text-muted hover:bg-rose-50 hover:text-rose-600"
                aria-label={`Remove bookmark ${item.label}`}
                title="Remove"
                onClick={() => remove(item.path)}
              >
                <BookmarkX size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
