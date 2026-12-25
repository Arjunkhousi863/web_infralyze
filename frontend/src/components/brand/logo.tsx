import { cn } from '@/lib/cn';

export function Logo({ className }: { className?: string }) {
  return (
    <img
      src="/brand/mark.jpg"
      alt="Infralyze"
      className={cn('shrink-0 object-cover shadow-sm', className ?? 'h-14 w-14 rounded-2xl')}
    />
  );
}
