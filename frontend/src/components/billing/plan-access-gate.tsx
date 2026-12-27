import { Lock } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import { formatInrAmount } from '@/lib/billing';
import { plansQuery, sectionLabel } from '@/lib/plan-access';
import type { PlanRequiredDetail } from '@/types/billing';

export function PlanAccessGate({
  detail,
  onRetry,
}: {
  detail: PlanRequiredDetail;
  onRetry?: () => void;
}) {
  const { status } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const next = `${location.pathname}${location.search}`;
  const signedIn = status === 'authenticated';
  const needsLogin = detail.login_required && !signedIn;
  const plansHref = plansQuery(detail.plans, next);

  return (
    <div className="mx-auto max-w-lg px-4 py-16 text-center">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-amber-50 text-amber-700 ring-1 ring-amber-100">
        <Lock size={20} />
      </span>
      <h2 className="mt-4 text-lg font-bold text-navy">
        {sectionLabel(detail.section) || 'This content'} needs a plan
      </h2>
      <p className="mt-2 text-sm leading-6 text-muted">{detail.message}</p>
      {detail.plans.length ? (
        <ul className="mt-5 space-y-2 text-left">
          {detail.plans.map((plan) => (
            <li
              key={plan.id}
              className="flex items-center justify-between rounded-xl border border-line bg-white px-4 py-3 text-sm"
            >
              <span className="font-semibold text-navy">{plan.name}</span>
              <span className="font-semibold text-ink">{formatInrAmount(plan.price_inr)}</span>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        {needsLogin ? (
          <Button onClick={() => navigate(`/login?next=${encodeURIComponent(plansHref)}`)}>
            Log in to continue
          </Button>
        ) : (
          <Button onClick={() => navigate(plansHref)}>View plans</Button>
        )}
        {onRetry ? (
          <Button variant="secondary" onClick={onRetry}>
            Try again
          </Button>
        ) : null}
        <Link to="/" className="px-3 text-sm font-semibold text-brand hover:underline">
          Back to home
        </Link>
      </div>
    </div>
  );
}

export function SectionLockNote({ section }: { section: string }) {
  return (
    <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
      <p className="font-semibold">{sectionLabel(section)} is locked for your current access.</p>
      <p className="mt-1 text-amber-900/80">
        Open rows from your current access still appear. A locked row asks you to log in or buy the
        matching plan.
      </p>
    </div>
  );
}
