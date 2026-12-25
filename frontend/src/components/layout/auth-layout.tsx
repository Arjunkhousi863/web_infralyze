import { Outlet } from 'react-router-dom';
import { PageViewTracker } from '@/components/analytics/page-view-tracker';

export function AuthLayout() {
  return (
    <div className="min-h-dvh bg-white">
      <PageViewTracker />
      <main id="content" className="[&_input:not(:focus)]:border-slate-300 [&_input:not(:focus):hover]:border-slate-400">
        <Outlet />
      </main>
    </div>
  );
}
