import { authHttp } from '@/lib/http';
import type { ImportantLink, ImportantLinkInput } from '@/types/content';

export const importantLinksService = {
  async listPublic(): Promise<ImportantLink[]> {
    const { data } = await authHttp.get<ImportantLink[]>('/api/v1/important-links');
    return data;
  },
  async listAdmin(): Promise<ImportantLink[]> {
    const { data } = await authHttp.get<ImportantLink[]>('/api/v1/important-links/admin');
    return data;
  },
  async create(input: ImportantLinkInput): Promise<ImportantLink> {
    const { data } = await authHttp.post<ImportantLink>('/api/v1/important-links/admin', input);
    return data;
  },
  async update(linkId: string, input: ImportantLinkInput): Promise<ImportantLink> {
    const { data } = await authHttp.patch<ImportantLink>(
      `/api/v1/important-links/admin/${linkId}`,
      input,
    );
    return data;
  },
  async remove(linkId: string): Promise<void> {
    await authHttp.delete(`/api/v1/important-links/admin/${linkId}`);
  },
};
