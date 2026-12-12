import { Link } from 'react-router-dom';
import { Container } from '@/components/layout/page';
import { ProjectCategoryCards } from '@/components/sor/project-category-cards';
import { QueryState } from '@/components/ui/query-state';
import { useProjectCategories } from '@/hooks/queries';

export function SorSection() {
  const query = useProjectCategories();

  return (
    <section className="pb-16">
      <Container wide>
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-navy">SOR categories</h2>
            <p className="mt-1 text-sm text-muted">
              The schedules a Madhya Pradesh highway desk actually opens.
            </p>
          </div>
          <Link to="/sors" className="text-sm font-bold text-brand">
            View all
          </Link>
        </div>
        <QueryState
          isLoading={query.isLoading}
          isError={query.isError}
          error={query.error}
          onRetry={() => void query.refetch()}
        >
          <ProjectCategoryCards categories={query.data ?? []} />
        </QueryState>
      </Container>
    </section>
  );
}
