import { ProfileSection } from '@/components/account/profile-section';
import { usePageTitle } from '@/hooks/use-page-title';

export function ProfileAdminPage() {
  usePageTitle('Profile');
  return (
    <div className="mx-auto w-full max-w-3xl">
      <ProfileSection showRole />
    </div>
  );
}
