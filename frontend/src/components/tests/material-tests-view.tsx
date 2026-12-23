import { X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { RichText } from '@/components/ui/rich-text';
import { Spinner } from '@/components/ui/spinner';
import { lockBodyScroll } from '@/lib/lock-body-scroll';
import { testsService } from '@/services/tests.service';
import type { AcceptanceCriterion, ChapterItemMaterialTest } from '@/types/content';

const valueClass =
  'text-[11px] leading-4 text-[#64748b] [&_a]:font-medium [&_a]:text-[#2563eb] [&_a]:underline [&_p]:my-0';

function withSeeTableLink(value?: string | null): string | null | undefined {
  const text = value?.trim();
  if (!text) return value;
  if (/\[[^\]|]+\|[^\]]+\]/.test(text)) return text;
  return text
    .replace(/\bSee Table\b/gi, '[See Table|See Table]')
    .replace(/\bSee Summary\b/gi, '[See Summary|See Summary]');
}

function Field({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <p className="text-[11px] font-bold leading-4 text-[#0f172a]">{label}</p>
      <RichText value={withSeeTableLink(value)} className={valueClass} empty="—" />
    </div>
  );
}

function normalizeName(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

function findCriterion(
  linkName: string,
  test: ChapterItemMaterialTest | undefined,
  criteria: AcceptanceCriterion[],
): AcceptanceCriterion | null {
  const needle = normalizeName(linkName);
  if (!needle) return null;

  const exact = criteria.find((item) => normalizeName(item.name) === needle);
  if (exact) return exact;

  if (needle !== 'see table' && needle !== 'see summary') {
    const partial = criteria.find(
      (item) =>
        normalizeName(item.name).includes(needle) || needle.includes(normalizeName(item.name)),
    );
    if (partial) return partial;
  }

  if (!test) return null;
  const blob = [
    test.acceptance_criteria ?? '',
    test.reference ?? '',
    test.frequency ?? '',
    test.test_name ?? '',
  ].join(' ');
  const tableIds = blob.match(/table\s+[0-9][0-9a-z.:/-]*/gi) ?? [];
  for (const tableId of tableIds) {
    const hit = criteria.find((item) => normalizeName(item.name).includes(normalizeName(tableId)));
    if (hit) return hit;
  }
  return (
    criteria.find((item) => {
      const name = normalizeName(item.name);
      return name.length > 8 && normalizeName(blob).includes(name);
    }) ?? null
  );
}

function MaterialTestCard({ test }: { test: ChapterItemMaterialTest }) {
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-[4px] border border-[#d5def0] bg-white">
      <div className="bg-[#d9e6fb] px-2.5 py-1.5">
        <h4 className="text-[12px] font-bold leading-4 text-[#1e3a5f]">{test.test_name}</h4>
      </div>
      <div className="flex flex-1 flex-col gap-2 px-2.5 py-2">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <p className="text-[11px] font-bold leading-4 text-[#0f172a]">Type:</p>
            <p className="text-[11px] leading-4 text-[#64748b]">{test.test_type?.trim() || '—'}</p>
          </div>
          <div>
            <p className="text-[11px] font-bold leading-4 text-[#0f172a]">Method:</p>
            <p className="text-[11px] leading-4 text-[#64748b]">{test.test_method?.trim() || '—'}</p>
          </div>
        </div>
        <Field label="Frequency:" value={test.frequency} />
        <Field label="Acceptance criteria:" value={test.acceptance_criteria} />
        <Field label="Reference:" value={test.reference} />
      </div>
    </article>
  );
}

export function MaterialTestsView({
  material,
  tests,
  criteria = [],
  admin = false,
}: {
  material: string;
  tests: ChapterItemMaterialTest[];
  criteria?: AcceptanceCriterion[];
  admin?: boolean;
}) {
  const [tableOpen, setTableOpen] = useState(false);
  const [tableTitle, setTableTitle] = useState('See Table');
  const [tableBody, setTableBody] = useState<AcceptanceCriterion | null>(null);
  const [tableLoading, setTableLoading] = useState(false);
  const [tableError, setTableError] = useState('');

  const testsByName = useMemo(() => {
    const map = new Map<string, ChapterItemMaterialTest>();
    for (const test of tests) map.set(test.test_name, test);
    return map;
  }, [tests]);

  useEffect(() => {
    if (!tableOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setTableOpen(false);
    }
    document.addEventListener('keydown', onKey);
    const unlock = lockBodyScroll();
    return () => {
      document.removeEventListener('keydown', onKey);
      unlock();
    };
  }, [tableOpen]);

  async function openTable(linkName: string, testName?: string | null) {
    const test = testName ? testsByName.get(testName) : undefined;
    const match = findCriterion(linkName, test, criteria);
    setTableOpen(true);
    setTableTitle(linkName.trim() || 'See Table');
    setTableError('');
    setTableBody(match);
    if (!match) {
      setTableError('No matching acceptance criteria table was found for this link.');
      return;
    }
    setTableLoading(true);
    try {
      const fresh = await testsService.getCriterion(match.id, admin);
      setTableBody(fresh);
    } catch {
      // Keep the list payload if the detail request fails.
    } finally {
      setTableLoading(false);
    }
  }

  return (
    <section
      className="rounded-xl border border-[#d5def0] bg-[#eef3fc] p-3 sm:p-4"
      onClick={(event) => {
        const target = event.target as HTMLElement | null;
        const link = target?.closest('a');
        if (!link) return;
        const href = link.getAttribute('href') ?? '';
        const dataName = link.getAttribute('data-criteria-name');
        const queryName = href.includes('acceptance-criteria')
          ? new URL(href, window.location.origin).searchParams.get('q')
          : null;
        const linkName =
          dataName ||
          queryName ||
          (/see table/i.test(link.textContent ?? '')
            ? 'See Table'
            : /see summary/i.test(link.textContent ?? '')
              ? 'See Summary'
              : '');
        if (!linkName && href !== '#see-table') return;
        event.preventDefault();
        const testName = link.closest('article')?.querySelector('h4')?.textContent;
        void openTable(linkName || 'See Table', testName);
      }}
    >
      <p className="text-[13px] font-semibold text-[#0f172a]">Test for &apos;{material}&apos;</p>
      {tests.length ? (
        <div className="mt-3 grid items-stretch gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {tests.map((test, index) => (
            <MaterialTestCard
              key={test.id || test.test_id || `${test.test_name}-${index}`}
              test={test}
            />
          ))}
        </div>
      ) : (
        <p className="mt-3 text-sm text-muted">No tests for this material.</p>
      )}

      {tableOpen ? (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-slate-900/45 px-3 py-6"
          onClick={() => setTableOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="material-see-table-title"
            className="flex max-h-[min(86dvh,44rem)] w-full max-w-3xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
              <h2 id="material-see-table-title" className="text-sm font-bold text-navy sm:text-base">
                See Table
              </h2>
              <button
                type="button"
                className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-ink"
                aria-label="Close"
                onClick={() => setTableOpen(false)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-auto px-4 py-3 text-sm leading-6 text-ink sm:px-5">
              {tableLoading ? (
                <div className="grid place-items-center py-10 text-muted">
                  <Spinner />
                </div>
              ) : tableError ? (
                <p className="text-sm text-muted">{tableError}</p>
              ) : (
                <>
                  <p className="mb-3 text-sm font-semibold text-ink">
                    {tableBody?.name || tableTitle}
                  </p>
                  {tableBody?.criteria_html ? (
                    <div
                      className="criteria-detail [&_a]:text-brand [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:border-line [&_blockquote]:pl-3 [&_h2]:mb-2 [&_h2]:text-sm [&_h2]:font-bold [&_h3]:mb-2 [&_h3]:text-sm [&_h3]:font-bold [&_img]:max-w-full [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-1 [&_table]:my-2 [&_table]:w-full [&_table]:border-collapse [&_table]:text-xs [&_td]:border [&_td]:border-line [&_td]:px-2 [&_td]:py-1.5 [&_td]:align-top [&_th]:border [&_th]:border-line [&_th]:bg-slate-50 [&_th]:px-2 [&_th]:py-1.5 [&_th]:text-left [&_th]:font-bold [&_ul]:list-disc [&_ul]:pl-5"
                      dangerouslySetInnerHTML={{ __html: tableBody.criteria_html }}
                    />
                  ) : (
                    <p className="text-muted">{tableBody?.criteria || 'No table data available.'}</p>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
