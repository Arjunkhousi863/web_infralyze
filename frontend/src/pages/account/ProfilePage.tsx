import { ProfileSection } from '@/components/account/profile-section';
import { BookmarksPanel } from '@/components/workspace/bookmarks-panel';
import { usePageTitle } from '@/hooks/use-page-title';

export function ProfilePage() {
  usePageTitle('Profile');
  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <ProfileSection />
      <BookmarksPanel
        title="Bookmarked sections"
        emptyHint="Bookmark chapter items, SORs, circulars, or tests you use often. They stay in this browser for quick return."
      />
    </div>
  );
}
