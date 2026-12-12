import { ProfileSection } from '@/components/account/profile-section';
import { usePageTitle } from '@/hooks/use-page-title';

export function ProfilePage() {
  usePageTitle('Profile');
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <ProfileSection />
    </div>
  );
}
