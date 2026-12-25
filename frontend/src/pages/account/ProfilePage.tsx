import { ProfileSection } from '@/components/account/profile-section';
import { BookmarksPanel } from '@/components/workspace/bookmarks-panel';
import { usePageTitle } from '@/hooks/use-page-title';

export function ProfilePage() {
  usePageTitle('Account settings');
  return (
    <div className="bg-surface">
      <div className="mx-auto w-full max-w-5xl space-y-8 px-4 py-8 sm:px-6 sm:py-12">
        <ProfileSection />
        <section className="border-t border-line pt-8">
          <BookmarksPanel
            title="Bookmarked sections"
            emptyHint="Bookmark chapter items, SORs, circulars, or tests you use often. They stay in this browser for quick return."
          />
        </section>
      </div>
    </div>
  );
}
