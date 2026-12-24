import axios from 'axios';
import { readCriteria } from '@/lib/criteria-document';
import { authHttp } from '@/lib/http';
import { chapterItemTestsService } from '@/services/chapter-item-tests.service';
import { chapterItemsService } from '@/services/chapter-items.service';
import type {
  AcceptanceCriterion,
  AcceptanceCriterionInput,
  ChapterItem,
  ChapterItemMaterialTest,
  MasterTest,
  MasterTestInput,
  TestLookup,
  TestMaterial,
} from '@/types/content';

function normalizeName(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

function itemUsesMaterial(item: ChapterItem, material: string) {
  const needle = normalizeName(material);
  if (!needle) return false;
  if ((item.material ?? []).some((name) => normalizeName(name) === needle)) return true;
  return (item.tests ?? []).some((test) => {
    if (normalizeName(test.group_value ?? '') === needle) return true;
    return (test.test_material ?? []).some((name) => normalizeName(name) === needle);
  });
}

function richerText(current?: string | null, next?: string | null) {
  return current?.trim() ? current : next?.trim() ? next : current ?? next ?? null;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : value == null ? '' : String(value);
}

function asStringList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .map((item) => {
        if (typeof item === 'string') return item;
        const record = asRecord(item);
        return asString(record.name || record.id);
      })
      .filter(Boolean);
  }
  if (typeof value === 'string' && value.trim()) {
    return value
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean);
  }
  return [];
}

function asIdList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (typeof item === 'string') return item;
      return asString(asRecord(item).id);
    })
    .filter(Boolean);
}

function unwrapList(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  const record = asRecord(data);
  if (Array.isArray(record.items)) return record.items;
  if (Array.isArray(record.results)) return record.results;
  if (Array.isArray(record.data)) return record.data;
  return [];
}

function missing(error: unknown): boolean {
  return axios.isAxiosError(error) && [403, 404, 405].includes(error.response?.status ?? 0);
}

function personName(record: Record<string, unknown>): string {
  const direct = asString(record.posted_by || record.posted_by_name || record.created_by_name);
  if (direct && direct !== '[object Object]') return direct;
  const person = asRecord(record.posted_by || record.created_by || record.user);
  const name = [asString(person.first_name), asString(person.last_name)].filter(Boolean).join(' ');
  return name || asString(person.name || person.email) || '—';
}

function lookupName(value: unknown, fallback = ''): string {
  if (typeof value === 'string') return value;
  return asString(asRecord(value).name) || fallback;
}

export function normalizeMaterial(value: unknown): TestMaterial {
  const record = asRecord(value);
  const order = Number(record.sort_order);
  return {
    id: asString(record.id),
    name: asString(record.name),
    sort_order: Number.isFinite(order) ? order : 0,
    created_at: asString(record.created_at),
    is_standard: record.is_standard !== false,
  };
}

export function normalizeMasterTest(value: unknown): MasterTest {
  const record = asRecord(value);
  const materials = asStringList(record.materials || record.material_names || record.material);
  const operations = asStringList(
    record.operations || record.operation_names || record.construction_operations,
  );
  const materialNames = asStringList(record.test_material);
  const targets =
    materialNames.join(', ') ||
    asString(record.material_or_operation || record.targets) ||
    [...materials, ...operations].join(', ') ||
    lookupName(record.material) ||
    lookupName(record.operation) ||
    '—';
  const version = Number(record.data_version);

  return {
    id: asString(record.id),
    name: asString(record.name || record.test_name),
    test_type: lookupName(record.test_type, asString(record.test_type_name || record.type)),
    test_on: lookupName(record.test_on, asString(record.test_on_name)),
    targets,
    method: asString(record.method || record.test_method),
    created_at: asString(record.created_at || record.date_added),
    posted_by: asString(record.uploader_name) || personName(record),
    test_type_id: asString(record.test_type_id || asRecord(record.test_type).id) || undefined,
    test_on_id: asString(record.test_on_id || asRecord(record.test_on).id) || undefined,
    material_ids: asIdList(record.material_ids || record.materials),
    operation_ids: asIdList(record.operation_ids || record.operations),
    material_names: materialNames.length ? materialNames : [...materials, ...operations],
    data_version: Number.isFinite(version) ? version : 1,
  };
}

export function normalizeCriterion(value: unknown): AcceptanceCriterion {
  const record = asRecord(value);
  const parsed = readCriteria(record.criteria_json, record.criteria_text);
  const fallback = asString(
    record.criteria || record.acceptance_criteria || record.content || record.body,
  );
  const version = Number(record.data_version);
  return {
    id: asString(record.id),
    name: asString(record.name || record.title),
    criteria: parsed.text || fallback,
    criteria_html: parsed.html || fallback,
    posted_by: asString(record.uploader_name) || personName(record),
    created_at: asString(record.created_at || record.date_added),
    data_version: Number.isFinite(version) && version > 0 ? version : 1,
  };
}

async function listLookups<T>(publicPath: string, adminPath: string): Promise<T[]> {
  try {
    const { data } = await authHttp.get<unknown>(publicPath);
    return unwrapList(data) as T[];
  } catch (error) {
    if (!missing(error) && !(axios.isAxiosError(error) && error.response?.status === 401)) {
      throw error;
    }
  }
  try {
    const { data } = await authHttp.get<unknown>(adminPath);
    return unwrapList(data) as T[];
  } catch (error) {
    if (missing(error)) return [];
    throw error;
  }
}

export const testsService = {
  listTypes(): Promise<TestLookup[]> {
    return listLookups<TestLookup>('/api/v1/user/test-types', '/api/v1/test-types/admin');
  },
  async listMaterials(): Promise<TestMaterial[]> {
    const rows = await listLookups<unknown>(
      '/api/v1/user/test-materials',
      '/api/v1/test-materials/admin',
    );
    return rows.map(normalizeMaterial).filter((item) => item.id && item.name);
  },
  async listStandardMaterials(signedIn = false): Promise<TestMaterial[]> {
    const paths = signedIn
      ? ['/api/v1/user/test-materials/standard', '/api/v1/public/test-materials/standard']
      : ['/api/v1/public/test-materials/standard'];
    let lastError: unknown;
    for (const path of paths) {
      try {
        const { data } = await authHttp.get<unknown>(path);
        return unwrapList(data)
          .map(normalizeMaterial)
          .filter((item) => item.id && item.name);
      } catch (error) {
        lastError = error;
      }
    }
    throw lastError;
  },
  listTestOn(): Promise<TestLookup[]> {
    return listLookups<TestLookup>('/api/v1/user/test-on', '/api/v1/test-on/admin');
  },
  listOperations(): Promise<TestLookup[]> {
    return listLookups<TestLookup>(
      '/api/v1/user/construction-operations',
      '/api/v1/construction-operations/admin',
    );
  },
  async listTests(admin: boolean, testMaterial?: string): Promise<MasterTest[]> {
    const path = admin ? '/api/v1/tests/admin' : '/api/v1/user/tests';
    const items: MasterTest[] = [];
    const limit = 500;
    let offset = 0;
    for (;;) {
      const { data } = await authHttp.get<unknown>(path, {
        params: {
          limit,
          offset,
          test_material: testMaterial?.trim() || undefined,
        },
      });
      const page = unwrapList(data).map(normalizeMasterTest);
      items.push(...page);
      if (page.length < limit || offset >= 5000) break;
      offset += limit;
    }
    return items;
  },
  async listMaterialQcTests(material: string, admin: boolean): Promise<ChapterItemMaterialTest[]> {
    const name = material.trim();
    if (!name) return [];

    const catalog = (await this.listTests(admin, name)).filter((test) => {
      if (!test.material_names.length) return true;
      const needle = normalizeName(name);
      return (
        test.material_names.some((item) => normalizeName(item) === needle) ||
        normalizeName(test.targets).includes(needle)
      );
    });

    const merged = new Map<string, ChapterItemMaterialTest>();
    catalog.forEach((test, index) => {
      merged.set(test.id || `catalog-${index}`, {
        id: test.id,
        test_id: test.id,
        test_name: test.name,
        test_type: test.test_type,
        test_method: test.method,
        frequency: null,
        acceptance_criteria: null,
        reference: null,
        group_value: name,
        sort_order: index,
      });
    });

    try {
      const items = await chapterItemsService.list(admin);
      const matches = items.filter((item) => itemUsesMaterial(item, name));
      const pages = await Promise.all(
        matches.map((item) =>
          chapterItemTestsService.listMaterialTests(item.id, name, item.data_version).catch(() => null),
        ),
      );
      for (const page of pages) {
        for (const test of page?.tests ?? []) {
          const key =
            (test.test_id && merged.has(test.test_id) && test.test_id) ||
            [...merged.entries()].find(
              ([, current]) => normalizeName(current.test_name) === normalizeName(test.test_name),
            )?.[0] ||
            test.test_id ||
            test.id ||
            test.test_name;
          const current = merged.get(key);
          merged.set(key, {
            id: current?.id || test.id,
            test_id: current?.test_id || test.test_id,
            test_name: current?.test_name || test.test_name,
            test_type: current?.test_type || test.test_type,
            test_method: current?.test_method || test.test_method,
            frequency: richerText(current?.frequency, test.frequency),
            acceptance_criteria: richerText(current?.acceptance_criteria, test.acceptance_criteria),
            reference: richerText(current?.reference, test.reference),
            group_value: name,
            sort_order: current?.sort_order ?? test.sort_order,
          });
        }
      }
    } catch {
      // Catalog tests still render if SOR lookup is unavailable.
    }

    return [...merged.values()].sort(
      (a, b) => a.sort_order - b.sort_order || a.test_name.localeCompare(b.test_name),
    );
  },
  async getTest(id: string, admin: boolean): Promise<MasterTest> {
    const path = admin ? `/api/v1/tests/admin/${id}` : `/api/v1/user/tests/${id}`;
    const { data } = await authHttp.get<unknown>(path);
    return normalizeMasterTest(data);
  },
  async createTest(input: MasterTestInput): Promise<MasterTest | { status: string }> {
    const { data } = await authHttp.post<unknown>('/api/v1/tests/admin', input);
    if (data && typeof data === 'object' && (data as { status?: string }).status === 'pending') {
      return data as { status: string };
    }
    return normalizeMasterTest(data);
  },
  async updateTest(id: string, input: MasterTestInput): Promise<MasterTest | { status: string }> {
    const { data } = await authHttp.patch<unknown>(`/api/v1/tests/admin/${id}`, input);
    if (data && typeof data === 'object' && (data as { status?: string }).status === 'pending') {
      return data as { status: string };
    }
    return normalizeMasterTest(data);
  },
  async removeTest(id: string): Promise<void> {
    await authHttp.delete(`/api/v1/tests/admin/${id}`);
  },
  async listCriteria(admin: boolean): Promise<AcceptanceCriterion[]> {
    const path = admin ? '/api/v1/acceptance-criteria/admin' : '/api/v1/user/acceptance-criteria';
    const items: AcceptanceCriterion[] = [];
    const limit = 500;
    let offset = 0;
    for (;;) {
      const { data } = await authHttp.get<unknown>(path, { params: { limit, offset } });
      const page = unwrapList(data).map(normalizeCriterion);
      items.push(...page);
      if (page.length < limit || offset >= 5000) break;
      offset += limit;
    }
    return items;
  },
  async getCriterion(id: string, admin: boolean): Promise<AcceptanceCriterion> {
    const path = admin
      ? `/api/v1/acceptance-criteria/admin/${id}`
      : `/api/v1/user/acceptance-criteria/${id}`;
    const { data } = await authHttp.get<unknown>(path);
    return normalizeCriterion(data);
  },
  async createCriterion(
    input: AcceptanceCriterionInput,
  ): Promise<AcceptanceCriterion | { status: string }> {
    const { data } = await authHttp.post<unknown>('/api/v1/acceptance-criteria/admin', input);
    if (data && typeof data === 'object' && (data as { status?: string }).status === 'pending') {
      return data as { status: string };
    }
    return normalizeCriterion(data);
  },
  async updateCriterion(
    id: string,
    input: AcceptanceCriterionInput,
  ): Promise<AcceptanceCriterion | { status: string }> {
    const { data } = await authHttp.patch<unknown>(`/api/v1/acceptance-criteria/admin/${id}`, input);
    if (data && typeof data === 'object' && (data as { status?: string }).status === 'pending') {
      return data as { status: string };
    }
    return normalizeCriterion(data);
  },
  async removeCriterion(id: string): Promise<void> {
    await authHttp.delete(`/api/v1/acceptance-criteria/admin/${id}`);
  },
};
