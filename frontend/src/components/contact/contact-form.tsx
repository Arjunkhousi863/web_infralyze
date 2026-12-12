import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Field, FormBanner, Input, Textarea } from '@/components/ui/field';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/lib/errors';
import { contactMessagesService } from '@/services/contact-messages.service';

const schema = z.object({
  name: z.string().trim().min(1, 'Enter your name').max(200, 'Use a shorter name'),
  email: z.email('Enter a valid email'),
  subject: z.string().trim().min(1, 'Enter a subject').max(300, 'Use a shorter subject'),
  message: z
    .string()
    .trim()
    .min(1, 'Write a message')
    .max(10000, 'Keep the message under 10,000 characters'),
});

type ContactValues = z.infer<typeof schema>;

export function ContactForm() {
  const toast = useToast();
  const { user } = useAuth();
  const [banner, setBanner] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [fileKey, setFileKey] = useState(0);
  const form = useForm<ContactValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', subject: '', message: '' },
  });

  useEffect(() => {
    if (!user) return;
    const current = form.getValues();
    const accountName = [user.first_name, user.last_name].filter(Boolean).join(' ').trim();
    form.reset({
      name: current.name || accountName,
      email: current.email || user.email || '',
      subject: current.subject,
      message: current.message,
    });
  }, [user, form]);

  async function onSubmit(values: ContactValues) {
    setBanner(null);
    try {
      await contactMessagesService.create(values, screenshot);
      setSent(true);
      setScreenshot(null);
      setFileKey((key) => key + 1);
      form.reset({ name: values.name, email: values.email, subject: '', message: '' });
      toast('Message sent');
    } catch (error) {
      setBanner(getErrorMessage(error));
    }
  }

  return (
    <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <div>
        <h2 className="text-xl font-extrabold text-navy">Contact Us</h2>
        <p className="mt-1 text-sm leading-6 text-muted">
          {user
            ? 'This is sent with your account, so the desk can see who wrote it.'
            : 'Questions, requests, or issues — it lands on the admin desk.'}
        </p>
      </div>
      <FormBanner message={banner} />
      {sent ? (
        <FormBanner
          tone="info"
          message="Received. An admin can read it from the contact messages list."
        />
      ) : null}
      <Field label="Name" htmlFor="contact-name" error={form.formState.errors.name?.message}>
        <Input id="contact-name" placeholder="Your name" {...form.register('name')} />
      </Field>
      <Field label="Email" htmlFor="contact-email" error={form.formState.errors.email?.message}>
        <Input
          id="contact-email"
          type="email"
          placeholder="you@company.com"
          {...form.register('email')}
        />
      </Field>
      <Field
        label="Subject"
        htmlFor="contact-subject"
        error={form.formState.errors.subject?.message}
      >
        <Input
          id="contact-subject"
          placeholder="What is this about?"
          {...form.register('subject')}
        />
      </Field>
      <Field
        label="Message"
        htmlFor="contact-message"
        error={form.formState.errors.message?.message}
      >
        <Textarea
          id="contact-message"
          placeholder="Tell us what's on your mind…"
          rows={6}
          {...form.register('message')}
        />
      </Field>
      <Field
        label="Screenshot (optional)"
        htmlFor="contact-screenshot"
        hint={screenshot ? screenshot.name : 'PNG, JPG, or similar image'}
      >
        <input
          key={fileKey}
          id="contact-screenshot"
          type="file"
          accept="image/*"
          className={cn(
            'w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none transition file:mr-3 file:rounded-full file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-ink hover:file:bg-slate-200 focus:border-brand focus:ring-4 focus:ring-brand/15',
          )}
          onChange={(event) => setScreenshot(event.target.files?.[0] ?? null)}
        />
      </Field>
      <Button type="submit" loading={form.formState.isSubmitting}>
        Send message
      </Button>
    </form>
  );
}
