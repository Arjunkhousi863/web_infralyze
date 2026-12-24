import { Mail, MapPin, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Logo } from '@/components/brand/logo';
import { useAuth } from '@/hooks/use-auth';
import { usePermissions } from '@/hooks/use-permissions';
import { PERM } from '@/lib/permissions';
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
                    {'dividerBefore' in link && link.dividerBefore ? (
                      <div className="my-3 border-t border-white/15" aria-hidden="true" />
                    ) : null}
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
                <a
                  href="mailto:team.infralyze@gmail.com"
                  className="break-all transition-colors hover:text-white"
                >
                  team.infralyze@gmail.com
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="flex w-full justify-center px-6 pb-20 pt-4 text-center text-xs text-blue-100/70 sm:px-24 sm:py-4">
          <p>Copyrights © {new Date().getFullYear()}. Infralyze, All rights reserved</p>
        </div>
      </div>
    </footer>
  );
}
