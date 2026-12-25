import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { AuthContext, type AuthContextValue, type AuthStatus } from '@/context/auth-state';
import { isUnauthorized } from '@/lib/errors';
import { isSessionReplacedError } from '@/lib/http';
import { clearForcedLogoutNotice } from '@/lib/session';
import { authStorage, lastLoginMethod, sessionEvents, type LoginMethod } from '@/lib/storage';
import { authService } from '@/services/auth.service';
import type { AuthSession, ProfileUpdate, RegisterEmailInput, UserProfile } from '@/types/auth';

const SESSION_POLL_MS = 25_000;

function canStartSession(session: AuthSession): boolean {
  return Boolean(session.access_token) && !session.email_confirmation_required;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [forcedLogout, setForcedLogout] = useState(false);

  const becomeAnonymous = useCallback(
    (replaced: boolean) => {
      authStorage.clear();
      queryClient.clear();
      setUser(null);
      setStatus('anonymous');
      if (replaced) setForcedLogout(true);
    },
    [queryClient],
  );

  const completeSession = useCallback((session: AuthSession, method?: LoginMethod) => {
    if (canStartSession(session)) {
      authStorage.setSession(session);
      authStorage.setUserCache(session.user);
      if (method) lastLoginMethod.set(method);
      clearForcedLogoutNotice();
      setForcedLogout(false);
      setUser(session.user);
      setStatus('authenticated');
      void queryClient.invalidateQueries({ queryKey: ['role-permissions'] });
    }
    return session;
  }, [queryClient]);

  useEffect(() => {
    let active = true;
    async function restore() {
      if (!authStorage.getAccessToken()) {
        if (active) setStatus('anonymous');
        return;
      }
      try {
        const profile = await authService.me();
        if (!active) return;
        authStorage.setUserCache(profile);
        setUser(profile);
        setStatus('authenticated');
      } catch (error) {
        if (!active) return;
        if (isSessionReplacedError(error)) {
          becomeAnonymous(true);
          return;
        }
        if (isUnauthorized(error) || !authStorage.getAccessToken()) {
          becomeAnonymous(false);
          return;
        }
        setUser(null);
        setStatus('anonymous');
      }
    }
    void restore();
    return () => {
      active = false;
    };
  }, [becomeAnonymous]);

  useEffect(() => {
    return sessionEvents.subscribe((reason) => {
      becomeAnonymous(reason === 'replaced');
    });
  }, [becomeAnonymous]);

  useEffect(() => {
    if (status !== 'authenticated') return;

    let cancelled = false;
    async function checkSession() {
      if (!authStorage.getAccessToken()) return;
      try {
        const profile = await authService.me();
        if (cancelled) return;
        authStorage.setUserCache(profile);
        setUser(profile);
      } catch (error) {
        if (cancelled) return;
        if (
          isSessionReplacedError(error) ||
          isUnauthorized(error) ||
          !authStorage.getAccessToken()
        ) {
          becomeAnonymous(isSessionReplacedError(error));
        }
      }
    }

    const timer = window.setInterval(() => {
      void checkSession();
    }, SESSION_POLL_MS);

    function onVisible() {
      if (document.visibilityState === 'visible') void checkSession();
    }

    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [becomeAnonymous, status]);

  const loginWithEmail = useCallback(
    async (email: string, password: string) =>
      completeSession(await authService.loginEmail(email, password), 'email'),
    [completeSession],
  );

  const registerWithEmail = useCallback(
    async (input: RegisterEmailInput) =>
      completeSession(await authService.registerEmail(input), 'email'),
    [completeSession],
  );

  const verifyPhoneOtp = useCallback(
    async (phone: string, token: string) =>
      completeSession(await authService.verifyPhoneOtp(phone, token), 'phone'),
    [completeSession],
  );

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Local sign-out still proceeds if the auth service is unreachable.
    }
    becomeAnonymous(false);
  }, [becomeAnonymous]);

  const updateProfile = useCallback(async (input: ProfileUpdate) => {
    const profile = await authService.updateMe(input);
    authStorage.setUserCache(profile);
    setUser(profile);
    return profile;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      status,
      forcedLogout,
      loginWithEmail,
      registerWithEmail,
      completeSession,
      sendPhoneOtp: authService.sendPhoneOtp,
      verifyPhoneOtp,
      forgotPassword: (email: string) =>
        authService.forgotPassword(email, `${window.location.origin}/login`),
      logout,
      updateProfile,
    }),
    [
      user,
      status,
      forcedLogout,
      loginWithEmail,
      registerWithEmail,
      completeSession,
      verifyPhoneOtp,
      logout,
      updateProfile,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
