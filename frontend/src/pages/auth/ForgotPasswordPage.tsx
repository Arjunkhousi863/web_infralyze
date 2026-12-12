import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { AuthCard } from '@/components/auth/auth-card';
import { Button } from '@/components/ui/button';
import { Field, FormBanner, Input } from '@/components/ui/field';
import { useAuth } from '@/hooks/use-auth';
import { usePageTitle } from '@/hooks/use-page-title';
import { getErrorMessage } from '@/lib/errors';

const schema = z.object({
  email: z.email('Enter a valid email'),
});

type ForgotValues = z.infer<typeof schema>;

export function ForgotPasswordPage() {
  usePageTitle('Reset password');
  const { forgotPassword } = useAuth();
  const [banner, setBanner] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const form = useForm<ForgotValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '' },
  });

  async function onSubmit(values: ForgotValues) {
    setBanner(null);
    setInfo(null);
    try {
      const response = await forgotPassword(values.email);
      setInfo(response.message || 'If that account exists, a reset email is on the way.');
    } catch (error) {
      setBanner(getErrorMessage(error));
    }
  }

  return (
    <AuthCard
      title="Reset password"
      subtitle="We send the reset link through the auth service."
      footer={
        <Link to="/login" className="font-bold text-brand">
          Back to log in
        </Link>
      }
    >
      <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FormBanner message={banner} />
        <FormBanner message={info} tone="info" />
        <Field label="Email" htmlFor="email" error={form.formState.errors.email?.message}>
          <Input id="email" type="email" autoComplete="email" {...form.register('email')} />
        </Field>
        <Button type="submit" className="w-full" loading={form.formState.isSubmitting}>
          Send reset email
        </Button>
      </form>
    </AuthCard>
  );
}
