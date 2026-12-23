import { authHttp } from '@/lib/http';
import type {
  ChapterItemMaterialTest,
  ChapterItemMaterialTests,
  ChapterItemStandardMaterial,
  ChapterItemTest,
  ChapterItemTestsGrouped,
  ChapterItemTestWrite,
} from '@/types/content';

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : value == null ? '' : String(value);
}

function unwrapList(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  const record = asRecord(data);
  if (Array.isArray(record.items)) return record.items;
  if (Array.isArray(record.results)) return record.results;
  if (Array.isArray(record.data)) return record.data;
  return [];
}

function normalizeStandardMaterial(value: unknown): ChapterItemStandardMaterial {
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

function normalizeMaterialTest(value: unknown): ChapterItemMaterialTest {
  const record = asRecord(value);
  const order = Number(record.sort_order);
  return {
    test_name: asString(record.test_name || record.name),
    test_type: asString(record.test_type) || null,
    test_method: asString(record.test_method || record.method) || null,
    frequency: asString(record.frequency) || null,
    acceptance_criteria: asString(record.acceptance_criteria) || null,
    reference: asString(record.reference) || null,
    group_value: asString(record.group_value) || null,
    sort_order: Number.isFinite(order) ? order : 0,
  };
}

export const chapterItemTestsService = {
  async listGrouped(
    itemId: string,
    admin: boolean,
    dataVersion?: number | null,
  ): Promise<ChapterItemTestsGrouped> {
    const path = admin
      ? `/api/v1/chapter-items/${itemId}/tests/admin/grouped`
      : `/api/v1/user/chapter-items/${itemId}/tests/grouped`;
    const { data } = await authHttp.get<ChapterItemTestsGrouped>(path, {
      params: dataVersion != null ? { data_version: dataVersion } : undefined,
    });
    return {
      chapter_item_id: data?.chapter_item_id ?? itemId,
      groups: Array.isArray(data?.groups) ? data.groups : [],
    };
  },

  async replace(
    itemId: string,
    rows: ChapterItemTestWrite[],
  ): Promise<ChapterItemTestsGrouped> {
    const { data } = await authHttp.put<ChapterItemTestsGrouped>(
      `/api/v1/chapter-items/${itemId}/tests/admin/replace`,
      { rows },
    );
    return {
      chapter_item_id: data?.chapter_item_id ?? itemId,
      groups: Array.isArray(data?.groups) ? data.groups : [],
    };
  },

  async update(
    itemId: string,
    linkId: string,
    input: ChapterItemTestWrite,
  ): Promise<ChapterItemTest> {
    const { data } = await authHttp.patch<ChapterItemTest>(
      `/api/v1/chapter-items/${itemId}/tests/admin/${linkId}`,
      input,
    );
    return data;
  },

  async remove(itemId: string, linkId: string): Promise<{ message: string; id: string }> {
    const { data } = await authHttp.delete<{ message: string; id: string }>(
      `/api/v1/chapter-items/${itemId}/tests/admin/${linkId}`,
    );
    return data;
  },

  async listStandardMaterials(itemId: string): Promise<ChapterItemStandardMaterial[]> {
    const { data } = await authHttp.get<unknown>(
      `/api/v1/user/chapter-items/${itemId}/standard-materials`,
    );
    return unwrapList(data)
      .map(normalizeStandardMaterial)
      .filter((item) => item.name)
      .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name));
  },

  async listMaterialTests(
    itemId: string,
    material: string,
    dataVersion?: number | null,
  ): Promise<ChapterItemMaterialTests> {
    const { data } = await authHttp.get<unknown>(
      `/api/v1/user/chapter-items/${itemId}/material-tests`,
      {
        params: {
          material,
          ...(dataVersion != null ? { data_version: dataVersion } : {}),
        },
      },
    );
    const record = asRecord(data);
    const tests = unwrapList(record.tests ?? data)
      .map(normalizeMaterialTest)
      .filter((item) => item.test_name)
      .sort((a, b) => a.sort_order - b.sort_order || a.test_name.localeCompare(b.test_name));
    return {
      chapter_item_id: asString(record.chapter_item_id) || itemId,
      material: asString(record.material) || material,
      is_standard: record.is_standard !== false,
      tests,
    };
  },
};
