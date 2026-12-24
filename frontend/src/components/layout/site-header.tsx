import {
  ChevronDown,
  ChevronUp,
  CircleCheck,
  ClipboardCheck,
  LogOut,
  Menu,
  Shield,
  UserRound,
  X,
} from 'lucide-react';
import { Fragment, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Logo } from '@/components/brand/logo';
import { GlobalSearch } from '@/components/layout/global-search';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { BookmarkButton } from '@/components/workspace/bookmark-button';
import { navItems, type NavGroupItem, type NavLinkItem, type NavMenuItem } from '@/config/site';
import { useProjectCategories } from '@/hooks/queries';
import { useAuth } from '@/hooks/use-auth';
import { usePermissions } from '@/hooks/use-permissions';
import { cn } from '@/lib/cn';
import { fullName, initials } from '@/lib/format';
import { ADMIN_DESK_PERMS, PERM } from '@/lib/permissions';

function menuActive(pathname: string, item: NavMenuItem) {
  return pathname === item.to || pathname.startsWith(`${item.to}/`);
}

function testsActive(pathname: string) {
  return pathname === '/tests' || pathname.startsWith('/tests/') || pathname.startsWith('/acceptance-criteria');
}

function libraryNav(canTests: boolean, canLabs: boolean): Array<NavLinkItem | NavGroupItem> {
  return navItems
    .filter((item) => item.to !== '/labs' || canLabs)
    .map((item) =>
      'menu' in item && item.menu && !canTests
        ? { label: 'Construction Materials', to: '/standard-materials' }
        : item,
    );
}

export function SiteHeader() {
  const { user, status, logout } = useAuth();
  const { can, canAny, allPermissions, catalogHas, ready } = usePermissions();
  const navigate = useNavigate();
  const location = useLocation();
  const projectCategories = useProjectCategories();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sorOpen, setSorOpen] = useState(false);
  const [testsOpen, setTestsOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const testsMenuRef = useRef<HTMLDivElement>(null);

  const sorChildren =
    projectCategories.data?.map((category) => ({
      label: category.name,
      to: `/sors/${category.slug}`,
      comingSoon: category.coming_soon,
    })) ?? [];
  const sorActive = location.pathname === '/sors' || location.pathname.startsWith('/sors/');
  const canTests = can(PERM.testsAccess) || can(PERM.acceptanceCriteriaAccess);
  const canLabs = !ready || !catalogHas(PERM.labsView) || can(PERM.labsView);
  const canOpenAdmin = allPermissions || canAny(ADMIN_DESK_PERMS);
  const primaryNav = libraryNav(canTests, canLabs);

  useEffect(() => {
    setMobileOpen(false);
    setSorOpen(false);
    setTestsOpen(false);
    setUserOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!testsOpen) return;
    function onPointerDown(event: PointerEvent) {
      if (!testsMenuRef.current?.contains(event.target as Node)) setTestsOpen(false);
    }
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [testsOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/90 backdrop-blur">
      <div className="flex h-[4.5rem] w-full items-center gap-3 px-4 sm:px-5">
        <Link to="/" aria-label="Infralyze home">
          <Logo />
        </Link>
        <nav className="ml-2 hidden items-center gap-0.5 lg:flex" aria-label="Primary">
          {primaryNav.map((item) => (
            <Fragment key={item.label}>
              {'dividerBefore' in item && item.dividerBefore ? (
                <span className="mx-1.5 h-5 w-px bg-slate-300" aria-hidden="true" />
              ) : null}
              {'menu' in item && item.menu ? (
              <div key={item.label} className="relative" ref={testsMenuRef}>
                <button
                  type="button"
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full px-3 py-2 text-sm font-semibold',
                    testsActive(location.pathname) || testsOpen
                      ? 'bg-blue-50 text-brand'
                      : 'text-ink hover:bg-slate-100',
                  )}
                  aria-expanded={testsOpen}
                  aria-haspopup="menu"
                  onClick={() => setTestsOpen((open) => !open)}
                >
                  {item.label}
                  {testsOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                </button>
                {testsOpen ? (
                  <div
                    role="menu"
                    className="absolute left-0 top-full z-20 mt-2 w-72 rounded-2xl border border-line bg-white p-2 shadow-xl"
                  >
                    {item.menu.map((child) => {
                      const active = menuActive(location.pathname, child);
                      const Icon = child.to === '/tests' ? CircleCheck : ClipboardCheck;
                      return (
                        <Link
                          key={child.to}
                          to={child.to}
                          role="menuitem"
                          className={cn(
                            'flex items-start gap-3 rounded-xl px-3 py-2.5',
                            active ? 'bg-blue-50' : 'hover:bg-slate-50',
                          )}
                        >
                          <span
                            className={cn(
                              'mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg',
                              active ? 'bg-brand text-white' : 'bg-slate-100 text-slate-500',
                            )}
                          >
                            <Icon size={18} />
                          </span>
                          <span className="min-w-0">
                            <span
                              className={cn(
                                'block text-sm font-bold',
                                active ? 'text-brand' : 'text-ink',
                              )}
                            >
                              {child.label}
                            </span>
                            <span className="mt-0.5 block text-xs text-muted">{child.description}</span>
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            ) : 'children' in item && item.children ? (
              <div
                key={item.label}
                className="relative"
                onMouseEnter={() => setSorOpen(true)}
                onMouseLeave={() => setSorOpen(false)}
              >
                <button
                  type="button"
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full px-3 py-2 text-sm font-semibold',
                    sorActive || sorOpen ? 'bg-blue-50 text-brand' : 'text-ink hover:bg-slate-100',
                  )}
                  aria-expanded={sorOpen}
                  onClick={() => setSorOpen((open) => !open)}
                >
                  {item.label}
                  <ChevronDown size={15} />
                </button>
                {sorOpen ? (
                  <div className="absolute left-0 top-full z-20 w-64 rounded-2xl border border-line bg-white p-2 shadow-xl">
                    {projectCategories.isLoading ? (
                      <p className="px-3 py-2 text-sm text-muted">Loading…</p>
                    ) : sorChildren.length ? (
                      sorChildren.map((child) =>
                        child.comingSoon ? (
                          <span
                            key={child.to}
                            className="block cursor-default rounded-xl px-3 py-2 text-sm font-semibold text-muted"
                          >
                            {child.label}
                          </span>
                        ) : (
                          <Link
                            key={child.to}
                            to={child.to}
                            className={cn(
                              'block rounded-xl px-3 py-2 text-sm font-semibold hover:bg-slate-50',
                              location.pathname === child.to ? 'bg-blue-50 text-brand' : 'text-ink',
                            )}
                          >
                            {child.label}
                          </Link>
                        ),
                      )
                    ) : (
                      <Link
                        to={item.to}
                        className="block rounded-xl px-3 py-2 text-sm font-semibold text-ink hover:bg-slate-50"
                      >
                        View all SORs
                      </Link>
                    )}
                  </div>
                ) : null}
              </div>
            ) : (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  cn(
                    'rounded-full px-3 py-2 text-sm font-semibold',
                    isActive ? 'bg-blue-50 text-brand' : 'text-ink hover:bg-slate-100',
                  )
                }
              >
                {item.label}
              </NavLink>
            )}
            </Fragment>
          ))}
        </nav>
        <GlobalSearch />
        <div className="ml-auto flex items-center gap-2 md:ml-0">
          {status === 'loading' ? (
            <Spinner className="h-4 w-4 text-muted" />
          ) : user ? (
            <div className="relative flex items-center gap-2">
              <BookmarkButton compact className="hidden sm:inline-flex" />
              <button
                type="button"
                className="inline-flex items-center gap-2 rounded-full border border-line py-1 pl-1 pr-3 hover:bg-slate-50"
                onClick={() => setUserOpen((open) => !open)}
                aria-expanded={userOpen}
              >
                <span className="grid h-8 w-8 place-items-center rounded-full bg-navy text-xs font-bold text-white">
                  {initials(user.first_name, user.last_name)}
                </span>
                <span className="hidden text-sm font-semibold sm:inline">
                  {fullName(user.first_name, user.last_name)}
                </span>
              </button>
              {userOpen ? (
                <div className="absolute right-0 top-[calc(100%+0.5rem)] z-20 w-56 rounded-2xl border border-line bg-white p-2 shadow-xl">
                  <Link
                    to="/account"
                    className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold hover:bg-slate-50"
                  >
                    <UserRound size={16} /> Profile
                  </Link>
                  {canOpenAdmin ? (
                    <Link
                      to="/admin"
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold hover:bg-slate-50"
                    >
                      <Shield size={16} /> Admin
                    </Link>
                  ) : null}
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-rose-600 hover:bg-rose-50"
                    onClick={() => {
                      void logout().then(() => navigate('/'));
                    }}
                  >
                    <LogOut size={16} /> Log out
                  </button>
                </div>
              ) : null}
            </div>
          ) : (
            <>
              <Button variant="ghost" size="sm" onClick={() => navigate('/login')}>
                Log in
              </Button>
              <Button
                size="sm"
                className="hidden sm:inline-flex"
                onClick={() => navigate('/register')}
              >
                Sign up
              </Button>
            </>
          )}
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-slate-100 lg:hidden"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMobileOpen((open) => !open)}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
      {mobileOpen ? (
        <div className="border-t border-line bg-white px-4 py-4 sm:px-5 lg:hidden">
          <GlobalSearch variant="mobile" onNavigate={() => setMobileOpen(false)} />
          {user ? (
            <div className="mb-3">
              <BookmarkButton className="w-full" />
            </div>
          ) : null}
          <div className="flex flex-col gap-1">
            {primaryNav.map((item) => (
              <Fragment key={item.label}>
              {'dividerBefore' in item && item.dividerBefore ? (
                <div className="my-2 border-t border-line" aria-hidden="true" />
              ) : null}
              {'menu' in item && item.menu ? (
                <div className="px-2 py-1">
                  <p className="text-xs font-bold uppercase tracking-wide text-muted">{item.label}</p>
                  {item.menu.map((child) => (
                    <Link
                      key={child.to}
                      to={child.to}
                      className="mt-1 block rounded-xl px-2 py-2 text-sm font-semibold"
                    >
                      {child.label}
                      <span className="mt-0.5 block text-xs font-medium text-muted">
                        {child.description}
                      </span>
                    </Link>
                  ))}
                </div>
              ) : 'children' in item && item.children ? (
                <div key={item.label} className="px-2 py-1">
                  <p className="text-xs font-bold uppercase tracking-wide text-muted">
                    {item.label}
                  </p>
                  {sorChildren.length ? (
                    sorChildren.map((child) =>
                      child.comingSoon ? (
                        <span
                          key={child.to}
                          className="mt-1 block rounded-xl px-2 py-2 text-sm font-semibold text-muted"
                        >
                          {child.label}
                        </span>
                      ) : (
                        <Link
                          key={child.to}
                          to={child.to}
                          className="mt-1 block rounded-xl px-2 py-2 text-sm font-semibold"
                        >
                          {child.label}
                        </Link>
                      ),
                    )
                  ) : (
                    <Link to={item.to} className="mt-1 block rounded-xl px-2 py-2 text-sm font-semibold">
                      View all SORs
                    </Link>
                  )}
                </div>
              ) : (
                <Link
                  to={item.to}
                  className="rounded-xl px-3 py-2 text-sm font-semibold hover:bg-slate-50"
                >
                  {item.label}
                </Link>
              )}
              </Fragment>
            ))}
          </div>
        </div>
      ) : null}
    </header>
  );
}
