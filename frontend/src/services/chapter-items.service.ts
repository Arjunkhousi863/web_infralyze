import { authHttp } from '@/lib/http';
import type { ChapterItem, ChapterItemListParams, ChapterItemWrite } from '@/types/content';

function paramsFor(input: ChapterItemListParams, limit: number, offset: number) {
  return {
    chapter_id: input.chapter_id || undefined,
    data_version: input.data_version,
    search: input.search?.trim() || undefined,
    limit,
    offset,
  };
}

async function listAll(path: string, input: ChapterItemListParams = {}): Promise<ChapterItem[]> {
  const limit = 500;
  const rows: ChapterItem[] = [];
  let offset = 0;
  while (true) {
    const { data } = await authHttp.get<ChapterItem[]>(path, {
      params: paramsFor(input, limit, offset),
    });
    const page = Array.isArray(data) ? data : [];
    rows.push(...page);
    if (page.length < limit) break;
    offset += limit;
  }
  return rows;
}

export const chapterItemsService = {
  list(admin: boolean, input: ChapterItemListParams = {}) {
    return listAll(admin ? '/api/v1/chapter-items/admin' : '/api/v1/user/chapter-items', input);
  },
  async get(itemId: string, admin: boolean): Promise<ChapterItem> {
    const path = admin
      ? `/api/v1/chapter-items/admin/${itemId}`
      : `/api/v1/user/chapter-items/${itemId}`;
    const { data } = await authHttp.get<ChapterItem>(path);
    return data;
  },
  async create(input: ChapterItemWrite): Promise<ChapterItem> {
    const { data } = await authHttp.post<ChapterItem>('/api/v1/chapter-items/admin', input);
    return data;
  },
  async update(itemId: string, input: ChapterItemWrite): Promise<ChapterItem> {
    const { data } = await authHttp.patch<ChapterItem>(
      `/api/v1/chapter-items/admin/${itemId}`,
      input,
    );
    return data;
  },
  async remove(itemId: string): Promise<{ message: string; id: string }> {
    const { data } = await authHttp.delete<{ message: string; id: string }>(
      `/api/v1/chapter-items/admin/${itemId}`,
    );
    return data;
  },
};
