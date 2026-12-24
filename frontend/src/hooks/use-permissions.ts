import { useContext } from 'react';
import { PermissionsContext } from '@/context/permissions-state';

export function usePermissions() {
  const value = useContext(PermissionsContext);
  if (!value) throw new Error('usePermissions must be used inside PermissionsProvider');
  return value;
}
