import { ProfileSection } from '@/components/account/profile-section';
import { usePageTitle } from '@/hooks/use-page-title';

export function ProfileAdminPage() {
  usePageTitle('Account settings');
  return (
    <div className="mx-auto w-full max-w-5xl">
      <ProfileSection showRole />
    </div>
  );
}
