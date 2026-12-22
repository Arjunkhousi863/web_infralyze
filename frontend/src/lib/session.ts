export const SESSION_REPLACED = 'SESSION_REPLACED';

export const FORCED_LOGOUT_TITLE = 'Logged out';

export const FORCED_LOGOUT_MESSAGE =
  'You were logged out because this account was signed in on another device.';

const NOTICE_KEY = 'infralyze.session_replaced_notice';

export type SessionEndReason = 'expired' | 'replaced';

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : null;
}

export function readHeader(headers: unknown, name: string): string {
  if (!headers || typeof headers !== 'object') return '';
  const record = headers as Record<string, unknown> & {
    get?: (key: string) => unknown;
  };
  if (typeof record.get === 'function') {
    const value = record.get(name) ?? record.get(name.toLowerCase());
    if (typeof value === 'string') return value;
    if (Array.isArray(value) && typeof value[0] === 'string') return value[0];
  }
  const direct =
    record[name] ??
    record[name.toLowerCase()] ??
    record[name.toUpperCase()] ??
    record['X-Auth-Error'];
  if (typeof direct === 'string') return direct;
  if (Array.isArray(direct) && typeof direct[0] === 'string') return direct[0];
  return '';
}

export function sessionReplacedDetail(data: unknown): { code: string; message: string } | null {
  const detail = asRecord(data)?.detail;
  const record = asRecord(detail);
  if (!record || record.code !== SESSION_REPLACED) return null;
  return {
    code: SESSION_REPLACED,
    message:
      typeof record.message === 'string' && record.message.trim()
        ? record.message
        : FORCED_LOGOUT_MESSAGE,
  };
}

export function isSessionReplacedResponse(
  status: number | undefined,
  data: unknown,
  headers: unknown,
): boolean {
  if (status !== 401) return false;
  if (readHeader(headers, 'x-auth-error').toUpperCase() === SESSION_REPLACED) return true;
  return sessionReplacedDetail(data) !== null;
}

export function isExpiredAccessTokenDetail(data: unknown): boolean {
  const detail = asRecord(data)?.detail;
  if (typeof detail !== 'string') return false;
  const text = detail.trim().toLowerCase();
  return (
    text === 'access token has expired. please refresh your session.' ||
    (text.includes('expired') && text.includes('refresh'))
  );
}

export function rememberForcedLogoutNotice(): void {
  try {
    sessionStorage.setItem(NOTICE_KEY, '1');
  } catch {
    // Ignore storage failures; the in-memory dialog still covers this tab.
  }
}

export function consumeForcedLogoutNotice(): boolean {
  try {
    const pending = sessionStorage.getItem(NOTICE_KEY) === '1';
    if (pending) sessionStorage.removeItem(NOTICE_KEY);
    return pending;
  } catch {
    return false;
  }
}

export function clearForcedLogoutNotice(): void {
  try {
    sessionStorage.removeItem(NOTICE_KEY);
  } catch {
    // Ignore storage failures.
  }
}
