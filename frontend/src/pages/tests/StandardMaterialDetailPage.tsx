import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Breadcrumbs, PageTitle } from '@/components/layout/page';
import { MaterialTestsView } from '@/components/tests/material-tests-view';
import { QueryState } from '@/components/ui/query-state';
import { Spinner } from '@/components/ui/spinner';
import { useAcceptanceCriteria, useMaterialTests, useStandardMaterials } from '@/hooks/queries';
import { useAuth } from '@/hooks/use-auth';
import { usePageTitle } from '@/hooks/use-page-title';
import { usePermissions } from '@/hooks/use-permissions';
import { isUnauthorized } from '@/lib/errors';
import { getPlanRequiredDetail } from '@/lib/plan-access';
import { ACCEPTANCE_WRITE_PERMS, TEST_WRITE_PERMS } from '@/lib/permissions';

export function StandardMaterialDetailPage() {
  const { materialId = '' } = useParams();
  const { status } = useAuth();
  const signedIn = status === 'authenticated';
  const { canAny } = usePermissions();
  const admin = canAny([...TEST_WRITE_PERMS, ...ACCEPTANCE_WRITE_PERMS]);
  const listsReady = status !== 'loading';
  const materials = useStandardMaterials(listsReady, signedIn);
  const material = materials.data?.find((item) => item.id === materialId);
  const tests = useMaterialTests(listsReady, materialId);
  const criteria = useAcceptanceCriteria(signedIn || admin, admin);
  const materialHref = `/standard-materials/${materialId}`;
  usePageTitle(material?.name ?? 'Construction material');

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
                {!signedIn && tests.isError && isUnauthorized(tests.error) && !getPlanRequiredDetail(tests.error) ? (
                  <div className="rounded-2xl border border-line bg-white px-5 py-8 text-center">
                    <h2 className="text-lg font-bold text-navy">Log in to see these tests</h2>
                    <p className="mt-2 text-sm text-muted">
                      Sign in to open the tests for this material.
                    </p>
                    <Link
                      to={`/login?next=${encodeURIComponent(materialHref)}`}
                      className="mt-4 inline-block text-sm font-semibold text-brand hover:underline"
                    >
                      Log in to continue
                    </Link>
                  </div>
                ) : (
                <QueryState
                  isLoading={tests.isLoading}
                  isError={tests.isError}
                  error={tests.error}
                  onRetry={() => void tests.refetch()}
                >
                  <MaterialTestsView
                    material={material.name}
                    tests={tests.data?.tests ?? []}
                    criteria={criteria.data ?? []}
                    admin={admin}
                  />
                </QueryState>
                )}
              </div>
            </>
          ) : (
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-navy">Material not found</h1>
              <p className="mt-2 text-sm text-muted">
                This construction material is not in the list, or it is no longer available.
              </p>
              <Link
                to="/standard-materials"
                className="mt-4 inline-block text-sm font-semibold text-brand hover:underline"
              >
                Back to construction materials
              </Link>
            </div>
          )}
        </QueryState>
      </div>
    </div>
  );
}
