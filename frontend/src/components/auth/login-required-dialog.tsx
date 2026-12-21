import { Lock, X } from 'lucide-react';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { lockBodyScroll } from '@/lib/lock-body-scroll';

export function LoginRequiredDialog({
  open,
  next,
  onClose,
}: {
  open: boolean;
  next?: string;
  onClose: () => void;
}) {
  const loginHref = next ? `/login?next=${encodeURIComponent(next)}` : '/login';
  const registerHref = next ? `/register?next=${encodeURIComponent(next)}` : '/register';

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    const unlock = lockBodyScroll();
    return () => {
      document.removeEventListener('keydown', onKey);
      unlock();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] grid place-items-center bg-slate-900/50 px-4 py-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="login-required-title"
        aria-describedby="login-required-body"
        className="w-full max-w-[26rem] overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 px-5 pt-5 sm:px-6 sm:pt-6">
          <div className="flex min-w-0 items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-blue-50 text-brand">
              <Lock size={18} aria-hidden="true" />
            </span>
            <div className="min-w-0 pt-0.5">
              <h2 id="login-required-title" className="text-lg font-extrabold tracking-tight text-navy">
                Log in to continue
              </h2>
              <p id="login-required-body" className="mt-1.5 text-sm leading-6 text-muted">
                This content is available after you sign in. Log in or create an account to view and
                download it.
              </p>
            </div>
          </div>
          <button
            type="button"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-ink"
            aria-label="Close"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>
        <div className="mt-5 flex flex-col-reverse gap-2 border-t border-line bg-slate-50 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
          <Link to={registerHref} className="sm:w-auto">
            <Button variant="secondary" className="w-full sm:w-auto">
              Create an account
            </Button>
          </Link>
          <Link to={loginHref} className="sm:w-auto">
            <Button className="w-full sm:w-auto">Log in</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
