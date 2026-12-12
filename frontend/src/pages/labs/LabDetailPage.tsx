import { Link, useParams } from 'react-router-dom';
import { LabCard } from '@/components/labs/lab-card';
import { QueryState } from '@/components/ui/query-state';
import { useLab } from '@/hooks/queries';
import { usePageTitle } from '@/hooks/use-page-title';

export function LabDetailPage() {
  const { labId = '' } = useParams();
  const query = useLab(labId);
  usePageTitle(query.data?.name ?? 'Lab');
  const lab = query.data;

  return (
    <div className="mx-auto w-full max-w-none px-4 py-6 sm:px-5">
      <Link to="/labs" className="text-sm font-semibold text-brand hover:underline">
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
              <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted">
                <Link to="/labs" className="font-medium hover:text-brand">
                  Labs
                </Link>
                <span aria-hidden="true"> / </span>
                <span className="font-semibold text-ink">{lab.name}</span>
              </nav>
              <div className="max-w-md">
                <LabCard lab={lab} linkTitle={false} compact />
              </div>
            </>
          ) : null}
        </QueryState>
      </div>
    </div>
  );
}
