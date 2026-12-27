import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Breadcrumbs } from '@/components/layout/page';
import { LabDetailView } from '@/components/labs/lab-detail-view';
import { QueryState } from '@/components/ui/query-state';
import { useLab } from '@/hooks/queries';
import { useAuth } from '@/hooks/use-auth';
import { usePageTitle } from '@/hooks/use-page-title';

export function LabDetailPage() {
  const { labId = '' } = useParams();
  const { status } = useAuth();
  const query = useLab(labId, status !== 'loading');
  usePageTitle(query.data?.name ?? 'Lab');
  const lab = query.data;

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
          isLoading={status === 'loading' || query.isLoading || query.isPending}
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
