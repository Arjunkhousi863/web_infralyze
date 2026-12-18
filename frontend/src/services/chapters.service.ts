import { authHttp } from '@/lib/http';
import type { Chapter, ChapterListParams, ChapterWrite } from '@/types/content';

function paramsFor(input: ChapterListParams, limit: number, offset: number) {
  return {
    project_category_id: input.project_category_id || undefined,
    data_version: input.data_version,
    search: input.search?.trim() || undefined,
    limit,
    offset,
  };
}

async function listAll(path: string, input: ChapterListParams = {}): Promise<Chapter[]> {
  const limit = 500;
  const rows: Chapter[] = [];
  let offset = 0;
  while (true) {
    const { data } = await authHttp.get<Chapter[]>(path, {
      params: paramsFor(input, limit, offset),
    });
    const page = Array.isArray(data) ? data : [];
    rows.push(...page);
    if (page.length < limit) break;
    offset += limit;
  }
  return rows;
}

export const chaptersService = {
  list(admin: boolean, input: ChapterListParams = {}) {
    return listAll(admin ? '/api/v1/chapters/admin' : '/api/v1/user/chapters', input);
  },
  async get(chapterId: string, admin: boolean): Promise<Chapter> {
    const path = admin
      ? `/api/v1/chapters/admin/${chapterId}`
      : `/api/v1/user/chapters/${chapterId}`;
    const { data } = await authHttp.get<Chapter>(path);
    return data;
  },
  async create(input: ChapterWrite): Promise<Chapter> {
    const { data } = await authHttp.post<Chapter>('/api/v1/chapters/admin', input);
    return data;
  },
  async update(chapterId: string, input: ChapterWrite): Promise<Chapter> {
    const { data } = await authHttp.patch<Chapter>(`/api/v1/chapters/admin/${chapterId}`, input);
    return data;
  },
  async remove(chapterId: string): Promise<{ message: string; id: string }> {
    const { data } = await authHttp.delete<{ message: string; id: string }>(
      `/api/v1/chapters/admin/${chapterId}`,
    );
    return data;
  },
};
