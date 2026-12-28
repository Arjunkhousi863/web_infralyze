import axios, {
  type AxiosError,
  type AxiosInstance,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';
import { env } from '@/lib/env';
import {
  isExpiredAccessTokenDetail,
  isSessionReplacedResponse,
  rememberForcedLogoutNotice,
} from '@/lib/session';
import { authStorage, sessionEvents } from '@/lib/storage';

type RetriableConfig = InternalAxiosRequestConfig & { _retry?: boolean; _anonRetry?: boolean };

type RefreshOutcome =
  { status: 'ok'; token: string } | { status: 'replaced' } | { status: 'failed' };

export const authHttp = axios.create({
  baseURL: env.authBaseUrl,
  headers: { Accept: 'application/json' },
});

const publicAuthPaths = [
  '/auth/login',
  '/auth/register',
  '/auth/refresh',
  '/auth/password/forgot',
  '/auth/password/reset',
  '/auth/google/url',
  '/auth/google/callback',
  '/auth/google/id-token',
  '/auth/phone/send-otp',
  '/auth/phone/verify-otp',
];

const optionalAuthPaths = [
  '/api/v1/user/project-categories',
  '/api/v1/user/chapters',
  '/api/v1/user/chapter-items',
  '/api/v1/user/circulars',
  '/api/v1/user/circular-categories',
  '/api/v1/user/circular-issuers',
  '/api/v1/billing/plans',
  '/api/v1/user/billing/plans',
  '/api/v1/user/billing/checkout-config',
  '/api/v1/billing/guest/access',
  '/api/v1/user/billing/guest/access',
  '/api/v1/billing/access',
  '/api/v1/user/billing/access',
  '/api/v1/labs',
  '/api/v1/user/tests',
  '/api/v1/user/acceptance-criteria',
  '/api/v1/user/material-tests',
  '/api/v1/user/test-types',
  '/api/v1/user/test-materials',
  '/api/v1/user/test-on',
  '/api/v1/user/construction-operations',
  '/api/v1/public/test-materials',
  '/api/v1/role-permissions',
];

function isPublicAuth(url?: string): boolean {
  if (!url) return false;
  return publicAuthPaths.some((part) => url.includes(part));
}

function isLogoutRequest(url?: string): boolean {
  if (!url) return false;
  return url.includes('/auth/logout') || url.includes('/user/logout');
}

function isAccountDeleteRequest(config: InternalAxiosRequestConfig): boolean {
  if (config.method?.toLowerCase() !== 'delete' || !config.url) return false;
  const path = config.url.split('?')[0];
  return path.endsWith('/api/v1/user/me') || path.endsWith('/api/v1/auth/me');
}

function isOptionalAuth(url?: string): boolean {
  if (!url) return false;
  if (url === '/api/v1/role-permissions' || url.startsWith('/api/v1/role-permissions?')) {
    return true;
  }
  return optionalAuthPaths.some((part) => url.startsWith(part));
}

function responseIsSessionReplaced(response?: AxiosResponse): boolean {
  return isSessionReplacedResponse(response?.status, response?.data, response?.headers);
}

function attachToken(config: InternalAxiosRequestConfig): InternalAxiosRequestConfig {
  if (isPublicAuth(config.url)) return config;
  const token = authStorage.getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
}

authHttp.interceptors.request.use(attachToken);

let refreshPromise: Promise<RefreshOutcome> | null = null;
let endingSession: 'expired' | 'replaced' | null = null;

function endSession(reason: 'expired' | 'replaced'): void {
  authStorage.clear();
  if (endingSession === 'replaced' && reason === 'expired') return;
  if (endingSession === reason) return;
  endingSession = reason;
  if (reason === 'replaced') {
    rememberForcedLogoutNotice();
    sessionEvents.emitReplaced();
  } else {
    sessionEvents.emitExpired();
  }
  window.setTimeout(() => {
    endingSession = null;
  }, 1500);
}

async function refreshAccessToken(): Promise<RefreshOutcome> {
  const refreshToken = authStorage.getRefreshToken();
  if (!refreshToken) return { status: 'failed' };
  if (!refreshPromise) {
    refreshPromise = axios
      .post(`${env.authBaseUrl}/api/v1/auth/refresh`, { refresh_token: refreshToken })
      .then((response) => {
        const accessToken = response.data?.access_token as string | undefined;
        if (!accessToken) return { status: 'failed' } as const;
        authStorage.setSession({
          access_token: accessToken,
          refresh_token: (response.data?.refresh_token as string | undefined) || refreshToken,
          expires_at: Number(response.data?.expires_at ?? 0),
        });
        return { status: 'ok', token: accessToken } as const;
      })
      .catch((error: unknown) => {
        if (axios.isAxiosError(error) && responseIsSessionReplaced(error.response)) {
          return { status: 'replaced' } as const;
        }
        return { status: 'failed' } as const;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

async function retryWithoutAuth(
  client: AxiosInstance,
  config: RetriableConfig,
): Promise<AxiosResponse | null> {
  if (!isOptionalAuth(config.url) || config._anonRetry) return null;
  config._anonRetry = true;
  delete config.headers.Authorization;
  return client(config);
}

function installRefresh(client: AxiosInstance): void {
  client.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
      const config = error.config as RetriableConfig | undefined;
      const status = error.response?.status;
      if (!config || status !== 401 || isPublicAuth(config.url)) {
        return Promise.reject(error);
      }

      if (responseIsSessionReplaced(error.response)) {
        endSession('replaced');
        const fallback = await retryWithoutAuth(client, config);
        if (fallback) return fallback;
        return Promise.reject(error);
      }

      if (isLogoutRequest(config.url)) {
        return Promise.reject(error);
      }

      // Account deletion must never trigger a token refresh.
      if (isAccountDeleteRequest(config)) {
        endSession('expired');
        return Promise.reject(error);
      }

      const hadSession = Boolean(
        config.headers?.Authorization || authStorage.getAccessToken() || authStorage.getRefreshToken(),
      );
      if (!hadSession) {
        const fallback = await retryWithoutAuth(client, config);
        if (fallback) return fallback;
        return Promise.reject(error);
      }

      if (config._retry) {
        endSession('expired');
        const fallback = await retryWithoutAuth(client, config);
        if (fallback) return fallback;
        return Promise.reject(error);
      }

      const expired = isExpiredAccessTokenDetail(error.response?.data);
      const hasRefreshToken = Boolean(authStorage.getRefreshToken());
      // SESSION_REPLACED never reaches this branch. Expired tokens refresh.
      // Other 401s also refresh when a refresh token is stored.
      if (!(expired || hasRefreshToken) || !hasRefreshToken) {
        endSession('expired');
        const fallback = await retryWithoutAuth(client, config);
        if (fallback) return fallback;
        return Promise.reject(error);
      }

      config._retry = true;
      const refreshed = await refreshAccessToken();
      if (refreshed.status === 'replaced') {
        endSession('replaced');
        const fallback = await retryWithoutAuth(client, config);
        if (fallback) return fallback;
        return Promise.reject(error);
      }
      if (refreshed.status !== 'ok') {
        endSession('expired');
        const fallback = await retryWithoutAuth(client, config);
        if (fallback) return fallback;
        return Promise.reject(error);
      }

      config.headers.Authorization = `Bearer ${refreshed.token}`;
      return client(config);
    },
  );
}

installRefresh(authHttp);

export function isSessionReplacedError(error: unknown): boolean {
  return axios.isAxiosError(error) && responseIsSessionReplaced(error.response);
}
