import { zodResolver } from '@hookform/resolvers/zod';
import axios from 'axios';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { AuthCard } from '@/components/auth/auth-card';
import { PasswordField } from '@/components/auth/password-field';
import { Button } from '@/components/ui/button';
import { FormBanner } from '@/components/ui/field';
import { useAuth } from '@/hooks/use-auth';
import { usePageTitle } from '@/hooks/use-page-title';
import { getErrorMessage } from '@/lib/errors';
import { authService } from '@/services/auth.service';

const schema = z
  .object({
    newPassword: z
      .string()
      .min(6, 'Password must be at least 6 characters')
      .max(128, 'Password must be at most 128 characters'),
    confirmPassword: z
      .string()
      .min(6, 'Password must be at least 6 characters')
      .max(128, 'Password must be at most 128 characters'),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

type ResetValues = z.infer<typeof schema>;

// Holds the recovery token in memory only, so Strict Mode's repeated render keeps it.
let capturedRecovery: { token: string | null } | null = null;

function captureRecoveryToken(): string | null {
  const hash = window.location.hash;
  if (!hash) return capturedRecovery?.token ?? null;

  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const accessToken = params.get('access_token');
  const token =
    params.has('error') ||
    params.has('error_description') ||
    !accessToken ||
    params.get('type') !== 'recovery'
      ? null
      : accessToken;

  capturedRecovery = { token };
  window.history.replaceState(
    window.history.state,
    '',
    `${window.location.pathname}${window.location.search}`,
  );
  return token;
}

function isInvalidResetToken(error: unknown): boolean {
  return (
    axios.isAxiosError(error) &&
    error.response?.status === 400 &&
    error.response.data?.detail?.code === 'INVALID_RESET_TOKEN'
  );
}

export function ResetPasswordPage() {
  usePageTitle('Reset password');
  const navigate = useNavigate();
  const { clearLocalSession } = useAuth();
  const [token, setToken] = useState<string | null>(() => captureRecoveryToken());
  const [banner, setBanner] = useState<string | null>(null);
  const form = useForm<ResetValues>({
    resolver: zodResolver(schema),
    defaultValues: { newPassword: '', confirmPassword: '' },
  });

  useEffect(() => {
    // The component state now owns the token.
    capturedRecovery = null;

    function onHashChange() {
      if (!window.location.hash) return;
      setToken(captureRecoveryToken());
      capturedRecovery = null;
      setBanner(null);
    }
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  async function onSubmit(values: ResetValues) {
    if (!token) return;
    setBanner(null);
    try {
      await authService.resetPassword(token, values.newPassword);
    } catch (error) {
      if (isInvalidResetToken(error)) {
        setToken(null);
        return;
      }
      setBanner(getErrorMessage(error));
      return;
    }

    setToken(null);
    clearLocalSession();
    navigate('/login', { replace: true, state: { passwordReset: true } });
  }

  return (
    <AuthCard
      title="Set a new password"
      subtitle="Choose a new password for your account."
      footer={
        <Link to="/login" className="font-bold text-brand">
          Back to log in
        </Link>
      }
    >
      {token ? (
        <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <FormBanner message={banner} />
          <PasswordField
            label="New password"
            id="new-password"
            autoComplete="new-password"
            registration={form.register('newPassword')}
            error={form.formState.errors.newPassword?.message}
          />
          <PasswordField
            label="Confirm password"
            id="confirm-password"
            autoComplete="new-password"
            registration={form.register('confirmPassword')}
            error={form.formState.errors.confirmPassword?.message}
          />
          <p className="text-xs text-muted">Use 6 to 128 characters.</p>
          <Button type="submit" className="w-full" loading={form.formState.isSubmitting}>
            Reset password
          </Button>
        </form>
      ) : (
        <div className="space-y-4">
          <FormBanner message="This password reset link is invalid or expired" />
          <Link to="/forgot-password" className="inline-block text-sm font-bold text-brand hover:underline">
            Request a new reset link
          </Link>
        </div>
      )}
    </AuthCard>
  );
}
