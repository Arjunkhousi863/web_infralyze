import { authHttp } from '@/lib/http';
import type {
  QuizAdminQuestion,
  QuizAdminQuestionInput,
  QuizAttemptDetail,
  QuizAttemptSummary,
  QuizSession,
  QuizSettings,
  QuizSettingsUpdate,
  QuizSubmitResult,
} from '@/types/content';

export const quizService = {
  async settings(): Promise<QuizSettings> {
    const { data } = await authHttp.get<QuizSettings>('/api/v1/quiz/settings');
    return data;
  },
  async start(): Promise<QuizSession> {
    const { data } = await authHttp.post<QuizSession>('/api/v1/quiz/start');
    return data;
  },
  async retake(): Promise<QuizSession> {
    const { data } = await authHttp.post<QuizSession>('/api/v1/quiz/retake');
    return data;
  },
  async submit(input: {
    attempt_id: string;
    guest_token: string;
    answers: Array<{ question_id: string; selected_option: number }>;
  }): Promise<QuizSubmitResult> {
    const { data } = await authHttp.post<QuizSubmitResult>('/api/v1/quiz/submit', input);
    return data;
  },
  async attempt(attemptId: string, guestToken?: string | null): Promise<QuizAttemptDetail> {
    const { data } = await authHttp.get<QuizAttemptDetail>(`/api/v1/quiz/attempts/${attemptId}`, {
      params: guestToken ? { guest_token: guestToken } : undefined,
    });
    return data;
  },
  async answerKey(attemptId: string, guestToken?: string | null): Promise<QuizAttemptDetail> {
    const { data } = await authHttp.get<QuizAttemptDetail>(
      `/api/v1/user/quiz/attempts/${attemptId}/answer-key`,
      { params: guestToken ? { guest_token: guestToken } : undefined },
    );
    return data;
  },
  async myAttempts(limit = 20): Promise<QuizAttemptSummary[]> {
    const { data } = await authHttp.get<QuizAttemptSummary[]>('/api/v1/user/quiz/me/attempts', {
      params: { limit },
    });
    return data;
  },
  async adminSettings(): Promise<QuizSettings> {
    const { data } = await authHttp.get<QuizSettings>('/api/v1/quiz/admin/settings');
    return data;
  },
  async updateSettings(input: QuizSettingsUpdate): Promise<QuizSettings> {
    const { data } = await authHttp.patch<QuizSettings>('/api/v1/quiz/admin/settings', input);
    return data;
  },
  async adminQuestions(params: { search?: string; limit?: number; offset?: number } = {}): Promise<
    QuizAdminQuestion[]
  > {
    const { data } = await authHttp.get<QuizAdminQuestion[]>('/api/v1/quiz/admin/questions', {
      params: {
        search: params.search || undefined,
        limit: params.limit ?? 200,
        offset: params.offset ?? 0,
      },
    });
    return data;
  },
  async createQuestion(input: QuizAdminQuestionInput): Promise<QuizAdminQuestion> {
    const { data } = await authHttp.post<QuizAdminQuestion>('/api/v1/quiz/admin/questions', input);
    return data;
  },
  async updateQuestion(
    questionId: string,
    input: QuizAdminQuestionInput,
  ): Promise<QuizAdminQuestion> {
    const { data } = await authHttp.patch<QuizAdminQuestion>(
      `/api/v1/quiz/admin/questions/${questionId}`,
      input,
    );
    return data;
  },
  async deleteQuestion(questionId: string): Promise<void> {
    await authHttp.delete(`/api/v1/quiz/admin/questions/${questionId}`);
  },
  async adminAttempts(params: { limit?: number; offset?: number } = {}): Promise<
    QuizAttemptSummary[]
  > {
    const { data } = await authHttp.get<QuizAttemptSummary[]>('/api/v1/quiz/admin/attempts', {
      params: { limit: params.limit ?? 50, offset: params.offset ?? 0 },
    });
    return data;
  },
};
