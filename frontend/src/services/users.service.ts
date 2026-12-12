import { authHttp } from '@/lib/http';
import type {
  AdminUser,
  AdminUserCreate,
  AdminUserListParams,
  AdminUserPasswordUpdate,
  AdminUserUpdate,
} from '@/types/content';

function paramsFor(input: AdminUserListParams, limit: number, offset: number) {
  return {
    role: input.role || undefined,
    search: input.search?.trim() || undefined,
    limit,
    offset,
  };
}

export const usersService = {
  async list(input: AdminUserListParams = {}): Promise<AdminUser[]> {
    const limit = 500;
    const rows: AdminUser[] = [];
    let offset = 0;
    while (true) {
      const { data } = await authHttp.get<AdminUser[]>('/api/v1/users/admin', {
        params: paramsFor(input, limit, offset),
      });
      const page = Array.isArray(data) ? data : [];
      rows.push(...page);
      if (page.length < limit) break;
      offset += limit;
    }
    return rows;
  },
  async get(userId: string): Promise<AdminUser> {
    const { data } = await authHttp.get<AdminUser>(`/api/v1/users/admin/${userId}`);
    return data;
  },
  async create(input: AdminUserCreate): Promise<AdminUser> {
    const { data } = await authHttp.post<AdminUser>('/api/v1/users/admin', input);
    return data;
  },
  async update(userId: string, input: AdminUserUpdate): Promise<AdminUser> {
    const { data } = await authHttp.patch<AdminUser>(`/api/v1/users/admin/${userId}`, input);
    return data;
  },
  async updatePassword(
    userId: string,
    input: AdminUserPasswordUpdate,
  ): Promise<{ message: string; id: string }> {
    const { data } = await authHttp.patch<{ message: string; id: string }>(
      `/api/v1/users/admin/${userId}/password`,
      input,
    );
    return data;
  },
  async remove(userId: string): Promise<{ message: string; id: string }> {
    const { data } = await authHttp.delete<{ message: string; id: string }>(
      `/api/v1/users/admin/${userId}`,
    );
    return data;
  },
};
