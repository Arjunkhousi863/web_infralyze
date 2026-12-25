import { ChevronRight, Mail, MapPin, Phone } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '@/components/brand/logo';
import { useAuth } from '@/hooks/use-auth';
import { usePermissions } from '@/hooks/use-permissions';
import { PERM } from '@/lib/permissions';
import { isStaff } from '@/lib/roles';

function FooterHeading({ children }: { children: ReactNode }) {
  return (
    <h2 className="text-sm font-bold tracking-wide text-white">
      {children}
      <span className="mt-2.5 block h-0.5 w-8 rounded-full bg-gradient-to-r from-sky-400 to-brand" />
    </h2>
  );
}

function ContactIcon({ children }: { children: ReactNode }) {
  return (
    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/10 text-sky-300 ring-1 ring-white/10">
      {children}
    </span>
  );
}

const company = [
  { label: 'Home', to: '/' },
  { label: 'About', to: '/about' },
  { label: 'Contact Us', to: '/contact' },
  { label: 'Privacy Policy', to: '/privacy' },
  { label: 'Terms of Service', to: '/terms' },
];

export function SiteFooter() {
  const { user, status } = useAuth();
  const { can, catalogHas, ready } = usePermissions();
  const staff = status === 'authenticated' && isStaff(user?.role);
  const canTests = can(PERM.testsAccess) || can(PERM.acceptanceCriteriaAccess);
  const canLabs = !ready || !catalogHas(PERM.labsView) || can(PERM.labsView);
  const library = [
    { label: 'SORs', to: '/sors' },
    { label: 'Circulars', to: '/circulars' },
    canTests || staff
      ? { label: 'Tests', to: '/tests' }
      : { label: 'Construction Materials', to: '/standard-materials' },
    ...(canLabs ? [{ label: 'Labs', to: '/labs' }] : []),
    { label: 'Pricing', to: '/plans', dividerBefore: true },
  ];
  const columns = [
    { title: 'Library', links: library },
    { title: 'Company', links: company },
  ];

  return (
    <footer className="relative overflow-hidden bg-navy text-white">
      <div
        aria-hidden="true"
        className="bg-grid-dark pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[48rem] -translate-x-1/2 rounded-full bg-brand/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-sky-400/60 to-transparent"
      />

      <div className="site-container relative grid gap-12 py-14 sm:py-16 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.8fr)_minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-10">
        <div className="max-w-sm">
          <Link to="/" aria-label="Infralyze home" className="inline-block">
            <Logo className="h-14 w-14 rounded-xl ring-2 ring-white/10" />
          </Link>
          <p className="mt-5 text-sm leading-7 text-blue-100/75">
            The field reference for highway quality control in Madhya Pradesh. Search the schedule,
            the circular, and the test — then go back to site.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-10 sm:gap-14 lg:contents">
          {columns.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <FooterHeading>{column.title}</FooterHeading>
              <ul className="mt-5 space-y-3 text-sm">
                {column.links.map((link) => (
                  <li key={link.to}>
                    {'dividerBefore' in link && link.dividerBefore ? (
                      <div className="mb-3 w-10 border-t border-white/15" aria-hidden="true" />
                    ) : null}
                    <Link
                      to={link.to}
                      className="group inline-flex items-center gap-1.5 text-blue-100/75 transition-colors hover:text-white"
                    >
                      <ChevronRight
                        size={14}
                        className="-ml-5 opacity-0 transition-all duration-200 group-hover:ml-0 group-hover:opacity-100"
                        aria-hidden="true"
                      />
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div>
          <FooterHeading>Contact</FooterHeading>
          <ul className="mt-5 space-y-3 text-sm">
            <li>
              <div className="flex gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-3">
                <ContactIcon>
                  <MapPin size={16} aria-hidden="true" />
                </ContactIcon>
                <address className="not-italic leading-5 text-blue-100/75">
                  <span className="block font-semibold text-white">INFRALYZE</span>
                  Bhopal, PIN 462022
                </address>
              </div>
            </li>
            <li>
              <a
                href="tel:9132718343"
                className="group flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-3 text-blue-100/75 transition-colors hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
              >
                <ContactIcon>
                  <Phone size={16} aria-hidden="true" />
                </ContactIcon>
                9132718343
              </a>
            </li>
            <li>
              <a
                href="mailto:team.infralyze@gmail.com"
                className="group flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-3 text-blue-100/75 transition-colors hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
              >
                <ContactIcon>
                  <Mail size={16} aria-hidden="true" />
                </ContactIcon>
                <span className="break-all">team.infralyze@gmail.com</span>
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="relative border-t border-white/10">
        <div className="site-container flex justify-center pb-20 pt-5 text-center text-xs text-blue-100/60 sm:py-6">
          <p>Copyrights © {new Date().getFullYear()}. Infralyze, All rights reserved</p>
        </div>
      </div>
    </footer>
  );
}
