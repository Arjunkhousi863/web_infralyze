import { useEffect, useMemo, useState } from 'react';
import { Spinner } from '@/components/ui/spinner';
import { getErrorMessage } from '@/lib/errors';
import {
  PLAN_ACCESS_SECTION_LABELS,
  groupPlanAccessOptions,
  rulesToInput,
} from '@/lib/plan-access';
import { billingService } from '@/services/billing.service';
import {
  PLAN_ACCESS_SECTIONS,
  type PlanAccessOption,
  type PlanAccessRule,
  type PlanAccessRuleInput,
  type PlanAccessSection,
} from '@/types/billing';

type GateMode = 'none' | 'section' | 'partial';

type DraftRule = {
  mode: GateMode;
  resource_ids: string[];
};

export function blankAccessDraft(): Record<PlanAccessSection, DraftRule> {
  return {
    sors: { mode: 'none', resource_ids: [] },
    chapters: { mode: 'none', resource_ids: [] },
    chapter_items: { mode: 'none', resource_ids: [] },
    circulars: { mode: 'none', resource_ids: [] },
    tests: { mode: 'none', resource_ids: [] },
    labs: { mode: 'none', resource_ids: [] },
    acceptance_criteria: { mode: 'none', resource_ids: [] },
  };
}

export function accessDraftFromRules(rules: PlanAccessRule[] | undefined): Record<PlanAccessSection, DraftRule> {
  const draft = blankAccessDraft();
  for (const rule of rules ?? []) {
    draft[rule.section] = {
      mode: rule.scope,
      resource_ids: rule.resource_ids ?? rule.items.map((item) => item.resource_id),
    };
  }
  return draft;
}

export function accessRulesFromDraft(
  draft: Record<PlanAccessSection, DraftRule>,
): PlanAccessRuleInput[] {
  return rulesToInput(
    PLAN_ACCESS_SECTIONS.flatMap((section) => {
      const rule = draft[section];
      if (rule.mode === 'none') return [];
      return [
        {
          section,
          scope: rule.mode,
          items: [],
          resource_ids: rule.mode === 'partial' ? rule.resource_ids : [],
        },
      ];
    }),
  );
}

export function missingPartialSection(
  rules: PlanAccessRuleInput[],
): PlanAccessSection | null {
  return rules.find((rule) => rule.scope === 'partial' && !rule.resource_ids.length)?.section ?? null;
}

function blankRows(): Record<PlanAccessSection, PlanAccessOption[]> {
  return {
    sors: [],
    chapters: [],
    chapter_items: [],
    circulars: [],
    tests: [],
    labs: [],
    acceptance_criteria: [],
  };
}

export function PlanAccessFields({
  draft,
  canManage,
  onChange,
}: {
  draft: Record<PlanAccessSection, DraftRule>;
  canManage: boolean;
  onChange: (draft: Record<PlanAccessSection, DraftRule>) => void;
}) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState(blankRows);
  const [search, setSearch] = useState<Partial<Record<PlanAccessSection, string>>>({});

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const options = await billingService.adminAccessOptions();
        if (cancelled) return;
        setRows({
          sors: options.options.sors ?? [],
          chapters: options.options.chapters ?? [],
          chapter_items: options.options.chapter_items ?? [],
          circulars: options.options.circulars ?? [],
          tests: options.options.tests ?? [],
          labs: options.options.labs ?? [],
          acceptance_criteria: options.options.acceptance_criteria ?? [],
        });
      } catch (caught) {
        if (!cancelled) setError(getErrorMessage(caught));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const enabledCount = useMemo(
    () => PLAN_ACCESS_SECTIONS.filter((section) => draft[section].mode !== 'none').length,
    [draft],
  );

  function update(section: PlanAccessSection, patch: Partial<DraftRule>) {
    onChange({
      ...draft,
      [section]: { ...draft[section], ...patch },
    });
  }

  function toggleId(section: PlanAccessSection, id: string) {
    const current = draft[section].resource_ids;
    update(section, {
      resource_ids: current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    });
  }

  return (
    <div className="md:col-span-2">
      <h3 className="text-base font-extrabold text-navy">Plan access</h3>
      <p className="mt-1 text-sm text-muted">
        For each section, choose the whole section or selected rows. Click the selected option again
        to remove that rule. Sections without a selection have no access rule in this plan. SOR rows
        can be a project category, chapter, or chapter item, grouped by parent.
      </p>
      {loading ? (
        <div className="flex justify-center py-10 text-muted">
          <Spinner />
        </div>
      ) : error ? (
        <p className="mt-3 text-sm font-semibold text-rose-600">{error}</p>
      ) : (
        <div className="mt-3 space-y-3">
          {PLAN_ACCESS_SECTIONS.map((section) => {
            const rule = draft[section];
            const needle = (search[section] ?? '').trim().toLowerCase();
            const groups = groupPlanAccessOptions(section, rows[section])
              .map((group) => ({
                ...group,
                rows: group.rows.filter((row) =>
                  `${row.label} ${row.parent_label ?? ''} ${group.label}`.toLowerCase().includes(needle),
                ),
              }))
              .filter((group) => group.rows.length);
            return (
              <section key={section} className="rounded-xl border border-line p-4">
                <p className="text-sm font-bold text-navy">{PLAN_ACCESS_SECTION_LABELS[section]}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {(
                    [
                      ['section', 'Whole section'],
                      ['partial', 'Selected rows'],
                    ] as const
                  ).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      disabled={!canManage}
                      aria-pressed={rule.mode === mode}
                      title={rule.mode === mode ? 'Click again to remove this rule' : undefined}
                      className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                        rule.mode === mode ? 'bg-navy text-white' : 'border border-line'
                      }`}
                      onClick={() =>
                        update(
                          section,
                          rule.mode === mode
                            ? { mode: 'none', resource_ids: [] }
                            : {
                                mode,
                                resource_ids: mode === 'partial' ? rule.resource_ids : [],
                              },
                        )
                      }
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {rule.mode === 'partial' ? (
                  <div className="mt-3">
                    <input
                      value={search[section] ?? ''}
                      onChange={(event) =>
                        setSearch((current) => ({ ...current, [section]: event.target.value }))
                      }
                      placeholder={
                        section === 'sors' ? 'Search category, chapter, or item' : 'Search rows'
                      }
                      className="h-9 w-full rounded-md border border-line px-3 text-sm outline-none focus:border-brand"
                    />
                    <p className="mt-2 text-xs font-semibold text-muted">
                      {rule.resource_ids.length} selected
                    </p>
                    <div className="mt-2 max-h-56 overflow-y-auto rounded-md border border-line">
                      {groups.length ? (
                        groups.map((group) => (
                          <div key={`${section}-${group.key}`}>
                            {group.label ? (
                              <p className="sticky top-0 bg-slate-50 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-muted">
                                {group.label}
                              </p>
                            ) : null}
                            {group.rows.map((row) => (
                              <label
                                key={`${section}-${row.id}`}
                                className="flex cursor-pointer items-start gap-2 border-b border-line px-3 py-2 text-sm last:border-b-0 hover:bg-slate-50"
                              >
                                <input
                                  type="checkbox"
                                  className="mt-0.5"
                                  checked={rule.resource_ids.includes(row.id)}
                                  disabled={!canManage}
                                  onChange={() => toggleId(section, row.id)}
                                />
                                <span>
                                  <span className="font-semibold text-ink">{row.label}</span>
                                  {row.resource_type ? (
                                    <span className="mt-0.5 block text-xs text-muted">
                                      {row.resource_type.replaceAll('_', ' ')}
                                    </span>
                                  ) : null}
                                </span>
                              </label>
                            ))}
                          </div>
                        ))
                      ) : (
                        <p className="px-3 py-4 text-sm text-muted">No matching rows.</p>
                      )}
                    </div>
                  </div>
                ) : null}
              </section>
            );
          })}
          <p className="text-xs font-semibold text-muted">{enabledCount} section rules</p>
        </div>
      )}
    </div>
  );
}
