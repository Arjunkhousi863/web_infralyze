import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  FileText,
  GraduationCap,
  Search,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { HomeContainer, SectionHeader } from '@/components/home/section';
import { features } from '@/config/site';

const icons = {
  reckoner: ClipboardCheck,
  lookup: Search,
  circulars: FileText,
  codes: BookOpen,
  quiz: GraduationCap,
};

export function FeatureSection() {
  return (
    <section className="py-16 sm:py-20">
      <HomeContainer>
        <SectionHeader
          eyebrow="What's inside"
          title="One reference for the whole QC desk"
          description="The schedule, the circulars, the labs, and the tests — organised the way a site engineer looks for them."
        />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {features.map((feature) => {
            const Icon = icons[feature.key];
            return (
              <Link
                key={feature.key}
                to={feature.to}
                className="group flex flex-col rounded-2xl border border-line bg-white p-6 transition hover:border-brand/40 hover:shadow-[0_16px_40px_-24px_rgba(29,78,216,0.45)]"
              >
                <span className="grid h-10 w-10 place-items-center rounded-lg bg-blue-50 text-brand ring-1 ring-blue-100">
                  <Icon size={20} />
                </span>
                <h3 className="mt-5 text-base font-bold text-navy">{feature.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-6 text-muted">{feature.body}</p>
                <span className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-brand">
                  Open
                  <ArrowRight size={15} className="transition group-hover:translate-x-0.5" />
                </span>
              </Link>
            );
          })}
        </div>
      </HomeContainer>
    </section>
  );
}
