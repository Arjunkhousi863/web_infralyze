import { Download } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { LoginRequiredDialog } from '@/components/auth/login-required-dialog';
import { Spinner } from '@/components/ui/spinner';
import { useCircularRecord } from '@/hooks/queries';
import { useAuth } from '@/hooks/use-auth';
import { useLoginRequired } from '@/hooks/use-login-required';
import { usePageTitle } from '@/hooks/use-page-title';
import { useToast } from '@/hooks/use-toast';
import { getErrorMessage } from '@/lib/errors';
import { usePermissions } from '@/hooks/use-permissions';
import { CIRCULAR_WRITE_PERMS } from '@/lib/permissions';
import { circularsService, downloadCircular } from '@/services/circulars.service';

export function CircularViewPage() {
  const { circularId = '' } = useParams();
  const { status } = useAuth();
  const signedIn = status === 'authenticated';
  const { canAny } = usePermissions();
  const admin = canAny(CIRCULAR_WRITE_PERMS);
  const { loginOpen, loginNext, closeLogin, openLogin, requireLogin } = useLoginRequired();
  const query = useCircularRecord(circularId, admin, signedIn);
  const item = query.data;
  const toast = useToast();
  const [src, setSrc] = useState('');
  const [fileError, setFileError] = useState('');
  const viewHref = `/circulars/view/${circularId}`;
  usePageTitle(item?.title ?? 'Circular');

  useEffect(() => {
    if (status === 'anonymous') openLogin(viewHref);
  }, [status, viewHref, openLogin]);

  useEffect(() => {
    if (!item) return;
    let objectUrl = '';
    let cancelled = false;
    setFileError('');
    void circularsService
      .fileBlob(item)
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setSrc(objectUrl);
      })
      .catch((error: unknown) => {
        if (!cancelled) setFileError(getErrorMessage(error));
      });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [item]);

  async function download() {
    if (!item) return;
    if (!requireLogin(viewHref)) return;
    try {
      await downloadCircular(item);
    } catch (error) {
      toast(getErrorMessage(error), 'error');
    }
  }

  if (status === 'loading') {
    return (
      <div className="grid min-h-[50vh] place-items-center text-sm font-semibold text-muted">
        <span className="inline-flex items-center gap-2">
          <Spinner />
          Loading circular
        </span>
      </div>
    );
  }

  if (!signedIn) {
    return (
      <div className="site-container py-10">
        <h1 className="text-2xl font-bold tracking-tight text-navy">Log in to continue</h1>
        <p className="mt-2 text-sm text-muted">
          This circular is available after you sign in. Log in or create an account to view and
          download it.
        </p>
        <button
          type="button"
          className="mt-4 text-sm font-semibold text-brand hover:underline"
          onClick={() => openLogin(viewHref)}
        >
          Log in to view this circular
        </button>
        <Link to="/circulars" className="mt-4 ml-4 inline-block text-sm font-semibold text-brand">
          Back to circulars
        </Link>
        <LoginRequiredDialog open={loginOpen} next={loginNext || viewHref} onClose={closeLogin} />
      </div>
    );
  }

  if (query.isLoading) {
    return (
      <div className="grid min-h-[50vh] place-items-center text-sm font-semibold text-muted">
        <span className="inline-flex items-center gap-2">
          <Spinner />
          Loading circular
        </span>
      </div>
    );
  }

  if (query.isError || !item) {
    return (
      <div className="site-container py-10">
        <h1 className="text-2xl font-bold tracking-tight text-navy">This circular could not load</h1>
        <p className="mt-2 text-sm text-muted">{getErrorMessage(query.error)}</p>
        <Link to="/circulars" className="mt-4 inline-block text-sm font-semibold text-brand">
          Back to circulars
        </Link>
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100dvh-4.5rem)] flex-col bg-[#1f2430]">
      <div className="flex items-center justify-between gap-3 px-4 py-2 text-white">
        <p className="min-w-0 truncate text-sm font-semibold">{item.title}</p>
        <button
          type="button"
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md bg-brand px-3 text-xs font-semibold text-white hover:bg-brand-dark"
          onClick={() => void download()}
        >
          <Download size={14} />
          Download
        </button>
      </div>
      {fileError ? (
        <p className="px-4 py-8 text-center text-sm text-white">{fileError}</p>
      ) : src ? (
        <iframe
          title={item.title}
          src={src}
          className="h-[calc(100dvh-7.5rem)] w-full bg-[#1f2430]"
        />
      ) : (
        <div className="grid flex-1 place-items-center text-white">
          <Spinner />
        </div>
      )}
    </div>
  );
}
