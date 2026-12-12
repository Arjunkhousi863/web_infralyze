import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/use-auth';
import { analyticsService } from '@/services/analytics.service';

/**
 * Posts the current route to analytics for signed-in users.
 * Mount inside any router layout (site + admin).
 */
export function PageViewTracker() {
  const location = useLocation();
  const { status } = useAuth();
  const lastPath = useRef<string | null>(null);

  useEffect(() => {
    if (status !== 'authenticated') return;

    const path = `${location.pathname}${location.search}` || '/';
    if (lastPath.current === path) return;
    lastPath.current = path;

    void analyticsService.trackPageView(path).catch(() => {
      // Tracking must never break navigation.
    });
  }, [location.pathname, location.search, status]);

  return null;
}
