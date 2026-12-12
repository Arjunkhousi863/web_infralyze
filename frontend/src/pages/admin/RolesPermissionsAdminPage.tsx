import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { QueryState } from '@/components/ui/query-state';
import { Spinner } from '@/components/ui/spinner';
import { queryKeys, useAdminRolePermissions } from '@/hooks/queries';
import { usePageTitle } from '@/hooks/use-page-title';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/lib/errors';
import { rolePermissionsService } from '@/services/role-permissions.service';
import type {
  EditableRole,
  RolePermissionGrants,
  RolePermissionItem,
} from '@/types/role-permissions';

const EDITABLE_ROLES: EditableRole[] = ['guest', 'viewer', 'consumer', 'maintainer'];
const DISPLAY_ROLES = [...EDITABLE_ROLES, 'admin'] as const;

/** Display-only options guests may be granted (by API key or label). */
const GUEST_EDITABLE = new Set(
  [
    'browse_labs',
    'browse labs',
    'browse labs (also shows the labs nav link)',
    'see_chapter_descriptions',
    'see chapter descriptions',
    'see chapter descriptions in the list',
    'see_chapter_date_added',
    'see chapter date added',
    'see chapter "date added"',
    'see_chapter_item_date_added',
    'see chapter item date added',
    'see chapter item "date added"',
  ].map((value) => normalizePermissionKey(value)),
);

function normalizePermissionKey(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/[“”"]/g, '"')
    .replace(/\s+/g, ' ');
}

function roleLabel(role: string): string {
  return role.replace(/[_-]+/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function permissionLabel(permission: string): string {
  const trimmed = permission.trim();
  if (!trimmed) return permission;
  if (/\s/.test(trimmed) || /[A-Z]/.test(trimmed)) return trimmed;
  return trimmed
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function cloneGrants(grants: RolePermissionGrants): RolePermissionGrants {
  const next: RolePermissionGrants = {};
  for (const role of EDITABLE_ROLES) {
    next[role] = [...(grants[role] ?? [])];
  }
  return next;
}

function samePermissionLists(a: string[] = [], b: string[] = []): boolean {
  if (a.length !== b.length) return false;
  const left = [...a].sort();
  const right = [...b].sort();
  return left.every((value, index) => value === right[index]);
}

function grantsEqual(a: RolePermissionGrants, b: RolePermissionGrants): boolean {
  return EDITABLE_ROLES.every((role) => samePermissionLists(a[role], b[role]));
}

function groupPermissions(items: RolePermissionItem[]) {
  const order: string[] = [];
  const map = new Map<string, RolePermissionItem[]>();
  for (const item of items) {
    const group = item.group?.trim() || 'Other';
    if (!map.has(group)) {
      map.set(group, []);
      order.push(group);
    }
    map.get(group)!.push(item);
  }
  return order.map((group) => ({ group, items: map.get(group)! }));
}

function isGuestEditable(permission: string, guestGrants: string[]): boolean {
  if (guestGrants.includes(permission)) return true;
  return GUEST_EDITABLE.has(normalizePermissionKey(permission));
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

export function RolesPermissionsAdminPage() {
  usePageTitle('Roles & Permissions');
  const query = useAdminRolePermissions();
  const toast = useToast();
  const client = useQueryClient();
  const [draft, setDraft] = useState<RolePermissionGrants>({});
  const [baseline, setBaseline] = useState<RolePermissionGrants>({});
  const [defaults, setDefaults] = useState<RolePermissionGrants | null>(null);

  useEffect(() => {
    if (!query.data) return;
    const next = cloneGrants(query.data.grants);
    setDraft(next);
    setBaseline(cloneGrants(query.data.grants));
  }, [query.data]);

  const dirty = useMemo(() => !grantsEqual(draft, baseline), [draft, baseline]);
  const groups = useMemo(
    () => groupPermissions(query.data?.permissions ?? []),
    [query.data?.permissions],
  );

  const save = useMutation({
    mutationFn: async () => {
      let latest = query.data;
      for (const role of EDITABLE_ROLES) {
        if (samePermissionLists(draft[role], baseline[role])) continue;
        latest = await rolePermissionsService.adminSave({
          role,
          permissions: draft[role] ?? [],
        });
      }
      return latest;
    },
    onSuccess: async (latest) => {
      if (latest) {
        client.setQueryData(queryKeys.adminRolePermissions, latest);
        const next = cloneGrants(latest.grants);
        setDraft(next);
        setBaseline(cloneGrants(latest.grants));
      } else {
        await client.invalidateQueries({ queryKey: queryKeys.adminRolePermissions });
      }
      toast('Permissions saved');
    },
    onError: (error) => toast(getErrorMessage(error), 'error'),
  });

  const reset = useMutation({
    mutationFn: async () => {
      if (defaults) return cloneGrants(defaults);

      const previous = cloneGrants(baseline);
      const result = await rolePermissionsService.adminReset();
      const filled = cloneGrants(result.grants);

      // API may persist defaults; put the previous grants back so only Save applies.
      for (const role of EDITABLE_ROLES) {
        if (!samePermissionLists(previous[role], filled[role])) {
          await rolePermissionsService.adminSave({
            role,
            permissions: previous[role] ?? [],
          });
        }
      }

      setDefaults(filled);
      return filled;
    },
    onSuccess: (filled) => {
      setDraft(cloneGrants(filled));
      toast('Defaults loaded into the table. Save to apply.');
    },
    onError: (error) => toast(getErrorMessage(error), 'error'),
  });

  function cancelChanges() {
    setDraft(cloneGrants(baseline));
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

      <QueryState
        isLoading={query.isLoading}
        isError={query.isError}
        error={query.error}
        onRetry={() => void query.refetch()}
      >
        <div className="mt-6 overflow-x-auto rounded-2xl border border-line bg-white">
          <table className="min-w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-line bg-slate-50/80 text-left">
                <th className="px-4 py-3 font-bold text-navy">Permission</th>
                {DISPLAY_ROLES.map((role) => (
                  <th
                    key={role}
                    className="w-28 px-3 py-3 text-center font-bold text-navy sm:w-32"
                  >
                    {roleLabel(role)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {groups.map(({ group, items }) => (
                <GroupRows
                  key={group}
                  group={group}
                  items={items}
                  draft={draft}
                  onToggle={(role, permission, enabled) =>
                    setDraft((current) => toggleGrant(current, role, permission, enabled))
                  }
                />
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <button
            type="button"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-navy px-4 text-sm font-semibold text-white hover:bg-navy/90 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={!dirty || save.isPending}
            onClick={() => save.mutate()}
          >
            {save.isPending ? <Spinner className="h-4 w-4" /> : null}
            Save permissions
          </button>
          <button
            type="button"
            className="inline-flex h-10 items-center justify-center rounded-md border border-line bg-white px-4 text-sm font-semibold text-ink hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={!dirty || save.isPending}
            onClick={cancelChanges}
          >
            Cancel changes
          </button>
          <button
            type="button"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-line bg-white px-4 text-sm font-semibold text-ink hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={save.isPending || reset.isPending}
            onClick={() => reset.mutate()}
          >
            {reset.isPending ? <Spinner className="h-4 w-4" /> : null}
            Reset to defaults
          </button>
          <p className="text-xs text-muted sm:ml-1">
            Reset to defaults only fills the table. Nothing changes until you save.
          </p>
        </div>
      </QueryState>
    </div>
  );
}

function GroupRows({
  group,
  items,
  draft,
  onToggle,
}: {
  group: string;
  items: RolePermissionItem[];
  draft: RolePermissionGrants;
  onToggle: (role: EditableRole, permission: string, enabled: boolean) => void;
}) {
  return (
    <>
      <tr className="border-b border-line bg-slate-50/60">
        <td
          colSpan={1 + DISPLAY_ROLES.length}
          className="px-4 py-2 text-[11px] font-bold uppercase tracking-[0.14em] text-muted"
        >
          {group}
        </td>
      </tr>
      {items.map((item) => (
        <tr key={item.permission} className="border-b border-line last:border-b-0">
          <td className="px-4 py-2.5 text-ink">{permissionLabel(item.permission)}</td>
          {DISPLAY_ROLES.map((role) => {
            if (role === 'admin') {
              return (
                <td key={role} className="px-3 py-2.5 text-center">
                  <PermissionCheck checked disabled ariaLabel={`Admin: ${item.permission}`} />
                </td>
              );
            }
            if (role === 'guest' && !isGuestEditable(item.permission, draft.guest ?? [])) {
              return (
                <td key={role} className="px-3 py-2.5 text-center text-muted">
                  —
                </td>
              );
            }
            const checked = hasGrant(draft, role, item.permission);
            return (
              <td key={role} className="px-3 py-2.5 text-center">
                <PermissionCheck
                  checked={checked}
                  ariaLabel={`${roleLabel(role)}: ${item.permission}`}
                  onChange={(enabled) => onToggle(role, item.permission, enabled)}
                />
              </td>
            );
          })}
        </tr>
      ))}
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
