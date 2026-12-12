import { authHttp } from '@/lib/http';
import type {
  EditableRole,
  MyRolePermissions,
  RolePermissionResetResult,
  RolePermissionSaveInput,
  RolePermissionsPayload,
} from '@/types/role-permissions';

export const rolePermissionsService = {
  async adminGet(): Promise<RolePermissionsPayload> {
    const { data } = await authHttp.get<RolePermissionsPayload>(
      '/api/v1/role-permissions/admin',
    );
    return data;
  },

  async adminSave(input: RolePermissionSaveInput): Promise<RolePermissionsPayload> {
    const { data } = await authHttp.put<RolePermissionsPayload>(
      '/api/v1/role-permissions/admin',
      input,
    );
    return data;
  },

  async adminReset(role?: EditableRole | null): Promise<RolePermissionResetResult> {
    const { data } = await authHttp.post<RolePermissionResetResult>(
      '/api/v1/role-permissions/admin/reset',
      null,
      { params: role ? { role } : undefined },
    );
    return data;
  },

  async me(): Promise<MyRolePermissions> {
    const { data } = await authHttp.get<MyRolePermissions>('/api/v1/role-permissions/me');
    return data;
  },

  async list(): Promise<RolePermissionsPayload> {
    const { data } = await authHttp.get<RolePermissionsPayload>('/api/v1/role-permissions');
    return data;
  },
};
