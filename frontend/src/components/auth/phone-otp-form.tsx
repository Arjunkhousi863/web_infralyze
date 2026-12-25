import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Field, FormBanner, Input } from '@/components/ui/field';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { getErrorMessage } from '@/lib/errors';
import { normalizePhone } from '@/lib/format';
import type { UserProfile } from '@/types/auth';

export function PhoneOtpForm({
  mode,
  onSuccess,
}: {
  mode: 'login' | 'register';
  onSuccess: (user: UserProfile) => void;
}) {
  const { sendPhoneOtp, verifyPhoneOtp } = useAuth();
  const toast = useToast();
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phone, setPhone] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function send(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setBanner(null);
    try {
      const normalized = normalizePhone(phone);
      setPhone(normalized);
      const response = await sendPhoneOtp({
        phone: normalized,
        mode,
        first_name: firstName,
        last_name: lastName,
      });
      setInfo(response.message || 'OTP sent on WhatsApp.');
      setStep('otp');
    } catch (error) {
      setBanner(getErrorMessage(error));
      toast(getErrorMessage(error), 'error');
    } finally {
      setBusy(false);
    }
  }

  async function verify(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setBanner(null);
    try {
      const session = await verifyPhoneOtp(phone, token.trim());
      if (session.email_confirmation_required || !session.access_token) {
        setInfo('Check WhatsApp to finish. Then sign in.');
        return;
      }
      onSuccess(session.user);
    } catch (error) {
      setBanner(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  if (step === 'otp') {
    return (
      <form className="space-y-4" onSubmit={verify}>
        <FormBanner message={banner} />
        <FormBanner message={info} tone="info" />
        <Field label="WhatsApp code" htmlFor="otp" hint={`Sent to ${phone}`}>
          <Input
            id="otp"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={token}
            onChange={(event) => setToken(event.target.value)}
          />
        </Field>
        <Button type="submit" loading={busy} className="w-full">
          Verify and continue
        </Button>
        <button
          type="button"
          className="text-sm font-semibold text-brand"
          onClick={() => setStep('phone')}
        >
          Use a different number
        </button>
      </form>
    );
  }

  return (
    <form className="space-y-4" onSubmit={send}>
      <FormBanner message={banner} />
      {mode === 'register' ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="First name" htmlFor="otp-first">
            <Input
              id="otp-first"
              value={firstName}
              onChange={(event) => setFirstName(event.target.value)}
              required
            />
          </Field>
          <Field label="Last name" htmlFor="otp-last">
            <Input
              id="otp-last"
              value={lastName}
              onChange={(event) => setLastName(event.target.value)}
              required
            />
          </Field>
        </div>
      ) : null}
      <Field
        label="Mobile"
        htmlFor="otp-phone"
        hint="10-digit Indian mobile, or include the country code."
      >
        <Input
          id="otp-phone"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          placeholder="9876543210"
          required
        />
      </Field>
      <Button type="submit" loading={busy} className="w-full">
        Send WhatsApp OTP
      </Button>
    </form>
  );
}
