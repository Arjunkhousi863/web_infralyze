import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { useToast } from '@/hooks/use-toast';
import { getErrorMessage } from '@/lib/errors';
import { PLAN_ACCESS_SECTION_LABELS, rulesToInput } from '@/lib/plan-access';
import { chapterItemsService } from '@/services/chapter-items.service';
import { chaptersService } from '@/services/chapters.service';
import { circularsService } from '@/services/circulars.service';
import { labsService } from '@/services/labs.service';
import { projectCategoriesService } from '@/services/project-categories.service';
import { testsService } from '@/services/tests.service';
import { billingService } from '@/services/billing.service';
import {
  PLAN_ACCESS_SECTIONS,
  type PlanAccessRule,
  type PlanAccessScope,
  type PlanAccessSection,
} from '@/types/billing';

type DraftRule = {
  enabled: boolean;
  scope: PlanAccessScope;
  resource_ids: string[];
};

type PickerRow = {
  id: string;
  label: string;
  group: string;
};

function blankDraft(): Record<PlanAccessSection, DraftRule> {
  return {
    sors: { enabled: false, scope: 'section', resource_ids: [] },
    chapters: { enabled: false, scope: 'section', resource_ids: [] },
    chapter_items: { enabled: false, scope: 'section', resource_ids: [] },
    circulars: { enabled: false, scope: 'section', resource_ids: [] },
    tests: { enabled: false, scope: 'section', resource_ids: [] },
    labs: { enabled: false, scope: 'section', resource_ids: [] },
    acceptance_criteria: { enabled: false, scope: 'section', resource_ids: [] },
  };
}

function draftFromRules(rules: PlanAccessRule[]): Record<PlanAccessSection, DraftRule> {
  const draft = blankDraft();
  for (const rule of rules) {
    draft[rule.section] = {
      enabled: true,
      scope: rule.scope,
      resource_ids: rule.resource_ids ?? rule.items.map((item) => item.resource_id),
    };
  }
  return draft;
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
  const [rows, setRows] = useState<Record<PlanAccessSection, PickerRow[]>>({
    sors: [],
    chapters: [],
    chapter_items: [],
    circulars: [],
    tests: [],
    labs: [],
    acceptance_criteria: [],
  });
  const [search, setSearch] = useState<Partial<Record<PlanAccessSection, string>>>({});

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [access, categories, chapters, items, circulars, tests, labs, criteria] =
          await Promise.all([
            billingService.adminPlanAccess(planId),
            projectCategoriesService.listAdmin(),
            chaptersService.list(true),
            chapterItemsService.list(true),
            circularsService.list(true),
            testsService.listTests(true),
            labsService.listAdmin(),
            testsService.listCriteria(true),
          ]);
        if (cancelled) return;
        setDraft(draftFromRules(access.rules));
        setRows({
          sors: [
            ...categories.map((item) => ({
              id: item.id,
              label: item.name,
              group: 'Project category',
            })),
            ...chapters.map((item) => ({
              id: item.id,
              label: `${item.chapter_number} ${item.title}`,
              group: item.project_category_name || 'Chapter',
            })),
            ...items.map((item) => ({
              id: item.id,
              label: `${item.item_number} ${item.title}`,
              group: item.chapter_title || 'Chapter item',
            })),
          ],
          chapters: chapters.map((item) => ({
            id: item.id,
            label: `${item.chapter_number} ${item.title}`,
            group: item.project_category_name || 'Chapter',
          })),
          chapter_items: items.map((item) => ({
            id: item.id,
            label: `${item.item_number} ${item.title}`,
            group: item.chapter_title || 'Chapter item',
          })),
          circulars: circulars.map((item) => ({
            id: item.id,
            label: item.title,
            group: item.category || 'Circular',
          })),
          tests: tests.map((item) => ({
            id: item.id,
            label: item.name,
            group: item.test_type || 'Test',
          })),
          labs: labs.map((item) => ({
            id: item.id,
            label: item.name,
            group: item.lab_type || 'Lab',
          })),
          acceptance_criteria: criteria.map((item) => ({
            id: item.id,
            label: item.name,
            group: 'Acceptance criteria',
          })),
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
    () => PLAN_ACCESS_SECTIONS.filter((section) => draft[section].enabled).length,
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
            if (!rule.enabled) return [];
            return [
              {
                section,
                scope: rule.scope,
                items: [],
                resource_ids: rule.scope === 'partial' ? rule.resource_ids : [],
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
            {planName}. One rule per section. Whole section unlocks every row. Selected rows unlock
            only those items. Clearing access removes gating for this plan.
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
                const visible = rows[section].filter((row) =>
                  `${row.label} ${row.group}`.toLowerCase().includes(needle),
                );
                return (
                  <section key={section} className="rounded-xl border border-line p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <label className="flex items-center gap-2 text-sm font-bold text-navy">
                        <input
                          type="checkbox"
                          checked={rule.enabled}
                          disabled={!canManage}
                          onChange={(event) => update(section, { enabled: event.target.checked })}
                        />
                        {PLAN_ACCESS_SECTION_LABELS[section]}
                      </label>
                      {rule.enabled ? (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={!canManage}
                            className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                              rule.scope === 'section' ? 'bg-navy text-white' : 'border border-line'
                            }`}
                            onClick={() => update(section, { scope: 'section', resource_ids: [] })}
                          >
                            Whole section
                          </button>
                          <button
                            type="button"
                            disabled={!canManage}
                            className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                              rule.scope === 'partial' ? 'bg-navy text-white' : 'border border-line'
                            }`}
                            onClick={() => update(section, { scope: 'partial' })}
                          >
                            Selected rows
                          </button>
                        </div>
                      ) : null}
                    </div>
                    {rule.enabled && rule.scope === 'partial' ? (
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
                        <div className="mt-2 max-h-48 overflow-y-auto rounded-md border border-line">
                          {visible.length ? (
                            visible.map((row) => (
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
                                  <span className="mt-0.5 block text-xs text-muted">{row.group}</span>
                                </span>
                              </label>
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
              <Button variant="secondary" size="sm" disabled={saving || loading} onClick={() => void save(true)}>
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
