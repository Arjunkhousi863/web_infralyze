export type ChangeRequestStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'failed'
  | 'undone';

export type ChangeRequestAction = 'insert' | 'update' | 'delete' | 'replace';

export type ChangeRequestData = Record<string, unknown> | string | null;

export type ChangeRequest = {
  id: string;
  table_name: string;
  action: string;
  record_id?: string | null;
  old_data?: ChangeRequestData;
  new_data?: ChangeRequestData;
  summary?: string | null;
  status: string;
  requested_by?: string | null;
  requested_by_name?: string | null;
  created_at: string;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  review_note?: string | null;
  error?: string | null;
  undone_by?: string | null;
  undone_at?: string | null;
};

export type ChangeRequestListParams = {
  status?: ChangeRequestStatus | null;
  table_name?: string | null;
  action?: ChangeRequestAction | null;
  requested_by?: string | null;
  mine?: boolean;
  limit?: number;
  offset?: number;
};

export type ChangeRequestRejectInput = {
  review_note?: string | null;
};

export type ChangeRequestDeleteResponse = {
  message: string;
  id: string;
};
