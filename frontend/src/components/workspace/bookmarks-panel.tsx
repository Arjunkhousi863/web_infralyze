import { Bookmark, BookmarkX, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useBookmarks } from '@/hooks/use-bookmarks';

export function BookmarksPanel({
  title = 'Bookmarked sections',
  emptyHint = 'Bookmark pages you use often. They are saved in this browser for quick return.',
}: {
  title?: string;
  emptyHint?: string;
}) {
  const { items, remove, enabled } = useBookmarks();

  if (!enabled) return null;

  return (
    <section className="rounded-2xl border border-line bg-white p-4 sm:p-5">
      <div className="flex items-center gap-2">
        <Bookmark size={18} className="text-brand" />
        <h2 className="text-base font-extrabold text-navy">{title}</h2>
      </div>
      <p className="mt-1 text-xs text-muted">
        Stored in this browser (local cache). Not synced across devices.
      </p>

      {items.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-line bg-surface px-3 py-6 text-center text-sm text-muted">
          {emptyHint}
        </p>
      ) : (
        <ul className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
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
