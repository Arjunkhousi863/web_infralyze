import { useCallback, useEffect, useState } from 'react';
import {
  addBookmark,
  listBookmarks,
  removeBookmark,
  toggleBookmark,
  type WorkspaceBookmark,
} from '@/lib/bookmarks';
import { useAuth } from '@/hooks/use-auth';

export function useBookmarks() {
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const [items, setItems] = useState<WorkspaceBookmark[]>([]);

  useEffect(() => {
    if (!userId) {
      setItems([]);
      return;
    }
    setItems(listBookmarks(userId));
  }, [userId]);

  const refresh = useCallback(() => {
    if (!userId) {
      setItems([]);
      return;
    }
    setItems(listBookmarks(userId));
  }, [userId]);

  const add = useCallback(
    (path: string, label: string) => {
      if (!userId) return;
      setItems(addBookmark(userId, { path, label }));
    },
    [userId],
  );

  const remove = useCallback(
    (path: string) => {
      if (!userId) return;
      setItems(removeBookmark(userId, path));
    },
    [userId],
  );

  const toggle = useCallback(
    (path: string, label: string) => {
      if (!userId) return { added: false };
      const result = toggleBookmark(userId, { path, label });
      setItems(result.items);
      return { added: result.added };
    },
    [userId],
  );

  const has = useCallback(
    (path: string) => items.some((item) => item.path === path),
    [items],
  );

  return {
    enabled: Boolean(userId),
    items,
    has,
    add,
    remove,
    toggle,
    refresh,
  };
}
