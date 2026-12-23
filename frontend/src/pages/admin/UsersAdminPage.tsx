import { useMutation, useQueryClient } from '@tanstack/react-query';
import { KeyRound, MoreVertical, Pencil, Search, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Copyable } from '@/components/ui/copyable';
import { QueryState } from '@/components/ui/query-state';
import { useAdminUsers } from '@/hooks/queries';
import { useAuth } from '@/hooks/use-auth';
import { usePageTitle } from '@/hooks/use-page-title';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/lib/errors';
import { fullName, normalizePhone } from '@/lib/format';
import { lockBodyScroll } from '@/lib/lock-body-scroll';
import { isAdmin } from '@/lib/roles';
import { usersService } from '@/services/users.service';
import type { AdminUser, AdminUserRole } from '@/types/content';

const ROLES: AdminUserRole[] = ['admin', 'maintainer', 'consumer', 'viewer'];

const fieldClass =
  'mt-1 h-10 w-full rounded-md border border-line bg-white px-3 text-sm outline-none focus:border-brand focus:ring-4 focus:ring-brand/15';

function formatJoined(value?: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

function displayMobile(value?: string | null): string {
  if (!value?.trim()) return '—';
  const trimmed = value.trim();
  const digits = trimmed.replace(/\D/g, '');
  if (trimmed.startsWith('+91') && digits.length === 12) return digits.slice(2);
  return trimmed;
}

function roleLabel(role?: string | null): string {
  const cleaned = role?.replace(/[_-]+/g, ' ').trim();
  if (!cleaned) return '—';
  return cleaned.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function normalizeRole(role?: string | null): AdminUserRole {
  const value = role?.trim().toLowerCase();
  if (value === 'admin' || value === 'maintainer' || value === 'consumer' || value === 'viewer') {
    return value;
  }
  return 'consumer';
}

type EditForm = {
  first_name: string;
  last_name: string;
  email: string;
  mobile: string;
  role: AdminUserRole;
};

type CreateForm = EditForm & {
  password: string;
};

const blankEdit = (): EditForm => ({
  first_name: '',
  last_name: '',
  email: '',
  mobile: '',
  role: 'consumer',
});

const blankCreate = (): CreateForm => ({
  ...blankEdit(),
  password: '',
});

export function UsersAdminPage() {
  usePageTitle('User Management');
  const { user } = useAuth();
  const toast = useToast();
  const client = useQueryClient();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<AdminUserRole | ''>('');
  const [menuId, setMenuId] = useState<string | null>(null);
  const [editing, setEditing] = useState<AdminUser | null>(null);
  const [editForm, setEditForm] = useState<EditForm>(blankEdit());
  const [passwordUser, setPasswordUser] = useState<AdminUser | null>(null);
  const [password, setPassword] = useState('');
  const [creating, setCreating] = useState(false);
  const [createForm, setCreateForm] = useState<CreateForm>(blankCreate());
  const menuRef = useRef<HTMLDivElement>(null);

  const query = useAdminUsers(
    {
      role: roleFilter || undefined,
      search: search.trim() || undefined,
    },
    isAdmin(user?.role),
  );

  useEffect(() => {
    if (!menuId) return;
    function onPointerDown(event: PointerEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setMenuId(null);
    }
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [menuId]);

  useEffect(() => {
    if (!editing && !passwordUser && !creating) return;
    const unlock = lockBodyScroll();
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setEditing(null);
        setPasswordUser(null);
        setCreating(false);
      }
    }
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      unlock();
    };
  }, [editing, passwordUser, creating]);

  const rows = useMemo(() => query.data ?? [], [query.data]);

  async function refresh() {
    await client.invalidateQueries({ queryKey: ['admin', 'users'] });
  }

  const updateRole = useMutation({
    mutationFn: ({ id, role }: { id: string; role: AdminUserRole }) =>
      usersService.update(id, { role }),
    onSuccess: async () => {
      await refresh();
      toast('Role updated');
    },
    onError: (error) => toast(getErrorMessage(error), 'error'),
  });

  const saveEdit = useMutation({
    mutationFn: async () => {
      if (!editing) throw new Error('No user selected');
      const email = editForm.email.trim();
      if (!email) throw new Error('Email is required');
      const mobile = editForm.mobile.trim();
      return usersService.update(editing.id, {
        first_name: editForm.first_name.trim(),
        last_name: editForm.last_name.trim(),
        email,
        mobile: mobile ? normalizePhone(mobile) : '',
        role: editForm.role,
      });
    },
    onSuccess: async () => {
      setEditing(null);
      await refresh();
      toast('User updated');
    },
    onError: (error) => toast(getErrorMessage(error), 'error'),
  });

  const savePassword = useMutation({
    mutationFn: async () => {
      if (!passwordUser) throw new Error('No user selected');
      if (password.trim().length < 8) throw new Error('Password must be at least 8 characters');
      return usersService.updatePassword(passwordUser.id, { password: password.trim() });
    },
    onSuccess: async () => {
      setPasswordUser(null);
      setPassword('');
      toast('Password updated');
    },
    onError: (error) => toast(getErrorMessage(error), 'error'),
  });

  const createUser = useMutation({
    mutationFn: async () => {
      const email = createForm.email.trim();
      const passwordValue = createForm.password.trim();
      if (!email) throw new Error('Email is required');
      if (passwordValue.length < 8) throw new Error('Password must be at least 8 characters');
      const mobile = createForm.mobile.trim();
      return usersService.create({
        email,
        password: passwordValue,
        first_name: createForm.first_name.trim() || undefined,
        last_name: createForm.last_name.trim() || undefined,
        mobile: mobile ? normalizePhone(mobile) : undefined,
        role: createForm.role,
      });
    },
    onSuccess: async () => {
      setCreating(false);
      setCreateForm(blankCreate());
      await refresh();
      toast('User created');
    },
    onError: (error) => toast(getErrorMessage(error), 'error'),
  });

  const remove = useMutation({
    mutationFn: (id: string) => usersService.remove(id),
    onSuccess: async () => {
      setMenuId(null);
      await refresh();
      toast('User deleted');
    },
    onError: (error) => toast(getErrorMessage(error), 'error'),
  });

  async function openEdit(item: AdminUser) {
    setMenuId(null);
    try {
      const fresh = await usersService.get(item.id);
      setEditing(fresh);
      setEditForm({
        first_name: fresh.first_name ?? '',
        last_name: fresh.last_name ?? '',
        email: fresh.email ?? '',
        mobile: displayMobile(fresh.mobile) === '—' ? '' : displayMobile(fresh.mobile),
        role: normalizeRole(fresh.role),
      });
    } catch (error) {
      toast(getErrorMessage(error), 'error');
    }
  }

  function openPassword(item: AdminUser) {
    setMenuId(null);
    setPasswordUser(item);
    setPassword('');
  }

  if (!isAdmin(user?.role)) {
    return (
      <div className="mx-auto max-w-lg rounded-xl border border-line bg-white px-6 py-12 text-center">
        <h1 className="text-xl font-extrabold text-navy">Admin only</h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          User Management opens only for accounts whose role is admin.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-navy">User Management</h1>
          <p className="mt-1 text-sm text-muted">
            Search accounts, change roles, edit profiles, reset passwords, or remove users.
          </p>
        </div>
        <button
          type="button"
          className="inline-flex h-10 items-center justify-center rounded-md bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark"
          onClick={() => {
            setCreateForm(blankCreate());
            setCreating(true);
          }}
        >
          Add user
        </button>
      </div>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative block min-w-0 flex-1">
          <Search
            size={15}
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name, email, mobile.."
            aria-label="Search users"
            className="h-10 w-full rounded-md border border-line bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-brand focus:ring-4 focus:ring-brand/15"
          />
        </label>
        <label className="block text-sm font-semibold text-ink sm:w-44">
          <span className="sr-only">Filter by role</span>
          <select
            value={roleFilter}
            onChange={(event) => setRoleFilter(event.target.value as AdminUserRole | '')}
            className="h-10 w-full rounded-md border border-line bg-white px-3 text-sm font-semibold outline-none focus:border-brand focus:ring-4 focus:ring-brand/15"
          >
            <option value="">All roles</option>
            {ROLES.map((role) => (
              <option key={role} value={role}>
                {roleLabel(role)}
              </option>
            ))}
          </select>
        </label>
      </div>

      <section className="mt-5 overflow-hidden rounded-xl border border-line bg-white shadow-sm">
        <QueryState
          isLoading={query.isLoading}
          isError={query.isError}
          error={query.error}
          onRetry={() => void query.refetch()}
        >
          {rows.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[52rem] text-left text-sm">
                <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wide text-muted">
                  <tr>
                    <th className="px-4 py-3">#</th>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Mobile</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Joined</th>
                    <th className="px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((item, index) => {
                    const name = fullName(item.first_name, item.last_name);
                    const role = normalizeRole(item.role);
                    const menuOpen = menuId === item.id;
                    return (
                      <tr key={item.id} className="border-t border-line align-middle">
                        <td className="px-4 py-3 text-muted">{index + 1}</td>
                        <td className="px-4 py-3 font-semibold text-ink">
                          <Copyable value={name}>{name}</Copyable>
                        </td>
                        <td className="px-4 py-3 text-ink">
                          <Copyable value={item.email || ''}>{item.email || '—'}</Copyable>
                        </td>
                        <td className="px-4 py-3 text-ink">
                          <Copyable value={displayMobile(item.mobile)}>
                            {displayMobile(item.mobile)}
                          </Copyable>
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={role}
                            aria-label={`Role for ${name}`}
                            disabled={
                              updateRole.isPending && updateRole.variables?.id === item.id
                            }
                            className={cn(
                              'h-9 rounded-md border border-line bg-white px-2 text-sm font-semibold outline-none focus:border-brand focus:ring-4 focus:ring-brand/15',
                              role === 'admin' ? 'text-violet-700' : 'text-ink',
                            )}
                            onChange={(event) =>
                              updateRole.mutate({
                                id: item.id,
                                role: event.target.value as AdminUserRole,
                              })
                            }
                          >
                            {ROLES.map((option) => (
                              <option key={option} value={option}>
                                {roleLabel(option)}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-muted">
                          {formatJoined(item.created_at)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="relative" ref={menuOpen ? menuRef : undefined}>
                            <button
                              type="button"
                              aria-label={`Actions for ${name}`}
                              aria-expanded={menuOpen}
                              className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-slate-100 hover:text-ink"
                              onClick={() => setMenuId(menuOpen ? null : item.id)}
                            >
                              <MoreVertical size={16} />
                            </button>
                            {menuOpen ? (
                              <div className="absolute right-0 z-20 mt-1 w-48 overflow-hidden rounded-xl border border-line bg-white py-1 shadow-xl">
                                <button
                                  type="button"
                                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-semibold text-ink hover:bg-slate-50"
                                  onClick={() => void openEdit(item)}
                                >
                                  <Pencil size={15} />
                                  Edit user
                                </button>
                                <button
                                  type="button"
                                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-semibold text-ink hover:bg-slate-50"
                                  onClick={() => openPassword(item)}
                                >
                                  <KeyRound size={15} />
                                  Reset password
                                </button>
                                <Link
                                  to={`/admin/billing/users/${item.id}`}
                                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-semibold text-ink hover:bg-slate-50"
                                  onClick={() => setMenuId(null)}
                                >
                                  Billing
                                </Link>
                                <button
                                  type="button"
                                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-semibold text-rose-600 hover:bg-rose-50"
                                  disabled={remove.isPending}
                                  onClick={() => {
                                    const confirmed = window.confirm(
                                      `Delete ${name}? This removes the account and profile.`,
                                    );
                                    if (confirmed) remove.mutate(item.id);
                                  }}
                                >
                                  <Trash2 size={15} />
                                  Delete user
                                </button>
                              </div>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="px-4 py-12 text-center text-sm text-muted">
              {search.trim() || roleFilter
                ? 'No users match that search.'
                : 'No users found.'}
            </p>
          )}
        </QueryState>
      </section>

      {editing ? (
        <DialogShell title="Edit user" onClose={() => setEditing(null)}>
          <form
            className="space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              saveEdit.mutate();
            }}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-ink">
                First name
                <input
                  className={fieldClass}
                  value={editForm.first_name}
                  onChange={(event) =>
                    setEditForm({ ...editForm, first_name: event.target.value })
                  }
                />
              </label>
              <label className="block text-xs font-semibold text-ink">
                Last name
                <input
                  className={fieldClass}
                  value={editForm.last_name}
                  onChange={(event) =>
                    setEditForm({ ...editForm, last_name: event.target.value })
                  }
                />
              </label>
            </div>
            <label className="block text-xs font-semibold text-ink">
              Email
              <input
                className={fieldClass}
                type="email"
                required
                value={editForm.email}
                onChange={(event) => setEditForm({ ...editForm, email: event.target.value })}
              />
            </label>
            <label className="block text-xs font-semibold text-ink">
              Mobile
              <input
                className={fieldClass}
                value={editForm.mobile}
                placeholder="10-digit mobile"
                onChange={(event) => setEditForm({ ...editForm, mobile: event.target.value })}
              />
            </label>
            <label className="block text-xs font-semibold text-ink">
              Role
              <select
                className={fieldClass}
                value={editForm.role}
                onChange={(event) =>
                  setEditForm({ ...editForm, role: event.target.value as AdminUserRole })
                }
              >
                {ROLES.map((role) => (
                  <option key={role} value={role}>
                    {roleLabel(role)}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                className="h-9 rounded-md border border-line px-3 text-sm font-semibold text-ink hover:bg-slate-50"
                onClick={() => setEditing(null)}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saveEdit.isPending}
                className="h-9 rounded-md bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
              >
                {saveEdit.isPending ? 'Saving…' : 'Save'}
              </button>
            </div>
          </form>
        </DialogShell>
      ) : null}

      {passwordUser ? (
        <DialogShell
          title={`Reset password · ${fullName(passwordUser.first_name, passwordUser.last_name)}`}
          onClose={() => {
            setPasswordUser(null);
            setPassword('');
          }}
        >
          <form
            className="space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              savePassword.mutate();
            }}
          >
            <label className="block text-xs font-semibold text-ink">
              New password
              <input
                className={fieldClass}
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="At least 8 characters"
              />
            </label>
            <p className="text-xs leading-5 text-muted">
              Must include a lowercase letter, uppercase letter, number, and symbol.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                className="h-9 rounded-md border border-line px-3 text-sm font-semibold text-ink hover:bg-slate-50"
                onClick={() => {
                  setPasswordUser(null);
                  setPassword('');
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savePassword.isPending}
                className="h-9 rounded-md bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
              >
                {savePassword.isPending ? 'Saving…' : 'Update password'}
              </button>
            </div>
          </form>
        </DialogShell>
      ) : null}

      {creating ? (
        <DialogShell title="Add user" onClose={() => setCreating(false)}>
          <form
            className="space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              createUser.mutate();
            }}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-ink">
                First name
                <input
                  className={fieldClass}
                  value={createForm.first_name}
                  onChange={(event) =>
                    setCreateForm({ ...createForm, first_name: event.target.value })
                  }
                />
              </label>
              <label className="block text-xs font-semibold text-ink">
                Last name
                <input
                  className={fieldClass}
                  value={createForm.last_name}
                  onChange={(event) =>
                    setCreateForm({ ...createForm, last_name: event.target.value })
                  }
                />
              </label>
            </div>
            <label className="block text-xs font-semibold text-ink">
              Email *
              <input
                className={fieldClass}
                type="email"
                required
                value={createForm.email}
                onChange={(event) => setCreateForm({ ...createForm, email: event.target.value })}
              />
            </label>
            <label className="block text-xs font-semibold text-ink">
              Password *
              <input
                className={fieldClass}
                type="password"
                required
                minLength={8}
                value={createForm.password}
                onChange={(event) =>
                  setCreateForm({ ...createForm, password: event.target.value })
                }
              />
            </label>
            <label className="block text-xs font-semibold text-ink">
              Mobile
              <input
                className={fieldClass}
                value={createForm.mobile}
                placeholder="10-digit mobile"
                onChange={(event) => setCreateForm({ ...createForm, mobile: event.target.value })}
              />
            </label>
            <label className="block text-xs font-semibold text-ink">
              Role
              <select
                className={fieldClass}
                value={createForm.role}
                onChange={(event) =>
                  setCreateForm({ ...createForm, role: event.target.value as AdminUserRole })
                }
              >
                {ROLES.map((role) => (
                  <option key={role} value={role}>
                    {roleLabel(role)}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                className="h-9 rounded-md border border-line px-3 text-sm font-semibold text-ink hover:bg-slate-50"
                onClick={() => setCreating(false)}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createUser.isPending}
                className="h-9 rounded-md bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
              >
                {createUser.isPending ? 'Creating…' : 'Create user'}
              </button>
            </div>
          </form>
        </DialogShell>
      ) : null}
    </div>
  );
}

function DialogShell({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close dialog"
        className="absolute inset-0 bg-navy/40"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        className="relative z-10 w-full max-w-lg rounded-2xl border border-line bg-white p-5 shadow-xl sm:p-6"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 className="text-lg font-extrabold text-navy">{title}</h2>
          <button
            type="button"
            aria-label="Close"
            className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-slate-100"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
