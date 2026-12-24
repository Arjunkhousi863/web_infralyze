export type EditableRole = 'guest' | 'viewer' | 'consumer' | 'maintainer';

export type RolePermissionItem = {
  permission: string;
  group: string;
  label: string;
  description: string;
  guest_allowed: boolean;
};

export type RolePermissionSection = {
  key: string;
  label: string;
  description: string;
  permissions: RolePermissionItem[];
};

export type RolePermissionGrants = Record<string, string[]>;

export type RolePermissionsPayload = {
  roles: string[];
  sections: RolePermissionSection[];
  permissions: RolePermissionItem[];
  grants: RolePermissionGrants;
};

export type RolePermissionToggleInput = {
  role: EditableRole;
  permission: string;
  granted: boolean;
};

export type RolePermissionBulkInput = {
  grants: Partial<Record<EditableRole, string[]>>;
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

export type PendingChangeRequest = {
  status: 'pending';
  [key: string]: unknown;
};
