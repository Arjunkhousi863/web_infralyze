import { authHttp } from '@/lib/http';
import type {
  AnalyticsDashboard,
  ContentAnalytics,
  PageActivityAnalytics,
  PageViewTrackResponse,
  PathViews,
  RecentPageViewItem,
  RecentSignInItem,
  UserActivityAnalytics,
  UserViews,
} from '@/types/analytics';

export const analyticsService = {
  async trackPageView(path: string): Promise<PageViewTrackResponse> {
    const { data } = await authHttp.post<PageViewTrackResponse>('/api/v1/user/analytics/page-views', {
      path,
    });
    return data;
  },

  async dashboard(): Promise<AnalyticsDashboard> {
    const { data } = await authHttp.get<AnalyticsDashboard>('/api/v1/analytics/admin/dashboard');
    return data;
  },

  async content(): Promise<ContentAnalytics> {
    const { data } = await authHttp.get<ContentAnalytics>('/api/v1/analytics/admin/content');
    return data;
  },

  async userActivity(params: { days?: number; recent_limit?: number } = {}): Promise<UserActivityAnalytics> {
    const { data } = await authHttp.get<UserActivityAnalytics>(
      '/api/v1/analytics/admin/user-activity',
      {
        params: {
          days: params.days ?? 7,
          recent_limit: params.recent_limit ?? 50,
        },
      },
    );
    return data;
  },

  async pageActivity(
    params: {
      pages_days?: number;
      views_days?: number;
      top_limit?: number;
      recent_limit?: number;
    } = {},
  ): Promise<PageActivityAnalytics> {
    const { data } = await authHttp.get<PageActivityAnalytics>(
      '/api/v1/analytics/admin/page-activity',
      {
        params: {
          pages_days: params.pages_days ?? 30,
          views_days: params.views_days ?? 7,
          top_limit: params.top_limit ?? 15,
          recent_limit: params.recent_limit ?? 50,
        },
      },
    );
    return data;
  },

  async topPages(params: { days?: number; limit?: number } = {}): Promise<PathViews[]> {
    const { data } = await authHttp.get<PathViews[]>('/api/v1/analytics/admin/page-views/top', {
      params: {
        days: params.days ?? 30,
        limit: params.limit ?? 15,
      },
    });
    return Array.isArray(data) ? data : [];
  },

  async topUsers(params: { days?: number; limit?: number } = {}): Promise<UserViews[]> {
    const { data } = await authHttp.get<UserViews[]>('/api/v1/analytics/admin/users/top', {
      params: {
        days: params.days ?? 30,
        limit: params.limit ?? 15,
      },
    });
    return Array.isArray(data) ? data : [];
  },

  async recentPageViews(params: { limit?: number; offset?: number } = {}): Promise<RecentPageViewItem[]> {
    const { data } = await authHttp.get<RecentPageViewItem[]>(
      '/api/v1/analytics/admin/page-views/recent',
      {
        params: {
          limit: params.limit ?? 50,
          offset: params.offset ?? 0,
        },
      },
    );
    return Array.isArray(data) ? data : [];
  },

  async recentSignIns(params: { limit?: number; offset?: number } = {}): Promise<RecentSignInItem[]> {
    const { data } = await authHttp.get<RecentSignInItem[]>(
      '/api/v1/analytics/admin/sign-ins/recent',
      {
        params: {
          limit: params.limit ?? 50,
          offset: params.offset ?? 0,
        },
      },
    );
    return Array.isArray(data) ? data : [];
  },
};
