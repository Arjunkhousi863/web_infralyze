import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { AuthContext, type AuthContextValue, type AuthStatus } from '@/context/auth-state';
import { isUnauthorized } from '@/lib/errors';
import { authStorage, sessionEvents } from '@/lib/storage';
import { authService } from '@/services/auth.service';
import type { AuthSession, ProfileUpdate, RegisterEmailInput, UserProfile } from '@/types/auth';

function canStartSession(session: AuthSession): boolean {
  return Boolean(session.access_token) && !session.email_confirmation_required;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [status, setStatus] = useState<AuthStatus>('loading');

  const completeSession = useCallback((session: AuthSession) => {
    if (canStartSession(session)) {
      authStorage.setSession(session);
      setUser(session.user);
      setStatus('authenticated');
    }
    return session;
  }, []);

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
        setUser(profile);
        setStatus('authenticated');
      } catch (error) {
        if (!active) return;
        if (isUnauthorized(error) || !authStorage.getAccessToken()) {
          authStorage.clear();
        }
        setUser(null);
        setStatus('anonymous');
      }
    }
    void restore();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return sessionEvents.subscribe(() => {
      setUser(null);
      setStatus('anonymous');
    });
  }, []);

  const loginWithEmail = useCallback(
    async (email: string, password: string) =>
      completeSession(await authService.loginEmail(email, password)),
    [completeSession],
  );

  const registerWithEmail = useCallback(
    async (input: RegisterEmailInput) => completeSession(await authService.registerEmail(input)),
    [completeSession],
  );

  const verifyPhoneOtp = useCallback(
    async (phone: string, token: string) =>
      completeSession(await authService.verifyPhoneOtp(phone, token)),
    [completeSession],
  );

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Local sign-out still proceeds if the auth service is unreachable.
    }
    authStorage.clear();
    setUser(null);
    setStatus('anonymous');
  }, []);

  const updateProfile = useCallback(async (input: ProfileUpdate) => {
    const profile = await authService.updateMe(input);
    setUser(profile);
    return profile;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      status,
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
