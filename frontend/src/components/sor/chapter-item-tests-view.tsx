import { ChevronDown, ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { RichText } from '@/components/ui/rich-text';
import type { ChapterItemTest, ChapterItemTestGroup } from '@/types/content';

function TestCard({ test }: { test: ChapterItemTest }) {
  return (
    <article className="rounded-xl border border-emerald-200 bg-white p-3 shadow-sm sm:p-4">
      <h4 className="text-sm font-extrabold text-navy">{test.test_name}</h4>
      <p className="mt-1 text-xs text-muted">
        Type: {test.test_type?.trim() || '—'}
        {test.test_method?.trim() ? ` · Method: ${test.test_method}` : ''}
      </p>
      <dl className="mt-3 space-y-2 text-sm">
        <div>
          <dt className="text-xs font-bold uppercase tracking-wide text-muted">Frequency</dt>
          <dd className="mt-0.5 text-ink">
            <RichText value={test.frequency} className="text-sm" />
          </dd>
        </div>
        <div>
          <dt className="text-xs font-bold uppercase tracking-wide text-muted">
            Acceptance criteria
          </dt>
          <dd className="mt-0.5 text-ink">
            <RichText value={test.acceptance_criteria} className="text-sm" />
          </dd>
        </div>
        <div>
          <dt className="text-xs font-bold uppercase tracking-wide text-muted">Reference</dt>
          <dd className="mt-0.5 text-ink">
            <RichText value={test.reference} className="text-sm" />
          </dd>
        </div>
        {test.remark?.trim() ? (
          <div>
            <dt className="text-xs font-bold uppercase tracking-wide text-muted">Remark</dt>
            <dd className="mt-0.5 text-ink">
              <RichText value={test.remark} className="text-sm" />
            </dd>
          </div>
        ) : null}
      </dl>
    </article>
  );
}

function GroupAccordion({
  label,
  groups,
  open,
  onToggle,
}: {
  label: string;
  groups: ChapterItemTestGroup[];
  open: Set<string>;
  onToggle: (key: string) => void;
}) {
  if (!groups.length) return null;

  return (
    <div className="mt-3">
      <p className="text-xs font-bold uppercase tracking-wide text-muted">{label}</p>
      <ul className="mt-2 space-y-2">
        {groups.map((group) => {
          const key = `${label}::${group.group_value}`;
          const expanded = open.has(key);
          const prefix = label.toLowerCase().includes('construction')
            ? 'Test during'
            : 'Test for';
          return (
            <li key={key} className="overflow-hidden rounded-xl border border-emerald-200 bg-white">
              <button
                type="button"
                className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left hover:bg-emerald-50/60"
                onClick={() => onToggle(key)}
                aria-expanded={expanded}
              >
                <span className="text-sm font-semibold text-ink">
                  {prefix} &apos;{group.group_value}&apos;
                </span>
                {expanded ? (
                  <ChevronDown size={16} className="shrink-0 text-muted" />
                ) : (
                  <ChevronRight size={16} className="shrink-0 text-muted" />
                )}
              </button>
              {expanded ? (
                <div className="border-t border-emerald-100 bg-emerald-50/40 p-3">
                  {group.tests.length ? (
                    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                      {group.tests.map((test) => (
                        <TestCard key={test.id} test={test} />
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
}: {
  groups: ChapterItemTestGroup[];
  materials?: string[];
  operations?: string[];
}) {
  const [open, setOpen] = useState<Set<string>>(() => new Set());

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
        // Fall back: put everything under materials when item has no tags yet
        material.push(normalized);
      } else {
        other.push(normalized);
      }
    }

    // Ensure tagged groups without tests still appear when present on the item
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
    <section className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 sm:p-5">
      <span className="inline-flex rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white">
        Quality Control Tests
      </span>
      <GroupAccordion
        label="Test for Materials"
        groups={materialGroups}
        open={open}
        onToggle={toggle}
      />
      <GroupAccordion
        label="Test during Construction Operations"
        groups={operationGroups}
        open={open}
        onToggle={toggle}
      />
      <GroupAccordion label="Other groups" groups={otherGroups} open={open} onToggle={toggle} />
    </section>
  );
}
