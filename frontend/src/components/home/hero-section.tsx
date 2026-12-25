import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  BookOpen,
  Check,
  FileText,
  Info,
  LayoutGrid,
  Rows3,
  Search,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HomeContainer } from '@/components/home/section';
import { Button } from '@/components/ui/button';
import { product } from '@/config/site';
import { useAuth } from '@/hooks/use-auth';
import { usePermissions } from '@/hooks/use-permissions';
import { useProjectCategories } from '@/hooks/queries';
import { cn } from '@/lib/cn';
import { ADMIN_DESK_PERMS } from '@/lib/permissions';
import type { Stat } from '@/types/content';

export function HeroSection({ stats, notice }: { stats: Stat[]; notice: string }) {
  const { user } = useAuth();
  const { allPermissions, canAny } = usePermissions();
  const canOpenAdmin = allPermissions || canAny(ADMIN_DESK_PERMS);
  const categories = useProjectCategories();
  const roadBridge =
    categories.data?.find(
      (item) =>
        !item.coming_soon &&
        (item.slug.includes('road') || item.name.toLowerCase().includes('road')),
    ) ?? categories.data?.find((item) => !item.coming_soon);
  const exploreTo = roadBridge ? `/sors/${roadBridge.slug}` : '/sors';
  const secondary = user ? (canOpenAdmin ? '/admin' : '/circulars') : '/register';
  const secondaryLabel = user
    ? canOpenAdmin
      ? 'Open admin'
      : 'Continue in the library'
    : 'Create your free account';

  return (
    <section className="relative overflow-hidden border-b border-line bg-white">
      <div
        aria-hidden="true"
        className="bg-grid pointer-events-none absolute inset-0 opacity-70 [mask-image:linear-gradient(to_bottom,black,transparent_75%)]"
      />
      <HomeContainer className="relative grid items-center gap-12 pb-12 pt-12 sm:pt-16 lg:grid-cols-[32rem_minmax(0,1fr)] lg:gap-10 lg:pb-14 lg:pt-20 xl:grid-cols-[41rem_minmax(0,1fr)]">
        <div>
          <h1 className="max-w-[23.5rem] text-[2rem] font-extrabold sm:max-w-[32rem] xl:max-w-[41rem] leading-[1.1] tracking-tight text-navy sm:text-[2.75rem] xl:text-[3.5rem]">
            {product.heroTitle}
          </h1>
          <p className="mt-6 max-w-xl text-[0.9375rem] leading-7 text-muted sm:text-base xl:max-w-[38rem] xl:text-[1.0625rem] xl:leading-8">
            {product.heroBody}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to={exploreTo}>
              <Button size="lg">
                Explore road & bridge SOR <ArrowRight size={18} />
              </Button>
            </Link>
            <Link to={secondary}>
              <Button size="lg" variant="ghost" className="border border-ink bg-white">
                {secondaryLabel}
              </Button>
            </Link>
          </div>
          <p className="mt-6 flex max-w-xl gap-2 text-sm leading-6 text-muted xl:max-w-[38rem]">
            <BadgeCheck size={18} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
            {product.heroNote}
          </p>
        </div>
        <ProductPreview />
      </HomeContainer>

      {stats.length ? (
        <HomeContainer className="relative pb-12 lg:pb-16">
          <dl
            className={cn(
              'grid grid-cols-2 gap-3 sm:gap-4',
              statColumns[Math.min(stats.length, 4)],
            )}
          >
            {stats.map((stat) => {
              const Icon = statIcon(stat.label);
              return (
                <div
                  key={stat.label}
                  className="group flex flex-col rounded-2xl border border-navy bg-navy p-5 shadow-[0_10px_24px_-14px_rgba(11,27,74,0.6)] transition duration-300 ease-out hover:-translate-y-1 hover:bg-white hover:shadow-[0_18px_36px_-16px_rgba(29,78,216,0.45)] sm:p-6"
                >
                  <span className="grid h-10 w-10 place-items-center rounded-lg bg-white/10 text-sky-200 ring-1 ring-white/15 transition-colors duration-300 group-hover:bg-blue-50 group-hover:text-brand group-hover:ring-blue-100">
                    <Icon size={20} aria-hidden="true" />
                  </span>
                  <dt className="order-last mt-1 text-sm font-medium text-blue-100/80 transition-colors duration-300 group-hover:text-muted">
                    {stat.label}
                  </dt>
                  <dd className="mt-5 text-2xl font-bold tracking-tight text-white transition-colors duration-300 group-hover:text-navy sm:text-3xl">
                    {stat.value}
                  </dd>
                </div>
              );
            })}
          </dl>
          {notice ? (
            <p className="mt-4 flex gap-2 text-xs leading-5 text-muted">
              <Info size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
              {notice}
            </p>
          ) : null}
        </HomeContainer>
      ) : null}
    </section>
  );
}

function statIcon(label: string): LucideIcon {
  const text = label.toLowerCase();
  if (text.includes('categor')) return LayoutGrid;
  if (text.includes('row') || text.includes('item')) return Rows3;
  if (text.includes('circular')) return FileText;
  if (text.includes('code') || text.includes('lab') || text.includes('note')) return BookOpen;
  return BarChart3;
}

const statColumns: Record<number, string> = {
  1: 'sm:grid-cols-1',
  2: 'sm:grid-cols-2',
  3: 'sm:grid-cols-3',
  4: 'sm:grid-cols-4',
};

const previewTests = [
  { name: 'Field density', reference: 'IS 2720 (Part 28)', acceptance: '≥ 98% of MDD' },
  { name: 'Aggregate impact value', reference: 'IS 2386 (Part 4)', acceptance: '≤ 30%' },
  { name: 'Plasticity index', reference: 'IS 2720 (Part 5)', acceptance: '≤ 6' },
];

const previewQueries = ['Wet mix macadam', 'Field density test', 'Granular sub-base'];

function useTypedText(words: string[]) {
  const [wordIndex, setWordIndex] = useState(0);
  const [length, setLength] = useState(0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const word = words[wordIndex];
    const done = !deleting && length === word.length;
    const cleared = deleting && length === 0;
    const delay = done ? 1800 : cleared ? 400 : deleting ? 35 : 75;
    const timer = window.setTimeout(() => {
      if (done) setDeleting(true);
      else if (cleared) {
        setDeleting(false);
        setWordIndex((index) => (index + 1) % words.length);
      } else setLength((value) => value + (deleting ? -1 : 1));
    }, delay);
    return () => window.clearTimeout(timer);
  }, [words, wordIndex, length, deleting]);

  return words[wordIndex].slice(0, length);
}

function useCycle(count: number, interval: number) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setIndex((value) => (value + 1) % count), interval);
    return () => window.clearInterval(timer);
  }, [count, interval]);
  return index;
}

function ProductPreview() {
  const typed = useTypedText(previewQueries);
  const activeRow = useCycle(previewTests.length, 2200);

  return (
    <div className="relative mx-auto w-full max-w-xl lg:max-w-none" aria-hidden="true">
      <div className="animate-glow pointer-events-none absolute -inset-6 rounded-[2rem] bg-[radial-gradient(60%_60%_at_70%_30%,rgba(29,78,216,0.22),transparent_70%),radial-gradient(50%_50%_at_20%_80%,rgba(2,132,199,0.18),transparent_70%)] blur-2xl" />

      <div className="animate-float-slow absolute -bottom-5 -left-4 z-10 hidden items-center gap-2 rounded-xl border border-line bg-white px-3 py-2 shadow-[0_12px_30px_-12px_rgba(11,27,74,0.3)] sm:flex lg:-left-8">
        <span className="grid h-7 w-7 place-items-center rounded-lg bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
          <Check size={14} strokeWidth={3} />
        </span>
        <span className="text-xs font-semibold text-navy">Acceptance met</span>
      </div>
      <div className="animate-float absolute -right-3 -top-4 z-10 hidden items-center gap-2 rounded-xl border border-line bg-white px-3 py-2 shadow-[0_12px_30px_-12px_rgba(11,27,74,0.3)] sm:flex lg:-right-5">
        <span className="grid h-7 w-7 place-items-center rounded-lg bg-blue-50 text-brand ring-1 ring-blue-100">
          <FileText size={14} />
        </span>
        <span className="text-xs font-semibold text-navy">MoRTH 5th Rev.</span>
      </div>

      <div className="animate-float relative">
        <div className="absolute inset-x-6 -bottom-3 top-6 rounded-2xl border border-blue-100 bg-blue-50/60" />
        <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_30px_60px_-30px_rgba(11,27,74,0.4)]">
          <div className="relative overflow-hidden bg-navy px-5 py-4 sm:px-6">
            <div className="flex h-10 items-center gap-2.5 rounded-lg bg-white/10 px-3 text-sm text-blue-100/80 ring-1 ring-white/10">
              <Search size={16} className="shrink-0 text-sky-300" />
              <span className="flex min-w-0 flex-1 items-center truncate">
                {typed ? (
                  <span className="text-white">{typed}</span>
                ) : (
                  <span>Search SOR items, circulars, tests…</span>
                )}
                <span className="animate-caret ml-0.5 inline-block h-4 w-px bg-sky-300" />
              </span>
              <kbd className="grid h-5 min-w-5 place-items-center rounded border border-white/20 px-1 font-sans text-[11px] font-semibold text-blue-100/80">
                /
              </kbd>
            </div>
            <span className="animate-scan pointer-events-none absolute bottom-0 left-0 h-px w-1/4 bg-gradient-to-r from-transparent via-sky-300 to-transparent" />
          </div>

          <div className="p-5 sm:p-6">
            <p className="flex items-center gap-1.5 text-xs font-medium text-muted">
              <span>Road & Bridge SOR</span>
              <span className="text-slate-300">/</span>
              <span className="text-ink">Sub-base & base courses</span>
            </p>

            <div className="mt-4 flex items-start justify-between gap-4">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand ring-1 ring-blue-100">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                  SOR item
                </span>
                <p className="mt-2.5 text-xl font-bold tracking-tight text-navy">Wet mix macadam</p>
                <p className="mt-1 text-sm text-muted">
                  Furnish, lay, and compact graded aggregate
                </p>
              </div>
              <div className="shrink-0 rounded-xl bg-surface px-4 py-2.5 text-center ring-1 ring-line">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                  Unit
                </p>
                <p className="mt-0.5 text-base font-bold text-navy">cum</p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-1 rounded-lg bg-surface p-1 text-xs font-semibold ring-1 ring-line sm:grid-cols-4">
              <span className="rounded-md py-1.5 text-center text-muted">Scope</span>
              <span className="rounded-md py-1.5 text-center text-muted">Materials</span>
              <span className="rounded-md bg-white py-1.5 text-center text-brand shadow-sm ring-1 ring-line">
                Tests
              </span>
              <span className="hidden truncate rounded-md px-1 py-1.5 text-center text-muted sm:block">
                Opening to traffic
              </span>
            </div>

            <div className="mt-4 overflow-hidden rounded-xl border border-line">
              <div className="grid grid-cols-[1fr_auto] gap-4 bg-surface px-4 py-2 text-[10px] font-semibold uppercase tracking-wider text-muted">
                <span>Test</span>
                <span>Acceptance</span>
              </div>
              <div className="divide-y divide-line">
                {previewTests.map((test, index) => {
                  const active = index === activeRow;
                  return (
                    <div
                      key={test.name}
                      style={{ animationDelay: `${300 + index * 150}ms` }}
                      className={cn(
                        'animate-fade-up relative grid grid-cols-[1fr_auto] items-center gap-4 px-4 py-3 transition-colors duration-500',
                        active ? 'bg-blue-50/70' : 'bg-white',
                      )}
                    >
                      <span
                        className={cn(
                          'absolute inset-y-0 left-0 w-0.5 bg-brand transition-opacity duration-500',
                          active ? 'opacity-100' : 'opacity-0',
                        )}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink">{test.name}</p>
                        <p className="mt-0.5 text-xs text-muted">{test.reference}</p>
                      </div>
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold ring-1 transition duration-500',
                          active
                            ? 'scale-105 bg-emerald-600 text-white ring-emerald-600'
                            : 'bg-emerald-50 text-emerald-700 ring-emerald-100',
                        )}
                      >
                        {active ? <Check size={12} strokeWidth={3} /> : null}
                        {test.acceptance}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
