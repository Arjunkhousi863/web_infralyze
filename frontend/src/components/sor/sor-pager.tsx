import { Link } from 'react-router-dom';

export function SorPager({
  previous,
  next,
}: {
  previous?: { to: string; label: string } | null;
  next?: { to: string; label: string } | null;
}) {
  if (!previous && !next) return null;

  return (
    <div className="mt-3 flex flex-col gap-2 text-sm sm:flex-row sm:items-start sm:justify-between">
      {previous ? (
        <Link to={previous.to} className="min-w-0 font-semibold text-brand hover:underline">
          &lt; {previous.label}
        </Link>
      ) : (
        <span />
      )}
      {next ? (
        <Link
          to={next.to}
          className="min-w-0 text-left font-semibold text-brand hover:underline sm:text-right"
        >
          {next.label} &gt;
        </Link>
      ) : null}
    </div>
  );
}
