import { Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/cn';
import type { LabType } from '@/types/content';

const typeOptions: Array<{ value: 'all' | LabType; label: string }> = [
  { value: 'all', label: 'All types' },
  { value: 'government', label: 'Government' },
  { value: 'private', label: 'Private' },
];

export function LabFilters({
  search,
  labType,
  onSearchChange,
  onLabTypeChange,
  directory = false,
  searchPlaceholder = 'Search by name, address, contact...',
}: {
  search: string;
  labType: 'all' | LabType;
  onSearchChange: (value: string) => void;
  onLabTypeChange: (value: 'all' | LabType) => void;
  directory?: boolean;
  searchPlaceholder?: string;
}) {
  const [draft, setDraft] = useState(search);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setDraft(search);
  }, [search]);

  useEffect(() => {
    const handle = window.setTimeout(() => {
      if (draft !== search) onSearchChange(draft);
    }, 250);
    return () => window.clearTimeout(handle);
  }, [draft, search, onSearchChange]);

  const selected = typeOptions.find((option) => option.value === labType) ?? typeOptions[0];

  if (directory) {
    return (
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Search
            size={16}
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            type="search"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={searchPlaceholder}
            aria-label="Search labs"
            className="h-11 w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-9 text-sm outline-none transition hover:border-slate-300 focus:border-brand focus:ring-4 focus:ring-brand/15 [&::-webkit-search-cancel-button]:hidden"
          />
          {draft ? (
            <button
              type="button"
              aria-label="Clear search"
              className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-md text-muted hover:bg-slate-100 hover:text-ink"
              onClick={() => {
                setDraft('');
                onSearchChange('');
              }}
            >
              <X size={14} />
            </button>
          ) : null}
        </div>
        <select
          aria-label="Lab type"
          value={labType}
          onChange={(event) => onLabTypeChange(event.target.value as 'all' | LabType)}
          className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-ink outline-none transition hover:border-slate-300 focus:border-brand focus:ring-4 focus:ring-brand/15 sm:w-48"
        >
          {typeOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <input
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        placeholder="Search by name, address, contact..."
        aria-label="Search labs"
        className="h-11 w-full rounded-xl border border-line bg-white px-3 text-sm outline-none focus:border-brand focus:ring-4 focus:ring-brand/15"
      />
      <div className="relative max-w-xs">
        <button
          type="button"
          className={cn(
            'flex h-11 w-full items-center justify-between rounded-xl border bg-white px-3 text-left text-sm font-medium',
            open ? 'border-brand ring-4 ring-brand/15' : 'border-line',
          )}
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          {selected.label}
          <span className="text-muted">▾</span>
        </button>
        {open ? (
          <ul className="absolute z-20 mt-1 w-full overflow-hidden rounded-xl border border-line bg-white shadow-lg">
            {typeOptions.map((option) => (
              <li key={option.value}>
                <button
                  type="button"
                  className={cn(
                    'block w-full px-3 py-2.5 text-left text-sm',
                    option.value === labType
                      ? 'bg-brand text-white'
                      : 'text-ink hover:bg-slate-50',
                  )}
                  onClick={() => {
                    onLabTypeChange(option.value);
                    setOpen(false);
                  }}
                >
                  {option.label}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );
}
