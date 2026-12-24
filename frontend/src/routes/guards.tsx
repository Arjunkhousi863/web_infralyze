import { Link, Navigate, Outlet, useLocation, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { FullPageSpinner } from '@/components/ui/spinner';
import { useAuth } from '@/hooks/use-auth';
import { usePermissions } from '@/hooks/use-permissions';
import { ADMIN_DESK_PERMS } from '@/lib/permissions';
import { destinationFor, isAdmin } from '@/lib/roles';

export function RequireAuth() {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <FullPageSpinner />;
  if (status !== 'authenticated') {
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  }
  return <Outlet />;
}

export function GuestOnly() {
  const { status, user } = useAuth();
  const [params] = useSearchParams();
  if (status === 'loading') return <FullPageSpinner />;
  if (status === 'authenticated') {
    return <Navigate to={destinationFor(user?.role, params.get('next'))} replace />;
  }
  return <Outlet />;
}

export function AdminRoute() {
  const { status, user } = useAuth();
  const { ready, canAny, allPermissions } = usePermissions();
  const location = useLocation();
  if (status === 'loading' || (status === 'authenticated' && !ready)) return <FullPageSpinner />;
  if (status !== 'authenticated') {
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  }
  const allowed = isAdmin(user?.role) || allPermissions || canAny(ADMIN_DESK_PERMS);
  if (!allowed) {
    return (
      <div className="grid min-h-screen place-items-center bg-surface px-4">
        <div className="max-w-md text-center">
          <h1 className="text-2xl font-extrabold text-navy">Admin section</h1>
          <p className="mt-2 text-sm leading-6 text-muted">
            This desk opens for accounts that have been given admin tools. Your account stays on the
            public library.
          </p>
          <Link to="/">
            <Button className="mt-6">Back to the library</Button>
          </Link>
        </div>
      </div>
    );
  }
  return <Outlet />;
}
