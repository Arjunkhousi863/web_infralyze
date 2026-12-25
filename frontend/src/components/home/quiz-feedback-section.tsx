import { ArrowRight, Check, CircleHelp, Layers3, ListChecks } from 'lucide-react';
import { Link } from 'react-router-dom';
import { FeedbackForm } from '@/components/feedback/feedback-form';
import { HomeContainer, SectionHeader } from '@/components/home/section';
import { QueryState } from '@/components/ui/query-state';
import { useQuizSettings } from '@/hooks/queries';

const quizPoints = [
  'A fresh set of questions from the bank on every attempt',
  'Your score as soon as you submit',
  'Answer key with explanations once you sign in',
];

const cardMotion =
  'relative flex flex-col overflow-hidden rounded-2xl border border-slate-900 p-6 shadow-[0_1px_3px_rgba(15,23,42,0.06)] transition duration-200 ease-out hover:-translate-y-1 hover:shadow-[0_18px_36px_-16px_rgba(15,23,42,0.45)] sm:p-8';

export function QuizFeedbackSection() {
  const quiz = useQuizSettings();
  return (
    <section className="py-16 sm:py-20">
      <HomeContainer>
        <SectionHeader
          eyebrow="Practice & feedback"
          title="Keep your QC knowledge sharp"
          description="Take a short practice paper, or tell us what the library should cover next."
        />
        <div className="grid items-stretch gap-6 lg:grid-cols-2">
          <div className={`${cardMotion} bg-navy text-white`}>
            <div
              aria-hidden="true"
              className="bg-grid-dark pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom_left,black,transparent_70%)]"
            />
            <QueryState
              isLoading={quiz.isLoading}
              isError={quiz.isError}
              error={quiz.error}
              onRetry={() => void quiz.refetch()}
            >
              {quiz.data ? (
                <div className="relative flex h-full flex-col">
                  <div className="flex items-start gap-4">
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-white/15 bg-white/5 text-sky-200">
                      <CircleHelp size={22} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-sky-300">Practice paper</p>
                      <h3 className="mt-1 text-xl font-bold tracking-tight">{quiz.data.title}</h3>
                    </div>
                  </div>
                  <p className="mt-4 text-sm leading-6 text-blue-100/80">{quiz.data.description}</p>

                  <dl className="mt-6 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-4">
                      <dt className="flex items-center gap-1.5 text-xs font-medium text-blue-100/70">
                        <ListChecks size={13} /> This paper
                      </dt>
                      <dd className="mt-1 text-2xl font-bold">
                        {quiz.data.questions_per_test}
                        <span className="ml-1.5 text-sm font-medium text-blue-100/70">questions</span>
                      </dd>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-4">
                      <dt className="flex items-center gap-1.5 text-xs font-medium text-blue-100/70">
                        <Layers3 size={13} /> Question bank
                      </dt>
                      <dd className="mt-1 text-2xl font-bold">
                        {quiz.data.total_questions_available}
                        <span className="ml-1.5 text-sm font-medium text-blue-100/70">available</span>
                      </dd>
                    </div>
                  </dl>

                  <ul className="mt-6 space-y-3 text-sm text-blue-100/85">
                    {quizPoints.map((point) => (
                      <li key={point} className="flex items-start gap-3">
                        <span className="mt-px grid h-5 w-5 shrink-0 place-items-center rounded-md bg-white/10 text-sky-300 ring-1 ring-white/15">
                          <Check size={13} strokeWidth={3} />
                        </span>
                        {point}
                      </li>
                    ))}
                  </ul>

                  <div className="mt-auto pt-8">
                    <Link
                      to="/quiz"
                      className="group inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-navy transition duration-300 hover:-translate-y-0.5 hover:bg-sky-50 sm:w-auto"
                    >
                      Start quiz
                      <ArrowRight size={16} className="transition group-hover:translate-x-0.5" />
                    </Link>
                  </div>
                </div>
              ) : null}
            </QueryState>
          </div>

          <div className={`${cardMotion} bg-white`}>
            <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-brand to-cyan" />
            <FeedbackForm compact />
          </div>
        </div>
      </HomeContainer>
    </section>
  );
}
