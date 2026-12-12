export function isAdmin(role?: string | null): boolean {
  return role?.trim().toLowerCase() === 'admin';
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
