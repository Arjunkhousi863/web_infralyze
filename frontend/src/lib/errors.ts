import axios from 'axios';

export function getErrorMessage(error: unknown): string {
  if (!axios.isAxiosError(error)) {
    return error instanceof Error && error.message
      ? error.message
      : 'Something went wrong. Try again.';
  }

  const detail = error.response?.data?.detail;
  if (typeof detail === 'string' && detail.trim()) return detail;
  if (Array.isArray(detail)) {
    const messages = detail
      .map((item) => (item && typeof item.msg === 'string' ? item.msg : ''))
      .filter(Boolean);
    if (messages.length) return messages.join(' ');
  }
  if (detail && typeof detail === 'object' && 'message' in detail) {
    const message = (detail as { message?: unknown }).message;
    if (typeof message === 'string' && message.trim()) return message;
  }

  const topMessage = error.response?.data?.message;
  if (typeof topMessage === 'string' && topMessage.trim()) return topMessage;

  if (!error.response) return 'Cannot reach the server. Check that it is running.';
  if (error.response.status === 401)
    return 'Those details were rejected, or the session has expired.';
  if (error.response.status === 403) {
    const code = permissionErrorCode(detail);
    if (code === 'PLAN_REQUIRED') {
      const message = detail && typeof detail === 'object' && 'message' in detail
        ? (detail as { message?: unknown }).message
        : '';
      return typeof message === 'string' && message.trim()
        ? message
        : 'Buy a plan to access this content.';
    }
    if (code === 'PERMISSION_DENIED') return "You don't have permission for this action";
    if (code === 'REVIEW_REQUIRED') {
      return 'This screen needs the Bypass review permission for your role.';
    }
    return 'Your account cannot open that section.';
  }
  if (error.response.status === 422) return 'Check the form and try again.';
  return 'Something went wrong. Try again.';
}

function permissionErrorCode(detail: unknown): string {
  if (!detail || typeof detail !== 'object') return '';
  const code = (detail as { code?: unknown }).code;
  return typeof code === 'string' ? code : '';
}

export function isUnauthorized(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 401;
}

export function getHttpStatus(error: unknown): number | undefined {
  return axios.isAxiosError(error) ? error.response?.status : undefined;
}
