import { useState } from 'react';
import googleIcon from '@/assets/google.png';
import { LastUsedBadge } from '@/components/auth/auth-card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { getErrorMessage } from '@/lib/errors';
import { authService } from '@/services/auth.service';

export function GoogleButton({ lastUsed = false }: { lastUsed?: boolean }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setBusy(true);
    setError(null);
    try {
      const url = await authService.googleUrl(`${window.location.origin}/auth/google/callback`);
      window.location.assign(url);
    } catch (caught) {
      setError(getErrorMessage(caught));
      toast(getErrorMessage(caught), 'error');
      setBusy(false);
    }
  }

  return (
    <div>
      <Button
        type="button"
        variant="secondary"
        className="w-full"
        loading={busy}
        onClick={() => void start()}
      >
        {busy ? null : (
          <img src={googleIcon} alt="" aria-hidden="true" className="h-5 w-5 object-contain" />
        )}
        Continue with Google
        {lastUsed ? <LastUsedBadge /> : null}
      </Button>
      {error ? <p className="mt-2 text-xs font-medium text-rose-600">{error}</p> : null}
    </div>
  );
}
