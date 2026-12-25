import { FeatureSection } from '@/components/home/feature-section';
import { HeroSection } from '@/components/home/hero-section';
import { QuizFeedbackSection } from '@/components/home/quiz-feedback-section';
import { ReferenceBand } from '@/components/home/reference-band';
import { HomeContainer } from '@/components/home/section';
import { SorSection } from '@/components/home/sor-section';
import { QueryState } from '@/components/ui/query-state';
import { BookmarksPanel } from '@/components/workspace/bookmarks-panel';
import { useHome, useImportantLinks } from '@/hooks/queries';
import { useAuth } from '@/hooks/use-auth';
import { usePageTitle } from '@/hooks/use-page-title';

export function HomePage() {
  const home = useHome();
  const importantLinks = useImportantLinks();
  const { user, status } = useAuth();
  usePageTitle('Home');
  const signedIn = status === 'authenticated' && Boolean(user);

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
          {signedIn ? (
            <HomeContainer className="pt-12 sm:pt-16">
              <BookmarksPanel
                title="Your bookmarked sections"
                emptyHint="Bookmark SORs, circulars, tests, or other pages you use most. They stay in this browser for quick access."
              />
            </HomeContainer>
          ) : null}
          <FeatureSection />
          <SorSection />
          <QuizFeedbackSection />
          <ReferenceBand notices={home.data.notices} links={importantLinks.data ?? []} />
        </>
      ) : null}
    </QueryState>
  );
}
