import { useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { QueryState } from '@/components/ui/query-state';
import { BookmarksPanel } from '@/components/workspace/bookmarks-panel';
import {
  useAnalyticsContent,
  useAnalyticsDashboard,
  useAnalyticsPageActivity,
  useAnalyticsUserActivity,
} from '@/hooks/queries';
import { usePageTitle } from '@/hooks/use-page-title';
import { cn } from '@/lib/cn';
import { formatDateTime } from '@/lib/format';
import type { NamedCount } from '@/types/analytics';

type TabKey = 'overview' | 'content' | 'users' | 'pages';

const TABS: Array<{ key: TabKey; label: string }> = [
  { key: 'overview', label: 'Overview' },
  { key: 'content', label: 'Content' },
  { key: 'users', label: 'User activity' },
  { key: 'pages', label: 'Page activity' },
];

const CHART_COLORS = [
  '#0b1b4a',
  '#1d4ed8',
  '#0284c7',
  '#059669',
  '#d97706',
  '#e11d48',
  '#7c3aed',
  '#0f766e',
];

function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-IN').format(value);
}

function shortPath(path: string): string {
  if (path.length <= 28) return path;
  return `${path.slice(0, 12)}…${path.slice(-12)}`;
}

function ChartCard({
  title,
  subtitle,
  children,
  empty,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  empty?: boolean;
}) {
  return (
    <section className="rounded-2xl border border-line bg-white p-4 sm:p-5">
      <div className="mb-3">
        <h2 className="text-base font-extrabold text-navy">{title}</h2>
        {subtitle ? <p className="mt-0.5 text-xs text-muted">{subtitle}</p> : null}
      </div>
      {empty ? (
        <p className="grid h-56 place-items-center text-sm text-muted">No data yet</p>
      ) : (
        children
      )}
    </section>
  );
}

function KpiCard({
  label,
  value,
  hint,
  tone = 'navy',
}: {
  label: string;
  value: number | string;
  hint?: string;
  tone?: 'navy' | 'blue' | 'green' | 'amber' | 'rose';
}) {
  const tones = {
    navy: 'bg-navy/5 text-navy',
    blue: 'bg-blue-50 text-brand',
    green: 'bg-emerald-50 text-emerald-700',
    amber: 'bg-amber-50 text-amber-800',
    rose: 'bg-rose-50 text-rose-700',
  };
  return (
    <article className="rounded-2xl border border-line bg-white p-4 sm:p-5">
      <p className="text-sm font-semibold text-muted">{label}</p>
      <p className={cn('mt-2 text-3xl font-extrabold', tones[tone].split(' ')[1])}>
        {typeof value === 'number' ? formatNumber(value) : value}
      </p>
      {hint ? (
        <p className={cn('mt-2 inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold', tones[tone])}>
          {hint}
        </p>
      ) : null}
    </article>
  );
}

function NamedBarChart({ data, color = '#1d4ed8' }: { data: NamedCount[]; color?: string }) {
  const rows = data.slice(0, 12).map((item) => ({
    name: item.name || 'Unknown',
    count: item.count,
  }));
  if (!rows.length) {
    return <p className="grid h-56 place-items-center text-sm text-muted">No data yet</p>;
  }
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 40 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e6eaf2" />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 11, fill: '#5b6b82' }}
            interval={0}
            angle={-25}
            textAnchor="end"
            height={50}
          />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#5b6b82' }} />
          <Tooltip
            contentStyle={{
              borderRadius: 12,
              border: '1px solid #e6eaf2',
              fontSize: 12,
            }}
          />
          <Bar dataKey="count" fill={color} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function HorizontalPathChart({
  data,
}: {
  data: Array<{ path: string; views: number; users: number }>;
}) {
  const rows = data.slice(0, 10).map((item) => ({
    ...item,
    label: shortPath(item.path),
  }));
  if (!rows.length) {
    return <p className="grid h-56 place-items-center text-sm text-muted">No page views yet</p>;
  }
  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} layout="vertical" margin={{ top: 8, right: 16, left: 8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e6eaf2" />
          <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#5b6b82' }} />
          <YAxis
            type="category"
            dataKey="label"
            width={110}
            tick={{ fontSize: 11, fill: '#5b6b82' }}
          />
          <Tooltip
            formatter={(value, name) => [value, name === 'views' ? 'Views' : 'Users']}
            labelFormatter={(_, payload) => payload?.[0]?.payload?.path ?? ''}
            contentStyle={{
              borderRadius: 12,
              border: '1px solid #e6eaf2',
              fontSize: 12,
            }}
          />
          <Bar dataKey="views" fill="#1d4ed8" radius={[0, 6, 6, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DashboardPage() {
  usePageTitle('Analytics');
  const [tab, setTab] = useState<TabKey>('overview');
  const [activityDays, setActivityDays] = useState(7);

  const dashboard = useAnalyticsDashboard(tab === 'overview');
  const content = useAnalyticsContent(tab === 'content');
  const users = useAnalyticsUserActivity(activityDays, tab === 'users');
  const pages = useAnalyticsPageActivity(30, activityDays, tab === 'pages');

  const roleChart = useMemo(() => {
    const u = dashboard.data?.users;
    if (!u) return [];
    return [
      { name: 'Admin', value: u.admin },
      { name: 'Maintainer', value: u.maintainer },
      { name: 'Consumer', value: u.consumer },
      { name: 'Viewer', value: u.viewer },
    ].filter((item) => item.value > 0);
  }, [dashboard.data]);

  const contentChart = useMemo(() => {
    const c = dashboard.data?.content;
    if (!c) return [];
    return [
      { name: 'Circulars', value: c.circulars },
      { name: 'Codes', value: c.codes },
      { name: 'Tests', value: c.tests },
      { name: 'Labs', value: c.labs },
      { name: 'Chapters', value: c.chapters },
      { name: 'Items', value: c.chapter_items },
      { name: 'Criteria', value: c.acceptance_criteria },
      { name: 'Quiz', value: c.quiz_questions },
    ];
  }, [dashboard.data]);

  return (
    <div className="mx-auto max-w-7xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy">Analytics dashboard</h1>
          <p className="mt-1 text-sm text-muted">
            Users, content, sign-ins, and page activity for admin review.
          </p>
        </div>
        {(tab === 'users' || tab === 'pages') && (
          <label className="text-sm font-semibold text-ink">
            Window
            <select
              className="ml-2 h-10 rounded-md border border-line bg-white px-3 text-sm"
              value={activityDays}
              onChange={(event) => setActivityDays(Number(event.target.value))}
            >
              <option value={7}>Last 7 days</option>
              <option value={14}>Last 14 days</option>
              <option value={30}>Last 30 days</option>
              <option value={90}>Last 90 days</option>
            </select>
          </label>
        )}
      </div>

      <div className="mt-5">
        <BookmarksPanel
          title="Bookmarked sections"
          emptyHint="Open any admin page and tap Bookmark in the header to pin it here."
        />
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={cn(
              'rounded-full px-4 py-2 text-sm font-bold transition',
              tab === item.key
                ? 'bg-navy text-white'
                : 'bg-white text-ink ring-1 ring-line hover:bg-slate-50',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'overview' ? (
        <QueryState
          isLoading={dashboard.isLoading}
          isError={dashboard.isError}
          error={dashboard.error}
          onRetry={() => void dashboard.refetch()}
        >
          {dashboard.data ? (
            <div className="mt-6 space-y-5">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <KpiCard label="Total users" value={dashboard.data.users.total} tone="navy" />
                <KpiCard
                  label="Sign-ins (7d)"
                  value={dashboard.data.sign_ins_7d}
                  hint="Last 7 days"
                  tone="blue"
                />
                <KpiCard
                  label="Active users (7d)"
                  value={dashboard.data.active_users_7d}
                  hint="With page views"
                  tone="green"
                />
                <KpiCard
                  label="Page views (7d)"
                  value={dashboard.data.page_views_7d}
                  hint="Tracked routes"
                  tone="amber"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <KpiCard
                  label="Pending change requests"
                  value={dashboard.data.pending_change_requests}
                  tone="rose"
                />
                <KpiCard label="Admins" value={dashboard.data.users.admin} />
                <KpiCard label="Maintainers" value={dashboard.data.users.maintainer} />
                <KpiCard
                  label="Consumers + viewers"
                  value={dashboard.data.users.consumer + dashboard.data.users.viewer}
                />
              </div>

              <div className="grid gap-4 xl:grid-cols-2">
                <ChartCard title="Users by role" subtitle="Current account mix" empty={!roleChart.length}>
                  <div className="grid h-64 grid-cols-[1fr_auto] items-center gap-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={roleChart}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={55}
                          outerRadius={90}
                          paddingAngle={2}
                        >
                          {roleChart.map((entry, index) => (
                            <Cell
                              key={entry.name}
                              fill={CHART_COLORS[index % CHART_COLORS.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                    <ul className="space-y-2 pr-2 text-sm">
                      {roleChart.map((entry, index) => (
                        <li key={entry.name} className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ background: CHART_COLORS[index % CHART_COLORS.length] }}
                          />
                          <span className="text-muted">{entry.name}</span>
                          <span className="font-bold text-navy">{formatNumber(entry.value)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </ChartCard>

                <ChartCard title="Library content" subtitle="Live catalog counts">
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={contentChart} margin={{ top: 8, right: 8, left: 0, bottom: 24 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e6eaf2" />
                        <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#5b6b82' }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#5b6b82' }} />
                        <Tooltip />
                        <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                          {contentChart.map((entry, index) => (
                            <Cell
                              key={entry.name}
                              fill={CHART_COLORS[index % CHART_COLORS.length]}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </ChartCard>
              </div>

              <div className="flex flex-wrap gap-3">
                <Link
                  to="/admin/reviews"
                  className="rounded-full bg-navy px-4 py-2 text-sm font-semibold text-white hover:bg-navy/90"
                >
                  Review change requests
                </Link>
                <Link
                  to="/admin/users"
                  className="rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold text-ink hover:bg-slate-50"
                >
                  Manage users
                </Link>
                <Link
                  to="/admin/feedback"
                  className="rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold text-ink hover:bg-slate-50"
                >
                  Feedback inbox
                </Link>
              </div>
            </div>
          ) : null}
        </QueryState>
      ) : null}

      {tab === 'content' ? (
        <QueryState
          isLoading={content.isLoading}
          isError={content.isError}
          error={content.error}
          onRetry={() => void content.refetch()}
        >
          {content.data ? (
            <div className="mt-6 space-y-5">
              <div className="grid gap-4 sm:grid-cols-3">
                <KpiCard label="Circulars" value={content.data.totals.circulars} tone="blue" />
                <KpiCard label="Codes" value={content.data.totals.codes} tone="navy" />
                <KpiCard label="Tests" value={content.data.totals.tests} tone="green" />
              </div>
              <div className="grid gap-4 xl:grid-cols-2">
                <ChartCard title="Circulars by category">
                  <NamedBarChart data={content.data.circulars_by_category} color="#1d4ed8" />
                </ChartCard>
                <ChartCard title="Circulars by issuer">
                  <NamedBarChart data={content.data.circulars_by_issuer} color="#0284c7" />
                </ChartCard>
                <ChartCard title="Codes by category">
                  <NamedBarChart data={content.data.codes_by_category} color="#0b1b4a" />
                </ChartCard>
                <ChartCard title="Codes by issuer">
                  <NamedBarChart data={content.data.codes_by_issuer} color="#7c3aed" />
                </ChartCard>
                <ChartCard title="Tests by type">
                  <NamedBarChart data={content.data.tests_by_type} color="#059669" />
                </ChartCard>
                <ChartCard title="Tests by material">
                  <NamedBarChart data={content.data.tests_by_material} color="#d97706" />
                </ChartCard>
              </div>
            </div>
          ) : null}
        </QueryState>
      ) : null}

      {tab === 'users' ? (
        <QueryState
          isLoading={users.isLoading}
          isError={users.isError}
          error={users.error}
          onRetry={() => void users.refetch()}
        >
          {users.data ? (
            <div className="mt-6 space-y-5">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <KpiCard label="Total users" value={users.data.total_users} />
                <KpiCard label="Admins" value={users.data.admins} tone="navy" />
                <KpiCard
                  label={`Sign-ins (${activityDays}d)`}
                  value={users.data.sign_ins_7d}
                  tone="blue"
                />
                <KpiCard
                  label={`Active users (${activityDays}d)`}
                  value={users.data.active_users_7d}
                  tone="green"
                />
              </div>

              <section className="overflow-hidden rounded-2xl border border-line bg-white">
                <div className="border-b border-line px-4 py-3 sm:px-5">
                  <h2 className="text-base font-extrabold text-navy">Recent sign-ins</h2>
                  <p className="text-xs text-muted">Method and device from login events</p>
                </div>
                {users.data.recent_sign_ins.length === 0 ? (
                  <p className="px-4 py-10 text-center text-sm text-muted">No sign-ins in this window.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-sm">
                      <thead>
                        <tr className="border-b border-line bg-slate-50/80 text-left text-[11px] font-bold uppercase tracking-[0.12em] text-muted">
                          <th className="px-4 py-3">User</th>
                          <th className="px-4 py-3">Method</th>
                          <th className="px-4 py-3">Device</th>
                          <th className="px-4 py-3">Signed in</th>
                        </tr>
                      </thead>
                      <tbody>
                        {users.data.recent_sign_ins.map((item) => (
                          <tr key={item.id} className="border-b border-line last:border-b-0">
                            <td className="px-4 py-3">
                              <p className="font-semibold text-ink">{item.name || '—'}</p>
                              <p className="text-xs text-muted">{item.email || item.user_id}</p>
                            </td>
                            <td className="px-4 py-3 capitalize text-muted">{item.method || '—'}</td>
                            <td className="px-4 py-3 text-muted">{item.device || '—'}</td>
                            <td className="px-4 py-3 text-muted">
                              {formatDateTime(item.signed_in_at)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          ) : null}
        </QueryState>
      ) : null}

      {tab === 'pages' ? (
        <QueryState
          isLoading={pages.isLoading}
          isError={pages.isError}
          error={pages.error}
          onRetry={() => void pages.refetch()}
        >
          {pages.data ? (
            <div className="mt-6 space-y-5">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <KpiCard
                  label={`Page views (${activityDays}d)`}
                  value={pages.data.page_views_7d}
                  hint="Needs frontend tracking"
                  tone="amber"
                />
                <KpiCard
                  label="Top pages tracked"
                  value={pages.data.most_visited_pages.length}
                  tone="blue"
                />
                <KpiCard
                  label="Active viewers"
                  value={pages.data.most_active_users.length}
                  tone="green"
                />
              </div>

              <div className="grid gap-4 xl:grid-cols-2">
                <ChartCard title="Most visited pages" subtitle="Last 30 days by default">
                  <HorizontalPathChart data={pages.data.most_visited_pages} />
                </ChartCard>
                <ChartCard title="Most active users" subtitle="By page views">
                  {pages.data.most_active_users.length === 0 ? (
                    <p className="grid h-56 place-items-center text-sm text-muted">
                      No active users yet
                    </p>
                  ) : (
                    <div className="h-72">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={pages.data.most_active_users.slice(0, 10).map((item) => ({
                            name: item.name || item.email || item.user_id.slice(0, 8),
                            views: item.views,
                          }))}
                          margin={{ top: 8, right: 8, left: 0, bottom: 40 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e6eaf2" />
                          <XAxis
                            dataKey="name"
                            tick={{ fontSize: 11, fill: '#5b6b82' }}
                            interval={0}
                            angle={-20}
                            textAnchor="end"
                            height={50}
                          />
                          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#5b6b82' }} />
                          <Tooltip />
                          <Bar dataKey="views" fill="#059669" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </ChartCard>
              </div>

              <section className="overflow-hidden rounded-2xl border border-line bg-white">
                <div className="border-b border-line px-4 py-3 sm:px-5">
                  <h2 className="text-base font-extrabold text-navy">Recent page views</h2>
                  <p className="text-xs text-muted">
                    Filled when signed-in users navigate (frontend page-view tracking)
                  </p>
                </div>
                {pages.data.recent_page_views.length === 0 ? (
                  <p className="px-4 py-10 text-center text-sm text-muted">
                    No page views recorded yet. Browse the site while signed in to populate this.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-sm">
                      <thead>
                        <tr className="border-b border-line bg-slate-50/80 text-left text-[11px] font-bold uppercase tracking-[0.12em] text-muted">
                          <th className="px-4 py-3">User</th>
                          <th className="px-4 py-3">Path</th>
                          <th className="px-4 py-3">Visited</th>
                        </tr>
                      </thead>
                      <tbody>
                        {pages.data.recent_page_views.map((item) => (
                          <tr key={item.id} className="border-b border-line last:border-b-0">
                            <td className="px-4 py-3">
                              <p className="font-semibold text-ink">{item.name || '—'}</p>
                              <p className="text-xs text-muted">{item.email || item.user_id}</p>
                            </td>
                            <td className="px-4 py-3 font-mono text-xs text-ink">{item.path}</td>
                            <td className="px-4 py-3 text-muted">
                              {formatDateTime(item.visited_at)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          ) : null}
        </QueryState>
      ) : null}
    </div>
  );
}
