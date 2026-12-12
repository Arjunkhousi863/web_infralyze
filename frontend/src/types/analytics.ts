export type NamedCount = {
  name: string;
  count: number;
};

export type PathViews = {
  path: string;
  views: number;
  users: number;
};

export type UserViews = {
  user_id: string;
  name?: string | null;
  email?: string | null;
  views: number;
};

export type RecentPageViewItem = {
  id: number;
  user_id: string;
  name?: string | null;
  email?: string | null;
  path: string;
  visited_at: string;
};

export type RecentSignInItem = {
  id: number;
  user_id: string;
  name?: string | null;
  email?: string | null;
  signed_in_at: string;
  method: string;
  device?: string | null;
  user_agent?: string | null;
};

export type AnalyticsDashboard = {
  users: {
    total: number;
    admin: number;
    maintainer: number;
    consumer: number;
    viewer: number;
  };
  content: {
    circulars: number;
    codes: number;
    tests: number;
    labs: number;
    chapters: number;
    chapter_items: number;
    project_categories: number;
    acceptance_criteria: number;
    important_links: number;
    quiz_questions: number;
    tool_listings: number;
  };
  sign_ins_7d: number;
  active_users_7d: number;
  page_views_7d: number;
  pending_change_requests: number;
};

export type ContentAnalytics = {
  totals: {
    circulars: number;
    codes: number;
    tests: number;
  };
  circulars_by_category: NamedCount[];
  circulars_by_issuer: NamedCount[];
  codes_by_category: NamedCount[];
  codes_by_issuer: NamedCount[];
  tests_by_type: NamedCount[];
  tests_by_material: NamedCount[];
};

export type UserActivityAnalytics = {
  total_users: number;
  admins: number;
  sign_ins_7d: number;
  active_users_7d: number;
  recent_sign_ins: RecentSignInItem[];
};

export type PageActivityAnalytics = {
  page_views_7d: number;
  most_visited_pages: PathViews[];
  most_active_users: UserViews[];
  recent_page_views: RecentPageViewItem[];
};

export type PageViewTrackResponse = {
  id: number;
  user_id: string;
  path: string;
  created_at: string;
};
