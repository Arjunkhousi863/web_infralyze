import { useCallback, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/use-auth';

export function useLoginRequired() {
  const { status } = useAuth();
  const location = useLocation();
  const signedIn = status === 'authenticated';
  const [open, setOpen] = useState(false);
  const [next, setNext] = useState<string | undefined>();

  const currentPath = `${location.pathname}${location.search}`;

  const requireLogin = useCallback(
    (destination?: string) => {
      if (status === 'loading') return false;
      if (signedIn) return true;
      setNext(destination || currentPath);
      setOpen(true);
      return false;
    },
    [signedIn, status, currentPath],
  );

  const close = useCallback(() => setOpen(false), []);

  const openLogin = useCallback(
    (destination?: string) => {
      setNext(destination || currentPath);
      setOpen(true);
    },
    [currentPath],
  );

  return {
    status,
    signedIn,
    loginOpen: open,
    loginNext: next,
    requireLogin,
    closeLogin: close,
    openLogin,
  };
}
