import axios from 'axios';
import { getErrorMessage, getHttpStatus } from '@/lib/errors';
import type { BillingPlan } from '@/types/billing';

export function formatInrFromPaise(paise: number, currency = 'INR'): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: paise % 100 === 0 ? 0 : 2,
  }).format(paise / 100);
}

export function formatInrAmount(amount: number, currency = 'INR'): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);
}

export function isFreeOrDefaultPlan(plan: BillingPlan): boolean {
  return Boolean(plan.is_default) || plan.price_paise === 0;
}

export function paymentStatusTone(
  status: string,
): 'success' | 'warning' | 'danger' | 'neutral' | 'brand' {
  if (status === 'paid') return 'success';
  if (status === 'failed') return 'danger';
  if (status === 'refunded') return 'warning';
  if (status === 'created') return 'brand';
  return 'neutral';
}

export function checkoutErrorMessage(
  error: unknown,
  context: 'order' | 'verify' | 'checkout' | 'load' = 'checkout',
): string {
  const status = getHttpStatus(error);
  if (status === 401) return 'Please log in to continue.';
  if (status === 409) return 'This plan is already owned.';
  if (status === 403) return 'This upgrade is locked until the required version is active.';
  if (context === 'verify' && status === 400) {
    return 'Payment verification failed. Access was not unlocked.';
  }
  if (!axios.isAxiosError(error) || !error.response) {
    return 'Could not reach the payment service. Stay on this page and try again.';
  }
  return getErrorMessage(error);
}

export function shouldSendToLogin(error: unknown): boolean {
  return getHttpStatus(error) === 401;
}
