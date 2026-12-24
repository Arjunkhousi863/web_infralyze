import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Container } from '@/components/layout/page';
import { Button } from '@/components/ui/button';
import { product } from '@/config/site';
import { useAuth } from '@/hooks/use-auth';
import { usePermissions } from '@/hooks/use-permissions';
import { useProjectCategories } from '@/hooks/queries';
import { ADMIN_DESK_PERMS } from '@/lib/permissions';
import type { Stat } from '@/types/content';

export function HeroSection({ stats, notice }: { stats: Stat[]; notice: string }) {
  const { user } = useAuth();
  const { allPermissions, canAny } = usePermissions();
  const canOpenAdmin = allPermissions || canAny(ADMIN_DESK_PERMS);
  const categories = useProjectCategories();
  const roadBridge =
    categories.data?.find(
      (item) =>
        !item.coming_soon &&
        (item.slug.includes('road') || item.name.toLowerCase().includes('road')),
    ) ?? categories.data?.find((item) => !item.coming_soon);
  const exploreTo = roadBridge ? `/sors/${roadBridge.slug}` : '/sors';
  const secondary = user ? (canOpenAdmin ? '/admin' : exploreTo) : '/register';
  const secondaryLabel = user
    ? canOpenAdmin
      ? 'Open admin'
      : 'Continue in the library'
    : 'Create your free account';

  return (
    <section className="relative overflow-hidden border-b border-line bg-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(37,99,235,0.14),transparent_34%),radial-gradient(circle_at_80%_20%,rgba(14,165,233,0.16),transparent_26%)]" />
      <Container wide className="relative grid items-center gap-12 py-14 lg:grid-cols-[1.05fr_0.95fr] lg:py-20">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">
            {product.eyebrow}
          </p>
          <h1 className="mt-4 text-4xl font-extrabold leading-[1.12] tracking-tight text-navy sm:text-5xl">
            {product.heroTitle}
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-muted">{product.heroBody}</p>
          <p className="mt-3 max-w-xl text-sm leading-6 text-muted">{product.heroNote}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to={exploreTo}>
              <Button size="lg">
                Explore road & bridge SOR <ArrowRight size={18} />
              </Button>
            </Link>
            <Link to={secondary}>
              <Button size="lg" variant="secondary">
                {secondaryLabel}
              </Button>
            </Link>
          </div>
          <dl className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.label}>
                <dt className="text-2xl font-extrabold text-navy">{stat.value}</dt>
                <dd className="mt-1 text-xs font-semibold uppercase tracking-wide text-muted">
                  {stat.label}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-6 max-w-xl text-xs leading-5 text-muted">{notice}</p>
        </div>
        <HeroArt />
      </Container>
    </section>
  );
}

function HeroArt() {
  return (
    <div className="relative mx-auto w-full max-w-lg lg:max-w-none">
      <div className="absolute -left-6 top-8 h-40 w-40 rounded-full bg-cyan-200/50 blur-2xl" />
      <div className="absolute -right-4 bottom-6 h-36 w-36 rounded-full bg-blue-300/40 blur-2xl" />
      <div className="relative rounded-[2rem] bg-gradient-to-br from-sky-100 via-white to-blue-100 p-4 shadow-xl shadow-blue-900/5 ring-1 ring-white">
        <div className="rounded-[1.5rem] bg-navy p-5 text-white">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-sky-200">Clause 407.1</p>
          <p className="mt-2 text-lg font-extrabold leading-6">
            Crusher-run macadam is furnish, place, and compact.
          </p>
          <div className="mt-5 flex items-end gap-2">
            <span className="h-10 w-4 rounded-md bg-sky-300/80" />
            <span className="h-16 w-4 rounded-md bg-sky-400" />
            <span className="h-24 w-4 rounded-md bg-white" />
          </div>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
            <p className="text-xs font-bold uppercase tracking-wide text-muted">Field density</p>
            <p className="mt-2 text-2xl font-extrabold text-navy">98% MDD</p>
            <p className="mt-1 text-xs text-muted">
              Compared with the lab value for this material.
            </p>
          </div>
          <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
            <p className="text-xs font-bold uppercase tracking-wide text-muted">Opening</p>
            <p className="mt-2 text-sm font-bold leading-5 text-navy">
              Cool the mat. Accept thickness. Then traffic.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
