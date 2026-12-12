import { cn } from '@/lib/cn';

export function Logo({ className }: { className?: string }) {
  return (
    <img
      src="/brand/mark.jpg"
      alt="Infralyze"
      className={cn('h-14 w-14 shrink-0 rounded-2xl object-cover shadow-sm', className)}
    />
  );
}
