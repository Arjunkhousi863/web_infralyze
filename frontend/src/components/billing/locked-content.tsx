import { Lock, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import { formatInrAmount } from '@/lib/billing';
import { lockBodyScroll } from '@/lib/lock-body-scroll';
import { plansQuery, sectionLabel } from '@/lib/plan-access';
import type { PlanRequiredPlan } from '@/types/billing';

export type LockedPrompt = {
  title: string;
  section: string;
  plans: PlanRequiredPlan[];
};

export function useLockedPrompt() {
  const [prompt, setPrompt] = useState<LockedPrompt | null>(null);
  return {
    prompt,
    showLocked: setPrompt,
    closeLocked: () => setPrompt(null),
  };
}

export function LockedMark() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-800">
      <Lock size={12} />
      Locked
    </span>
  );
}

export function LockedBuyButton({
  title,
  section,
  plans,
  onOpen,
}: {
  title: string;
  section: string;
  plans: PlanRequiredPlan[];
  onOpen: (prompt: LockedPrompt) => void;
}) {
  return (
    <Button
      type="button"
      size="sm"
      onClick={(event) => {
        event.stopPropagation();
        onOpen({ title, section, plans });
      }}
    >
      Buy
    </Button>
  );
}

export function LockedContentDialog({
  prompt,
  onClose,
}: {
  prompt: LockedPrompt | null;
  onClose: () => void;
}) {
  const { status } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const next = `${location.pathname}${location.search}`;
  const signedIn = status === 'authenticated';

  useEffect(() => {
    if (!prompt) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    const unlock = lockBodyScroll();
    return () => {
      document.removeEventListener('keydown', onKey);
      unlock();
    };
  }, [prompt, onClose]);

  if (!prompt) return null;

  const plansHref = plansQuery(prompt.plans, next);

  function openCheckout(plan?: PlanRequiredPlan) {
    const href = plan ? plansQuery([plan], next) : plansHref;
    onClose();
    if (!signedIn) {
      navigate(`/login?next=${encodeURIComponent(href)}`);
      return;
    }
    navigate(href);
  }

  return (
    <div
      className="fixed inset-0 z-[70] grid place-items-center bg-slate-900/50 px-4 py-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="locked-content-title"
        className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-amber-700">
              <Lock size={13} />
              {sectionLabel(prompt.section)}
            </p>
            <h2 id="locked-content-title" className="mt-1 text-lg font-extrabold text-navy">
              {prompt.title}
            </h2>
          </div>
          <button
            type="button"
            className="rounded-md p-1 text-muted hover:bg-slate-100"
            aria-label="Close"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>
        <p className="mt-3 text-sm leading-6 text-muted">
          Buy a plan to access this content.
        </p>
        {!signedIn ? (
          <p className="mt-2 text-sm font-semibold text-navy">Log in first, then buy a plan.</p>
        ) : null}
        {prompt.plans.length ? (
          <ul className="mt-4 space-y-2">
            {prompt.plans.map((plan) => (
              <li key={plan.id}>
                <button
                  type="button"
                  className="flex w-full items-center justify-between rounded-xl border border-line px-4 py-3 text-left text-sm hover:border-brand"
                  onClick={() => openCheckout(plan)}
                >
                  <span className="font-semibold text-navy">{plan.name}</span>
                  <span className="font-semibold text-ink">{formatInrAmount(plan.price_inr)}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-muted">No matching plan is listed for this content yet.</p>
        )}
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button type="button" onClick={() => openCheckout()}>
            {signedIn ? 'View plans' : 'Log in to continue'}
          </Button>
        </div>
      </div>
    </div>
  );
}
