import { useEffect, type RefObject } from 'react';
import { useToast } from '@/hooks/use-toast';
import { copyText, textFromTarget } from '@/lib/clipboard';

/**
 * Double-click any table cell / [data-copyable] / [data-copy] field inside `rootRef`
 * to copy its value. Intended for admin / maintainer desks.
 */
export function useCopyOnDoubleClick(rootRef: RefObject<HTMLElement | null>, enabled = true) {
  const toast = useToast();

  useEffect(() => {
    if (!enabled) return;
    const root = rootRef.current;
    if (!root) return;

    async function onDblClick(event: MouseEvent) {
      const text = textFromTarget(event.target);
      if (!text?.trim()) return;
      // Avoid stealing double-click on buttons/links/editors.
      if (event.target instanceof HTMLElement) {
        if (event.target.closest('button, a, [contenteditable="true"], .ProseMirror')) return;
      }
      event.preventDefault();
      const ok = await copyText(text);
      toast(ok ? 'Copied' : 'Could not copy', ok ? 'success' : 'error');
    }

    root.addEventListener('dblclick', onDblClick);
    return () => root.removeEventListener('dblclick', onDblClick);
  }, [enabled, rootRef, toast]);
}
