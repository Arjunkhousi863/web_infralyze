import { useState } from 'react';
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
        <GoogleMark /> Continue with Google
        {lastUsed ? <LastUsedBadge /> : null}
      </Button>
      {error ? <p className="mt-2 text-xs font-medium text-rose-600">{error}</p> : null}
    </div>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 18 18" className="h-4 w-4" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M9 7.2v3.5h4.9c-.2 1.2-1.4 3.4-4.9 3.4A5.6 5.6 0 1 1 9 3.4c1.6 0 2.7.7 3.3 1.3l2.2-2.2C13.2 1.1 11.3 0 9 0 4 0 0 4 0 9s4 9 9 9c5.2 0 8.6-3.6 8.6-8.7 0-.6 0-1-.1-1.5H9z"
      />
    </svg>
  );
}
