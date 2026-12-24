import { createContext } from 'react';

export type PermissionsContextValue = {
  ready: boolean;
  role: string;
  permissions: string[];
  allPermissions: boolean;
  catalog: string[];
  can: (permission: string) => boolean;
  canAny: (permissions: readonly string[]) => boolean;
  canPrefix: (prefix: string) => boolean;
  catalogHas: (permission: string) => boolean;
  refresh: () => Promise<void>;
};

export const PermissionsContext = createContext<PermissionsContextValue | null>(null);
