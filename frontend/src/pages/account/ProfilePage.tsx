import { ProfileSection } from '@/components/account/profile-section';
import { Container } from '@/components/layout/page';
import { BookmarksPanel } from '@/components/workspace/bookmarks-panel';
import { usePageTitle } from '@/hooks/use-page-title';

export function ProfilePage() {
  usePageTitle('Account settings');
  return (
    <div className="bg-surface">
      <Container className="py-8 sm:py-10">
        <ProfileSection
          aside={
            <BookmarksPanel
              compact
              title="Bookmarked sections"
              emptyHint="Bookmark chapter items, SORs, circulars, or tests you use often. They stay in this browser for quick return."
            />
          }
        />
      </Container>
    </div>
  );
}
