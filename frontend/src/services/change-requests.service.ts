import { authHttp } from '@/lib/http';
import type {
  ChangeRequest,
  ChangeRequestDeleteResponse,
  ChangeRequestListParams,
  ChangeRequestRejectInput,
} from '@/types/change-requests';

export const changeRequestsService = {
  async list(params: ChangeRequestListParams = {}): Promise<ChangeRequest[]> {
    const { data } = await authHttp.get<ChangeRequest[]>('/api/v1/change-requests', {
      params: {
        status: params.status || undefined,
        table_name: params.table_name || undefined,
        action: params.action || undefined,
        requested_by: params.requested_by || undefined,
        mine: params.mine || undefined,
        limit: params.limit ?? 100,
        offset: params.offset ?? 0,
      },
    });
    return Array.isArray(data) ? data : [];
  },

  async get(changeId: string): Promise<ChangeRequest> {
    const { data } = await authHttp.get<ChangeRequest>(`/api/v1/change-requests/${changeId}`);
    return data;
  },

  async tables(): Promise<string[]> {
    const { data } = await authHttp.get<string[]>('/api/v1/change-requests/tables');
    return Array.isArray(data) ? data : [];
  },

  async cancel(changeId: string): Promise<ChangeRequestDeleteResponse> {
    const { data } = await authHttp.delete<ChangeRequestDeleteResponse>(
      `/api/v1/change-requests/${changeId}`,
    );
    return data;
  },

  async approve(changeId: string): Promise<ChangeRequest> {
    const { data } = await authHttp.post<ChangeRequest>(
      `/api/v1/change-requests/${changeId}/approve`,
    );
    return data;
  },

  async reject(changeId: string, input: ChangeRequestRejectInput = {}): Promise<ChangeRequest> {
    const { data } = await authHttp.post<ChangeRequest>(
      `/api/v1/change-requests/${changeId}/reject`,
      input,
    );
    return data;
  },

  async undo(changeId: string): Promise<ChangeRequest> {
    const { data } = await authHttp.post<ChangeRequest>(
      `/api/v1/change-requests/${changeId}/undo`,
    );
    return data;
  },
};
