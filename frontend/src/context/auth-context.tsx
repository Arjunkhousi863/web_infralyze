import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { AuthContext, type AuthContextValue, type AuthStatus } from '@/context/auth-state';
import { useToast } from '@/hooks/use-toast';
import { getErrorMessage, getHttpStatus, isUnauthorized } from '@/lib/errors';
import { isSessionReplacedError } from '@/lib/http';
import { clearForcedLogoutNotice } from '@/lib/session';
import {
  authStorage,
  clearDeletedAccountData,
  lastLoginMethod,
  sessionEvents,
  type LoginMethod,
} from '@/lib/storage';
import { authService } from '@/services/auth.service';
import type { AuthSession, ProfileUpdate, RegisterEmailInput, UserProfile } from '@/types/auth';

const SESSION_POLL_MS = 25_000;

function canStartSession(session: AuthSession): boolean {
  return Boolean(session.access_token) && !session.email_confirmation_required;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [forcedLogout, setForcedLogout] = useState(false);
  const sessionVersion = useRef(0);

  const becomeAnonymous = useCallback(
    (replaced: boolean) => {
      sessionVersion.current += 1;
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
      const version = sessionVersion.current;
      if (!authStorage.getAccessToken()) {
        if (active) setStatus('anonymous');
        return;
      }
      try {
        const profile = await authService.me();
        if (!active || version !== sessionVersion.current) return;
        authStorage.setUserCache(profile);
        setUser(profile);
        setStatus('authenticated');
      } catch (error) {
        if (!active || version !== sessionVersion.current) return;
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
      const version = sessionVersion.current;
      if (!authStorage.getAccessToken()) return;
      try {
        const profile = await authService.me();
        if (cancelled || version !== sessionVersion.current) return;
        authStorage.setUserCache(profile);
        setUser(profile);
      } catch (error) {
        if (cancelled || version !== sessionVersion.current) return;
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

  const startSession = useCallback(
    async (request: Promise<AuthSession>, method: LoginMethod, successMessage: string) => {
      try {
        const session = completeSession(await request, method);
        if (canStartSession(session)) toast(successMessage);
        return session;
      } catch (error) {
        toast(getErrorMessage(error), 'error');
        throw error;
      }
    },
    [completeSession, toast],
  );

  const loginWithEmail = useCallback(
    (email: string, password: string) =>
      startSession(authService.loginEmail(email, password), 'email', 'Login successful!'),
    [startSession],
  );

  const registerWithEmail = useCallback(
    (input: RegisterEmailInput) =>
      startSession(authService.registerEmail(input), 'email', 'Account created successfully!'),
    [startSession],
  );

  const verifyPhoneOtp = useCallback(
    (phone: string, token: string) =>
      startSession(authService.verifyPhoneOtp(phone, token), 'phone', 'Login successful!'),
    [startSession],
  );

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Local sign-out still proceeds if the auth service is unreachable.
    }
    becomeAnonymous(false);
    toast('Logout successful!');
  }, [becomeAnonymous, toast]);

  const clearLocalSession = useCallback(() => {
    becomeAnonymous(false);
  }, [becomeAnonymous]);

  const deleteAccount = useCallback(async () => {
    const userId = user?.id;
    try {
      await authService.deleteAccount();
    } catch (error) {
      if (getHttpStatus(error) === 404) becomeAnonymous(false);
      throw error;
    }
    // The account is gone server-side, so skip /auth/logout and /auth/refresh.
    clearDeletedAccountData(userId);
    becomeAnonymous(false);
    toast('Your account has been deleted.');
  }, [becomeAnonymous, toast, user?.id]);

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
        authService.forgotPassword(email, `${window.location.origin}/reset-password`),
      logout,
      clearLocalSession,
      deleteAccount,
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
      clearLocalSession,
      deleteAccount,
      updateProfile,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
