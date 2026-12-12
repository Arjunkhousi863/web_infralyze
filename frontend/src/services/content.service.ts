import { feedbackService } from '@/services/feedback.service';
import { library } from '@/services/library-store';
import type {
  Circular,
  CodeStandard,
  Feedback,
  FeedbackInput,
  HomePayload,
  LabNote,
  Page,
  SearchPayload,
  SorCategory,
  SorCategoryDetail,
  SorItem,
} from '@/types/content';

export const contentService = {
  async home(): Promise<HomePayload> {
    return library.home();
  },
  async search(q: string): Promise<SearchPayload> {
    return library.search(q);
  },
  async categories(): Promise<SorCategory[]> {
    return library.categories();
  },
  async category(slug: string): Promise<SorCategoryDetail> {
    return library.category(slug);
  },
  async items(
    slug: string,
    params: { q?: string; chapter_id?: number; page?: number },
  ): Promise<Page<SorItem>> {
    return library.items(slug, params);
  },
  async item(id: number): Promise<SorItem> {
    return library.item(id);
  },
  async circulars(q?: string): Promise<Page<Circular>> {
    return library.circulars(q);
  },
  async circular(id: number): Promise<Circular> {
    return library.circular(id);
  },
  async codes(params?: { q?: string; family?: string }): Promise<CodeStandard[]> {
    return library.codes(params);
  },
  async code(slug: string): Promise<CodeStandard> {
    return library.code(slug);
  },
  async labNotes(): Promise<LabNote[]> {
    return library.labs();
  },
  async labNote(slug: string): Promise<LabNote> {
    return library.lab(slug);
  },
  async sendFeedback(input: FeedbackInput): Promise<Feedback> {
    return feedbackService.create(input);
  },
};
