import { ArrowRight, CircleHelp, Layers3 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Container } from '@/components/layout/page';
import { FeedbackForm } from '@/components/feedback/feedback-form';
import { QueryState } from '@/components/ui/query-state';
import { useQuizSettings } from '@/hooks/queries';

export function QuizFeedbackSection() {
  const quiz = useQuizSettings();
  return (
    <section className="pb-16">
      <Container wide className="grid items-start gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-navy via-blue-900 to-cyan-800 p-6 text-white shadow-md sm:p-8">
          <div className="pointer-events-none absolute -right-8 -top-8 h-36 w-36 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-6 -right-4 opacity-15">
            <QuizPattern />
          </div>

          <QueryState
            isLoading={quiz.isLoading}
            isError={quiz.isError}
            error={quiz.error}
            onRetry={() => void quiz.refetch()}
          >
            {quiz.data ? (
              <div className="relative">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-sky-200">
                      Practice paper
                    </p>
                    <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">{quiz.data.title}</h2>
                    <p className="mt-2 max-w-lg text-sm leading-6 text-blue-100">
                      {quiz.data.description}
                    </p>
                  </div>
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white/15 text-white">
                    <CircleHelp size={20} />
                  </span>
                </div>

                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl bg-white/10 px-4 py-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-sky-200">
                      This paper
                    </p>
                    <p className="mt-1 text-2xl font-extrabold">
                      {quiz.data.questions_per_test}
                      <span className="ml-1 text-sm font-semibold text-blue-100">questions</span>
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white/10 px-4 py-3">
                    <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-sky-200">
                      <Layers3 size={12} /> Question bank
                    </p>
                    <p className="mt-1 text-2xl font-extrabold">
                      {quiz.data.total_questions_available}
                      <span className="ml-1 text-sm font-semibold text-blue-100">available</span>
                    </p>
                  </div>
                </div>

                <Link
                  to="/quiz"
                  className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-bold text-navy transition hover:bg-sky-50"
                >
                  Start quiz <ArrowRight size={16} />
                </Link>
              </div>
            ) : null}
          </QueryState>
        </div>

        <Card className="p-6 sm:p-8">
          <FeedbackForm compact />
        </Card>
      </Container>
    </section>
  );
}

function QuizPattern() {
  return (
    <svg viewBox="0 0 220 160" className="h-36 w-44" aria-hidden="true">
      <rect x="40" y="24" width="140" height="22" rx="11" fill="white" />
      <rect x="40" y="60" width="110" height="16" rx="8" fill="white" />
      <rect x="40" y="90" width="120" height="16" rx="8" fill="white" />
      <rect x="40" y="120" width="95" height="16" rx="8" fill="white" />
      <circle cx="52" cy="35" r="4" fill="#0b1b4a" />
      <circle cx="52" cy="68" r="3.5" fill="#0b1b4a" />
      <circle cx="52" cy="98" r="3.5" fill="#0b1b4a" />
      <circle cx="52" cy="128" r="3.5" fill="#0b1b4a" />
    </svg>
  );
}
