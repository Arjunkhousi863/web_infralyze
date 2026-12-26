import { Link } from 'react-router-dom';
import { Logo } from '@/components/brand/logo';
import { Container, PageHeader } from '@/components/layout/page';
import { usePageTitle } from '@/hooks/use-page-title';

const stats = [
  { value: '3', label: 'Levels deep — categories, chapters, items' },
  { value: '5', label: 'Standards bodies referenced — IRC, IS/BIS, MoRTH, ASTM, BS' },
  { value: '4', label: 'User role tiers, from viewer to admin' },
  { value: '2025', label: 'Current SOR in effect — MP PWD Road & Bridge, since April' },
] as const;

const beliefs = [
  {
    title: 'Built for the field',
    body: 'Answers should be fast to find on site, not buried three folders deep.',
  },
  {
    title: 'One source of truth',
    body: 'Reference data, circulars, and codes live in one place instead of scattered documents.',
  },
  {
    title: 'Role-based trust',
    body: 'Admins and maintainers curate the data; everyone else reads it with confidence.',
  },
  {
    title: 'Grounded in the standards',
    body: 'Every entry traces back to the codes and circulars that actually govern it.',
  },
] as const;

const team = [
  {
    initials: 'FE',
    title: 'Founding Engineer',
    body: 'Leads product direction and civil engineering domain accuracy.',
  },
  {
    initials: 'SE',
    title: 'Software Engineer',
    body: 'Builds and maintains the Infralyze platform.',
  },
  {
    initials: 'FA',
    title: 'Field Advisor',
    body: 'Keeps the reference data grounded in real site conditions.',
  },
] as const;

export function AboutPage() {
  usePageTitle('About');
  return (
    <>
      <PageHeader
        wide
        eyebrow="About"
        title="About Infralyze"
        subtitle="Civil Engineering Quality Control Ready Reckoner — one place for field and office engineers to look up rate items, circulars, codes, and test records, instead of digging through scattered PDFs."
      />
      <Container wide className="space-y-14 py-10 text-sm leading-7 text-ink">
        <section className="grid gap-8 lg:grid-cols-[200px_1fr] lg:items-start">
          <Logo className="h-40 w-40 rounded-2xl shadow-lg" />
          <div className="space-y-4">
            <h2 className="text-lg font-extrabold text-navy">Our mission</h2>
            <p>
              Infralyze is a reference and quality-control app for civil engineers, currently focused
              primarily on the &apos;Schedule of Rates&apos; (SOR) for Roads &amp; Bridges issued by
              the Madhya Pradesh Public Works Department (PWD), dated April 11th, 2025. It
              consolidates specifications for SOR items—along with the required tests, corresponding
              acceptance criteria and their frequency, departmental circulars and reference of
              relevant IS/IRC/MoRTH codes—into a single platform. This eliminates the need for
              engineers to search through physical files or scattered PDF documents to carry out
              their work.
            </p>
            <p>
              Field engineers on-site can get immediate answers regarding the various tests required
              for selection of construction materials, as well as those necessary during the
              execution of work. Office and QC engineers can track circulars and testing criteria.
            </p>
            <p>
              Admin and maintenance teams prepare and organize the reference data upon which everyone
              else relies. The goal is straightforward: to have a single, reliable source of
              information rather than multiple, unreliable ones.
            </p>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <div
              key={stat.value}
              className="rounded-2xl border border-line bg-white px-5 py-6 text-center"
            >
              <p className="text-3xl font-extrabold text-navy">{stat.value}</p>
              <p className="mt-2 text-xs font-semibold leading-5 text-muted">{stat.label}</p>
            </div>
          ))}
        </section>

        <section className="space-y-5">
          <h2 className="text-lg font-extrabold text-navy">What we believe</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {beliefs.map((belief) => (
              <div key={belief.title} className="rounded-2xl border border-line bg-white p-5">
                <h3 className="font-extrabold text-navy">{belief.title}</h3>
                <p className="mt-2 text-muted">{belief.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-5">
          <h2 className="text-lg font-extrabold text-navy">Who&apos;s behind it</h2>
          <p className="max-w-3xl">
            Infralyze is built by a small team of engineers who&apos;ve felt the pain of hunting for
            the right rate item or circular on site.
          </p>
          <div className="grid gap-4 sm:grid-cols-3">
            {team.map((member) => (
              <div key={member.initials} className="rounded-2xl border border-line bg-white p-5">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-navy text-sm font-extrabold text-white">
                  {member.initials}
                </div>
                <h3 className="mt-4 font-extrabold text-navy">{member.title}</h3>
                <p className="mt-2 text-muted">{member.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="relative overflow-hidden rounded-2xl bg-navy px-6 py-10 text-white sm:px-10">
          <div
            aria-hidden="true"
            className="bg-grid-dark pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_right,black,transparent_80%)]"
          />
          <h2 className="relative text-2xl font-bold tracking-tight">Ready to get started?</h2>
          <p className="relative mt-3 max-w-xl text-sm leading-6 text-blue-100/80">
            Have a question or feedback? We&apos;d love to hear from you.
          </p>
          <Link
            to="/contact"
            className="relative mt-6 inline-flex h-11 items-center justify-center rounded-full bg-white px-5 text-sm font-semibold text-navy transition hover:bg-sky-50"
          >
            Contact Us
          </Link>
        </section>
      </Container>
    </>
  );
}
