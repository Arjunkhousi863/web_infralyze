import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Field, FormBanner, Input, Textarea } from '@/components/ui/field';
import { feedbackTypes } from '@/config/site';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/lib/errors';
import { contentService } from '@/services/content.service';
import type { FeedbackType } from '@/types/content';

const schema = z.object({
  name: z.string().trim().min(1, 'Enter your name').max(200, 'Use a shorter name'),
  email: z.email('Enter a valid email'),
  type: z.enum(['feedback', 'bug', 'feature']),
  message: z
    .string()
    .trim()
    .min(1, 'Write a message')
    .max(5000, 'Keep the message under 5,000 characters'),
});

type FeedbackValues = z.infer<typeof schema>;

export function FeedbackForm({ compact = false }: { compact?: boolean }) {
  const toast = useToast();
  const { user } = useAuth();
  const [banner, setBanner] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const form = useForm<FeedbackValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', type: 'feedback', message: '' },
  });
  const selectedType = form.watch('type');

  useEffect(() => {
    if (!user) return;
    const current = form.getValues();
    const accountName = [user.first_name, user.last_name].filter(Boolean).join(' ').trim();
    form.reset({
      name: current.name || accountName,
      email: current.email || user.email || '',
      type: current.type,
      message: current.message,
    });
  }, [user, form]);

  async function onSubmit(values: FeedbackValues) {
    setBanner(null);
    try {
      await contentService.sendFeedback(values);
      setSent(true);
      form.reset({ name: values.name, email: values.email, type: 'feedback', message: '' });
      toast('Feedback sent');
    } catch (error) {
      setBanner(getErrorMessage(error));
    }
  }

  return (
    <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <div>
        <h2 className="text-xl font-extrabold text-navy">Feedback & requests</h2>
        <p className="mt-1 text-sm leading-6 text-muted">
          {user
            ? 'This is sent with your account, so the desk can see who wrote it.'
            : 'Spotted a bug or have an idea? It lands on the admin desk.'}
        </p>
      </div>
      <FormBanner message={banner} />
      {sent ? (
        <FormBanner tone="info" message="Received. An admin can read it from the feedback list." />
      ) : null}
      <Field label="Name" htmlFor="feedback-name" error={form.formState.errors.name?.message}>
        <Input id="feedback-name" placeholder="Your name" {...form.register('name')} />
      </Field>
      <Field label="Email" htmlFor="feedback-email" error={form.formState.errors.email?.message}>
        <Input
          id="feedback-email"
          type="email"
          placeholder="you@company.com"
          {...form.register('email')}
        />
      </Field>
      <fieldset>
        <legend className="mb-1.5 block text-sm font-semibold text-ink">Type</legend>
        <div className="flex flex-wrap gap-2">
          {feedbackTypes.map((type) => (
            <button
              key={type.value}
              type="button"
              className={cn(
                'rounded-full px-3 py-1.5 text-sm font-semibold',
                selectedType === type.value ? 'bg-navy text-white' : 'bg-slate-100 text-ink',
              )}
              onClick={() =>
                form.setValue('type', type.value as FeedbackType, { shouldValidate: true })
              }
            >
              {type.label}
            </button>
          ))}
        </div>
        <input type="hidden" {...form.register('type')} />
        {form.formState.errors.type?.message ? (
          <p className="mt-1 text-xs font-medium text-rose-600" role="alert">
            {form.formState.errors.type.message}
          </p>
        ) : null}
      </fieldset>
      <Field
        label="Message"
        htmlFor="feedback-message"
        error={form.formState.errors.message?.message}
      >
        <Textarea
          id="feedback-message"
          placeholder="Tell us what's on your mind…"
          rows={compact ? 4 : 6}
          {...form.register('message')}
        />
      </Field>
      <Button type="submit" loading={form.formState.isSubmitting}>
        Submit
      </Button>
    </form>
  );
}
