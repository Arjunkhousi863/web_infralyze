import { DashboardPage } from '@/pages/admin/DashboardPage';
import { ProfileAdminPage } from '@/pages/admin/ProfileAdminPage';
import { usePermissions } from '@/hooks/use-permissions';
import { PERM } from '@/lib/permissions';

export function AdminIndexPage() {
  const { can } = usePermissions();
  if (can(PERM.analyticsView)) return <DashboardPage />;
  return <ProfileAdminPage />;
}
