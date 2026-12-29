import axios from 'axios';
import {
  PLAN_ACCESS_SECTIONS,
  type BillingPlan,
  type PlanAccessCatalog,
  type PlanAccessOption,
  type PlanAccessOptions,
  type PlanAccessResponse,
  type PlanAccessRule,
  type PlanAccessRuleInput,
  type PlanAccessSection,
  type PlanRequiredDetail,
  type PlanRequiredPlan,
  type UserAccessSummary,
} from '@/types/billing';

export const PLAN_ACCESS_SECTION_LABELS: Record<PlanAccessSection, string> = {
  sors: 'SORs',
  chapters: 'Chapters',
  chapter_items: 'Chapter items',
  circulars: 'Circulars',
  tests: 'Tests',
  labs: 'Labs',
  acceptance_criteria: 'Acceptance criteria',
};

export function isPlanAccessSection(value: string): value is PlanAccessSection {
  return (PLAN_ACCESS_SECTIONS as readonly string[]).includes(value);
}

export function sectionLabel(section: string): string {
  return isPlanAccessSection(section) ? PLAN_ACCESS_SECTION_LABELS[section] : section;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : null;
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : value == null ? '' : String(value);
}

function asStringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => asString(item).trim()).filter(Boolean);
}

export function normalizeViewerAccess(data: UserAccessSummary): UserAccessSummary {
  return {
    ...data,
    owned_plan_ids: asStringList(data.owned_plan_ids),
    unlocked_sections: asStringList(data.unlocked_sections),
    locked_sections: asStringList(data.locked_sections),
  };
}

export function normalizePlanAccess(data: PlanAccessResponse): PlanAccessResponse {
  const rules = Array.isArray(data.rules) ? data.rules : [];
  return {
    ...data,
    plan_id: asString(data.plan_id),
    rules: rules
      .map((rule) => normalizeRule(rule))
      .filter((rule): rule is PlanAccessRule => Boolean(rule)),
  };
}

function normalizeRule(rule: PlanAccessRule): PlanAccessRule | null {
  if (!rule || !isPlanAccessSection(rule.section)) return null;
  const items = Array.isArray(rule.items) ? rule.items : [];
  const resourceIds = [
    ...items.map((item) => asString(item.resource_id)),
    ...asStringList(rule.resource_ids),
  ].filter(Boolean);
  return {
    ...rule,
    section: rule.section,
    scope: rule.scope === 'partial' ? 'partial' : 'section',
    items: resourceIds.map((resource_id) => {
      const match = items.find((item) => item.resource_id === resource_id);
      return {
        resource_id,
        resource_type: match?.resource_type || '',
        label: match?.label ?? null,
      };
    }),
    resource_ids: [...new Set(resourceIds)],
  };
}

export function normalizePlanAccessCatalog(data: PlanAccessCatalog): PlanAccessCatalog {
  return {
    sections: asStringList(data.sections).length
      ? asStringList(data.sections)
      : [...PLAN_ACCESS_SECTIONS],
    plans: Array.isArray(data.plans) ? data.plans.map((plan) => normalizePlanAccess(plan)) : [],
  };
}

export function rulesToInput(rules: PlanAccessRule[]): PlanAccessRuleInput[] {
  return rules.map((rule) => ({
    section: rule.section,
    scope: rule.scope,
    resource_ids: rule.scope === 'partial' ? rule.resource_ids ?? rule.items.map((item) => item.resource_id) : [],
  }));
}

export function describePlanAccess(plan: PlanAccessResponse | undefined): string[] {
  return describeAccessRules(plan?.rules);
}

export function describeAccessRules(rules: PlanAccessRule[] | undefined): string[] {
  if (!rules?.length) return [];
  return rules.map((rule) => {
    const label = sectionLabel(rule.section);
    if (rule.scope === 'section') return `${label}: whole section`;
    const names = rule.items.map((item) => item.label?.trim()).filter(Boolean);
    if (names.length) return `${label}: ${names.join(', ')}`;
    const count = rule.resource_ids?.length || rule.items.length;
    return `${label}: ${count} selected row${count === 1 ? '' : 's'}`;
  });
}

export function normalizeBillingPlan(plan: BillingPlan): BillingPlan {
  const rules = Array.isArray(plan.access_rules)
    ? plan.access_rules
        .map((rule) => normalizeRule(rule))
        .filter((rule): rule is PlanAccessRule => Boolean(rule))
    : plan.access_rules;
  return {
    ...plan,
    unlocks_versions: Array.isArray(plan.unlocks_versions) && plan.unlocks_versions.length
      ? plan.unlocks_versions
      : [1],
    access_rules: rules,
  };
}

export function planAccessLines(plan: BillingPlan, fallback?: string[]): string[] {
  if (Array.isArray(plan.access_rules)) return describeAccessRules(plan.access_rules);
  return fallback ?? [];
}

function normalizeOption(value: unknown): PlanAccessOption | null {
  const record = asRecord(value);
  if (!record) return null;
  const id = asString(record.id).trim();
  if (!id) return null;
  return {
    id,
    label: asString(record.label).trim() || id,
    resource_type: asString(record.resource_type),
    parent_id: asString(record.parent_id).trim() || null,
    parent_label: asString(record.parent_label).trim() || null,
  };
}

export function normalizePlanAccessOptions(data: PlanAccessOptions): PlanAccessOptions {
  const source = asRecord(data.options) ?? {};
  const options: Record<string, PlanAccessOption[]> = {};
  for (const section of PLAN_ACCESS_SECTIONS) {
    const rows = source[section];
    options[section] = Array.isArray(rows)
      ? rows.map(normalizeOption).filter((row): row is PlanAccessOption => Boolean(row))
      : [];
  }
  return {
    sections: asStringList(data.sections).length
      ? asStringList(data.sections)
      : [...PLAN_ACCESS_SECTIONS],
    options,
  };
}

export type PlanAccessPickerGroup = {
  key: string;
  label: string;
  rows: PlanAccessOption[];
};

export function groupPlanAccessOptions(
  section: PlanAccessSection,
  rows: PlanAccessOption[],
): PlanAccessPickerGroup[] {
  if (section === 'sors') return groupSorOptions(rows);
  if (section === 'chapters' || section === 'chapter_items') {
    return groupByParent(rows, section === 'chapters' ? 'Project category' : 'Chapter');
  }
  return rows.length ? [{ key: 'all', label: '', rows }] : [];
}

function groupByParent(rows: PlanAccessOption[], fallback: string): PlanAccessPickerGroup[] {
  const groups = new Map<string, PlanAccessPickerGroup>();
  for (const row of rows) {
    const key = row.parent_id || row.parent_label || fallback;
    const label = row.parent_label || fallback;
    const group = groups.get(key) ?? { key, label, rows: [] };
    group.rows.push(row);
    groups.set(key, group);
  }
  return [...groups.values()];
}

function groupSorOptions(rows: PlanAccessOption[]): PlanAccessPickerGroup[] {
  const categories = rows.filter((row) => row.resource_type === 'project_category');
  const chapters = rows.filter((row) => row.resource_type === 'chapter');
  const items = rows.filter((row) => row.resource_type === 'chapter_item');
  const chapterById = new Map(chapters.map((row) => [row.id, row]));
  const groups: PlanAccessPickerGroup[] = [];

  if (categories.length) {
    groups.push({ key: 'categories', label: 'Project categories', rows: categories });
  }

  for (const group of groupByParent(chapters, 'Chapters')) {
    groups.push({
      ...group,
      key: `chapters-${group.key}`,
      label: group.label ? `Chapters · ${group.label}` : 'Chapters',
    });
  }

  const itemGroups = new Map<string, PlanAccessPickerGroup>();
  for (const row of items) {
    const chapter = row.parent_id ? chapterById.get(row.parent_id) : undefined;
    const label = row.parent_label || chapter?.label || 'Chapter items';
    const key = row.parent_id || label;
    const group = itemGroups.get(key) ?? { key: `items-${key}`, label, rows: [] };
    group.rows.push(row);
    itemGroups.set(key, group);
  }
  groups.push(...itemGroups.values());
  return groups;
}

function planFromUnknown(value: unknown): PlanRequiredPlan | null {
  const record = asRecord(value);
  if (!record) return null;
  const id = asString(record.id);
  if (!id) return null;
  const price = Number(record.price_inr);
  const paise = Number(record.price_paise);
  return {
    id,
    name: asString(record.name) || 'Plan',
    price_inr: Number.isFinite(price) ? price : Number.isFinite(paise) ? paise / 100 : 0,
    price_paise: Number.isFinite(paise) ? paise : undefined,
    code: asString(record.code) || null,
  };
}

export function readContentLock(value: unknown): { locked: boolean; plans: PlanRequiredPlan[] } {
  const record = asRecord(value);
  const locked = record?.locked === true;
  const plans = Array.isArray(record?.plans)
    ? record.plans.map(planFromUnknown).filter((plan): plan is PlanRequiredPlan => Boolean(plan))
    : [];
  return { locked, plans: locked ? plans : [] };
}

export function isContentLocked(item: { locked?: boolean } | null | undefined): boolean {
  return item?.locked === true;
}

export function getPlanRequiredDetail(error: unknown): PlanRequiredDetail | null {
  if (!axios.isAxiosError(error) || error.response?.status !== 403) return null;
  const detail = error.response.data?.detail;
  const record = asRecord(detail);
  if (!record || record.code !== 'PLAN_REQUIRED') return null;
  const plans = Array.isArray(record.plans)
    ? record.plans.map(planFromUnknown).filter((plan): plan is PlanRequiredPlan => Boolean(plan))
    : [];
  return {
    code: 'PLAN_REQUIRED',
    message: asString(record.message) || 'Buy a plan to access this content.',
    section: asString(record.section),
    resource_id: asString(record.resource_id) || null,
    login_required: Boolean(record.login_required),
    plans,
  };
}

export function plansQuery(plans: PlanRequiredPlan[], next: string): string {
  const params = new URLSearchParams();
  if (plans.length) params.set('plans', plans.map((plan) => plan.id).join(','));
  if (next) params.set('next', next);
  const query = params.toString();
  return query ? `/plans?${query}` : '/plans';
}

export function navSectionForPath(pathname: string): PlanAccessSection | null {
  if (pathname === '/labs' || pathname.startsWith('/labs/')) return 'labs';
  if (pathname === '/circulars' || pathname.startsWith('/circulars/') || pathname.startsWith('/circular/')) {
    return 'circulars';
  }
  if (pathname === '/sors' || pathname.startsWith('/sors/')) return 'sors';
  if (pathname === '/acceptance-criteria' || pathname.startsWith('/acceptance-criteria/')) {
    return 'acceptance_criteria';
  }
  if (pathname === '/tests' || pathname.startsWith('/tests/') || pathname.startsWith('/standard-materials')) {
    return 'tests';
  }
  return null;
}
