import { Lock, Search } from 'lucide-react';
import { LockedContentDialog, useLockedPrompt } from '@/components/billing/locked-content';
import { useEffect, useId, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/use-auth';
import { usePermissions } from '@/hooks/use-permissions';
import { ADMIN_DESK_PERMS, PERM } from '@/lib/permissions';
import { isStaff } from '@/lib/roles';
import { cn } from '@/lib/cn';
import {
  bestDestination,
  globalKindLabel,
  searchSite,
  type GlobalSearchHit,
} from '@/services/global-search';

export function GlobalSearch({
  variant = 'desktop',
  onNavigate,
}: {
  variant?: 'desktop' | 'mobile';
  onNavigate?: () => void;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, status } = useAuth();
  const signedIn = status === 'authenticated';
  const { can, canAny } = usePermissions();
  const admin = canAny(ADMIN_DESK_PERMS);
  const staff = (signedIn && isStaff(user?.role)) || can(PERM.testsAccess);
  const listId = useId();
  const rootRef = useRef<HTMLFormElement>(null);
  const [query, setQuery] = useState('');
  const locked = useLockedPrompt();
  const [results, setResults] = useState<GlobalSearchHit[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(0);
  const [searched, setSearched] = useState('');

  useEffect(() => {
    setOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      setOpen(false);
      setLoading(false);
      setSearched('');
      return;
    }
    let cancelled = false;
    setLoading(true);
    const handle = window.setTimeout(() => {
      void searchSite(q, { signedIn, admin, staff })
        .then((hits) => {
          if (cancelled) return;
          setResults(hits);
          setSearched(q);
          setActive(0);
          setOpen(true);
          setLoading(false);
        })
        .catch(() => {
          if (cancelled) return;
          setResults([]);
          setSearched(q);
          setLoading(false);
          setOpen(true);
        });
    }, 180);
    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, [query, signedIn, admin, staff]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  async function go(href: string, hit?: GlobalSearchHit | null) {
    setOpen(false);
    onNavigate?.();
    if (hit?.locked) {
      locked.showLocked({
        title: hit.title,
        section: hit.section || 'sors',
        plans: hit.plans ?? [],
      });
      return;
    }
    navigate(href);
  }

  async function submitSearch(event: FormEvent) {
    event.preventDefault();
    const q = query.trim();
    if (q.length < 2) return;
    const hits = searched === q && !loading ? results : await searchSite(q, { signedIn, admin, staff });
    const chosen = open && hits[active] && searched === q ? hits[active] : null;
    const chosenHit = chosen ?? hits.find((hit) => hit.href === bestDestination(q, hits)) ?? null;
    await go(chosenHit?.href ?? bestDestination(q, hits), chosenHit);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape') {
      setOpen(false);
      return;
    }
    if (!open || !results.length) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActive((index) => (index + 1) % results.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((index) => (index - 1 + results.length) % results.length);
    }
  }

  const visible = results.slice(0, 8);

  return (
    <>
    <form
      ref={rootRef}
      onSubmit={(event) => void submitSearch(event)}
      className={cn('relative', variant === 'desktop' ? 'ml-auto hidden min-w-0 md:block md:w-52 lg:w-44 xl:w-64' : 'mb-3 md:hidden')}
      role="search"
    >
      <label className="relative block">
        <span className="sr-only">Search the site</span>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onFocus={() => {
            if (query.trim().length >= 2) setOpen(true);
          }}
          onKeyDown={onKeyDown}
          placeholder={variant === 'desktop' ? 'Search the site…' : 'Search the site'}
          aria-label="Search the site"
          aria-autocomplete="list"
          aria-controls={listId}
          aria-expanded={open}
          autoComplete="off"
          className={
            variant === 'desktop'
              ? 'peer h-10 w-full rounded-full border border-line bg-surface pl-9 pr-3 text-sm text-ink outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-brand focus:bg-white focus:ring-4 focus:ring-brand/15'
              : 'h-11 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink outline-none placeholder:text-slate-400 focus:border-brand focus:bg-white focus:ring-4 focus:ring-brand/15'
          }
        />
        {variant === 'desktop' ? (
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted peer-focus:text-brand"
          />
        ) : null}
      </label>
      {open ? (
        <div
          id={listId}
          role="listbox"
          className={cn(
            'absolute top-[calc(100%+0.4rem)] z-[60] max-h-80 overflow-auto rounded-lg border border-line bg-white py-1 shadow-xl',
            variant === 'desktop' ? 'right-0 w-[min(22rem,calc(100vw-2rem))]' : 'left-0 right-0',
          )}
        >
          {loading && !results.length ? (
            <p className="px-3 py-3 text-sm text-muted">Searching…</p>
          ) : visible.length ? (
            visible.map((hit, index) => (
              <Link
                key={`${hit.kind}-${hit.id}`}
                to={hit.locked ? location.pathname : hit.href}
                role="option"
                aria-selected={index === active}
                className={cn(
                  'block cursor-pointer px-3 py-2',
                  index === active ? 'bg-blue-50' : 'hover:bg-slate-50',
                )}
                onMouseEnter={() => setActive(index)}
                onClick={(event) => {
                  if (hit.locked) {
                    event.preventDefault();
                    void go(hit.href, hit);
                    return;
                  }
                  setOpen(false);
                  onNavigate?.();
                }}
              >
                <span className="block text-[11px] font-bold uppercase tracking-wide text-brand">
                  {globalKindLabel(hit.kind)}
                  {hit.locked ? <Lock size={11} className="ml-1 inline" /> : null}
                </span>
                <span className="mt-0.5 block truncate text-sm font-semibold text-navy">{hit.title}</span>
                <span className="block truncate text-xs text-muted">{hit.subtitle}</span>
              </Link>
            ))
          ) : (
            <p className="px-3 py-3 text-sm text-muted">No matches on the site</p>
          )}
          {query.trim().length >= 2 ? (
            <Link
              to={`/search?q=${encodeURIComponent(query.trim())}`}
              className="block cursor-pointer border-t border-line px-3 py-2 text-xs font-semibold text-brand hover:bg-slate-50"
              onClick={() => {
                setOpen(false);
                onNavigate?.();
              }}
            >
              See all results
            </Link>
          ) : null}
        </div>
      ) : null}
    </form>
    <LockedContentDialog prompt={locked.prompt} onClose={locked.closeLocked} />
    </>
  );
}
