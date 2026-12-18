import { Link, useLocation } from 'react-router-dom';
import { Logo } from '@/components/brand/logo';
import { Container } from '@/components/layout/page';
import { useAuth } from '@/hooks/use-auth';
import { isStaff } from '@/lib/roles';

const columns = [
  {
    title: 'Library',
    links: [
      { label: 'SORs', to: '/sors' },
      { label: 'Circulars', to: '/circulars' },
      // { label: 'Codes & standards', to: '/codes' },
      { label: 'Tests', to: '/tests' },
      { label: 'Labs', to: '/labs' },
      { label: 'Plans', to: '/plans' },
      { label: 'Quiz', to: '/quiz' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'Home', to: '/' },
      { label: 'About', to: '/about' },
      { label: 'Contact Us', to: '/contact' },
      { label: 'Privacy Policy', to: '/privacy' },
      { label: 'Terms of Service', to: '/terms' },
    ],
  },
];

export function SiteFooter() {
  const path = useLocation().pathname;
  const { user, status } = useAuth();
  const staff = status === 'authenticated' && isStaff(user?.role);
  const libraryLinks = columns[0].links.map((link) =>
    link.to === '/tests' && !staff ? { label: 'Standard Materials', to: '/standard-materials' } : link,
  );
  const wide =
    path === '/' ||
    path === '/about' ||
    path === '/contact' ||
    path === '/privacy' ||
    path === '/terms' ||
    path === '/labs' ||
    path.startsWith('/labs/') ||
    path === '/quiz' ||
    (path.startsWith('/sors/') && path.includes('/chapters/'));
  return (
    <footer className="bg-navy text-white">
      <Container
        wide={wide}
        className="flex flex-col gap-8 px-6 py-8 sm:px-10 md:flex-row md:items-start md:justify-between md:px-14 lg:px-16"
      >
        <div className="max-w-xs shrink-0">
          <Logo />
          <p className="mt-3 text-sm leading-6 text-blue-100/80">
            The field reference for highway quality control in Madhya Pradesh. Search the schedule,
            the circular, and the test — then go back to site.
          </p>
        </div>
        <div className="flex flex-wrap gap-x-12 gap-y-6 sm:gap-x-16">
          {columns.map((column) => (
            <div key={column.title} className="min-w-[7.5rem]">
              <h2 className="text-sm font-bold">{column.title}</h2>
              <ul className="mt-3 space-y-1.5 text-sm text-blue-100/80">
                {(column.title === 'Library' ? libraryLinks : column.links).map((link) => (
                  <li key={link.to}>
                    <Link to={link.to} className="hover:text-white">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div className="min-w-[11rem]">
            <h2 className="text-sm font-bold">Contact</h2>
            <address className="mt-3 text-sm not-italic leading-6 text-blue-100/80">
              <span className="block font-semibold text-white">INFRALYZE</span>
              96, Regal Kasturi Regal town,
              <br />
              Khajurikalan, Awadhpuri
              <br />
              Bhopal
              <br />
              PIN 462022
            </address>
            <p className="mt-2 text-sm text-blue-100/80">
              <a href="tel:9132718343" className="hover:text-white">
                9132718343
              </a>
            </p>
          </div>
        </div>
      </Container>
      <div className="border-t border-white/10">
        <Container wide={wide} className="py-4 text-center text-xs text-blue-100/70">
          Copyrights © 2026. Infralyze, All rights reserved
        </Container>
      </div>
    </footer>
  );
}
