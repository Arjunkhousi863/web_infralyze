import { FeatureSection } from '@/components/home/feature-section';
import { HeroSection } from '@/components/home/hero-section';
import { QuizFeedbackSection } from '@/components/home/quiz-feedback-section';
import { ReferenceBand } from '@/components/home/reference-band';
import { SorSection } from '@/components/home/sor-section';
import { QueryState } from '@/components/ui/query-state';
import { useHome, useImportantLinks } from '@/hooks/queries';
import { usePageTitle } from '@/hooks/use-page-title';

export function HomePage() {
  const home = useHome();
  const importantLinks = useImportantLinks();
  usePageTitle('Home');

  return (
    <QueryState
      isLoading={home.isLoading}
      isError={home.isError}
      error={home.error}
      onRetry={() => void home.refetch()}
    >
      {home.data ? (
        <>
          <HeroSection stats={home.data.stats} notice={home.data.sample_notice} />
          <FeatureSection />
          <SorSection />
          <QuizFeedbackSection />
          <ReferenceBand notices={home.data.notices} links={importantLinks.data ?? []} />
        </>
      ) : null}
    </QueryState>
  );
}
