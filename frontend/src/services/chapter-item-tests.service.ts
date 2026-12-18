import { authHttp } from '@/lib/http';
import type {
  ChapterItemTest,
  ChapterItemTestsGrouped,
  ChapterItemTestWrite,
} from '@/types/content';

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
};
