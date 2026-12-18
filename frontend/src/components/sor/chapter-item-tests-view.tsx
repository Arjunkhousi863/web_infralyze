import { ChevronDown, ChevronRight, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { RichText } from '@/components/ui/rich-text';
import { Spinner } from '@/components/ui/spinner';
import { lockBodyScroll } from '@/lib/lock-body-scroll';
import { testsService } from '@/services/tests.service';
import type {
  AcceptanceCriterion,
  ChapterItemTest,
  ChapterItemTestGroup,
} from '@/types/content';

const valueClass =
  'text-[11px] leading-4 text-[#64748b] [&_a]:font-medium [&_a]:text-[#2563eb] [&_a]:underline [&_p]:my-0';

function withSeeTableLink(value?: string | null): string | null | undefined {
  const text = value?.trim();
  if (!text) return value;
  if (/\[[^\]|]+\|[^\]]+\]/.test(text)) return text;
  return text.replace(/\bSee Table\b/gi, '[See Table|See Table]');
}

function Field({
  label,
  value,
  testId,
}: {
  label: string;
  value?: string | null;
  testId: string;
}) {
  return (
    <div data-test-id={testId}>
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
  test: ChapterItemTest | undefined,
  criteria: AcceptanceCriterion[],
): AcceptanceCriterion | null {
  const needle = normalizeName(linkName);
  if (!needle) return null;

  const exact = criteria.find((item) => normalizeName(item.name) === needle);
  if (exact) return exact;

  if (needle !== 'see table') {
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
    test.remark ?? '',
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

function TestCard({
  test,
  detailsLocked,
  loginHref,
}: {
  test: ChapterItemTest;
  detailsLocked: boolean;
  loginHref: string;
}) {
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

        {detailsLocked ? (
          <p className="text-[11px] leading-4 text-[#64748b]">
            <Link to={loginHref} className="font-semibold text-[#2563eb] hover:underline">
              Log in
            </Link>{' '}
            to see Frequency, Acceptance criteria, Reference.
          </p>
        ) : (
          <>
            <Field label="Frequency:" value={test.frequency} testId={test.id} />
            <Field label="Acceptance criteria:" value={test.acceptance_criteria} testId={test.id} />
            <Field label="Reference:" value={test.reference} testId={test.id} />
            {test.remark?.trim() ? (
              <Field label="Remark:" value={test.remark} testId={test.id} />
            ) : null}
          </>
        )}
      </div>
    </article>
  );
}

function GroupAccordion({
  label,
  groups,
  open,
  onToggle,
  detailsLocked,
  loginHref,
}: {
  label: string;
  groups: ChapterItemTestGroup[];
  open: Set<string>;
  onToggle: (key: string) => void;
  detailsLocked: boolean;
  loginHref: string;
}) {
  if (!groups.length) return null;

  return (
    <div className="mt-3">
      <p className="text-[11px] font-bold uppercase tracking-wide text-[#64748b]">{label}</p>
      <ul className="mt-2 space-y-2">
        {groups.map((group) => {
          const key = `${label}::${group.group_value}`;
          const expanded = open.has(key);
          const prefix = label.toLowerCase().includes('construction')
            ? 'Test during'
            : 'Test for';
          return (
            <li key={key} className="overflow-hidden rounded-[4px] border border-[#d5def0] bg-white">
              <button
                type="button"
                className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left hover:bg-[#f8fafc]"
                onClick={() => onToggle(key)}
                aria-expanded={expanded}
              >
                <span className="text-[13px] font-semibold text-[#0f172a]">
                  {prefix} &apos;{group.group_value}&apos;
                </span>
                {expanded ? (
                  <ChevronDown size={16} className="shrink-0 text-[#64748b]" />
                ) : (
                  <ChevronRight size={16} className="shrink-0 text-[#64748b]" />
                )}
              </button>
              {expanded ? (
                <div className="border-t border-[#d5def0] bg-[#eef3fc] p-2.5">
                  {group.tests.length ? (
                    <div className="grid items-stretch gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                      {group.tests.map((test) => (
                        <TestCard
                          key={test.id}
                          test={test}
                          detailsLocked={detailsLocked}
                          loginHref={loginHref}
                        />
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted">No tests linked in this group yet.</p>
                  )}
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function ChapterItemTestsView({
  groups,
  materials = [],
  operations = [],
  detailsLocked = false,
  loginHref = '/login',
  criteria = [],
  admin = false,
}: {
  groups: ChapterItemTestGroup[];
  materials?: string[];
  operations?: string[];
  detailsLocked?: boolean;
  loginHref?: string;
  criteria?: AcceptanceCriterion[];
  admin?: boolean;
}) {
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const [tableOpen, setTableOpen] = useState(false);
  const [tableTitle, setTableTitle] = useState('See Table');
  const [tableBody, setTableBody] = useState<AcceptanceCriterion | null>(null);
  const [tableLoading, setTableLoading] = useState(false);
  const [tableError, setTableError] = useState('');

  const testsById = useMemo(() => {
    const map = new Map<string, ChapterItemTest>();
    for (const group of groups) {
      for (const test of group.tests ?? []) map.set(test.id, test);
    }
    return map;
  }, [groups]);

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

  async function openTable(linkName: string, testId?: string | null) {
    const test = testId ? testsById.get(testId) : undefined;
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

  const materialSet = useMemo(
    () => new Set(materials.map((name) => name.trim()).filter(Boolean)),
    [materials],
  );
  const operationSet = useMemo(
    () => new Set(operations.map((name) => name.trim()).filter(Boolean)),
    [operations],
  );

  const { materialGroups, operationGroups, otherGroups } = useMemo(() => {
    const material: ChapterItemTestGroup[] = [];
    const operation: ChapterItemTestGroup[] = [];
    const other: ChapterItemTestGroup[] = [];

    for (const group of groups) {
      const value = group.group_value?.trim() || 'Ungrouped';
      const normalized = { ...group, group_value: value, tests: group.tests ?? [] };
      if (materialSet.has(value)) material.push(normalized);
      else if (operationSet.has(value)) operation.push(normalized);
      else if (materialSet.size === 0 && operationSet.size === 0) {
        material.push(normalized);
      } else {
        other.push(normalized);
      }
    }

    for (const name of materials) {
      if (!material.some((group) => group.group_value === name)) {
        material.push({ group_value: name, tests: [] });
      }
    }
    for (const name of operations) {
      if (!operation.some((group) => group.group_value === name)) {
        operation.push({ group_value: name, tests: [] });
      }
    }

    return { materialGroups: material, operationGroups: operation, otherGroups: other };
  }, [groups, materials, operations, materialSet, operationSet]);

  useEffect(() => {
    const next = new Set<string>();
    const collect = (label: string, list: ChapterItemTestGroup[]) => {
      for (const group of list) {
        if (group.tests.length) next.add(`${label}::${group.group_value}`);
      }
    };
    collect('Test for Materials', materialGroups);
    collect('Test during Construction Operations', operationGroups);
    collect('Other groups', otherGroups);
    setOpen(next);
  }, [materialGroups, operationGroups, otherGroups]);

  const hasAny =
    materialGroups.some((group) => group.tests.length) ||
    operationGroups.some((group) => group.tests.length) ||
    otherGroups.some((group) => group.tests.length) ||
    materials.length > 0 ||
    operations.length > 0;

  if (!hasAny) return null;

  function toggle(key: string) {
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  return (
    <section
      className="mt-4 rounded-xl border border-[#bbf7d0] bg-[#f0fdf4] p-4 sm:p-5"
      onClick={(event) => {
        const target = event.target as HTMLElement | null;
        const link = target?.closest('a');
        if (!link) return;
        const href = link.getAttribute('href') ?? '';
        const dataName = link.getAttribute('data-criteria-name');
        const queryName = href.includes('acceptance-criteria')
          ? new URL(href, window.location.origin).searchParams.get('q')
          : null;
        const linkName = dataName || queryName || ( /see table/i.test(link.textContent ?? '') ? 'See Table' : '');
        if (!linkName && href !== '#see-table') return;
        event.preventDefault();
        const testId = link.closest('[data-test-id]')?.getAttribute('data-test-id');
        void openTable(linkName || 'See Table', testId);
      }}
    >
      <span className="inline-flex rounded-md bg-[#22c55e] px-2.5 py-1 text-xs font-bold text-white">
        Quality Control Tests
      </span>
      <GroupAccordion
        label="Test for Materials"
        groups={materialGroups}
        open={open}
        onToggle={toggle}
        detailsLocked={detailsLocked}
        loginHref={loginHref}
      />
      <GroupAccordion
        label="Test during Construction Operations"
        groups={operationGroups}
        open={open}
        onToggle={toggle}
        detailsLocked={detailsLocked}
        loginHref={loginHref}
      />
      <GroupAccordion
        label="Other groups"
        groups={otherGroups}
        open={open}
        onToggle={toggle}
        detailsLocked={detailsLocked}
        loginHref={loginHref}
      />

      {tableOpen ? (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-slate-900/45 px-3 py-6"
          onClick={() => setTableOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="see-table-title"
            className="flex max-h-[min(86dvh,44rem)] w-full max-w-3xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
              <h2 id="see-table-title" className="text-sm font-bold text-navy sm:text-base">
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
