import { authHttp } from '@/lib/http';
import type {
  TestLookup,
  TestLookupInput,
  TestMaterial,
  TestMaterialInput,
} from '@/types/content';

function lookupService(basePath: string) {
  return {
    async list(): Promise<TestLookup[]> {
      const { data } = await authHttp.get<TestLookup[]>(`${basePath}/admin`);
      return data;
    },
    async create(input: TestLookupInput): Promise<TestLookup> {
      const { data } = await authHttp.post<TestLookup>(`${basePath}/admin`, input);
      return data;
    },
    async update(id: string, input: TestLookupInput): Promise<TestLookup> {
      const { data } = await authHttp.patch<TestLookup>(`${basePath}/admin/${id}`, input);
      return data;
    },
    async remove(id: string): Promise<void> {
      await authHttp.delete(`${basePath}/admin/${id}`);
    },
  };
}

export const testTypesService = lookupService('/api/v1/test-types');
export const constructionOperationsService = lookupService('/api/v1/construction-operations');
export const testOnService = lookupService('/api/v1/test-on');

export const testMaterialsService = {
  async list(): Promise<TestMaterial[]> {
    const { data } = await authHttp.get<TestMaterial[]>('/api/v1/test-materials/admin');
    return data;
  },
  async create(input: TestMaterialInput): Promise<TestMaterial> {
    const { data } = await authHttp.post<TestMaterial>('/api/v1/test-materials/admin', input);
    return data;
  },
  async update(materialId: string, input: TestMaterialInput): Promise<TestMaterial> {
    const { data } = await authHttp.patch<TestMaterial>(
      `/api/v1/test-materials/admin/${materialId}`,
      input,
    );
    return data;
  },
  async remove(materialId: string): Promise<void> {
    await authHttp.delete(`/api/v1/test-materials/admin/${materialId}`);
  },
};
