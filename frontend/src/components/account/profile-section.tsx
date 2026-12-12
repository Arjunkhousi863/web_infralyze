import axios from 'axios';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/field';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { getErrorMessage } from '@/lib/errors';
import { fullName, initials, normalizePhone } from '@/lib/format';
import { authService } from '@/services/auth.service';

function formatProfileDate(value?: string | null): string {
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
  if (
    axios.isAxiosError(error) &&
    (error.response?.status === 404 || error.response?.status === 405)
  ) {
    return 'Account deletion is not available from the auth service yet.';
  }
  return getErrorMessage(error);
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
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-navy/40 px-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-dialog-title"
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="profile-dialog-title" className="text-lg font-bold text-ink">
          {title}
        </h2>
        {children}
      </div>
    </div>
  );
}

export function ProfileSection({ showRole = false }: { showRole?: boolean }) {
  const { user, updateProfile, forgotPassword, logout } = useAuth();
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
  const [deleting, setDeleting] = useState(false);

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

  async function confirmDelete() {
    setDeleting(true);
    try {
      await authService.deleteAccount();
      await logout();
      toast('Account deleted');
      navigate('/');
    } catch (error) {
      toast(deletionMessage(error), 'error');
      setDeleting(false);
    }
  }

  return (
    <section className="space-y-4">
      <h1 className="text-[1.7rem] font-bold tracking-tight text-ink">Profile</h1>

      <article className="flex flex-col gap-4 rounded-2xl border border-line bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <span className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-full bg-[linear-gradient(135deg,#2563eb_0%,#38bdf8_100%)] text-lg font-bold text-white">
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
            className="text-[15px] font-semibold text-brand hover:underline disabled:opacity-60"
            onClick={() => fileRef.current?.click()}
            disabled={uploadingPhoto}
          >
            {uploadingPhoto ? 'Uploading…' : 'Change photo'}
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
        <div className="text-sm leading-6 text-muted sm:text-right">
          <p>Member since {formatProfileDate(user.created_at)}</p>
          <p>Last sign-in {formatProfileDate(signedInAt)}</p>
        </div>
      </article>

      <form className="rounded-2xl border border-line bg-white" onSubmit={saveProfile}>
        <div className="divide-y divide-line">
          <div className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-sm text-muted">Name</span>
            {editing ? (
              <div className="grid w-full gap-2 sm:max-w-xs sm:grid-cols-2">
                <Input
                  aria-label="First name"
                  autoComplete="given-name"
                  value={firstName}
                  onChange={(event) => setFirstName(event.target.value)}
                />
                <Input
                  aria-label="Last name"
                  autoComplete="family-name"
                  value={lastName}
                  onChange={(event) => setLastName(event.target.value)}
                />
              </div>
            ) : (
              <span className="text-sm font-medium text-ink sm:text-right">
                {fullName(user.first_name, user.last_name)}
              </span>
            )}
          </div>
          <div className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-sm text-muted">Email</span>
            <span className="break-all text-sm font-medium text-ink sm:text-right">
              {user.email}
            </span>
          </div>
          <div className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-sm text-muted">Mobile</span>
            {editing ? (
              <Input
                aria-label="Mobile"
                autoComplete="tel"
                className="sm:max-w-xs"
                value={mobile}
                onChange={(event) => setMobile(event.target.value)}
              />
            ) : (
              <span className="text-sm font-medium text-ink sm:text-right">
                {displayMobile(user.mobile)}
              </span>
            )}
          </div>
          {showRole ? (
            <div className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-sm text-muted">Role</span>
              <span className="text-sm font-medium text-ink sm:text-right">
                {roleLabel(user.role)}
              </span>
            </div>
          ) : null}
        </div>
        {formError ? (
          <p className="px-5 pt-3 text-sm text-rose-600" role="alert">
            {formError}
          </p>
        ) : null}
        <div className="flex items-center justify-end gap-4 border-t border-line px-5 py-3">
          {editing ? (
            <>
              <button
                type="button"
                className="text-sm font-semibold text-muted hover:text-ink"
                onClick={cancelEdit}
                disabled={saving}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="text-sm font-semibold text-brand hover:underline disabled:opacity-60"
                disabled={saving}
              >
                {saving ? 'Saving…' : 'Save'}
              </button>
            </>
          ) : (
            <button
              type="button"
              className="text-sm font-semibold text-brand hover:underline"
              onClick={beginEdit}
            >
              Edit
            </button>
          )}
        </div>
      </form>

      <article className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-white px-5 py-4">
        <div>
          <p className="text-sm text-muted">Password</p>
          <p className="mt-1 tracking-[0.18em] text-ink" aria-hidden="true">
            ••••••••
          </p>
        </div>
        <button
          type="button"
          className="shrink-0 text-sm font-semibold text-brand hover:underline"
          onClick={() => setPasswordOpen(true)}
        >
          Change password
        </button>
      </article>

      <article className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-bold text-rose-600">Delete account</p>
            <p className="mt-0.5 text-sm text-rose-500">
              Permanently delete your account and everything you've uploaded.
            </p>
          </div>
          <button
            type="button"
            className="w-fit text-sm font-bold text-rose-600 hover:underline"
            onClick={() => setDeleteOpen(true)}
          >
            Delete account
          </button>
        </div>
      </article>

      {passwordOpen ? (
        <Modal
          title="Change password"
          onClose={() => {
            if (!sendingReset) setPasswordOpen(false);
          }}
        >
          <p className="mt-2 text-sm leading-6 text-muted">
            {user.email
              ? `We'll email a reset link to ${user.email}.`
              : 'This account has no email address, so a reset link cannot be sent.'}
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
              Send link
            </Button>
          </div>
        </Modal>
      ) : null}

      {deleteOpen ? (
        <Modal
          title="Delete account"
          onClose={() => {
            if (!deleting) setDeleteOpen(false);
          }}
        >
          <p className="mt-2 text-sm leading-6 text-muted">
            This permanently deletes your account and everything you've uploaded. This cannot be
            undone.
          </p>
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
            >
              Delete account
            </Button>
          </div>
        </Modal>
      ) : null}
    </section>
  );
}
