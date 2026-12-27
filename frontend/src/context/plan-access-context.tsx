import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { PlanAccessContext } from '@/context/plan-access-state';
import { useAuth } from '@/hooks/use-auth';
import { billingService } from '@/services/billing.service';
import { clearCircularCache } from '@/services/circulars.service';
import { clearSearchCache } from '@/services/global-search';

const CONTENT_QUERY_PREFIXES = [
  'labs',
  'lab',
  'circulars',
  'chapters',
  'chapter',
  'chapter-items',
  'chapter-item',
  'chapter-item-tests',
  'tests',
  'acceptance-criteria',
  'standard-materials',
  'project-categories',
  'search',
  'material-tests',
];

export function PlanAccessProvider({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const client = useQueryClient();
  const signedIn = status === 'authenticated';
  const settledAccess = useRef<string | null>(null);

  const query = useQuery({
    queryKey: ['billing', 'viewer-access', signedIn ? 'user' : 'guest'],
    enabled: status !== 'loading',
    queryFn: () => (signedIn ? billingService.myAccess() : billingService.guestAccess()),
    retry: false,
  });

  useEffect(() => {
    if (status === 'loading') return;
    const next = signedIn ? 'user' : 'guest';
    if (settledAccess.current === null) {
      settledAccess.current = next;
      return;
    }
    if (settledAccess.current === next) return;
    settledAccess.current = next;
    clearCircularCache();
    clearSearchCache();
    void client.invalidateQueries({
      predicate: (item) => CONTENT_QUERY_PREFIXES.includes(String(item.queryKey[0])),
    });
  }, [client, signedIn, status]);

  const lockedSections = query.data?.locked_sections ?? [];
  const unlockedSections = query.data?.unlocked_sections ?? [];

  const refresh = useCallback(async () => {
    clearCircularCache();
    clearSearchCache();
    await client.invalidateQueries({ queryKey: ['billing', 'viewer-access'] });
    await client.invalidateQueries({ queryKey: ['billing', 'access'] });
    await client.invalidateQueries({
      predicate: (item) => CONTENT_QUERY_PREFIXES.includes(String(item.queryKey[0])),
    });
  }, [client]);

  const value = useMemo(
    () => ({
      access: query.data ?? null,
      ready: status !== 'loading' && !query.isLoading,
      lockedSections,
      unlockedSections,
      isSectionLocked: (section: string) => lockedSections.includes(section),
      refresh,
    }),
    [lockedSections, query.data, query.isLoading, refresh, status, unlockedSections],
  );

  return <PlanAccessContext.Provider value={value}>{children}</PlanAccessContext.Provider>;
}
