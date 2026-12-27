import {
  ArrowRight,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  ClipboardCheck,
  Lock,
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
import { Spinner } from '@/components/ui/spinner';
import { BookmarkButton } from '@/components/workspace/bookmark-button';
import { projectCategoryIcon } from '@/config/project-category-icons';
import { navItems, type NavGroupItem, type NavLinkItem, type NavMenuItem } from '@/config/site';
import { useProjectCategories } from '@/hooks/queries';
import { useAuth } from '@/hooks/use-auth';
import { usePermissions } from '@/hooks/use-permissions';
import { usePlanAccess } from '@/hooks/use-plan-access';
import { cn } from '@/lib/cn';
import { fullName, initials } from '@/lib/format';
import { ADMIN_DESK_PERMS, PERM } from '@/lib/permissions';

function menuActive(pathname: string, item: NavMenuItem) {
  return pathname === item.to || pathname.startsWith(`${item.to}/`);
}

function testsActive(pathname: string) {
  return pathname === '/tests' || pathname.startsWith('/tests/') || pathname.startsWith('/acceptance-criteria');
}

function navItemClass(active: boolean, open = false) {
  return cn(
    'inline-flex h-9 items-center gap-1 whitespace-nowrap px-1 text-[15px] transition-colors',
    active
      ? 'font-semibold text-brand'
      : open
        ? 'font-medium text-brand'
        : 'font-medium text-slate-700 hover:text-brand',
  );
}

const dropdownPanel =
  'overflow-hidden rounded-lg border border-slate-200 bg-white p-2 shadow-[0_24px_48px_-16px_rgba(11,27,74,0.35)]';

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
  const planAccess = usePlanAccess();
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
      Icon: projectCategoryIcon(category.icon).Icon,
    })) ?? [];
  const sorActive = location.pathname === '/sors' || location.pathname.startsWith('/sors/');
  const canTests = can(PERM.testsAccess) || can(PERM.acceptanceCriteriaAccess);
  const canLabs = !ready || !catalogHas(PERM.labsView) || can(PERM.labsView);
  const canOpenAdmin = allPermissions || canAny(ADMIN_DESK_PERMS);
  const primaryNav = libraryNav(canTests, canLabs);

  function sectionLocked(label: string, to: string) {
    if (!planAccess.ready) return false;
    if (label === 'SORs' || to.startsWith('/sors')) {
      return ['sors', 'chapters', 'chapter_items'].some((section) => planAccess.isSectionLocked(section));
    }
    if (to.startsWith('/circulars')) return planAccess.isSectionLocked('circulars');
    if (to.startsWith('/labs')) return planAccess.isSectionLocked('labs');
    if (to.startsWith('/acceptance-criteria')) return planAccess.isSectionLocked('acceptance_criteria');
    if (label === 'Tests' || to.startsWith('/tests') || to.startsWith('/standard-materials')) {
      return planAccess.isSectionLocked('tests');
    }
    return false;
  }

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
    <header className="sticky top-0 z-40 border-b border-line bg-white/90 backdrop-blur-md">
      <div>
        <div className="site-container flex h-[4.5rem] items-center gap-3 lg:gap-6">
          <Link to="/" aria-label="Infralyze home" className="shrink-0">
            <Logo className="h-[3.25rem] w-[3.25rem] rounded-xl" />
          </Link>
          <nav className="hidden shrink-0 items-center gap-3.5 lg:flex xl:gap-6" aria-label="Primary">
            {primaryNav.map((item) => (
              <Fragment key={item.label}>
                {'dividerBefore' in item && item.dividerBefore ? (
                  <span className="h-5 w-px bg-slate-300" aria-hidden="true" />
                ) : null}
                {'menu' in item && item.menu ? (
                  <div key={item.label} className="relative" ref={testsMenuRef}>
                    <button
                      type="button"
                      className={navItemClass(testsActive(location.pathname), testsOpen)}
                      aria-expanded={testsOpen}
                      aria-haspopup="menu"
                      onClick={() => setTestsOpen((open) => !open)}
                    >
                      {item.label}
                      {sectionLocked(item.label, item.to) ? <Lock size={13} aria-label="Plan required" /> : null}
                      <ChevronDown
                        size={15}
                        className={cn('transition-transform', testsOpen && 'rotate-180')}
                      />
                    </button>
                    {testsOpen ? (
                      <div role="menu" className="absolute left-0 top-full z-20 w-80 pt-3">
                        <div className={dropdownPanel}>
                          <p className="px-3 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-wider text-muted">
                            {item.label}
                          </p>
                          {item.menu.map((child) => {
                            const active = menuActive(location.pathname, child);
                            const Icon = child.to === '/tests' ? CircleCheck : ClipboardCheck;
                            return (
                              <Link
                                key={child.to}
                                to={child.to}
                                role="menuitem"
                                className={cn(
                                  'group flex items-center gap-3 rounded-md px-3 py-2.5 transition-colors',
                                  active ? 'bg-blue-50' : 'hover:bg-surface',
                                )}
                              >
                                <span
                                  className={cn(
                                    'grid h-10 w-10 shrink-0 place-items-center rounded-lg ring-1 transition-colors',
                                    active
                                      ? 'bg-brand text-white ring-brand'
                                      : 'bg-blue-50 text-brand ring-blue-100 group-hover:bg-brand group-hover:text-white group-hover:ring-brand',
                                  )}
                                >
                                  <Icon size={18} />
                                </span>
                                <span className="min-w-0 flex-1">
                                  <span
                                    className={cn(
                                      'block text-sm font-semibold',
                                      active ? 'text-brand' : 'text-navy',
                                    )}
                                  >
                                    {child.label}
                                  </span>
                                  <span className="mt-0.5 block text-xs text-muted">
                                    {child.description}
                                  </span>
                                </span>
                                <ChevronRight
                                  size={16}
                                  className="shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-brand"
                                />
                              </Link>
                            );
                          })}
                        </div>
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
                      className={navItemClass(sorActive, sorOpen)}
                      aria-expanded={sorOpen}
                      onClick={(event) =>
                        setSorOpen((open) => (event.detail === 0 ? !open : true))
                      }
                    >
                      {item.label}
                      {sectionLocked(item.label, item.to) ? <Lock size={13} aria-label="Plan required" /> : null}
                      <ChevronDown
                        size={15}
                        className={cn('transition-transform', sorOpen && 'rotate-180')}
                      />
                    </button>
                    {sorOpen ? (
                      <div className="absolute left-0 top-full z-20 w-[23rem] pt-3">
                        <div className={dropdownPanel}>
                          <p className="px-3 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-wider text-muted">
                            SOR categories
                          </p>
                          {projectCategories.isLoading ? (
                            <p className="flex items-center gap-2 px-3 py-3 text-sm text-muted">
                              <Spinner className="h-4 w-4" /> Loading…
                            </p>
                          ) : sorChildren.length ? (
                            sorChildren.map((child) =>
                              child.comingSoon ? (
                                <span
                                  key={child.to}
                                  className="flex cursor-default items-center gap-3 rounded-md px-3 py-2.5"
                                >
                                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-400 ring-1 ring-slate-200">
                                    <child.Icon size={18} />
                                  </span>
                                  <span className="min-w-0 flex-1 text-sm font-semibold text-muted">
                                    {child.label}
                                  </span>
                                  <span className="shrink-0 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 ring-1 ring-amber-100">
                                    Soon
                                  </span>
                                </span>
                              ) : (
                                <Link
                                  key={child.to}
                                  to={child.to}
                                  className={cn(
                                    'group flex items-center gap-3 rounded-md px-3 py-2.5 transition-colors',
                                    location.pathname === child.to ? 'bg-blue-50' : 'hover:bg-surface',
                                  )}
                                >
                                  <span
                                    className={cn(
                                      'grid h-10 w-10 shrink-0 place-items-center rounded-lg ring-1 transition-colors',
                                      location.pathname === child.to
                                        ? 'bg-brand text-white ring-brand'
                                        : 'bg-blue-50 text-brand ring-blue-100 group-hover:bg-brand group-hover:text-white group-hover:ring-brand',
                                    )}
                                  >
                                    <child.Icon size={18} />
                                  </span>
                                  <span
                                    className={cn(
                                      'min-w-0 flex-1 text-sm font-semibold',
                                      location.pathname === child.to ? 'text-brand' : 'text-navy',
                                    )}
                                  >
                                    {child.label}
                                  </span>
                                  <ChevronRight
                                    size={16}
                                    className="shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-brand"
                                  />
                                </Link>
                              ),
                            )
                          ) : null}
                          <div className="mt-1 border-t border-line pt-1">
                            <Link
                              to={item.to}
                              className="group flex items-center justify-between rounded-md px-3 py-2 text-sm font-semibold text-brand transition-colors hover:bg-surface"
                            >
                              View all SORs
                              <ArrowRight
                                size={15}
                                className="transition group-hover:translate-x-0.5"
                              />
                            </Link>
                          </div>
                        </div>
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    className={({ isActive }) => navItemClass(isActive)}
                  >
                    {item.label}
                    {sectionLocked(item.label, item.to) ? <Lock size={13} aria-label="Plan required" /> : null}
                  </NavLink>
                )}
              </Fragment>
            ))}
          </nav>
          <GlobalSearch />
          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2 md:ml-0">
            {status === 'loading' ? (
              <Spinner className="mx-2 h-4 w-4 text-muted" />
            ) : user ? (
              <div className="relative flex items-center gap-2">
                <BookmarkButton compact className="hidden sm:inline-flex" />
                <button
                  type="button"
                  className="inline-flex items-center gap-2 rounded-full border border-line py-1 pl-1 pr-1 text-ink transition-colors hover:bg-slate-50 sm:pr-3"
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
                  <div className={cn('absolute right-0 top-[calc(100%+0.75rem)] z-20 w-56', dropdownPanel)}>
                    <Link
                      to="/account"
                      className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold text-ink hover:bg-surface"
                    >
                      <UserRound size={16} /> Profile
                    </Link>
                    {canOpenAdmin ? (
                      <Link
                        to="/admin"
                        className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold text-ink hover:bg-surface"
                      >
                        <Shield size={16} /> Admin
                      </Link>
                    ) : null}
                    <button
                      type="button"
                      className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm font-semibold text-rose-600 hover:bg-rose-50"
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
                <button
                  type="button"
                  className="inline-flex h-10 items-center whitespace-nowrap px-2 text-[15px] font-semibold text-navy transition-colors hover:text-brand sm:px-3"
                  onClick={() => navigate('/login')}
                >
                  Log in
                </button>
                <button
                  type="button"
                  className="hidden h-10 items-center whitespace-nowrap rounded-full bg-gradient-to-r from-navy to-brand px-5 xl:px-6 text-[15px] font-semibold text-white transition duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-brand/25 sm:inline-flex"
                  onClick={() => navigate('/register')}
                >
                  Sign up
                </button>
              </>
            )}
            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-navy transition-colors hover:bg-slate-100 lg:hidden"
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              onClick={() => setMobileOpen((open) => !open)}
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {mobileOpen ? (
          <div className="site-container max-h-[calc(100dvh-4.5rem)] overflow-y-auto border-t border-line bg-white py-4 lg:hidden">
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
                    <div className="py-1">
                      <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-muted">
                        {item.label}
                      </p>
                      {item.menu.map((child) => (
                        <Link
                          key={child.to}
                          to={child.to}
                          className="mt-1 block rounded-md px-3 py-2 text-sm font-semibold text-ink hover:bg-surface hover:text-brand"
                        >
                          <span className="inline-flex items-center gap-1">
                            {child.label}
                            {sectionLocked(child.label, child.to) ? <Lock size={12} aria-label="Plan required" /> : null}
                          </span>
                          <span className="mt-0.5 block text-xs font-medium text-muted">
                            {child.description}
                          </span>
                        </Link>
                      ))}
                    </div>
                  ) : 'children' in item && item.children ? (
                    <div key={item.label} className="py-1">
                      <p className="inline-flex items-center gap-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted">
                        {item.label}
                        {sectionLocked(item.label, item.to) ? <Lock size={12} aria-label="Plan required" /> : null}
                      </p>
                      {sorChildren.length ? (
                        sorChildren.map((child) =>
                          child.comingSoon ? (
                            <span
                              key={child.to}
                              className="mt-1 flex items-center justify-between gap-2 rounded-md px-3 py-2 text-sm font-semibold text-muted"
                            >
                              {child.label}
                              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] text-amber-700 ring-1 ring-amber-100">Soon</span>
                            </span>
                          ) : (
                            <Link
                              key={child.to}
                              to={child.to}
                              className="mt-1 block rounded-md px-3 py-2 text-sm font-semibold text-ink hover:bg-surface hover:text-brand"
                            >
                              {child.label}
                            </Link>
                          ),
                        )
                      ) : (
                        <Link
                          to={item.to}
                          className="mt-1 block rounded-md px-3 py-2 text-sm font-semibold text-ink hover:bg-surface hover:text-brand"
                        >
                          View all SORs
                        </Link>
                      )}
                    </div>
                  ) : (
                    <NavLink
                      to={item.to}
                      end={item.to === '/'}
                      className={({ isActive }) =>
                        cn(
                          'inline-flex items-center gap-1 rounded-md px-3 py-2 text-sm font-semibold',
                          isActive ? 'bg-blue-50 text-brand' : 'text-ink hover:bg-surface hover:text-brand',
                        )
                      }
                    >
                      {item.label}
                      {sectionLocked(item.label, item.to) ? <Lock size={13} aria-label="Plan required" /> : null}
                    </NavLink>
                  )}
                </Fragment>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </header>
  );
}
