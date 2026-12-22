import type { SessionEndReason } from '@/lib/session';
import type { AuthSession } from '@/types/auth';

const ACCESS_KEY = 'infralyze.access_token';
const REFRESH_KEY = 'infralyze.refresh_token';
const EXPIRES_KEY = 'infralyze.expires_at';
const USER_KEY = 'infralyze.user';

type Listener = (reason: SessionEndReason) => void;
const listeners = new Set<Listener>();

export const authStorage = {
  getAccessToken(): string | null {
    return localStorage.getItem(ACCESS_KEY);
  },
  getRefreshToken(): string | null {
    return localStorage.getItem(REFRESH_KEY);
  },
  setSession(
    session: Pick<AuthSession, 'access_token' | 'expires_at'> & { refresh_token?: string },
  ): void {
    localStorage.setItem(ACCESS_KEY, session.access_token);
    if (session.refresh_token) {
      localStorage.setItem(REFRESH_KEY, session.refresh_token);
    }
    localStorage.setItem(EXPIRES_KEY, String(session.expires_at ?? ''));
  },
  setUserCache(user: unknown): void {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },
  clear(): void {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(EXPIRES_KEY);
    localStorage.removeItem(USER_KEY);
  },
};

export const sessionEvents = {
  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  emit(reason: SessionEndReason): void {
    listeners.forEach((listener) => listener(reason));
  },
  emitExpired(): void {
    this.emit('expired');
  },
  emitReplaced(): void {
    this.emit('replaced');
  },
};
