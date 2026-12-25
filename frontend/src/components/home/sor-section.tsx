import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { HomeContainer, SectionHeader } from '@/components/home/section';
import { ProjectCategoryCards } from '@/components/sor/project-category-cards';
import { QueryState } from '@/components/ui/query-state';
import { useProjectCategories } from '@/hooks/queries';

export function SorSection() {
  const query = useProjectCategories();

  return (
    <section className="border-y border-line bg-white py-16 sm:py-20">
      <HomeContainer>
        <SectionHeader
          eyebrow="Schedule of Rates"
          title="SOR categories"
          description="The schedules a Madhya Pradesh highway desk actually opens."
          action={
            <Link
              to="/sors"
              className="group inline-flex items-center gap-1 text-sm font-semibold text-brand"
            >
              View all SORs
              <ArrowRight size={15} className="transition group-hover:translate-x-0.5" />
            </Link>
          }
        />
        <QueryState
          isLoading={query.isLoading}
          isError={query.isError}
          error={query.error}
          onRetry={() => void query.refetch()}
        >
          <ProjectCategoryCards categories={query.data ?? []} />
        </QueryState>
      </HomeContainer>
    </section>
  );
}
