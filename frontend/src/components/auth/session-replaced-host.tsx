import { useCallback, useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { SessionReplacedDialog } from '@/components/auth/session-replaced-dialog';
import { useAuth } from '@/hooks/use-auth';
import { consumeForcedLogoutNotice } from '@/lib/session';

export function SessionReplacedHost() {
  const { forcedLogout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(() => forcedLogout || consumeForcedLogoutNotice());

  useEffect(() => {
    if (forcedLogout) setOpen(true);
  }, [forcedLogout]);

  const continueToLogin = useCallback(() => {
    setOpen(false);
    if (location.pathname !== '/login') {
      navigate('/login', { replace: true });
    }
  }, [location.pathname, navigate]);

  useEffect(() => {
    if (!open) return;
    if (location.pathname !== '/login') {
      navigate('/login', { replace: true });
    }
  }, [location.pathname, navigate, open]);

  return <SessionReplacedDialog open={open} onContinue={continueToLogin} />;
}

export function RootShell() {
  return (
    <>
      <SessionReplacedHost />
      <Outlet />
    </>
  );
}
