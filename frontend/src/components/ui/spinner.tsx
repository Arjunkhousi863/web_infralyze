import { Logo } from '@/components/brand/logo';

export function Spinner({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <span
      className={`inline-block animate-spin rounded-full border-2 border-current border-r-transparent ${className}`}
      aria-hidden="true"
    />
  );
}

export function FullPageSpinner() {
  return (
    <div className="grid min-h-screen place-items-center bg-surface">
      <div className="flex flex-col items-center gap-3 text-sm font-semibold text-muted">
        <Logo />
        <span className="inline-flex items-center gap-2">
          <Spinner />
          Loading Infralyze
        </span>
      </div>
    </div>
  );
}
