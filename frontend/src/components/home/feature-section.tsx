import {
  ArrowUpRight,
  BookOpen,
  ClipboardCheck,
  FileText,
  GraduationCap,
  Search,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Container } from '@/components/layout/page';
import { features } from '@/config/site';

const icons = {
  reckoner: ClipboardCheck,
  lookup: Search,
  circulars: FileText,
  codes: BookOpen,
  quiz: GraduationCap,
};

export function FeatureSection() {
  const [primary, secondary, ...rest] = features;
  return (
    <section className="py-16">
      <Container wide>
        <div className="grid gap-4 lg:grid-cols-2">
          {[primary, secondary].map((feature) => {
            const Icon = icons[feature.key];
            return (
              <Link
                key={feature.key}
                to={feature.to}
                className="group rounded-3xl border border-line bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-brand">
                  <Icon size={22} />
                </span>
                <h2 className="mt-5 text-xl font-extrabold text-navy">{feature.title}</h2>
                <p className="mt-2 text-sm leading-6 text-muted">{feature.body}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-brand">
                  Open <ArrowUpRight size={16} />
                </span>
              </Link>
            );
          })}
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {rest.map((feature) => {
            const Icon = icons[feature.key];
            return (
              <Link
                key={feature.key}
                to={feature.to}
                className="rounded-3xl border border-line bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <span className="grid h-11 w-11 place-items-center rounded-full bg-blue-50 text-brand">
                  <Icon size={18} />
                </span>
                <h2 className="mt-4 text-lg font-extrabold text-navy">{feature.title}</h2>
                <p className="mt-2 text-sm leading-6 text-muted">{feature.body}</p>
              </Link>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
