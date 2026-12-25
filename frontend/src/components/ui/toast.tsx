import { CircleAlert, CircleCheck, X } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { ToastContext, type ToastFn, type ToastTone } from '@/components/ui/toast-state';
import { cn } from '@/lib/cn';

type ToastItem = { id: number; tone: ToastTone; message: string };

const TOAST_MS = 4000;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const push = useCallback<ToastFn>(
    (message, tone = 'success') => {
      const id = Date.now() + Math.random();
      setToasts((current) => [...current, { id, tone, message }]);
      window.setTimeout(() => dismiss(id), TOAST_MS);
    },
    [dismiss],
  );

  const value = useMemo(() => push, [push]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed right-4 top-4 z-[70] flex w-[min(100%-2rem,24rem)] flex-col gap-2">
        {toasts.map((toast) => {
          const Icon = toast.tone === 'success' ? CircleCheck : CircleAlert;
          return (
            <div
              key={toast.id}
              role={toast.tone === 'error' ? 'alert' : 'status'}
              className={cn(
                'animate-toast-in pointer-events-auto relative overflow-hidden rounded-xl text-white shadow-lg',
                toast.tone === 'success' ? 'bg-green-600' : 'bg-rose-600',
              )}
            >
              <div className="flex items-center gap-3 py-3.5 pl-4 pr-10 text-[15px] font-semibold">
                <Icon
                  size={24}
                  className="shrink-0"
                  fill="white"
                  color={toast.tone === 'success' ? '#16a34a' : '#e11d48'}
                />
                <span>{toast.message}</span>
              </div>
              <button
                type="button"
                aria-label="Dismiss notification"
                className="absolute right-2.5 top-2.5 rounded-md p-0.5 text-white/80 transition-colors hover:text-white"
                onClick={() => dismiss(toast.id)}
              >
                <X size={18} strokeWidth={2.5} />
              </button>
              <div
                aria-hidden="true"
                className="animate-toast-timer h-1 origin-left bg-white/40"
                style={{ animationDuration: `${TOAST_MS}ms` }}
              />
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
