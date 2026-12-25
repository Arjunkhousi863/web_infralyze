import { ArrowLeft } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { LoginRequiredDialog } from '@/components/auth/login-required-dialog';
import { Breadcrumbs } from '@/components/layout/page';
import { LabDetailView } from '@/components/labs/lab-detail-view';
import { QueryState } from '@/components/ui/query-state';
import { Spinner } from '@/components/ui/spinner';
import { useLab } from '@/hooks/queries';
import { useAuth } from '@/hooks/use-auth';
import { useLoginRequired } from '@/hooks/use-login-required';
import { usePageTitle } from '@/hooks/use-page-title';

export function LabDetailPage() {
  const { labId = '' } = useParams();
  const { status } = useAuth();
  const signedIn = status === 'authenticated';
  const { loginOpen, loginNext, closeLogin, openLogin } = useLoginRequired();
  const query = useLab(labId, signedIn);
  usePageTitle(query.data?.name ?? 'Lab');
  const lab = query.data;
  const labHref = `/labs/${labId}`;

  useEffect(() => {
    if (status === 'anonymous') openLogin(labHref);
  }, [status, labHref, openLogin]);

  if (status === 'loading') {
    return (
      <div className="grid min-h-[50vh] place-items-center text-sm font-semibold text-muted">
        <span className="inline-flex items-center gap-2">
          <Spinner />
          Loading lab
        </span>
      </div>
    );
  }

  if (!signedIn) {
    return (
      <div className="site-container py-10">
        <h1 className="text-2xl font-bold tracking-tight text-navy">Log in to continue</h1>
        <p className="mt-2 text-sm text-muted">
          Full lab details are available after you sign in. Log in or create an account to view them.
        </p>
        <button
          type="button"
          className="mt-4 text-sm font-semibold text-brand hover:underline"
          onClick={() => openLogin(labHref)}
        >
          Log in to view this lab
        </button>
        <Link to="/labs" className="mt-4 ml-4 inline-block text-sm font-semibold text-brand">
          Back to labs
        </Link>
        <LoginRequiredDialog open={loginOpen} next={loginNext || labHref} onClose={closeLogin} />
      </div>
    );
  }

  return (
    <div className="site-container py-8 sm:py-10">
      <Link
        to="/labs"
        className="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"
      >
        <ArrowLeft size={15} />
        Back to labs
      </Link>
      <div className="mt-4">
        <QueryState
          isLoading={query.isLoading}
          isError={query.isError}
          error={query.error}
          onRetry={() => void query.refetch()}
        >
          {lab ? (
            <>
              <Breadcrumbs items={[{ label: 'Labs', to: '/labs' }, { label: lab.name }]} />
              <LabDetailView lab={lab} />
            </>
          ) : null}
        </QueryState>
      </div>
    </div>
  );
}
