import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, type ReactNode } from 'react';
import { PermissionsContext, type PermissionsContextValue } from '@/context/permissions-state';
import { useAuth } from '@/hooks/use-auth';
import { queryKeys } from '@/hooks/queries';
import { permissionMatches } from '@/lib/permissions';
import { rolePermissionsService } from '@/services/role-permissions.service';

export function PermissionsProvider({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const queryClient = useQueryClient();
  const signedIn = status === 'authenticated';
  const authReady = status !== 'loading';

  const publicQuery = useQuery({
    queryKey: queryKeys.publicRolePermissions,
    queryFn: () => rolePermissionsService.list(),
    enabled: authReady,
  });

  const meQuery = useQuery({
    queryKey: queryKeys.myRolePermissions,
    queryFn: () => rolePermissionsService.me(),
    enabled: signedIn,
  });

  const catalog = useMemo(
    () => (publicQuery.data?.permissions ?? []).map((item) => item.permission),
    [publicQuery.data?.permissions],
  );

  const permissions = useMemo(() => {
    if (!authReady) return [];
    if (signedIn) return meQuery.data?.permissions ?? [];
    const granted = publicQuery.data?.grants.guest ?? [];
    const guestAllowed = (publicQuery.data?.permissions ?? [])
      .filter((item) => item.guest_allowed)
      .map((item) => item.permission);
    return [...new Set([...granted, ...guestAllowed])];
  }, [authReady, meQuery.data?.permissions, publicQuery.data, signedIn]);

  const allPermissions = Boolean(signedIn && meQuery.data?.all_permissions);
  const role = signedIn ? (meQuery.data?.role ?? '') : 'guest';
  const ready =
    authReady &&
    !publicQuery.isLoading &&
    (!signedIn || (!meQuery.isLoading && (meQuery.isFetched || meQuery.isError)));

  const can = useCallback(
    (permission: string) => {
      if (allPermissions) return true;
      return permissionMatches(permissions, permission);
    },
    [allPermissions, permissions],
  );

  const canAny = useCallback(
    (items: readonly string[]) => items.some((permission) => can(permission)),
    [can],
  );

  const canPrefix = useCallback(
    (prefix: string) => {
      if (allPermissions) return true;
      const needle = prefix.endsWith('.') ? prefix : `${prefix}.`;
      return permissions.some((item) => item === prefix || item.startsWith(needle));
    },
    [allPermissions, permissions],
  );

  const catalogHas = useCallback(
    (permission: string) => {
      if (!catalog.length) return false;
      return permissionMatches(catalog, permission) || catalog.includes(permission);
    },
    [catalog],
  );

  const refresh = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.publicRolePermissions }),
      queryClient.invalidateQueries({ queryKey: queryKeys.myRolePermissions }),
    ]);
  }, [queryClient]);

  const value = useMemo<PermissionsContextValue>(
    () => ({
      ready,
      role,
      permissions,
      allPermissions,
      catalog,
      can,
      canAny,
      canPrefix,
      catalogHas,
      refresh,
    }),
    [
      ready,
      role,
      permissions,
      allPermissions,
      catalog,
      can,
      canAny,
      canPrefix,
      catalogHas,
      refresh,
    ],
  );

  return <PermissionsContext.Provider value={value}>{children}</PermissionsContext.Provider>;
}
