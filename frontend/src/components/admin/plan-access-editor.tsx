import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { useToast } from '@/hooks/use-toast';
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
  type PlanAccessSection,
} from '@/types/billing';

type GateMode = 'none' | 'section' | 'partial';

type DraftRule = {
  mode: GateMode;
  resource_ids: string[];
};

function blankDraft(): Record<PlanAccessSection, DraftRule> {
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

function draftFromRules(rules: PlanAccessRule[]): Record<PlanAccessSection, DraftRule> {
  const draft = blankDraft();
  for (const rule of rules) {
    draft[rule.section] = {
      mode: rule.scope,
      resource_ids: rule.resource_ids ?? rule.items.map((item) => item.resource_id),
    };
  }
  return draft;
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

export function PlanAccessEditor({
  planId,
  planName,
  canManage,
  onClose,
  onSaved,
}: {
  planId: string;
  planName: string;
  canManage: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState(blankDraft);
  const [rows, setRows] = useState(blankRows);
  const [search, setSearch] = useState<Partial<Record<PlanAccessSection, string>>>({});

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [plan, options] = await Promise.all([
          billingService.adminGetPlan(planId),
          billingService.adminAccessOptions(),
        ]);
        if (cancelled) return;
        const rules = plan.access_rules ?? [];
        setDraft(draftFromRules(rules));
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
  }, [planId]);

  const enabledCount = useMemo(
    () => PLAN_ACCESS_SECTIONS.filter((section) => draft[section].mode !== 'none').length,
    [draft],
  );

  function update(section: PlanAccessSection, patch: Partial<DraftRule>) {
    setDraft((current) => ({
      ...current,
      [section]: { ...current[section], ...patch },
    }));
  }

  function toggleId(section: PlanAccessSection, id: string) {
    const current = draft[section].resource_ids;
    update(section, {
      resource_ids: current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    });
  }

  async function save(clear = false) {
    if (!canManage) return;
    const rules = clear
      ? []
      : rulesToInput(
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
    const partialMissing = rules.find((rule) => rule.scope === 'partial' && !rule.resource_ids.length);
    if (partialMissing) {
      toast(`Select at least one ${PLAN_ACCESS_SECTION_LABELS[partialMissing.section]} row.`, 'error');
      return;
    }
    setSaving(true);
    try {
      await billingService.adminSavePlanAccess(planId, rules);
      toast(clear ? 'Plan access cleared' : 'Plan access saved');
      onSaved();
    } catch (caught) {
      toast(getErrorMessage(caught), 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-navy/40 px-4 py-6" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="plan-access-title"
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="border-b border-line px-5 py-4">
          <h2 id="plan-access-title" className="text-lg font-bold text-navy">
            Plan access
          </h2>
          <p className="mt-1 text-sm text-muted">
            {planName}. Plans are global. For each section choose no gate, the whole section, or
            selected rows. SOR rows can be a project category, chapter, or chapter item. Clearing
            access removes gating for this plan.
          </p>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {loading ? (
            <div className="flex justify-center py-16 text-muted">
              <Spinner />
            </div>
          ) : error ? (
            <p className="text-sm font-semibold text-rose-600">{error}</p>
          ) : (
            <div className="space-y-4">
              {PLAN_ACCESS_SECTIONS.map((section) => {
                const rule = draft[section];
                const needle = (search[section] ?? '').trim().toLowerCase();
                const groups = groupPlanAccessOptions(section, rows[section])
                  .map((group) => ({
                    ...group,
                    rows: group.rows.filter((row) =>
                      `${row.label} ${row.parent_label ?? ''} ${group.label}`
                        .toLowerCase()
                        .includes(needle),
                    ),
                  }))
                  .filter((group) => group.rows.length);
                return (
                  <section key={section} className="rounded-xl border border-line p-4">
                    <p className="text-sm font-bold text-navy">{PLAN_ACCESS_SECTION_LABELS[section]}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {(
                        [
                          ['none', 'No gate'],
                          ['section', 'Whole section'],
                          ['partial', 'Selected rows'],
                        ] as const
                      ).map(([mode, label]) => (
                        <button
                          key={mode}
                          type="button"
                          disabled={!canManage}
                          className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                            rule.mode === mode ? 'bg-navy text-white' : 'border border-line'
                          }`}
                          onClick={() =>
                            update(section, {
                              mode,
                              resource_ids: mode === 'partial' ? rule.resource_ids : [],
                            })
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
                            section === 'sors'
                              ? 'Search category, chapter, or item'
                              : 'Search rows'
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
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-3">
          <p className="text-xs font-semibold text-muted">{enabledCount} section rules</p>
          <div className="flex flex-wrap gap-2">
            {canManage ? (
              <Button
                variant="secondary"
                size="sm"
                disabled={saving || loading}
                onClick={() => void save(true)}
              >
                Clear gating
              </Button>
            ) : null}
            <Button variant="secondary" size="sm" onClick={onClose}>
              Close
            </Button>
            {canManage ? (
              <Button size="sm" loading={saving} disabled={loading} onClick={() => void save(false)}>
                Save access
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
