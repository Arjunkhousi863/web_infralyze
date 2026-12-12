import { Link } from 'react-router-dom';
import { Logo } from '@/components/brand/logo';
import { Button } from '@/components/ui/button';
import { usePageTitle } from '@/hooks/use-page-title';

export function NotFoundPage() {
  usePageTitle('Not found');
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-24 text-center">
      <Logo />
      <p className="mt-6 text-sm font-bold text-brand">404</p>
      <h1 className="mt-2 text-3xl font-extrabold text-navy">That page is not in the library</h1>
      <Link to="/" className="mt-6 inline-block">
        <Button>Back home</Button>
      </Link>
    </div>
  );
}
