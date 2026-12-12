import { authHttp } from '@/lib/http';
import type { ContactMessage, ContactMessageInput, FeedbackStatus } from '@/types/content';

export type ContactMessageListParams = {
  status?: FeedbackStatus | 'all';
  limit?: number;
  offset?: number;
};

export const contactMessagesService = {
  async create(input: ContactMessageInput, screenshot?: File | null): Promise<ContactMessage> {
    const body = new FormData();
    body.append('name', input.name);
    body.append('email', input.email);
    body.append('subject', input.subject);
    body.append('message', input.message);
    if (screenshot) body.append('screenshot', screenshot);

    const { data } = await authHttp.post<ContactMessage>('/api/v1/contact-messages', body);
    return data;
  },
  async createJson(
    input: ContactMessageInput & { screenshot_path?: string | null },
  ): Promise<ContactMessage> {
    const { data } = await authHttp.post<ContactMessage>('/api/v1/contact-messages/json', input);
    return data;
  },
  async list(params: ContactMessageListParams = {}): Promise<ContactMessage[]> {
    const query: Record<string, string | number> = {
      limit: params.limit ?? 200,
      offset: params.offset ?? 0,
    };
    if (params.status && params.status !== 'all') query.status = params.status;
    const { data } = await authHttp.get<ContactMessage[]>('/api/v1/contact-messages/admin', {
      params: query,
    });
    return data;
  },
  async updateStatus(id: string, status: FeedbackStatus): Promise<ContactMessage> {
    const { data } = await authHttp.patch<ContactMessage>(
      `/api/v1/contact-messages/admin/${id}`,
      { status },
    );
    return data;
  },
  async remove(id: string): Promise<void> {
    await authHttp.delete(`/api/v1/contact-messages/admin/${id}`);
  },
};
