import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { AuthCard } from '@/components/auth/auth-card';
import { GoogleButton } from '@/components/auth/google-button';
import { PasswordField } from '@/components/auth/password-field';
import { PhoneOtpForm } from '@/components/auth/phone-otp-form';
import { Button } from '@/components/ui/button';
import { Field, FormBanner, Input } from '@/components/ui/field';
import { useAuth } from '@/hooks/use-auth';
import { usePageTitle } from '@/hooks/use-page-title';
import { getErrorMessage } from '@/lib/errors';
import { destinationFor } from '@/lib/roles';
import type { UserProfile } from '@/types/auth';

const schema = z
  .object({
    first_name: z.string().trim().min(1, 'Enter a first name'),
    last_name: z.string().trim().min(1, 'Enter a last name'),
    mobile: z.string().trim().min(8, 'Enter a mobile number'),
    email: z.email('Enter a valid email'),
    password: z.string().min(6, 'Use at least 6 characters'),
    confirmPassword: z.string().min(6, 'Confirm your password'),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

type RegisterValues = z.infer<typeof schema>;

export function RegisterPage() {
  usePageTitle('Create account');
  const { registerWithEmail } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [tab, setTab] = useState<'email' | 'phone'>('email');
  const [banner, setBanner] = useState<string | null>(null);
  const form = useForm<RegisterValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      first_name: '',
      last_name: '',
      mobile: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  function enter(user: UserProfile) {
    navigate(destinationFor(user.role, params.get('next')), { replace: true });
  }

  async function onSubmit(values: RegisterValues) {
    setBanner(null);
    try {
      const session = await registerWithEmail({
        email: values.email,
        password: values.password,
        first_name: values.first_name,
        last_name: values.last_name,
        mobile: values.mobile,
      });
      if (!session.access_token || session.email_confirmation_required) {
        setBanner('Account created. Confirm the email, then log in.');
        return;
      }
      enter(session.user);
    } catch (error) {
      setBanner(getErrorMessage(error));
    }
  }

  return (
    <AuthCard
      title="Create your free account"
      subtitle="Email and password, WhatsApp OTP, or Google."
      footer={
        <>
          Already registered?{' '}
          <Link
            to={
              params.get('next')
                ? `/login?next=${encodeURIComponent(params.get('next') ?? '')}`
                : '/login'
            }
            className="font-bold text-brand"
          >
            Log in
          </Link>
        </>
      }
    >
      <div className="mb-5 grid grid-cols-2 rounded-full bg-surface p-1 text-sm font-bold">
        <button
          type="button"
          className={tab === 'email' ? 'rounded-full bg-white py-2 shadow-sm' : 'py-2 text-muted'}
          onClick={() => setTab('email')}
        >
          Email
        </button>
        <button
          type="button"
          className={tab === 'phone' ? 'rounded-full bg-white py-2 shadow-sm' : 'py-2 text-muted'}
          onClick={() => setTab('phone')}
        >
          WhatsApp OTP
        </button>
      </div>
      {tab === 'email' ? (
        <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <FormBanner message={banner} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="First name"
              htmlFor="first_name"
              error={form.formState.errors.first_name?.message}
            >
              <Input id="first_name" autoComplete="given-name" {...form.register('first_name')} />
            </Field>
            <Field
              label="Last name"
              htmlFor="last_name"
              error={form.formState.errors.last_name?.message}
            >
              <Input id="last_name" autoComplete="family-name" {...form.register('last_name')} />
            </Field>
          </div>
          <Field label="Mobile" htmlFor="mobile" error={form.formState.errors.mobile?.message}>
            <Input id="mobile" autoComplete="tel" {...form.register('mobile')} />
          </Field>
          <Field label="Email" htmlFor="email" error={form.formState.errors.email?.message}>
            <Input id="email" type="email" autoComplete="email" {...form.register('email')} />
          </Field>
          <PasswordField
            id="password"
            label="Password"
            autoComplete="new-password"
            registration={form.register('password')}
            error={form.formState.errors.password?.message}
          />
          <PasswordField
            id="confirmPassword"
            label="Confirm password"
            autoComplete="new-password"
            registration={form.register('confirmPassword')}
            error={form.formState.errors.confirmPassword?.message}
          />
          <Button type="submit" className="w-full" loading={form.formState.isSubmitting}>
            Create account
          </Button>
        </form>
      ) : (
        <PhoneOtpForm mode="register" onSuccess={enter} />
      )}
      <div className="my-5 flex items-center gap-3 text-xs font-bold uppercase tracking-wide text-muted">
        <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
      </div>
      <GoogleButton />
    </AuthCard>
  );
}
