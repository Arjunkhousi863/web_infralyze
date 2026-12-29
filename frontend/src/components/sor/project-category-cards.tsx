import { Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { LockedBuyButton, LockedContentDialog, useLockedPrompt } from '@/components/billing/locked-content';
import { Badge } from '@/components/ui/badge';
import { projectCategoryIcon } from '@/config/project-category-icons';
import { cn } from '@/lib/cn';
import type { ProjectCategory } from '@/types/content';

export function ProjectCategoryCards({
  categories,
  className,
}: {
  categories: ProjectCategory[];
  className?: string;
}) {
  const locked = useLockedPrompt();

  if (!categories.length) {
    return (
      <p className="rounded-3xl border border-dashed border-line bg-white px-6 py-14 text-center text-sm text-muted">
        No SOR categories are published yet.
      </p>
    );
  }

  return (
    <>
      <div className={cn('grid gap-4 md:grid-cols-2', className)}>
        {categories.map((category) => (
          <ProjectCategoryCard
            key={category.id}
            category={category}
            onLocked={() =>
              locked.showLocked({
                title: category.name,
                section: 'sors',
                plans: category.plans ?? [],
              })
            }
          />
        ))}
      </div>
      <LockedContentDialog prompt={locked.prompt} onClose={locked.closeLocked} />
    </>
  );
}

function isRoadBridgeSor(category: ProjectCategory) {
  const slug = category.slug.toLowerCase();
  const name = category.name.toLowerCase();
  return slug.includes('road') || name.includes('road');
}

function ProjectCategoryCard({
  category,
  onLocked,
}: {
  category: ProjectCategory;
  onLocked: () => void;
}) {
  const { Icon } = projectCategoryIcon(category.icon);
  const locked = category.locked === true;
  const content = (
    <>
      {category.image_url ? (
        <img
          src={category.image_url}
          alt=""
          className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
      ) : (
        <div
          className={
            category.icon === 'building'
              ? 'absolute inset-0 bg-gradient-to-br from-slate-700 via-slate-900 to-sky-900'
              : 'absolute inset-0 bg-gradient-to-br from-sky-700 via-blue-900 to-navy'
          }
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-navy/90 via-navy/45 to-navy/20" />
      <div className="absolute inset-0 flex items-center justify-end pr-6 opacity-25">
        <Icon size={140} strokeWidth={1.25} className="text-white" />
      </div>
      <div className="relative flex h-full min-h-52 flex-col justify-end p-6 text-white">
        <div className="flex items-start justify-between gap-3">
          {category.coming_soon ? (
            <Badge tone="warning">Coming soon</Badge>
          ) : locked ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-xs font-bold text-amber-800">
              <Lock size={12} />
              Locked
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-xs font-bold text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Live
            </span>
          )}
          {locked ? (
            <LockedBuyButton
              title={category.name}
              section="sors"
              plans={category.plans ?? []}
              onOpen={() => onLocked()}
            />
          ) : null}
        </div>
        <h3 className="mt-3 text-2xl font-extrabold leading-tight">{category.name}</h3>
        {!category.coming_soon && isRoadBridgeSor(category) ? (
          <p className="mt-1.5 text-sm font-semibold text-white/90">
            In force from April 11th, 2025
          </p>
        ) : null}
      </div>
    </>
  );

  if (category.coming_soon) {
    return (
      <div
        className="relative min-h-52 cursor-default overflow-hidden rounded-2xl opacity-95"
        aria-disabled="true"
      >
        {content}
      </div>
    );
  }

  if (locked) {
    return (
      <div
        role="button"
        tabIndex={0}
        onClick={onLocked}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            onLocked();
          }
        }}
        className="group relative min-h-52 cursor-pointer overflow-hidden rounded-2xl text-left"
      >
        {content}
      </div>
    );
  }

  return (
    <Link
      to={`/sors/${category.slug}`}
      className="group relative min-h-52 overflow-hidden rounded-2xl"
    >
      {content}
    </Link>
  );
}
