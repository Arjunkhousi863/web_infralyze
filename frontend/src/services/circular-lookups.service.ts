import { authHttp } from '@/lib/http';
import type {
  CircularCategory,
  CircularCategoryInput,
  CircularIssuer,
  CircularIssuerInput,
} from '@/types/content';

export const circularCategoriesService = {
  async listPublic(): Promise<CircularCategory[]> {
    const { data } = await authHttp.get<CircularCategory[]>('/api/v1/user/circular-categories');
    return data;
  },
  async list(): Promise<CircularCategory[]> {
    const { data } = await authHttp.get<CircularCategory[]>('/api/v1/circular-categories/admin');
    return data;
  },
  async create(input: CircularCategoryInput): Promise<CircularCategory> {
    const { data } = await authHttp.post<CircularCategory>(
      '/api/v1/circular-categories/admin',
      input,
    );
    return data;
  },
  async update(categoryId: string, input: CircularCategoryInput): Promise<CircularCategory> {
    const { data } = await authHttp.patch<CircularCategory>(
      `/api/v1/circular-categories/admin/${categoryId}`,
      input,
    );
    return data;
  },
  async remove(categoryId: string): Promise<void> {
    await authHttp.delete(`/api/v1/circular-categories/admin/${categoryId}`);
  },
};

export const circularIssuersService = {
  async listPublic(): Promise<CircularIssuer[]> {
    const { data } = await authHttp.get<CircularIssuer[]>('/api/v1/user/circular-issuers');
    return data;
  },
  async list(): Promise<CircularIssuer[]> {
    const { data } = await authHttp.get<CircularIssuer[]>('/api/v1/circular-issuers/admin');
    return data;
  },
  async create(input: CircularIssuerInput): Promise<CircularIssuer> {
    const { data } = await authHttp.post<CircularIssuer>('/api/v1/circular-issuers/admin', input);
    return data;
  },
  async update(issuerId: string, input: CircularIssuerInput): Promise<CircularIssuer> {
    const { data } = await authHttp.patch<CircularIssuer>(
      `/api/v1/circular-issuers/admin/${issuerId}`,
      input,
    );
    return data;
  },
  async remove(issuerId: string): Promise<void> {
    await authHttp.delete(`/api/v1/circular-issuers/admin/${issuerId}`);
  },
};
