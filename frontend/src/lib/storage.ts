import type { SessionEndReason } from '@/lib/session';
import type { AuthSession } from '@/types/auth';

const ACCESS_KEY = 'infralyze.access_token';
const REFRESH_KEY = 'infralyze.refresh_token';
const EXPIRES_KEY = 'infralyze.expires_at';
const USER_KEY = 'infralyze.user';
const LAST_LOGIN_METHOD_KEY = 'infralyze.last_login_method';

export type LoginMethod = 'email' | 'phone' | 'google';

const LOGIN_METHODS: readonly LoginMethod[] = ['email', 'phone', 'google'];

// Survives logout on purpose: it only remembers which button to highlight next time.
export const lastLoginMethod = {
  get(): LoginMethod | null {
    try {
      const value = localStorage.getItem(LAST_LOGIN_METHOD_KEY);
      return LOGIN_METHODS.includes(value as LoginMethod) ? (value as LoginMethod) : null;
    } catch {
      return null;
    }
  },
  set(method: LoginMethod): void {
    try {
      localStorage.setItem(LAST_LOGIN_METHOD_KEY, method);
    } catch {
      // Storage can be unavailable (private mode, quota); the hint is optional.
    }
  },
};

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

const DELETED_ACCOUNT_LOCAL_KEYS = [
  LAST_LOGIN_METHOD_KEY,
  'infralyze.quiz.best',
  'infralyze.quiz.last',
];

const DELETED_ACCOUNT_SESSION_KEYS = [
  'infralyze.quiz.session',
  'infralyze.session_replaced_notice',
];

export function clearDeletedAccountData(userId?: string | null): void {
  authStorage.clear();
  try {
    DELETED_ACCOUNT_LOCAL_KEYS.forEach((key) => localStorage.removeItem(key));
    if (userId) {
      localStorage.removeItem(`infralyze-avatar:${userId}`);
      localStorage.removeItem(`infralyze.workspace_bookmarks:${userId}`);
    }
    DELETED_ACCOUNT_SESSION_KEYS.forEach((key) => sessionStorage.removeItem(key));
  } catch {
    // Storage can be unavailable; tokens were already cleared above.
  }
}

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
