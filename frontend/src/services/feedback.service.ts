import { authHttp } from '@/lib/http';
import type { Feedback, FeedbackInput, FeedbackStatus, FeedbackType } from '@/types/content';

export type FeedbackListParams = {
  status?: FeedbackStatus | 'all';
  type?: FeedbackType | 'all';
};

export const feedbackService = {
  async create(input: FeedbackInput): Promise<Feedback> {
    const { data } = await authHttp.post<Feedback>('/api/v1/feedback', input);
    return data;
  },
  async list(params: FeedbackListParams = {}): Promise<Feedback[]> {
    const query: Record<string, string | number> = { limit: 200 };
    if (params.status && params.status !== 'all') query.status = params.status;
    if (params.type && params.type !== 'all') query.type = params.type;
    const { data } = await authHttp.get<Feedback[]>('/api/v1/feedback/admin', { params: query });
    return data;
  },
  async updateStatus(id: string, status: FeedbackStatus): Promise<Feedback> {
    const { data } = await authHttp.patch<Feedback>(`/api/v1/feedback/admin/${id}`, { status });
    return data;
  },
  async remove(id: string): Promise<void> {
    await authHttp.delete(`/api/v1/feedback/admin/${id}`);
  },
};
