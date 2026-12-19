import { Mail, MapPin, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Logo } from '@/components/brand/logo';
import { useAuth } from '@/hooks/use-auth';
import { isStaff } from '@/lib/roles';

const company = [
  { label: 'Home', to: '/' },
  { label: 'About', to: '/about' },
  { label: 'Contact Us', to: '/contact' },
  { label: 'Privacy Policy', to: '/privacy' },
  { label: 'Terms of Service', to: '/terms' },
];

export function SiteFooter() {
  const { user, status } = useAuth();
  const staff = status === 'authenticated' && isStaff(user?.role);
  const library = [
    { label: 'SORs', to: '/sors' },
    { label: 'Circulars', to: '/circulars' },
    staff
      ? { label: 'Tests', to: '/tests' }
      : { label: 'Standard Materials', to: '/standard-materials' },
    { label: 'Labs', to: '/labs' },
    { label: 'Plans', to: '/plans' },
    { label: 'Quiz', to: '/quiz' },
  ];
  const columns = [
    { title: 'Library', links: library },
    { title: 'Company', links: company },
  ];

  return (
    <footer className="bg-navy text-white">
      <div className="flex w-full flex-col gap-10 px-6 py-10 sm:px-10 md:px-14 lg:flex-row lg:justify-between lg:px-16">
        <div className="max-w-sm shrink-0 lg:max-w-xs">
          <Logo />
          <p className="mt-4 text-sm leading-6 text-blue-100/80">
            The field reference for highway quality control in Madhya Pradesh. Search the schedule,
            the circular, and the test — then go back to site.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-x-10 gap-y-8 sm:grid-cols-[auto_auto_minmax(0,16rem)] sm:gap-x-14">
          {columns.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <h2 className="text-sm font-bold tracking-wide">{column.title}</h2>
              <ul className="mt-4 space-y-2 text-sm text-blue-100/80">
                {column.links.map((link) => (
                  <li key={link.to}>
                    <Link to={link.to} className="transition-colors hover:text-white">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div className="col-span-2 sm:col-span-1">
            <h2 className="text-sm font-bold tracking-wide">Contact</h2>
            <ul className="mt-4 space-y-3 text-sm text-blue-100/80">
              <li className="flex gap-2.5">
                <MapPin size={16} className="mt-0.5 shrink-0 text-blue-200" aria-hidden="true" />
                <address className="not-italic leading-6">
                  <span className="block font-semibold text-white">INFRALYZE</span>
                  96, Regal Kasturi Regal town,
                  <br />
                  Khajurikalan, Awadhpuri
                  <br />
                  Bhopal, PIN 462022
                </address>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone size={16} className="shrink-0 text-blue-200" aria-hidden="true" />
                <a href="tel:9132718343" className="transition-colors hover:text-white">
                  9132718343
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail size={16} className="shrink-0 text-blue-200" aria-hidden="true" />
                <Link to="/contact" className="transition-colors hover:text-white">
                  Send us a message
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="flex w-full flex-col items-center justify-between gap-2 px-6 pb-20 pt-4 text-xs text-blue-100/70 sm:flex-row sm:px-10 sm:py-4 sm:pr-24 md:px-14 md:pr-24 lg:px-16 lg:pr-24">
          <p>Copyrights © {new Date().getFullYear()}. Infralyze, All rights reserved</p>
          <div className="flex gap-4">
            <Link to="/privacy" className="hover:text-white">
              Privacy
            </Link>
            <Link to="/terms" className="hover:text-white">
              Terms
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
