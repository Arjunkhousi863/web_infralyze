export type WorkspaceBookmark = {
  path: string;
  label: string;
  createdAt: string;
};

const PREFIX = 'infralyze.workspace_bookmarks';

function storageKey(userId: string): string {
  return `${PREFIX}:${userId}`;
}

function readRaw(userId: string): WorkspaceBookmark[] {
  try {
    const raw = localStorage.getItem(storageKey(userId));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is WorkspaceBookmark => {
        if (!item || typeof item !== 'object') return false;
        const row = item as Record<string, unknown>;
        return typeof row.path === 'string' && typeof row.label === 'string';
      })
      .map((item) => ({
        path: item.path,
        label: item.label,
        createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
      }));
  } catch {
    return [];
  }
}

function writeRaw(userId: string, items: WorkspaceBookmark[]): void {
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(items.slice(0, 40)));
  } catch {
    // Ignore quota / private mode failures.
  }
}

export function listBookmarks(userId: string): WorkspaceBookmark[] {
  return readRaw(userId);
}

export function isBookmarked(userId: string, path: string): boolean {
  return readRaw(userId).some((item) => item.path === path);
}

export function addBookmark(
  userId: string,
  input: { path: string; label: string },
): WorkspaceBookmark[] {
  const path = input.path.trim() || '/';
  const label = input.label.trim() || path;
  const current = readRaw(userId).filter((item) => item.path !== path);
  const next = [
    { path, label, createdAt: new Date().toISOString() },
    ...current,
  ];
  writeRaw(userId, next);
  return next;
}

export function removeBookmark(userId: string, path: string): WorkspaceBookmark[] {
  const next = readRaw(userId).filter((item) => item.path !== path);
  writeRaw(userId, next);
  return next;
}

export function toggleBookmark(
  userId: string,
  input: { path: string; label: string },
): { items: WorkspaceBookmark[]; added: boolean } {
  if (isBookmarked(userId, input.path)) {
    return { items: removeBookmark(userId, input.path), added: false };
  }
  return { items: addBookmark(userId, input), added: true };
}
