import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, ChevronRight, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { EmptyState } from '@/components/ui/query-state';
import { Spinner } from '@/components/ui/spinner';
import { queryKeys, useAdminRolePermissions } from '@/hooks/queries';
import { usePageTitle } from '@/hooks/use-page-title';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/lib/errors';
import { isBypassReviewPermission } from '@/lib/permissions';
import { rolePermissionsService } from '@/services/role-permissions.service';
import type {
  EditableRole,
  RolePermissionGrants,
  RolePermissionItem,
  RolePermissionSection,
  RolePermissionsPayload,
} from '@/types/role-permissions';

const EDITABLE_ROLES: EditableRole[] = ['guest', 'viewer', 'consumer', 'maintainer'];
const DISPLAY_ROLES = [...EDITABLE_ROLES, 'admin'] as const;

const BYPASS_NOTE =
  'Without this, edits by this role wait for admin approval. Some screens (Labs, Circulars, reference lists, Project Categories, Quiz Questions, Feedback, Messages) need it to save at all.';

function roleLabel(role: string): string {
  return role.replace(/[_-]+/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function cloneGrants(grants: RolePermissionGrants): RolePermissionGrants {
  const next: RolePermissionGrants = {};
  for (const role of EDITABLE_ROLES) {
    next[role] = [...(grants[role] ?? [])];
  }
  return next;
}

function hasGrant(grants: RolePermissionGrants, role: string, permission: string): boolean {
  return (grants[role] ?? []).includes(permission);
}

function toggleGrant(
  grants: RolePermissionGrants,
  role: EditableRole,
  permission: string,
  enabled: boolean,
): RolePermissionGrants {
  const current = new Set(grants[role] ?? []);
  if (enabled) current.add(permission);
  else current.delete(permission);
  return { ...grants, [role]: [...current] };
}

function matchesSearch(
  needle: string,
  section: RolePermissionSection,
  item: RolePermissionItem,
): boolean {
  if (!needle) return true;
  return [section.label, section.description, section.key, item.label, item.permission, item.description, item.group]
    .join(' ')
    .toLowerCase()
    .includes(needle);
}

function guestAllowedPermissions(sectionItems: RolePermissionItem[]): string[] {
  return sectionItems.filter((item) => item.guest_allowed).map((item) => item.permission);
}

export function RolesPermissionsAdminPage() {
  usePageTitle('Roles & Permissions');
  const query = useAdminRolePermissions();
  const toast = useToast();
  const client = useQueryClient();
  const [search, setSearch] = useState('');
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [grants, setGrants] = useState<RolePermissionGrants>({});
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const payload = query.data;
  const sections = payload?.sections ?? [];
  const allItems = payload?.permissions ?? [];

  useEffect(() => {
    if (!payload) return;
    setGrants(cloneGrants(payload.grants));
  }, [payload]);

  const visibleSections = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return sections
      .map((section) => ({
        ...section,
        permissions: section.permissions.filter((item) => matchesSearch(needle, section, item)),
      }))
      .filter((section) => section.permissions.length > 0);
  }, [search, sections]);

  const allCollapsed =
    visibleSections.length > 0 && visibleSections.every((section) => collapsed[section.key]);

  function applyPayload(next: RolePermissionsPayload) {
    client.setQueryData(queryKeys.adminRolePermissions, next);
    setGrants(cloneGrants(next.grants));
  }

  const toggle = useMutation({
    mutationFn: (input: { role: EditableRole; permission: string; granted: boolean }) =>
      rolePermissionsService.adminToggle(input),
    onMutate: async (input) => {
      const previous = cloneGrants(grants);
      setGrants((current) => toggleGrant(current, input.role, input.permission, input.granted));
      setBusyKey(`${input.role}:${input.permission}`);
      return { previous };
    },
    onSuccess: (next) => applyPayload(next),
    onError: (error, _input, context) => {
      if (context?.previous) setGrants(context.previous);
      toast(getErrorMessage(error), 'error');
    },
    onSettled: () => setBusyKey(null),
  });

  const bulk = useMutation({
    mutationFn: (input: { role: EditableRole; permissions: string[] }) =>
      rolePermissionsService.adminBulk({ grants: { [input.role]: input.permissions } }),
    onMutate: async (input) => {
      const previous = cloneGrants(grants);
      setGrants((current) => ({ ...current, [input.role]: [...input.permissions] }));
      setBusyKey(`bulk:${input.role}`);
      return { previous };
    },
    onSuccess: (next) => applyPayload(next),
    onError: (error, _input, context) => {
      if (context?.previous) setGrants(context.previous);
      toast(getErrorMessage(error), 'error');
    },
    onSettled: () => setBusyKey(null),
  });

  const reset = useMutation({
    mutationFn: (role?: EditableRole) => rolePermissionsService.adminReset(role),
    onSuccess: async (result) => {
      await query.refetch();
      toast(result.message || 'Permissions reset to defaults');
    },
    onError: (error) => toast(getErrorMessage(error), 'error'),
  });

  function confirmReset(role?: EditableRole) {
    const label = role ? roleLabel(role) : 'every role';
    const confirmed = window.confirm(
      role
        ? `Reset ${label} permissions to defaults?`
        : 'Reset permissions for every role to defaults?',
    );
    if (confirmed) reset.mutate(role);
  }

  function selectAll(role: EditableRole) {
    const allowed =
      role === 'guest'
        ? guestAllowedPermissions(allItems)
        : allItems.map((item) => item.permission);
    bulk.mutate({ role, permissions: allowed });
  }

  function clearAll(role: EditableRole) {
    bulk.mutate({ role, permissions: [] });
  }

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-extrabold text-navy sm:text-3xl">Roles & Permissions</h1>
      <p className="mt-1 text-sm text-muted sm:text-base">Choose what each role can do.</p>
      <ul className="mt-4 list-disc space-y-1.5 pl-5 text-sm leading-6 text-ink">
        <li>Changes apply to everyone in that role on their next page load.</li>
        <li>
          Admins always have every permission. Managing users and this page is admin-only, so neither
          can be changed here.
        </li>
        <li>Guests are signed-out visitors and can only be given display options.</li>
      </ul>

      {query.isLoading ? <RolesSkeleton /> : null}

      {query.isError ? (
        <div className="mt-8 rounded-2xl border border-line bg-white px-6 py-12 text-center">
          <h2 className="text-lg font-bold text-navy">Permissions could not load</h2>
          <p className="mt-2 text-sm text-muted">{getErrorMessage(query.error)}</p>
          <button
            type="button"
            className="mt-5 inline-flex h-10 items-center rounded-md bg-navy px-4 text-sm font-semibold text-white hover:bg-navy/90"
            onClick={() => void query.refetch()}
          >
            Try again
          </button>
        </div>
      ) : null}

      {!query.isLoading && !query.isError && !allItems.length ? (
        <div className="mt-8">
          <EmptyState
            title="No permissions yet"
            body="The permission catalog is empty. Refresh after the backend is available."
          />
        </div>
      ) : null}

      {!query.isLoading && !query.isError && allItems.length ? (
        <>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <label className="relative block w-full sm:max-w-sm">
              <Search
                size={14}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search permissions"
                aria-label="Search permissions"
                className="h-10 w-full rounded-md border border-line bg-white py-2 pl-8 pr-3 text-sm outline-none focus:border-brand focus:ring-4 focus:ring-brand/15"
              />
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                className="inline-flex h-10 items-center rounded-md border border-line bg-white px-3 text-sm font-semibold text-ink hover:bg-slate-50"
                onClick={() => {
                  const next: Record<string, boolean> = {};
                  if (!allCollapsed) {
                    for (const section of visibleSections) next[section.key] = true;
                  }
                  setCollapsed(next);
                }}
              >
                {allCollapsed ? 'Expand all' : 'Collapse all'}
              </button>
              <button
                type="button"
                className="inline-flex h-10 items-center gap-2 rounded-md border border-line bg-white px-3 text-sm font-semibold text-ink hover:bg-slate-50 disabled:opacity-60"
                disabled={reset.isPending}
                onClick={() => confirmReset()}
              >
                {reset.isPending && !reset.variables ? <Spinner className="h-4 w-4" /> : null}
                Reset to defaults
              </button>
            </div>
          </div>

          {visibleSections.length ? (
            <div className="mt-4 overflow-auto rounded-2xl border border-line bg-white">
              <table className="min-w-[52rem] w-full border-collapse text-sm">
                <thead className="sticky top-0 z-20 bg-slate-50">
                  <tr className="border-b border-line text-left">
                    <th className="sticky left-0 z-30 min-w-56 bg-slate-50 px-4 py-3 font-bold text-navy">
                      Permission
                    </th>
                    {DISPLAY_ROLES.map((role) => (
                      <th
                        key={role}
                        className="w-28 px-3 py-3 text-center font-bold text-navy sm:w-32"
                      >
                        <div>{roleLabel(role)}</div>
                        {role !== 'admin' ? (
                          <div className="mt-2 flex flex-col items-center gap-1">
                            <button
                              type="button"
                              className="text-[11px] font-semibold text-brand hover:underline disabled:opacity-50"
                              disabled={bulk.isPending || toggle.isPending}
                              onClick={() => selectAll(role)}
                            >
                              Select all
                            </button>
                            <button
                              type="button"
                              className="text-[11px] font-semibold text-muted hover:underline disabled:opacity-50"
                              disabled={bulk.isPending || toggle.isPending}
                              onClick={() => clearAll(role)}
                            >
                              Clear all
                            </button>
                            <button
                              type="button"
                              className="text-[11px] font-semibold text-rose-600 hover:underline disabled:opacity-50"
                              disabled={reset.isPending}
                              onClick={() => confirmReset(role)}
                            >
                              Reset
                            </button>
                          </div>
                        ) : null}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visibleSections.map((section) => {
                    const isCollapsed = Boolean(collapsed[section.key]) && !search.trim();
                    return (
                      <SectionRows
                        key={section.key}
                        section={section}
                        collapsed={isCollapsed}
                        grants={grants}
                        busyKey={busyKey}
                        onToggleSection={() =>
                          setCollapsed((current) => ({
                            ...current,
                            [section.key]: !current[section.key],
                          }))
                        }
                        onToggle={(role, permission, granted) =>
                          toggle.mutate({ role, permission, granted })
                        }
                      />
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="mt-6">
              <EmptyState
                title="No matching permissions"
                body="Try another label, permission key, or section name."
              />
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}

function SectionRows({
  section,
  collapsed,
  grants,
  busyKey,
  onToggleSection,
  onToggle,
}: {
  section: RolePermissionSection;
  collapsed: boolean;
  grants: RolePermissionGrants;
  busyKey: string | null;
  onToggleSection: () => void;
  onToggle: (role: EditableRole, permission: string, granted: boolean) => void;
}) {
  return (
    <>
      <tr className="border-b border-line bg-slate-50/80">
        <td
          colSpan={1 + DISPLAY_ROLES.length}
          className="sticky left-0 bg-slate-50/80 px-4 py-2.5"
        >
          <button
            type="button"
            className="flex w-full items-start gap-2 text-left"
            onClick={onToggleSection}
            aria-expanded={!collapsed}
          >
            {collapsed ? (
              <ChevronRight size={16} className="mt-0.5 shrink-0 text-muted" />
            ) : (
              <ChevronDown size={16} className="mt-0.5 shrink-0 text-muted" />
            )}
            <span>
              <span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-navy">
                {section.label}
              </span>
              {section.description ? (
                <span className="mt-0.5 block text-xs font-medium normal-case tracking-normal text-muted">
                  {section.description}
                </span>
              ) : null}
            </span>
          </button>
        </td>
      </tr>
      {collapsed
        ? null
        : section.permissions.map((item) => {
            const bypass = isBypassReviewPermission(item.permission, item.label);
            return (
              <tr
                key={item.permission}
                className={cn(
                  'border-b border-line last:border-b-0',
                  bypass && 'bg-amber-50/80',
                )}
              >
                <td
                  className={cn(
                    'sticky left-0 z-10 px-4 py-2.5',
                    bypass ? 'bg-amber-50/80' : 'bg-white',
                  )}
                  title={item.description || item.label}
                >
                  <p className="font-semibold text-ink">{item.label}</p>
                  {item.description ? (
                    <p className="mt-0.5 text-xs leading-5 text-muted">{item.description}</p>
                  ) : null}
                  {bypass ? (
                    <p className="mt-1 text-xs leading-5 text-amber-800">{BYPASS_NOTE}</p>
                  ) : null}
                </td>
                {DISPLAY_ROLES.map((role) => {
                  if (role === 'admin') {
                    return (
                      <td key={role} className="px-3 py-2.5 text-center">
                        <PermissionCheck
                          checked
                          disabled
                          ariaLabel={`Admin: ${item.label}`}
                        />
                      </td>
                    );
                  }
                  if (role === 'guest' && !item.guest_allowed) {
                    return (
                      <td key={role} className="px-3 py-2.5 text-center text-muted">
                        —
                      </td>
                    );
                  }
                  const checked = hasGrant(grants, role, item.permission);
                  return (
                    <td key={role} className="px-3 py-2.5 text-center">
                      <PermissionCheck
                        checked={checked}
                        disabled={busyKey === `${role}:${item.permission}` || busyKey === `bulk:${role}`}
                        ariaLabel={`${roleLabel(role)}: ${item.label}`}
                        onChange={(enabled) => onToggle(role, item.permission, enabled)}
                      />
                    </td>
                  );
                })}
              </tr>
            );
          })}
    </>
  );
}

function PermissionCheck({
  checked,
  disabled = false,
  ariaLabel,
  onChange,
}: {
  checked: boolean;
  disabled?: boolean;
  ariaLabel: string;
  onChange?: (enabled: boolean) => void;
}) {
  return (
    <label
      className={cn(
        'inline-flex items-center justify-center',
        disabled ? 'cursor-default' : 'cursor-pointer',
      )}
    >
      <input
        type="checkbox"
        className="peer sr-only"
        checked={checked}
        disabled={disabled}
        aria-label={ariaLabel}
        onChange={(event) => onChange?.(event.target.checked)}
      />
      <span
        className={cn(
          'grid h-[1.125rem] w-[1.125rem] place-items-center rounded-[3px] border transition',
          disabled
            ? checked
              ? 'border-slate-300 bg-slate-200 text-slate-500'
              : 'border-slate-300 bg-slate-100'
            : checked
              ? 'border-brand bg-brand text-white'
              : 'border-slate-300 bg-white peer-focus-visible:ring-4 peer-focus-visible:ring-brand/20',
        )}
        aria-hidden="true"
      >
        {checked ? (
          <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none" stroke="currentColor">
            <path
              d="M2.5 6.2 4.8 8.5 9.5 3.5"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        ) : null}
      </span>
    </label>
  );
}

function RolesSkeleton() {
  return (
    <div className="mt-6 overflow-hidden rounded-2xl border border-line bg-white p-4">
      <div className="h-10 animate-pulse rounded-md bg-slate-100" />
      <div className="mt-4 space-y-2">
        {Array.from({ length: 8 }).map((_, index) => (
          <div key={index} className="h-12 animate-pulse rounded-md bg-slate-50" />
        ))}
      </div>
    </div>
  );
}
