import axios, { type AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';
import { env } from '@/lib/env';
import { authStorage, sessionEvents } from '@/lib/storage';

type RetriableConfig = InternalAxiosRequestConfig & { _retry?: boolean };

export const authHttp = axios.create({
  baseURL: env.authBaseUrl,
  headers: { Accept: 'application/json' },
});

const publicAuthPaths = [
  '/auth/login',
  '/auth/register',
  '/auth/refresh',
  '/auth/password/forgot',
  '/auth/google/url',
  '/auth/google/callback',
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
  '/api/v1/user/billing/plans',
];

function isPublicAuth(url?: string): boolean {
  if (!url) return false;
  return publicAuthPaths.some((part) => url.includes(part));
}

function isOptionalAuth(url?: string): boolean {
  if (!url) return false;
  return optionalAuthPaths.some((part) => url.startsWith(part));
}

function attachToken(config: InternalAxiosRequestConfig): InternalAxiosRequestConfig {
  if (isPublicAuth(config.url)) return config;
  const token = authStorage.getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
}

authHttp.interceptors.request.use(attachToken);

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = authStorage.getRefreshToken();
  if (!refreshToken) return null;
  if (!refreshPromise) {
    refreshPromise = axios
      .post(`${env.authBaseUrl}/api/v1/auth/refresh`, { refresh_token: refreshToken })
      .then((response) => {
        authStorage.setSession(response.data);
        return response.data.access_token as string;
      })
      .catch(() => {
        authStorage.clear();
        return null;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

function installRefresh(client: AxiosInstance): void {
  client.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
      const config = error.config as RetriableConfig | undefined;
      if (!config || error.response?.status !== 401 || config._retry || isPublicAuth(config.url)) {
        return Promise.reject(error);
      }
      config._retry = true;
      const token = await refreshAccessToken();
      if (!token) {
        authStorage.clear();
        sessionEvents.emitExpired();
        if (isOptionalAuth(config.url)) {
          delete config.headers.Authorization;
          return client(config);
        }
        return Promise.reject(error);
      }
      config.headers.Authorization = `Bearer ${token}`;
      return client(config);
    },
  );
}

installRefresh(authHttp);
