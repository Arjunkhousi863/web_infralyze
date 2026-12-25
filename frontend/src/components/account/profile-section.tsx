import axios from 'axios';
import {
  CalendarDays,
  Camera,
  Clock,
  KeyRound,
  Lock,
  LogIn,
  Mail,
  Monitor,
  Pencil,
  Phone,
  ShieldCheck,
  Trash2,
  TriangleAlert,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Field, FormBanner, Input } from '@/components/ui/field';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/cn';
import { getErrorMessage, getHttpStatus } from '@/lib/errors';
import { fullName, initials, normalizePhone } from '@/lib/format';
import { isSessionReplacedError } from '@/lib/http';

const DELETE_CONFIRMATION = 'DELETE';

function formatProfileDate(value?: string | null, withTime = false): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    ...(withTime ? { hour: 'numeric', minute: '2-digit' } : {}),
  }).format(date);
}

function displayMobile(value?: string | null): string {
  if (!value?.trim()) return '';
  const trimmed = value.trim();
  const digits = trimmed.replace(/\D/g, '');
  if (trimmed.startsWith('+91') && digits.length === 12)
    return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  return trimmed;
}

function titleCase(value?: string | null): string {
  const cleaned = value?.replace(/[_-]+/g, ' ').trim();
  if (!cleaned) return '';
  return cleaned.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function methodLabel(method?: string | null): string {
  const key = method?.toLowerCase() ?? '';
  if (!key) return '';
  if (key.includes('google')) return 'Google';
  if (key.includes('phone') || key.includes('otp') || key.includes('whatsapp'))
    return 'WhatsApp OTP';
  if (key.includes('email') || key.includes('password')) return 'Email and password';
  return titleCase(method);
}

function deviceLabel(userAgent?: string | null): string {
  if (!userAgent) return '';
  const browser = /Edg\//.test(userAgent)
    ? 'Edge'
    : /OPR\//.test(userAgent)
      ? 'Opera'
      : /Chrome\//.test(userAgent)
        ? 'Chrome'
        : /Firefox\//.test(userAgent)
          ? 'Firefox'
          : /Safari\//.test(userAgent)
            ? 'Safari'
            : '';
  const os = /Windows/.test(userAgent)
    ? 'Windows'
    : /Android/.test(userAgent)
      ? 'Android'
      : /iPhone|iPad/.test(userAgent)
        ? 'iOS'
        : /Mac OS X/.test(userAgent)
          ? 'macOS'
          : /Linux/.test(userAgent)
            ? 'Linux'
            : '';
  return [browser, os].filter(Boolean).join(' on ');
}

function avatarSrc(path?: string | null): string | null {
  if (!path) return null;
  if (
    path.startsWith('data:image/') ||
    path.startsWith('http://') ||
    path.startsWith('https://') ||
    path.startsWith('/')
  ) {
    return path;
  }
  return null;
}

function deletionMessage(error: unknown): string {
  const status = getHttpStatus(error);
  const detail = axios.isAxiosError(error) ? error.response?.data?.detail : undefined;
  if (typeof detail === 'string' && detail.trim()) return detail;
  if (status === 403) return 'Admin accounts cannot be deleted.';
  if (status === 409) {
    return 'Your account cannot be deleted right now because no admin is available to keep shared content. Contact support.';
  }
  if (!axios.isAxiosError(error) || !error.response) return getErrorMessage(error);
  return 'We could not delete your account. Please try again.';
}

function readAvatarFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const max = 256;
      const scale = Math.min(max / image.width, max / image.height, 1);
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const context = canvas.getContext('2d');
      URL.revokeObjectURL(url);
      if (!context) {
        reject(new Error('Could not read that image.'));
        return;
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not read that image.'));
    };
    image.src = url;
  });
}

function Modal({
  title,
  icon: Icon,
  tone = 'default',
  children,
  onClose,
}: {
  title: string;
  icon: LucideIcon;
  tone?: 'default' | 'danger';
  children: ReactNode;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-navy/40 px-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-dialog-title"
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl ring-1 ring-black/5"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start gap-4">
          <span
            className={cn(
              'grid h-10 w-10 shrink-0 place-items-center rounded-full',
              tone === 'danger' ? 'bg-rose-50 text-rose-600' : 'bg-brand/10 text-brand',
            )}
          >
            <Icon size={20} />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="profile-dialog-title" className="text-base font-bold text-ink">
              {title}
            </h2>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

function CardHeader({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
      <div className="min-w-0">
        <h2 className="text-[15px] font-bold text-ink">{title}</h2>
        <p className="mt-0.5 text-sm text-muted">{description}</p>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

function InfoItem({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  hint?: ReactNode;
}) {
  return (
    <div className="flex gap-3">
      <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-surface text-muted ring-1 ring-line">
        <Icon size={16} />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>
        <div className="mt-0.5 break-words text-sm font-semibold text-ink">{value}</div>
        {hint ? <p className="mt-0.5 text-xs text-muted">{hint}</p> : null}
      </div>
    </div>
  );
}

function SecurityRow({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
      <div className="flex min-w-0 gap-3">
        <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-surface text-muted ring-1 ring-line">
          <Icon size={16} />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink">{title}</p>
          <p className="mt-0.5 text-sm text-muted">{description}</p>
        </div>
      </div>
      {action ? <div className="shrink-0 sm:pl-4">{action}</div> : null}
    </div>
  );
}

function NotSet() {
  return <span className="font-medium text-slate-400">Not added</span>;
}

export function ProfileSection({
  showRole = false,
  aside,
}: {
  showRole?: boolean;
  aside?: ReactNode;
}) {
  const { user, updateProfile, forgotPassword, deleteAccount } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [localPhoto, setLocalPhoto] = useState<string | null>(null);
  const [photoFailed, setPhotoFailed] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [mobile, setMobile] = useState('');
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteText, setDeleteText] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    setPhotoFailed(false);
    if (!user?.id) {
      setLocalPhoto(null);
      return;
    }
    try {
      setLocalPhoto(localStorage.getItem(`infralyze-avatar:${user.id}`));
    } catch {
      setLocalPhoto(null);
    }
  }, [user?.id, user?.avatar_path]);

  useEffect(() => {
    if (!passwordOpen && !deleteOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape' || sendingReset || deleting) return;
      setPasswordOpen(false);
      setDeleteOpen(false);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [passwordOpen, deleteOpen, sendingReset, deleting]);

  if (!user) return null;

  const photo = photoFailed ? null : localPhoto || avatarSrc(user.avatar_path);
  const signedInAt = user.last_login?.last_sign_in_at ?? user.last_login?.last_event_at;
  const signInMethod = methodLabel(user.last_login?.method ?? user.login_method);
  const device = deviceLabel(user.last_login?.user_agent);
  const name = fullName(user.first_name, user.last_name);
  const mobileText = displayMobile(user.mobile);
  const canDeleteAccount = user.role?.toLowerCase() !== 'admin';

  function beginEdit() {
    setFirstName(user?.first_name ?? '');
    setLastName(user?.last_name ?? '');
    setMobile(user?.mobile ?? '');
    setFormError(null);
    setEditing(true);
  }

  function cancelEdit() {
    setEditing(false);
    setFormError(null);
  }

  async function saveProfile(event: FormEvent) {
    event.preventDefault();
    const nextFirst = firstName.trim();
    const nextLast = lastName.trim();
    const nextMobile = normalizePhone(mobile);
    if (!nextFirst || !nextLast) {
      setFormError('Enter your first and last name.');
      return;
    }
    if (nextMobile.length < 8) {
      setFormError('Enter a mobile number.');
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      await updateProfile({
        first_name: nextFirst,
        last_name: nextLast,
        mobile: nextMobile,
      });
      setEditing(false);
      toast('Profile saved');
    } catch (error) {
      setFormError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  async function onPhoto(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast('Choose an image file.', 'error');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast('Choose an image smaller than 8 MB.', 'error');
      return;
    }
    if (!user) return;
    setUploadingPhoto(true);
    try {
      const avatar = await readAvatarFile(file);
      localStorage.setItem(`infralyze-avatar:${user.id}`, avatar);
      setLocalPhoto(avatar);
      setPhotoFailed(false);
      toast('Photo updated');
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not read that image.', 'error');
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function sendReset() {
    if (!user?.email) return;
    setSendingReset(true);
    try {
      const response = await forgotPassword(user.email);
      setPasswordOpen(false);
      toast(response.message || 'Password reset link sent');
    } catch (error) {
      toast(getErrorMessage(error), 'error');
    } finally {
      setSendingReset(false);
    }
  }

  function openDelete() {
    setDeleteText('');
    setDeleteError(null);
    setDeleteOpen(true);
  }

  async function confirmDelete() {
    if (deleting) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteAccount();
      navigate('/login', { replace: true });
    } catch (error) {
      const status = getHttpStatus(error);
      if (status === 401 || status === 404) {
        if (!isSessionReplacedError(error)) {
          toast(
            status === 404
              ? 'This account no longer exists. Please log in again.'
              : 'Your session has ended. Please log in again.',
            'error',
          );
        }
        navigate('/login', { replace: true });
        return;
      }
      setDeleteError(deletionMessage(error));
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-navy sm:text-[1.75rem]">
          Account settings
        </h1>
        <p className="mt-1 text-sm text-muted">
          Manage your profile, sign-in details, and account security.
        </p>
      </header>

      <div
        className={cn(
          'grid items-start gap-6',
          Boolean(aside) && 'lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_24rem]',
        )}
      >
        <div className="min-w-0 space-y-6">
          <article className="overflow-hidden rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div
              aria-hidden="true"
              className="relative h-24 bg-[linear-gradient(120deg,#0b1b4a_0%,#1d4ed8_60%,#0284c7_100%)] sm:h-28"
            >
              <div className="bg-grid-dark absolute inset-0" />
            </div>
            <div className="px-5 pb-5 sm:px-6 sm:pb-6">
              <div className="-mt-10 flex flex-col gap-4 sm:-mt-12 sm:flex-row sm:items-end sm:justify-between">
                <div className="flex items-end gap-4">
                  <div className="relative shrink-0">
                    <span className="grid h-20 w-20 place-items-center overflow-hidden rounded-full bg-[linear-gradient(135deg,#2563eb_0%,#38bdf8_100%)] text-2xl font-bold text-white ring-4 ring-white sm:h-24 sm:w-24 sm:text-3xl">
                      {photo ? (
                        <img
                          src={photo}
                          alt=""
                          className="h-full w-full object-cover"
                          onError={() => setPhotoFailed(true)}
                        />
                      ) : (
                        initials(user.first_name, user.last_name)
                      )}
                    </span>
                    <button
                      type="button"
                      aria-label="Change profile photo"
                      title="Change photo"
                      className="absolute bottom-0.5 right-0.5 grid h-8 w-8 place-items-center rounded-full border border-line bg-white text-ink shadow-sm transition hover:bg-slate-50 disabled:opacity-60"
                      onClick={() => fileRef.current?.click()}
                      disabled={uploadingPhoto}
                    >
                      <Camera size={15} />
                    </button>
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      aria-label="Profile photo"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        event.target.value = '';
                        void onPhoto(file);
                      }}
                    />
                  </div>
                  <div className="min-w-0 pb-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-xl font-bold text-ink">{name}</p>
                      {showRole && user.role ? (
                        <span className="rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-semibold text-brand ring-1 ring-brand/20">
                          {titleCase(user.role)}
                        </span>
                      ) : null}
                    </div>
                    <p className="truncate text-sm text-muted">{user.email}</p>
                  </div>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  className="w-fit"
                  onClick={() => fileRef.current?.click()}
                  loading={uploadingPhoto}
                >
                  {uploadingPhoto ? 'Uploading…' : 'Change photo'}
                </Button>
              </div>

              <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-3 border-t border-line pt-5">
                <div className="flex items-center gap-2.5 text-sm">
                  <CalendarDays size={16} className="text-muted" />
                  <dt className="text-muted">Member since</dt>
                  <dd className="font-semibold text-ink">{formatProfileDate(user.created_at)}</dd>
                </div>
                <div className="flex items-center gap-2.5 text-sm">
                  <Clock size={16} className="text-muted" />
                  <dt className="text-muted">Last sign-in</dt>
                  <dd className="font-semibold text-ink">{formatProfileDate(signedInAt)}</dd>
                </div>
                {signInMethod ? (
                  <div className="flex items-center gap-2.5 text-sm">
                    <LogIn size={16} className="text-muted" />
                    <dt className="text-muted">Signed in with</dt>
                    <dd className="font-semibold text-ink">{signInMethod}</dd>
                  </div>
                ) : null}
              </dl>
            </div>
          </article>

          <form
            className="rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
            onSubmit={saveProfile}
            noValidate
          >
            <CardHeader
              title="Personal information"
              description="Your name and contact details as they appear across Infralyze."
              action={
                !editing ? (
                  <Button variant="secondary" size="sm" onClick={beginEdit}>
                    <Pencil size={14} /> Edit
                  </Button>
                ) : null
              }
            />

            {editing ? (
              <div className="space-y-4 px-5 py-5 sm:px-6">
                <FormBanner message={formError} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="First name" htmlFor="profile-first">
                    <Input
                      id="profile-first"
                      autoComplete="given-name"
                      value={firstName}
                      onChange={(event) => setFirstName(event.target.value)}
                      autoFocus
                    />
                  </Field>
                  <Field label="Last name" htmlFor="profile-last">
                    <Input
                      id="profile-last"
                      autoComplete="family-name"
                      value={lastName}
                      onChange={(event) => setLastName(event.target.value)}
                    />
                  </Field>
                </div>
                <Field
                  label="Email"
                  htmlFor="profile-email"
                  hint="Email is your sign-in ID and can't be changed here."
                >
                  <div className="relative">
                    <Input
                      id="profile-email"
                      value={user.email}
                      readOnly
                      disabled
                      className="cursor-not-allowed bg-surface pr-9 text-muted"
                    />
                    <Lock
                      size={15}
                      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                  </div>
                </Field>
                <Field
                  label="Mobile"
                  htmlFor="profile-mobile"
                  hint="10-digit Indian mobile, or include the country code."
                >
                  <Input
                    id="profile-mobile"
                    type="tel"
                    autoComplete="tel"
                    placeholder="9876543210"
                    value={mobile}
                    onChange={(event) => setMobile(event.target.value)}
                  />
                </Field>
              </div>
            ) : (
              <div className="grid gap-5 px-5 py-5 sm:grid-cols-2 sm:px-6">
                <InfoItem icon={UserRound} label="Full name" value={name} />
                <InfoItem icon={Mail} label="Email" value={user.email || <NotSet />} />
                <InfoItem icon={Phone} label="Mobile" value={mobileText || <NotSet />} />
                {showRole ? (
                  <InfoItem icon={ShieldCheck} label="Role" value={titleCase(user.role) || '—'} />
                ) : null}
              </div>
            )}

            {editing ? (
              <div className="flex items-center justify-end gap-2 rounded-b-2xl border-t border-line bg-surface/60 px-5 py-3 sm:px-6">
                <Button variant="secondary" size="sm" onClick={cancelEdit} disabled={saving}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" loading={saving}>
                  Save changes
                </Button>
              </div>
            ) : null}
          </form>

          <div className="rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <CardHeader
              title="Sign-in & security"
              description="Keep your account secure and review your most recent sign-in."
            />
            <div className="divide-y divide-line">
              <SecurityRow
                icon={KeyRound}
                title="Password"
                description="Reset your password with a secure link sent to your email."
                action={
                  <Button variant="secondary" size="sm" onClick={() => setPasswordOpen(true)}>
                    Change password
                  </Button>
                }
              />
              <SecurityRow
                icon={Monitor}
                title="Last sign-in"
                description={
                  signedInAt
                    ? [
                        formatProfileDate(signedInAt, true),
                        device,
                        signInMethod && `via ${signInMethod}`,
                      ]
                        .filter(Boolean)
                        .join(' · ')
                    : 'No sign-in activity recorded yet.'
                }
              />
            </div>
          </div>
        </div>

        {aside ? <aside className="min-w-0 lg:sticky lg:top-24">{aside}</aside> : null}
      </div>

      {canDeleteAccount ? (
        <section className="overflow-hidden rounded-2xl border border-rose-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex flex-col gap-4 border-l-4 border-rose-500 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="flex min-w-0 gap-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-rose-50 text-rose-600 ring-1 ring-rose-100">
                <Trash2 size={18} />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wide text-rose-600">
                  Danger zone
                </p>
                <h2 className="mt-0.5 text-base font-bold text-ink">Delete account</h2>
                <p className="mt-1 max-w-2xl text-sm leading-6 text-muted">
                  Permanently delete your account, login, profile, quiz history, and plan access.
                  Payment records are kept for billing history. This cannot be undone.
                </p>
              </div>
            </div>
            <Button variant="danger" className="w-full shrink-0 sm:w-auto" onClick={openDelete}>
              <Trash2 size={16} /> Delete account
            </Button>
          </div>
        </section>
      ) : null}

      {passwordOpen ? (
        <Modal
          title="Change password"
          icon={KeyRound}
          onClose={() => {
            if (!sendingReset) setPasswordOpen(false);
          }}
        >
          <p className="mt-1.5 text-sm leading-6 text-muted">
            {user.email ? (
              <>
                We'll email a secure reset link to{' '}
                <span className="font-semibold text-ink">{user.email}</span>. The link expires after
                a short time.
              </>
            ) : (
              'This account has no email address, so a reset link cannot be sent.'
            )}
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setPasswordOpen(false)}
              disabled={sendingReset}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={() => void sendReset()}
              loading={sendingReset}
              disabled={!user.email}
            >
              Send reset link
            </Button>
          </div>
        </Modal>
      ) : null}

      {deleteOpen && canDeleteAccount ? (
        <Modal
          title="Delete account?"
          icon={TriangleAlert}
          tone="danger"
          onClose={() => {
            if (!deleting) setDeleteOpen(false);
          }}
        >
          <p className="mt-1.5 text-sm leading-6 text-muted">
            This will permanently delete your account, login, profile, quiz history, and plan
            access. Payment records are kept for billing history. This cannot be undone.
          </p>
          {deleteError ? (
            <div className="mt-4">
              <FormBanner message={deleteError} />
            </div>
          ) : null}
          <div className="mt-4">
            <Field label={`Type ${DELETE_CONFIRMATION} to confirm`} htmlFor="delete-confirm">
              <Input
                id="delete-confirm"
                autoComplete="off"
                value={deleteText}
                onChange={(event) => setDeleteText(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && deleteText.trim() === DELETE_CONFIRMATION) {
                    void confirmDelete();
                  }
                }}
                disabled={deleting}
                autoFocus
              />
            </Field>
          </div>
          <div className="mt-5 flex justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setDeleteOpen(false)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => void confirmDelete()}
              loading={deleting}
              disabled={deleteText.trim() !== DELETE_CONFIRMATION}
            >
              Delete account
            </Button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
