import { LogOut } from 'lucide-react';
import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { lockBodyScroll } from '@/lib/lock-body-scroll';
import { FORCED_LOGOUT_MESSAGE, FORCED_LOGOUT_TITLE } from '@/lib/session';

export function SessionReplacedDialog({
  open,
  onContinue,
}: {
  open: boolean;
  onContinue: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape' || event.key === 'Enter') onContinue();
    }
    document.addEventListener('keydown', onKey);
    const unlock = lockBodyScroll();
    return () => {
      document.removeEventListener('keydown', onKey);
      unlock();
    };
  }, [open, onContinue]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-slate-900/50 px-4 py-6">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="session-replaced-title"
        aria-describedby="session-replaced-body"
        className="w-full max-w-[26rem] overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <div className="flex items-start gap-3 px-5 pt-5 sm:px-6 sm:pt-6">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-rose-50 text-rose-600">
            <LogOut size={18} aria-hidden="true" />
          </span>
          <div className="min-w-0 pt-0.5">
            <h2
              id="session-replaced-title"
              className="text-lg font-extrabold tracking-tight text-navy"
            >
              {FORCED_LOGOUT_TITLE}
            </h2>
            <p id="session-replaced-body" className="mt-1.5 text-sm leading-6 text-muted">
              {FORCED_LOGOUT_MESSAGE}
            </p>
          </div>
        </div>
        <div className="mt-5 flex justify-end border-t border-line bg-slate-50 px-5 py-4 sm:px-6">
          <Button className="w-full sm:w-auto" onClick={onContinue}>
            Log in
          </Button>
        </div>
      </div>
    </div>
  );
}
