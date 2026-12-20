import { X } from 'lucide-react';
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
  const loginHref = next
    ? `/login?next=${encodeURIComponent(next)}`
    : '/login';
  const registerHref = next
    ? `/register?next=${encodeURIComponent(next)}`
    : '/register';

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
      className="fixed inset-0 z-[60] grid place-items-center bg-slate-900/45 px-3 py-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="login-required-title"
        aria-describedby="login-required-body"
        className="w-full max-w-md rounded-xl bg-white p-5 shadow-2xl sm:p-6"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id="login-required-title" className="text-lg font-extrabold text-navy">
            You are not allowed to access
          </h2>
          <button
            type="button"
            className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-ink"
            aria-label="Close"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>
        <p id="login-required-body" className="mt-2 text-sm leading-6 text-muted">
          Login first. After you log in, this data is accessible and downloadable.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link to={loginHref}>
            <Button>Login</Button>
          </Link>
          <Link to={registerHref}>
            <Button variant="secondary">Create an account</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
