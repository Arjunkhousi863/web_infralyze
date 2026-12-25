import { ArrowLeft } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { LoginRequiredDialog } from '@/components/auth/login-required-dialog';
import { Breadcrumbs, PageTitle } from '@/components/layout/page';
import { MaterialTestsView } from '@/components/tests/material-tests-view';
import { QueryState } from '@/components/ui/query-state';
import { Spinner } from '@/components/ui/spinner';
import { useAcceptanceCriteria, useMaterialQcTests, useStandardMaterials } from '@/hooks/queries';
import { useAuth } from '@/hooks/use-auth';
import { useLoginRequired } from '@/hooks/use-login-required';
import { usePageTitle } from '@/hooks/use-page-title';
import { usePermissions } from '@/hooks/use-permissions';
import { ACCEPTANCE_WRITE_PERMS, TEST_WRITE_PERMS } from '@/lib/permissions';

export function StandardMaterialDetailPage() {
  const { materialId = '' } = useParams();
  const { status } = useAuth();
  const signedIn = status === 'authenticated';
  const { canAny } = usePermissions();
  const admin = canAny([...TEST_WRITE_PERMS, ...ACCEPTANCE_WRITE_PERMS]);
  const { loginOpen, loginNext, closeLogin, openLogin } = useLoginRequired();
  const materials = useStandardMaterials(status !== 'loading', signedIn);
  const material = materials.data?.find((item) => item.id === materialId);
  const tests = useMaterialQcTests(signedIn && Boolean(material?.name), admin, material?.name ?? '');
  const criteria = useAcceptanceCriteria(signedIn, admin);
  const materialHref = `/standard-materials/${materialId}`;
  usePageTitle(material?.name ?? 'Construction material');

  useEffect(() => {
    if (status === 'anonymous') openLogin(materialHref);
  }, [status, materialHref, openLogin]);

  if (status === 'loading') {
    return (
      <div className="grid min-h-[50vh] place-items-center text-sm font-semibold text-muted">
        <span className="inline-flex items-center gap-2">
          <Spinner />
          Loading material
        </span>
      </div>
    );
  }

  if (!signedIn) {
    return (
      <div className="site-container py-10">
        <h1 className="text-2xl font-bold tracking-tight text-navy">Log in to continue</h1>
        <p className="mt-2 text-sm text-muted">
          Material tests are available after you sign in. Log in or create an account to view them.
        </p>
        <button
          type="button"
          className="mt-4 text-sm font-semibold text-brand hover:underline"
          onClick={() => openLogin(materialHref)}
        >
          Log in to view this material
        </button>
        <Link
          to="/standard-materials"
          className="mt-4 ml-4 inline-block text-sm font-semibold text-brand"
        >
          Back to construction materials
        </Link>
        <LoginRequiredDialog open={loginOpen} next={loginNext || materialHref} onClose={closeLogin} />
      </div>
    );
  }

  return (
    <div className="site-container py-8 sm:py-10">
      <Link
        to="/standard-materials"
        className="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"
      >
        <ArrowLeft size={15} />
        Back to construction materials
      </Link>
      <div className="mt-4">
        <QueryState
          isLoading={materials.isLoading}
          isError={materials.isError}
          error={materials.error}
          onRetry={() => void materials.refetch()}
        >
          {material ? (
            <>
              <Breadcrumbs
                items={[
                  { label: 'Construction Materials', to: '/standard-materials' },
                  { label: material.name },
                ]}
              />
              <PageTitle
                title={material.name}
                subtitle="Quality-control tests for this material."
              />
              <div className="mt-6">
                <QueryState
                  isLoading={tests.isLoading}
                  isError={tests.isError}
                  error={tests.error}
                  onRetry={() => void tests.refetch()}
                >
                  <MaterialTestsView
                    material={material.name}
                    tests={tests.data ?? []}
                    criteria={criteria.data ?? []}
                    admin={admin}
                  />
                </QueryState>
              </div>
            </>
          ) : (
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-navy">Material not found</h1>
              <p className="mt-2 text-sm text-muted">
                This construction material is not in the current list.
              </p>
            </div>
          )}
        </QueryState>
      </div>
    </div>
  );
}
