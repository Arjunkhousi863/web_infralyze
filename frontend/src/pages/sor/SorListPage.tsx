import { SectionLockNote } from '@/components/billing/plan-access-gate';
import { Container, PageHeader } from '@/components/layout/page';
import { ProjectCategoryCards } from '@/components/sor/project-category-cards';
import { QueryState } from '@/components/ui/query-state';
import { useProjectCategories } from '@/hooks/queries';
import { usePlanAccess } from '@/hooks/use-plan-access';
import { usePageTitle } from '@/hooks/use-page-title';

export function SorListPage() {
  usePageTitle('SORs');
  const query = useProjectCategories();
  const planAccess = usePlanAccess();

  return (
    <>
      <PageHeader
        eyebrow="Schedules of rates"
        title="MPPWD SOR categories"
        subtitle="Road and bridge works is the live library. Building works stays on the shelf until it is loaded."
      />
      <Container className="py-10">
        {planAccess.isSectionLocked('sors') ? <SectionLockNote section="sors" /> : null}
        <QueryState
          isLoading={query.isLoading}
          isError={query.isError}
          error={query.error}
          onRetry={() => void query.refetch()}
        >
          <ProjectCategoryCards categories={query.data ?? []} />
        </QueryState>
      </Container>
    </>
  );
}
