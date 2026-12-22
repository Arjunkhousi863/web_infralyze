import { authHttp } from '@/lib/http';
import type { Lab, LabListParams, LabWrite } from '@/types/content';

function listParams(params: LabListParams = {}): Record<string, string | number> {
  const query: Record<string, string | number> = {
    limit: params.limit ?? 200,
    offset: params.offset ?? 0,
  };
  if (params.lab_type && params.lab_type !== 'all') query.lab_type = params.lab_type;
  const search = params.search?.trim();
  if (search) query.search = search;
  return query;
}

function appendForm(body: FormData, input: LabWrite): void {
  if (input.name != null) body.append('name', input.name);
  if (input.lab_type != null) body.append('lab_type', input.lab_type);
  if (input.contact_person != null) body.append('contact_person', input.contact_person);
  if (input.contact_mobile != null) body.append('contact_mobile', input.contact_mobile);
  if (input.address != null) body.append('address', input.address);
  if (input.email != null) body.append('email', input.email);
  if (input.website != null) body.append('website', input.website);
  if (input.description != null) body.append('description', input.description);
  if (input.map_url != null) body.append('map_url', input.map_url);
  if (input.clear_logo) body.append('clear_logo', 'true');
  if (input.logo) body.append('logo', input.logo);
}

export const labsService = {
  async listPublic(params: LabListParams = {}): Promise<Lab[]> {
    const limit = params.limit ?? 200;
    const labs: Lab[] = [];
    const seen = new Set<string>();
    let offset = params.offset ?? 0;

    for (let pageIndex = 0; pageIndex < 25; pageIndex += 1) {
      const { data } = await authHttp.get<Lab[]>('/api/v1/labs', {
        params: listParams({ ...params, limit, offset }),
      });
      const page = Array.isArray(data) ? data : [];
      const fresh = page.filter((lab) => lab?.id && !seen.has(lab.id));
      if (!fresh.length) break;
      for (const lab of fresh) {
        seen.add(lab.id);
        labs.push(lab);
      }
      if (page.length < limit) break;
      offset += limit;
    }

    return labs;
  },
  async getPublic(labId: string): Promise<Lab> {
    const { data } = await authHttp.get<Lab>(`/api/v1/labs/${labId}`);
    return data;
  },
  async listAdmin(params: LabListParams = {}): Promise<Lab[]> {
    const limit = params.limit ?? 200;
    const labs: Lab[] = [];
    const seen = new Set<string>();
    let offset = params.offset ?? 0;

    for (let pageIndex = 0; pageIndex < 25; pageIndex += 1) {
      const { data } = await authHttp.get<Lab[]>('/api/v1/labs/admin', {
        params: listParams({ ...params, limit, offset }),
      });
      const page = Array.isArray(data) ? data : [];
      const fresh = page.filter((lab) => lab?.id && !seen.has(lab.id));
      if (!fresh.length) break;
      for (const lab of fresh) {
        seen.add(lab.id);
        labs.push(lab);
      }
      if (page.length < limit) break;
      offset += limit;
    }

    return labs;
  },
  async create(input: LabWrite): Promise<Lab> {
    const body = new FormData();
    appendForm(body, input);
    const { data } = await authHttp.post<Lab>('/api/v1/labs/admin', body);
    return data;
  },
  async update(labId: string, input: LabWrite): Promise<Lab> {
    const body = new FormData();
    appendForm(body, input);
    const { data } = await authHttp.patch<Lab>(`/api/v1/labs/admin/${labId}`, body);
    return data;
  },
  async remove(labId: string): Promise<void> {
    await authHttp.delete(`/api/v1/labs/admin/${labId}`);
  },
  async reorder(labIds: string[]): Promise<Lab[]> {
    const { data } = await authHttp.put<Lab[]>('/api/v1/labs/admin/reorder', {
      lab_ids: labIds,
    });
    return Array.isArray(data) ? data : [];
  },
};
