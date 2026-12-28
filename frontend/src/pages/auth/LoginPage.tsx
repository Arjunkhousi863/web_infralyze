import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { AuthCard, AuthDivider, AuthTabs } from '@/components/auth/auth-card';
import { GoogleButton } from '@/components/auth/google-button';
import { PasswordField } from '@/components/auth/password-field';
import { PhoneOtpForm } from '@/components/auth/phone-otp-form';
import { Button } from '@/components/ui/button';
import { Field, FormBanner, Input } from '@/components/ui/field';
import { useAuth } from '@/hooks/use-auth';
import { usePageTitle } from '@/hooks/use-page-title';
import { getErrorMessage } from '@/lib/errors';
import { destinationFor } from '@/lib/roles';
import { FORCED_LOGOUT_MESSAGE, FORCED_LOGOUT_TITLE } from '@/lib/session';
import { lastLoginMethod, type LoginMethod } from '@/lib/storage';
import type { UserProfile } from '@/types/auth';

const LOGIN_METHOD_LABELS: Record<LoginMethod, string> = {
  email: 'Email',
  phone: 'WhatsApp OTP',
  google: 'Google',
};

const schema = z.object({
  email: z.email('Enter a valid email'),
  password: z.string().min(6, 'Use at least 6 characters'),
});

type LoginValues = z.infer<typeof schema>;

export function LoginPage() {
  usePageTitle('Log in');
  const { loginWithEmail, forcedLogout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const passwordReset = Boolean(
    (location.state as { passwordReset?: boolean } | null)?.passwordReset,
  );
  const [params] = useSearchParams();
  const [lastMethod] = useState(() => lastLoginMethod.get());
  const [tab, setTab] = useState<'email' | 'phone'>('email');
  const [banner, setBanner] = useState<string | null>(null);
  const form = useForm<LoginValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  function enter(user: UserProfile) {
    navigate(destinationFor(user.role, params.get('next')), { replace: true });
  }

  async function onSubmit(values: LoginValues) {
    setBanner(null);
    try {
      const session = await loginWithEmail(values.email, values.password);
      if (!session.access_token || session.email_confirmation_required) {
        setBanner('Confirm your email, then sign in.');
        return;
      }
      enter(session.user);
    } catch (error) {
      setBanner(getErrorMessage(error));
    }
  }

  return (
    <AuthCard
      title="Log in"
      subtitle="Email, WhatsApp OTP, or Google. Admins land on the desk."
      footer={
        <>
          New here?{' '}
          <Link
            to={
              params.get('next')
                ? `/register?next=${encodeURIComponent(params.get('next') ?? '')}`
                : '/register'
            }
            className="font-semibold text-brand hover:text-brand-dark hover:underline"
          >
            Create an account
          </Link>
        </>
      }
    >
      {forcedLogout ? (
        <div className="mb-5">
          <p className="mb-2 text-sm font-extrabold text-navy">{FORCED_LOGOUT_TITLE}</p>
          <FormBanner message={FORCED_LOGOUT_MESSAGE} />
        </div>
      ) : null}
      {passwordReset ? (
        <div className="mb-5">
          <FormBanner
            message="Password reset successfully. Log in with your new password."
            tone="info"
          />
        </div>
      ) : null}
      {lastMethod ? (
        <p className="mb-3 text-sm text-muted">
          Last time on this browser you signed in with{' '}
          <span className="font-semibold text-navy">{LOGIN_METHOD_LABELS[lastMethod]}</span>.
        </p>
      ) : null}
      <AuthTabs
        value={tab}
        onChange={setTab}
        lastUsed={lastMethod === 'google' ? null : lastMethod}
      />
      {tab === 'email' ? (
        <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <FormBanner message={banner} />
          <Field label="Email" htmlFor="email" error={form.formState.errors.email?.message}>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
              {...form.register('email')}
            />
          </Field>
          <PasswordField
            id="password"
            label="Password"
            autoComplete="current-password"
            registration={form.register('password')}
            error={form.formState.errors.password?.message}
          />
          <div className="-mt-1 text-right">
            <Link to="/forgot-password" className="text-sm font-semibold text-brand hover:text-brand-dark hover:underline">
              Forgot password?
            </Link>
          </div>
          <Button type="submit" className="w-full" loading={form.formState.isSubmitting}>
            Log in
          </Button>
        </form>
      ) : (
        <PhoneOtpForm mode="login" onSuccess={enter} />
      )}
      <AuthDivider />
      <GoogleButton lastUsed={lastMethod === 'google'} />
    </AuthCard>
  );
}
