import { feedbackService, type FeedbackListParams } from '@/services/feedback.service';
import { library } from '@/services/library-store';
import type {
  Circular,
  CircularInput,
  Feedback,
  FeedbackStatus,
  Notice,
  NoticeInput,
  Overview,
  Page,
} from '@/types/content';

export const adminService = {
  async overview(): Promise<Overview> {
    return library.overview();
  },
  async feedback(params?: FeedbackListParams): Promise<Feedback[]> {
    return feedbackService.list(params);
  },
  async updateFeedback(id: string, status: FeedbackStatus): Promise<Feedback> {
    return feedbackService.updateStatus(id, status);
  },
  async deleteFeedback(id: string): Promise<void> {
    return feedbackService.remove(id);
  },
  async circulars(): Promise<Page<Circular>> {
    return library.circulars(undefined, true);
  },
  async createCircular(input: CircularInput): Promise<Circular> {
    return library.saveCircular(input);
  },
  async updateCircular(id: number, input: CircularInput): Promise<Circular> {
    return library.saveCircular(input, id);
  },
  async deleteCircular(id: number): Promise<void> {
    library.deleteCircular(id);
  },
  async notices(): Promise<Notice[]> {
    return library.notices(false);
  },
  async createNotice(input: NoticeInput): Promise<Notice> {
    return library.saveNotice(input);
  },
  async updateNotice(id: number, input: NoticeInput): Promise<Notice> {
    return library.saveNotice(input, id);
  },
  async deleteNotice(id: number): Promise<void> {
    library.deleteNotice(id);
  },
};
