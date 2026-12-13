export function isAdmin(role?: string | null): boolean {
  return role?.trim().toLowerCase() === 'admin';
}

export function isMaintainer(role?: string | null): boolean {
  return role?.trim().toLowerCase() === 'maintainer';
}

/** Admin or maintainer — desk tools like bookmarks / quick copy. */
export function isStaff(role?: string | null): boolean {
  const value = role?.trim().toLowerCase();
  return value === 'admin' || value === 'maintainer';
}

export function destinationFor(role: string | undefined, next: string | null): string {
  const safe =
    !!next &&
    next.startsWith('/') &&
    !next.startsWith('//') &&
    !next.startsWith('/login') &&
    !next.startsWith('/register') &&
    !next.startsWith('/forgot-password');

  if (isAdmin(role)) {
    return safe && next ? next : '/admin';
  }
  if (safe && next && !next.startsWith('/admin')) return next;
  return '/';
}
