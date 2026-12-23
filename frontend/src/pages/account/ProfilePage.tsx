import { Link } from 'react-router-dom';
import { ProfileSection } from '@/components/account/profile-section';
import { BookmarksPanel } from '@/components/workspace/bookmarks-panel';
import { usePageTitle } from '@/hooks/use-page-title';

export function ProfilePage() {
  usePageTitle('Profile');
  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <ProfileSection />
      <section className="rounded-2xl border border-line bg-white p-5">
        <h2 className="text-lg font-extrabold text-navy">My Plan</h2>
        <p className="mt-1 text-sm leading-6 text-muted">
          Review unlocked versions, payment history, and whether each purchased plan is still active.
        </p>
        <Link
          to="/billing"
          className="mt-4 inline-flex h-10 items-center justify-center rounded-full bg-navy px-4 text-sm font-semibold text-white hover:bg-navy/90"
        >
          Open billing
        </Link>
      </section>
      <BookmarksPanel
        title="Bookmarked sections"
        emptyHint="Bookmark chapter items, SORs, circulars, or tests you use often. They stay in this browser for quick return."
      />
    </div>
  );
}
