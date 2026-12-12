export type EditableRole = 'guest' | 'viewer' | 'consumer' | 'maintainer';

export type RolePermissionItem = {
  permission: string;
  group: string;
};

export type RolePermissionGrants = Record<string, string[]>;

export type RolePermissionsPayload = {
  roles: string[];
  permissions: RolePermissionItem[];
  grants: RolePermissionGrants;
};

export type RolePermissionSaveInput = {
  role: EditableRole;
  permissions: string[];
};

export type RolePermissionResetResult = {
  message: string;
  role: string | null;
  grants: RolePermissionGrants;
};

export type MyRolePermissions = {
  role: string;
  permissions: string[];
  all_permissions: boolean;
};
