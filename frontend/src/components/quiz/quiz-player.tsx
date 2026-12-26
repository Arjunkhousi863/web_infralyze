import { useEffect, useMemo, useRef, useState } from 'react';
import { LoginRequiredDialog } from '@/components/auth/login-required-dialog';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import { useLoginRequired } from '@/hooks/use-login-required';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/lib/errors';
import {
  formatScore,
  readBestScore,
  readLastScore,
  recordQuizScore,
  type QuizRecord,
} from '@/lib/quiz-score';
import {
  clearQuizSession,
  readQuizSession,
  saveQuizSession,
  type StoredQuizSession,
} from '@/lib/quiz-session';
import { quizService } from '@/services/quiz.service';
import type {
  QuizAnswerKeyItem,
  QuizSession,
  QuizSubmitResult,
} from '@/types/content';

const letters = 'ABCD';

type Phase = 'ready' | 'taking' | 'result';

export function QuizPlayer({
  title,
  description,
  questionsPerTest,
  totalAvailable,
}: {
  title: string;
  description: string;
  questionsPerTest: number;
  totalAvailable: number;
}) {
  const { user } = useAuth();
  const { loginOpen, loginNext, closeLogin, openLogin } = useLoginRequired();
  const [phase, setPhase] = useState<Phase>('ready');
  const [session, setSession] = useState<QuizSession | null>(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<QuizSubmitResult | null>(null);
  const [answerKey, setAnswerKey] = useState<QuizAnswerKeyItem[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [best, setBest] = useState<QuizRecord | null>(() => readBestScore());
  const [last, setLast] = useState<QuizRecord | null>(() => readLastScore());
  const lastAttemptRef = useRef<StoredQuizSession | null>(readQuizSession());

  const question = session?.questions[index];
  const answeredCount = useMemo(() => Object.keys(answers).length, [answers]);
  const canStart = totalAvailable > 0;

  useEffect(() => {
    if (!user || phase !== 'ready') return;
    const stored = readQuizSession();
    if (!stored) return;
    let cancelled = false;
    void (async () => {
      setBusy(true);
      setError(null);
      try {
        const detail = await quizService.answerKey(stored.attempt_id, stored.guest_token);
        if (cancelled) return;
        lastAttemptRef.current = stored;
        setSession({
          attempt_id: stored.attempt_id,
          guest_token: stored.guest_token,
          title,
          description,
          total: detail.total,
          questions: [],
        });
        setResult({
          attempt_id: detail.attempt_id,
          score: detail.score,
          total: detail.total,
          message: `You scored ${detail.score} out of ${detail.total}`,
          answer_key_available: true,
          login_required_for_answers: false,
        });
        setAnswerKey(detail.answer_key ?? null);
        setPhase('result');
      } catch {
        // Stale guest session — ignore and stay on start screen.
      } finally {
        if (!cancelled) setBusy(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user, phase, title, description]);

  function previousAttempt(): StoredQuizSession | null {
    if (session?.attempt_id) {
      return { attempt_id: session.attempt_id, guest_token: session.guest_token ?? null };
    }
    return lastAttemptRef.current ?? readQuizSession();
  }

  async function begin(kind: 'start' | 'retake') {
    setBusy(true);
    setError(null);
    try {
      const previous = previousAttempt();
      const next =
        kind === 'retake' ? await quizService.retake(previous) : await quizService.start(previous);
      if (!next.attempt_id || !next.questions.length) {
        throw new Error('The quiz server did not return a new paper.');
      }
      const stored = { attempt_id: next.attempt_id, guest_token: next.guest_token ?? null };
      lastAttemptRef.current = stored;
      saveQuizSession(stored);
      setSession(next);
      setAnswers({});
      setIndex(0);
      setResult(null);
      setAnswerKey(null);
      setPhase('taking');
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  async function finish() {
    if (!session) return;
    setBusy(true);
    setError(null);
    try {
      const payload = session.questions
        .filter((item) => answers[item.id] !== undefined)
        .map((item) => ({
          question_id: item.id,
          selected_option: answers[item.id],
        }));
      const score = await quizService.submit({
        attempt_id: session.attempt_id,
        guest_token: session.guest_token,
        answers: payload,
      });
      recordQuizScore({ correct: score.score, total: score.total });
      setBest(readBestScore());
      setLast(readLastScore());
      setResult(score);
      setPhase('result');

      if (user && !score.login_required_for_answers) {
        const detail = await quizService.answerKey(session.attempt_id, session.guest_token);
        setAnswerKey(detail.answer_key ?? null);
      }
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  async function loadAnswerKey() {
    if (!session) return;
    setBusy(true);
    setError(null);
    try {
      const detail = await quizService.answerKey(session.attempt_id, session.guest_token);
      setAnswerKey(detail.answer_key ?? null);
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  if (phase === 'ready') {
    return (
      <div>
        <ScoreChips best={best} last={last} />
        <h2 className="mt-4 text-2xl font-extrabold text-navy">{title}</h2>
        <p className="mt-2 text-sm leading-6 text-muted">{description}</p>
        <div className="mt-5 flex flex-wrap gap-2 text-xs font-bold">
          <span className="rounded-full bg-blue-50 px-3 py-1.5 text-brand">
            {questionsPerTest} questions
          </span>
          <span className="rounded-full bg-slate-100 px-3 py-1.5 text-slate-600">
            Bank of {totalAvailable}
          </span>
        </div>
        {error ? <p className="mt-4 text-sm font-medium text-rose-600">{error}</p> : null}
        <Button
          className="mt-6"
          loading={busy}
          disabled={!canStart}
          onClick={() => void begin('start')}
        >
          Start quiz
        </Button>
        {!canStart ? (
          <p className="mt-3 text-sm text-muted">No questions are available yet.</p>
        ) : null}
      </div>
    );
  }

  if (phase === 'result' && result) {
    return (
      <div>
        <ScoreChips best={best} last={last} />
        <p className="mt-4 text-3xl font-extrabold text-navy">
          {result.score}/{result.total}
        </p>
        <p className="mt-1 text-sm text-muted">
          {result.message || `You scored ${result.score} out of ${result.total}`}
        </p>

        {!user ? (
          <div className="mt-5 rounded-2xl border border-line bg-slate-50 p-4 text-sm leading-6 text-muted">
            Your score is shown. Correct and wrong answers stay hidden until you login.
            <div className="mt-3">
              <Button onClick={() => openLogin('/quiz')}>Login to see correct answers</Button>
            </div>
          </div>
        ) : null}
        <LoginRequiredDialog open={loginOpen} next={loginNext || '/quiz'} onClose={closeLogin} />

        {user && !answerKey ? (
          <Button className="mt-5" variant="secondary" loading={busy} onClick={() => void loadAnswerKey()}>
            Show answer key
          </Button>
        ) : null}

        {answerKey?.length ? (
          <div className="mt-6">
            <div className="flex flex-wrap gap-2 text-xs font-bold">
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-700">Correct</span>
              <span className="rounded-full bg-rose-50 px-2.5 py-1 text-rose-700">Your wrong answer</span>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">Other option</span>
            </div>
            <ul className="mt-4 space-y-4">
              {answerKey.map((item, itemIndex) => {
                const selected =
                  typeof item.selected_option === 'number' ? item.selected_option : null;
                const unanswered = selected === null;
                return (
                  <li key={item.question_id} className="rounded-2xl border border-line p-4">
                    <p className="text-sm font-bold text-navy">
                      {itemIndex + 1}. {item.question}
                    </p>
                    <p
                      className={cn(
                        'mt-2 text-sm font-semibold',
                        item.is_correct ? 'text-emerald-700' : 'text-rose-600',
                      )}
                    >
                      {item.is_correct
                        ? 'Correct'
                        : unanswered
                          ? 'Not answered'
                          : 'Review this one'}
                    </p>
                    <ul className="mt-3 space-y-2">
                      {(item.options ?? []).map((option, optionIndex) => {
                        const isCorrect = optionIndex === item.correct_option;
                        const isSelected = selected === optionIndex;
                        const isWrongSelection = isSelected && !isCorrect;
                        const label = isCorrect
                          ? isSelected
                            ? 'Your answer · Correct'
                            : 'Correct'
                          : isWrongSelection
                            ? 'Your answer · Wrong'
                            : null;
                        return (
                          <li
                            key={`${item.question_id}-${optionIndex}`}
                            className={cn(
                              'flex items-start gap-3 rounded-2xl border px-3 py-2.5 text-sm',
                              isCorrect && 'border-emerald-300 bg-emerald-50 text-emerald-950',
                              isWrongSelection && 'border-rose-300 bg-rose-50 text-rose-950',
                              !isCorrect && !isWrongSelection && 'border-line bg-white text-ink',
                            )}
                          >
                            <span
                              className={cn(
                                'grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold',
                                isCorrect && 'bg-emerald-600 text-white',
                                isWrongSelection && 'bg-rose-600 text-white',
                                !isCorrect && !isWrongSelection && 'bg-slate-100 text-slate-700',
                              )}
                            >
                              {letters[optionIndex] ?? optionIndex + 1}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block break-words font-medium leading-6">{option}</span>
                              {label ? (
                                <span
                                  className={cn(
                                    'mt-0.5 block text-xs font-bold',
                                    isCorrect ? 'text-emerald-700' : 'text-rose-700',
                                  )}
                                >
                                  {label}
                                </span>
                              ) : null}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                    <p className="mt-2 text-sm text-muted">
                      Your answer:{' '}
                      {selected === null ? '—' : (letters[selected] ?? '—')} · Correct:{' '}
                      {letters[item.correct_option] ?? '—'}
                    </p>
                    {item.explanation ? (
                      <p className="mt-2 text-sm leading-6 text-muted">{item.explanation}</p>
                    ) : null}
                    {item.reference ? (
                      <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-brand">
                        {item.reference}
                      </p>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}

        {error ? <p className="mt-4 text-sm font-medium text-rose-600">{error}</p> : null}
        <div className="mt-6 flex flex-wrap gap-2">
          <Button loading={busy} onClick={() => void begin('retake')}>
            Retake
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              clearQuizSession();
              setSession(null);
              setAnswers({});
              setIndex(0);
              setResult(null);
              setAnswerKey(null);
              setError(null);
              setPhase('ready');
            }}
          >
            Back to start
          </Button>
        </div>
      </div>
    );
  }

  if (!question || !session) return null;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ScoreChips best={best} last={last} />
        <p className="text-xs font-bold uppercase tracking-wide text-muted">
          Question {index + 1} of {session.total}
        </p>
      </div>
      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-brand transition-all"
          style={{ width: `${((index + 1) / session.total) * 100}%` }}
        />
      </div>
      <h3 className="mt-5 text-lg font-extrabold leading-7 text-navy">{question.question}</h3>
      <div className="mt-4 space-y-2" role="radiogroup" aria-label="Answers">
        {question.options.map((option, optionIndex) => {
          const active = answers[question.id] === optionIndex;
          return (
            <button
              key={`${question.id}-${optionIndex}`}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() =>
                setAnswers((current) => ({ ...current, [question.id]: optionIndex }))
              }
              className={cn(
                'flex w-full items-start gap-3 rounded-2xl border px-4 py-3 text-left text-sm font-medium transition',
                active ? 'border-brand bg-blue-50' : 'border-line bg-white hover:border-blue-200',
              )}
            >
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-bold">
                {letters[optionIndex]}
              </span>
              <span>{option}</span>
            </button>
          );
        })}
      </div>
      {error ? <p className="mt-3 text-sm font-medium text-rose-600">{error}</p> : null}
      <div className="mt-5 flex flex-wrap gap-2">
        <Button
          variant="secondary"
          disabled={index === 0}
          onClick={() => setIndex((current) => current - 1)}
        >
          Back
        </Button>
        {index < session.questions.length - 1 ? (
          <Button
            disabled={answers[question.id] === undefined}
            onClick={() => setIndex((current) => current + 1)}
          >
            Next
          </Button>
        ) : (
          <Button
            loading={busy}
            disabled={answeredCount < session.questions.length}
            onClick={() => void finish()}
          >
            Finish quiz
          </Button>
        )}
      </div>
      <p className="mt-3 text-xs font-semibold text-muted">
        Answered {answeredCount} of {session.total}
      </p>
    </div>
  );
}

function ScoreChips({ best, last }: { best: QuizRecord | null; last: QuizRecord | null }) {
  return (
    <div className="flex gap-2 text-xs font-bold">
      <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-700">
        Best {formatScore(best)}
      </span>
      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">
        Last {formatScore(last)}
      </span>
    </div>
  );
}
