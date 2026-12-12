import { Container, PageHeader } from '@/components/layout/page';
import { QuizPlayer } from '@/components/quiz/quiz-player';
import { Card } from '@/components/ui/card';
import { QueryState } from '@/components/ui/query-state';
import { useAuth } from '@/hooks/use-auth';
import { useMyQuizAttempts, useQuizSettings } from '@/hooks/queries';
import { usePageTitle } from '@/hooks/use-page-title';
import { formatDateTime } from '@/lib/format';

export function QuizPage() {
  usePageTitle('Quiz');
  const settings = useQuizSettings();
  const { user } = useAuth();
  const history = useMyQuizAttempts(Boolean(user));

  return (
    <>
      <PageHeader
        wide
        eyebrow="Sharpen your knowledge"
        title={settings.data?.title || 'Quiz'}
        subtitle={
          settings.data?.description ||
          'A short paper from the question bank. Answers stay hidden until you finish.'
        }
      />
      <Container wide className="grid gap-6 py-10 lg:grid-cols-[1.2fr_0.8fr]">
        <Card className="p-6 sm:p-8">
          <QueryState
            isLoading={settings.isLoading}
            isError={settings.isError}
            error={settings.error}
            onRetry={() => void settings.refetch()}
          >
            {settings.data ? (
              <QuizPlayer
                title={settings.data.title}
                description={settings.data.description}
                questionsPerTest={settings.data.questions_per_test}
                totalAvailable={settings.data.total_questions_available}
              />
            ) : null}
          </QueryState>
        </Card>
        {user ? (
          <Card className="h-fit p-6 sm:p-8">
            <h2 className="text-lg font-extrabold text-navy">Your recent attempts</h2>
            <p className="mt-1 text-sm text-muted">Completed papers linked to this account.</p>
            {history.isLoading ? (
              <p className="mt-4 text-sm text-muted">Loading…</p>
            ) : history.data?.length ? (
              <ul className="mt-4 space-y-3">
                {history.data.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-line px-4 py-3"
                  >
                    <div>
                      <p className="font-bold text-navy">
                        {item.score}/{item.total}
                      </p>
                      <p className="text-xs text-muted">
                        {formatDateTime(item.completed_at || item.created_at)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-sm text-muted">No completed attempts yet.</p>
            )}
          </Card>
        ) : null}
      </Container>
    </>
  );
}
