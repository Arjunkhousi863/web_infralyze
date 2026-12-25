import {
  Boxes,
  Building2,
  CircleHelp,
  ClipboardCheck,
  ClipboardList,
  CreditCard,
  FileText,
  FlaskConical,
  BookOpen,
  FolderKanban,
  Hammer,
  Inbox,
  LayoutDashboard,
  Link2,
  LogOut,
  Menu,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Tags,
  Target,
  Shield,
  Users,
  UserRound,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { PageViewTracker } from '@/components/analytics/page-view-tracker';
import { Logo } from '@/components/brand/logo';
import { SiteFooter } from '@/components/layout/site-footer';
import { Button } from '@/components/ui/button';
import { BookmarkButton } from '@/components/workspace/bookmark-button';
import { useCopyOnDoubleClick } from '@/components/workspace/copy-on-dblclick';
import { useAuth } from '@/hooks/use-auth';
import { usePermissions } from '@/hooks/use-permissions';
import { cn } from '@/lib/cn';
import { fullName } from '@/lib/format';
import {
  PERM,
  QUIZ_ADMIN_PERMS,
} from '@/lib/permissions';

const links = [
  {
    to: '/admin',
    label: 'Dashboard',
    icon: LayoutDashboard,
    end: true,
    group: 'Main',
    permission: PERM.analyticsView,
  },
  { to: '/admin/profile', label: 'Profile', icon: UserRound, group: 'Main' },
  { to: '/admin/users', label: 'User Management', icon: Users, group: 'Main', adminOnly: true },
  {
    to: '/admin/roles-permissions',
    label: 'Roles & Permissions',
    icon: Shield,
    group: 'Main',
    adminOnly: true,
  },
  { to: '/admin/reviews', label: 'Change Requests', icon: ClipboardCheck, group: 'Main', adminOnly: true },
  {
    to: '/admin/billing',
    label: 'Billing & Plans',
    icon: CreditCard,
    group: 'Main',
    anyOf: [PERM.billingView, PERM.billingManage],
  },
  {
    to: '/admin/feedback',
    label: 'Feedback & requests',
    icon: MessageSquare,
    group: 'Engagement',
    anyOf: [PERM.feedbackView, PERM.feedbackManage],
  },
  {
    to: '/admin/contact-messages',
    label: 'Contact messages',
    icon: Inbox,
    group: 'Engagement',
    anyOf: [PERM.messagesView, PERM.messagesManage],
  },
  {
    to: '/admin/project-categories',
    label: 'SOR categories',
    icon: FolderKanban,
    group: 'Library',
    permission: PERM.sorCategoriesManage,
  },
  {
    to: '/admin/chapters',
    label: 'Chapters & items',
    icon: BookOpen,
    group: 'Library',
    anyOf: [PERM.chaptersCreate, PERM.chaptersEdit, PERM.chaptersDelete],
  },
  {
    to: '/admin/labs',
    label: 'Labs',
    icon: FlaskConical,
    group: 'Library',
    anyOf: [PERM.labsCreate, PERM.labsEdit, PERM.labsDelete],
  },
  {
    to: '/admin/test-types',
    label: 'Test types',
    icon: ClipboardList,
    group: 'Library',
    permission: PERM.testRefsManage,
  },
  {
    to: '/admin/test-materials',
    label: 'Test materials',
    icon: Boxes,
    group: 'Library',
    permission: PERM.testRefsManage,
  },
  {
    to: '/admin/construction-operations',
    label: 'Construction operations',
    icon: Hammer,
    group: 'Library',
    permission: PERM.testRefsManage,
  },
  {
    to: '/admin/test-on',
    label: 'Test on',
    icon: Target,
    group: 'Library',
    permission: PERM.testRefsManage,
  },
  {
    to: '/admin/circulars',
    label: 'Circulars',
    icon: FileText,
    group: 'Library',
    anyOf: [PERM.circularsCreate, PERM.circularsEdit, PERM.circularsDelete],
  },
  {
    to: '/admin/circular-categories',
    label: 'Circular categories',
    icon: Tags,
    group: 'Library',
    permission: PERM.circularRefsManage,
  },
  {
    to: '/admin/circular-issuers',
    label: 'Circular issuers',
    icon: Building2,
    group: 'Library',
    permission: PERM.circularRefsManage,
  },
  {
    to: '/admin/quiz',
    label: 'Quiz',
    icon: CircleHelp,
    group: 'Library',
    anyOf: [...QUIZ_ADMIN_PERMS],
  },
  {
    to: '/admin/important-links',
    label: 'Important links',
    icon: Link2,
    group: 'Library',
    permission: PERM.importantLinksManage,
  },
];

const collapseKey = 'infralyze.admin_sidebar_collapsed';

export function AdminLayout() {
  const { user, logout } = useAuth();
  const { can, canAny, allPermissions } = usePermissions();
  const navigate = useNavigate();
  const contentRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(collapseKey) === '1';
    } catch {
      return false;
    }
  });
  const groups = ['Main', 'Library', 'Engagement'];
  useCopyOnDoubleClick(contentRef, true);

  useEffect(() => {
    try {
      localStorage.setItem(collapseKey, collapsed ? '1' : '0');
    } catch {
      // Preference stays in memory when storage is unavailable.
    }
  }, [collapsed]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open]);

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-surface">
      <PageViewTracker />
      <header className="z-50 shrink-0 border-b border-line bg-white shadow-sm">
        <div className="flex h-[4.5rem] items-center justify-between gap-3 px-4 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-ink hover:bg-slate-50 lg:hidden"
              aria-label={open ? 'Close menu' : 'Open menu'}
              aria-expanded={open}
              onClick={() => setOpen((value) => !value)}
            >
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
            <Link to="/admin" aria-label="Infralyze admin" className="flex min-w-0 items-center gap-2.5">
              <Logo className="h-11 w-11 rounded-2xl" />
              <span className="hidden leading-tight sm:block">
                <span className="block text-sm font-extrabold text-navy">Infralyze</span>
                <span className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                  Admin
                </span>
              </span>
            </Link>
          </div>
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <BookmarkButton compact className="hidden sm:inline-flex" />
            <Link
              to="/admin/profile"
              className="hidden min-w-0 items-center rounded-full border border-line bg-surface px-3 py-1.5 md:flex"
            >
              <span className="min-w-0">
                <span className="block text-[11px] font-semibold text-muted">Welcome back</span>
                <span className="block max-w-40 truncate text-sm font-bold text-navy">
                  {fullName(user?.first_name, user?.last_name)}
                </span>
              </span>
            </Link>
            <Button variant="secondary" size="sm" onClick={() => navigate('/')}>
              Go to website
            </Button>
          </div>
        </div>
      </header>

      <div className="relative flex min-h-0 flex-1">
        {open ? (
          <button
            type="button"
            className="absolute inset-0 z-30 bg-navy/40 lg:hidden"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
          />
        ) : null}

        <aside
          className={cn(
            'absolute inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-line bg-white shadow-sm transition-transform lg:static lg:translate-x-0 lg:shadow-none lg:transition-none',
            collapsed && 'lg:w-[4.75rem]',
            open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
          )}
        >
          <div
            className={cn(
              'hidden h-14 shrink-0 items-center border-b border-line lg:flex',
              collapsed ? 'justify-center px-2' : 'justify-between px-3',
            )}
          >
            {collapsed ? null : (
              <p className="px-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Menu</p>
            )}
            <button
              type="button"
              className="grid h-10 w-10 place-items-center rounded-xl text-ink hover:bg-slate-50"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-expanded={!collapsed}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              onClick={() => setCollapsed((value) => !value)}
            >
              {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
            </button>
          </div>

          <nav
            className={cn(
              'min-h-0 flex-1 overflow-y-auto py-4',
              collapsed ? 'space-y-6 px-3 lg:space-y-3 lg:px-2' : 'space-y-6 px-3',
            )}
          >
            {groups.map((group) => {
              const groupLinks = links
                .filter((link) => link.group === group)
                .filter((link) => {
                  if (link.adminOnly) return allPermissions;
                  if (link.permission) return can(link.permission);
                  if (link.anyOf) return canAny(link.anyOf);
                  return true;
                });
              if (!groupLinks.length) return null;
              return (
              <div key={group}>
                {collapsed ? (
                  <div className="mx-auto mb-2 hidden h-px w-6 bg-line lg:block" aria-hidden="true" />
                ) : null}
                <p
                  className={cn(
                    'px-3 text-[11px] font-bold uppercase tracking-[0.16em] text-muted',
                    collapsed && 'lg:hidden',
                  )}
                >
                  {group}
                </p>
                <div className="mt-2 space-y-1">
                  {groupLinks.map((link) => (
                      <NavLink
                        key={link.to}
                        to={link.to}
                        end={link.end}
                        title={link.label}
                        aria-label={link.label}
                        onClick={() => setOpen(false)}
                        className={({ isActive }) =>
                          cn(
                            'flex items-center rounded-xl text-sm font-semibold',
                            collapsed
                              ? 'gap-3 px-3 py-2.5 lg:h-10 lg:justify-center lg:gap-0 lg:px-0 lg:py-0'
                              : 'gap-3 px-3 py-2.5',
                            isActive ? 'bg-navy text-white' : 'text-ink hover:bg-slate-50',
                          )
                        }
                      >
                        <link.icon size={18} />
                        <span className={collapsed ? 'lg:hidden' : undefined}>{link.label}</span>
                      </NavLink>
                    ))}
                </div>
              </div>
              );
            })}
          </nav>
          <div className="shrink-0 border-t border-line p-3">
            <button
              type="button"
              title="Log out"
              aria-label="Log out"
              className={cn(
                'flex items-center rounded-xl text-sm font-semibold text-rose-600 hover:bg-rose-50',
                collapsed
                  ? 'w-full gap-3 px-3 py-2.5 lg:mx-auto lg:h-10 lg:w-10 lg:justify-center lg:gap-0 lg:px-0 lg:py-0'
                  : 'w-full gap-3 px-3 py-2.5',
              )}
              onClick={() => {
                void logout().then(() => navigate('/login'));
              }}
            >
              <LogOut size={18} />
              <span className={collapsed ? 'lg:hidden' : undefined}>Log out</span>
            </button>
          </div>
        </aside>

        <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto">
          <div
            ref={contentRef}
            className="flex-1 px-4 py-6 sm:px-8 sm:py-8 [&_td]:cursor-copy [&_[data-copyable]]:cursor-copy"
          >
            <p className="mb-4 text-xs text-muted">
              Tip: double-click any table cell or field value to copy it. Use Bookmark to pin this
              page for quick return.
            </p>
            <Outlet />
          </div>
          <SiteFooter />
        </main>
      </div>
    </div>
  );
}
