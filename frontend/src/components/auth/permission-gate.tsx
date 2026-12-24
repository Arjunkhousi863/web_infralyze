import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { FullPageSpinner } from '@/components/ui/spinner';
import { usePermissions } from '@/hooks/use-permissions';

export function PermissionDenied({
  title = 'You do not have access',
  body = "You don't have permission for this action",
}: {
  title?: string;
  body?: string;
}) {
  return (
    <div className="mx-auto max-w-lg rounded-xl border border-line bg-white px-6 py-12 text-center">
      <h1 className="text-xl font-extrabold text-navy">{title}</h1>
      <p className="mt-2 text-sm leading-6 text-muted">{body}</p>
      <Link to="/">
        <Button className="mt-6">Back to the library</Button>
      </Link>
    </div>
  );
}

export function RequirePermission({
  permission,
  anyOf,
  adminOnly = false,
  children,
}: {
  permission?: string;
  anyOf?: readonly string[];
  adminOnly?: boolean;
  children: ReactNode;
}) {
  const { ready, can, canAny, allPermissions } = usePermissions();
  if (!ready) return <FullPageSpinner />;
  if (adminOnly && !allPermissions) {
    return (
      <PermissionDenied
        title="Admin only"
        body="This page opens only for accounts whose role is admin."
      />
    );
  }
  if (permission && !can(permission)) return <PermissionDenied />;
  if (anyOf && !canAny(anyOf)) return <PermissionDenied />;
  return children;
}
