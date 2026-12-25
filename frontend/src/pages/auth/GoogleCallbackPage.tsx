import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthCard } from '@/components/auth/auth-card';
import { Spinner } from '@/components/ui/spinner';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { usePageTitle } from '@/hooks/use-page-title';
import { getErrorMessage } from '@/lib/errors';
import { destinationFor } from '@/lib/roles';
import { authService } from '@/services/auth.service';

export function GoogleCallbackPage() {
  usePageTitle('Signing in');
  const { completeSession } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const started = useRef(false);
  const [error, setErrorState] = useState<string | null>(null);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    function setError(message: string) {
      setErrorState(message);
      toast(message, 'error');
    }
    const params = new URLSearchParams(window.location.search);
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const providerError =
      hash.get('error_description') ||
      hash.get('error') ||
      params.get('error_description') ||
      params.get('error');
    if (providerError) {
      setError(providerError);
      return;
    }
    const accessToken = hash.get('access_token') || undefined;
    const refreshToken = hash.get('refresh_token') || undefined;
    if (!accessToken) {
      setError('The sign-in redirect did not include an access token.');
      return;
    }
    window.history.replaceState(null, '', window.location.pathname);
    void authService
      .googleCallback({ access_token: accessToken, refresh_token: refreshToken })
      .then((session) => {
        completeSession(session, 'google');
        if (!session.access_token) {
          setError('Google sign-in did not return a session.');
          return;
        }
        toast('Login successful!');
        navigate(destinationFor(session.user.role, null), { replace: true });
      })
      .catch((caught: unknown) => setError(getErrorMessage(caught)));
  }, [completeSession, navigate, toast]);

  return (
    <AuthCard title="Signing you in" subtitle="Finishing the Google redirect." footer={null}>
      {error ? (
        <p className="text-sm font-medium text-rose-600">{error}</p>
      ) : (
        <p className="flex items-center gap-2 text-sm font-semibold text-muted">
          <Spinner className="h-4 w-4" /> Contacting the auth service
        </p>
      )}
    </AuthCard>
  );
}
