import { authHttp } from '@/lib/http';
import type {
  EditableRole,
  MyRolePermissions,
  RolePermissionBulkInput,
  RolePermissionItem,
  RolePermissionResetResult,
  RolePermissionSection,
  RolePermissionToggleInput,
  RolePermissionsPayload,
} from '@/types/role-permissions';

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : value == null ? '' : String(value);
}

function asStringList(value: unknown): string[] {
  return Array.isArray(value) ? value.map((item) => asString(item)).filter(Boolean) : [];
}

function normalizeItem(value: unknown): RolePermissionItem | null {
  if (typeof value === 'string' && value.trim()) {
    return {
      permission: value.trim(),
      group: 'Other',
      label: value.trim(),
      description: '',
      guest_allowed: false,
    };
  }
  const record = asRecord(value);
  const permission = asString(record.permission).trim();
  if (!permission) return null;
  return {
    permission,
    group: asString(record.group).trim() || 'Other',
    label: asString(record.label).trim() || permission,
    description: asString(record.description).trim(),
    guest_allowed: Boolean(record.guest_allowed),
  };
}

function normalizeSection(value: unknown): RolePermissionSection | null {
  const record = asRecord(value);
  const permissions = Array.isArray(record.permissions)
    ? record.permissions.map(normalizeItem).filter((item): item is RolePermissionItem => Boolean(item))
    : [];
  const key = asString(record.key).trim() || asString(record.label).trim();
  if (!key && !permissions.length) return null;
  return {
    key: key || 'other',
    label: asString(record.label).trim() || key || 'Other',
    description: asString(record.description).trim(),
    permissions,
  };
}

function sectionsFromPermissions(permissions: RolePermissionItem[]): RolePermissionSection[] {
  const order: string[] = [];
  const map = new Map<string, RolePermissionItem[]>();
  for (const item of permissions) {
    const group = item.group.trim() || 'Other';
    if (!map.has(group)) {
      map.set(group, []);
      order.push(group);
    }
    map.get(group)!.push(item);
  }
  return order.map((group) => ({
    key: group,
    label: group,
    description: '',
    permissions: map.get(group)!,
  }));
}

export function normalizeRolePermissionsPayload(value: unknown): RolePermissionsPayload {
  const record = asRecord(value);
  const permissions = Array.isArray(record.permissions)
    ? record.permissions.map(normalizeItem).filter((item): item is RolePermissionItem => Boolean(item))
    : [];
  const sections = Array.isArray(record.sections)
    ? record.sections
        .map(normalizeSection)
        .filter((item): item is RolePermissionSection => Boolean(item))
    : [];
  const grantsRecord = asRecord(record.grants);
  const grants: Record<string, string[]> = {};
  for (const [role, list] of Object.entries(grantsRecord)) {
    grants[role] = asStringList(list);
  }
  return {
    roles: asStringList(record.roles),
    sections: sections.length ? sections : sectionsFromPermissions(permissions),
    permissions: permissions.length
      ? permissions
      : sections.flatMap((section) => section.permissions),
    grants,
  };
}

export const rolePermissionsService = {
  async adminGet(): Promise<RolePermissionsPayload> {
    const { data } = await authHttp.get<unknown>('/api/v1/role-permissions/admin');
    return normalizeRolePermissionsPayload(data);
  },

  async adminToggle(input: RolePermissionToggleInput): Promise<RolePermissionsPayload> {
    const { data } = await authHttp.patch<unknown>('/api/v1/role-permissions/admin/toggle', input);
    return normalizeRolePermissionsPayload(data);
  },

  async adminBulk(input: RolePermissionBulkInput): Promise<RolePermissionsPayload> {
    const { data } = await authHttp.put<unknown>('/api/v1/role-permissions/admin/bulk', input);
    return normalizeRolePermissionsPayload(data);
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
    return {
      role: asString(data?.role),
      permissions: asStringList(data?.permissions),
      all_permissions: Boolean(data?.all_permissions),
    };
  },

  async list(): Promise<RolePermissionsPayload> {
    const { data } = await authHttp.get<unknown>('/api/v1/role-permissions');
    return normalizeRolePermissionsPayload(data);
  },
};
