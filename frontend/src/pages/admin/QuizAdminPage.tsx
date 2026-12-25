import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { EmptyState, QueryState } from '@/components/ui/query-state';
import { Field, Input, Textarea } from '@/components/ui/field';
import {
  queryKeys,
  useAdminQuizAttempts,
  useAdminQuizQuestions,
  useAdminQuizSettings,
} from '@/hooks/queries';
import { usePageTitle } from '@/hooks/use-page-title';
import { usePermissions } from '@/hooks/use-permissions';
import { useToast } from '@/hooks/use-toast';
import { PERM } from '@/lib/permissions';
import { writeSuccessMessage } from '@/lib/writes';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/lib/errors';
import { formatDateTime } from '@/lib/format';
import { quizService } from '@/services/quiz.service';
import type { QuizAdminQuestion, QuizAdminQuestionInput, QuizSettingsUpdate } from '@/types/content';

const letters = ['A', 'B', 'C', 'D'] as const;

const blank = (): QuizAdminQuestionInput => ({
  question: '',
  options: ['', '', '', ''],
  correct_option: 0,
  explanation: '',
  reference: '',
  sort_order: 0,
});

type Tab = 'questions' | 'settings' | 'attempts';

export function QuizAdminPage() {
  usePageTitle('Quiz');
  const { can } = usePermissions();
  const canQuestions = can(PERM.quizQuestionsManage);
  const canViewSettings = can(PERM.quizSettingsView) || can(PERM.quizSettingsEdit);
  const canEditSettings = can(PERM.quizSettingsEdit);
  const canAttempts = can(PERM.quizAttemptsView);
  const [tab, setTab] = useState<Tab>(
    canQuestions ? 'questions' : canViewSettings ? 'settings' : 'attempts',
  );
  const toast = useToast();
  const client = useQueryClient();
  const questions = useAdminQuizQuestions();
  const settings = useAdminQuizSettings();
  const attempts = useAdminQuizAttempts();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<QuizAdminQuestionInput>(blank());
  const [settingsForm, setSettingsForm] = useState<QuizSettingsUpdate | null>(null);

  async function refreshQuestions() {
    await client.invalidateQueries({ queryKey: queryKeys.adminQuizQuestions });
    await client.invalidateQueries({ queryKey: queryKeys.quizSettings });
    await client.invalidateQueries({ queryKey: queryKeys.adminQuizSettings });
  }

  const saveQuestion = useMutation({
    mutationFn: () =>
      editingId
        ? quizService.updateQuestion(editingId, form)
        : quizService.createQuestion(form),
    onSuccess: async (result) => {
      await refreshQuestions();
      setForm(blank());
      setEditingId(null);
      toast(writeSuccessMessage(result, 'Question saved'));
    },
    onError: (error) => toast(getErrorMessage(error), 'error'),
  });

  const removeQuestion = useMutation({
    mutationFn: (id: string) => quizService.deleteQuestion(id),
    onSuccess: async () => {
      await refreshQuestions();
      toast('Question removed');
    },
    onError: (error) => toast(getErrorMessage(error), 'error'),
  });

  const saveSettings = useMutation({
    mutationFn: (input: QuizSettingsUpdate) => quizService.updateSettings(input),
    onSuccess: async (data) => {
      await client.invalidateQueries({ queryKey: queryKeys.adminQuizSettings });
      await client.invalidateQueries({ queryKey: queryKeys.quizSettings });
      setSettingsForm({
        title: data.title,
        description: data.description,
        questions_per_test: data.questions_per_test,
      });
      toast(writeSuccessMessage(data, 'Quiz settings saved'));
    },
    onError: (error) => toast(getErrorMessage(error), 'error'),
  });

  function edit(item: QuizAdminQuestion) {
    setEditingId(item.id);
    setForm({
      question: item.question,
      options: [...item.options, '', '', '', ''].slice(0, 4),
      correct_option: item.correct_option,
      explanation: item.explanation ?? '',
      reference: item.reference ?? '',
      sort_order: item.sort_order,
    });
    setTab('questions');
  }

  const activeSettings =
    settingsForm ??
    (settings.data
      ? {
          title: settings.data.title,
          description: settings.data.description,
          questions_per_test: settings.data.questions_per_test,
        }
      : { title: '', description: '', questions_per_test: 10 });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-navy">Quiz</h1>
        <p className="mt-1 text-sm text-muted">
          Add questions, set how many appear per test, and review attempts.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            ...(canQuestions ? ([['questions', 'Questions']] as const) : []),
            ...(canViewSettings ? ([['settings', 'Settings']] as const) : []),
            ...(canAttempts ? ([['attempts', 'Attempts']] as const) : []),
          ]
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setTab(value as Tab)}
            className={cn(
              'rounded-full px-4 py-2 text-sm font-bold',
              tab === value ? 'bg-navy text-white' : 'bg-white ring-1 ring-line text-ink',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'settings' ? (
        <QueryState
          isLoading={settings.isLoading}
          isError={settings.isError}
          error={settings.error}
          onRetry={() => void settings.refetch()}
        >
          <form
            className="max-w-xl space-y-4 rounded-2xl border border-line bg-white p-5"
            onSubmit={(event) => {
              event.preventDefault();
              saveSettings.mutate(activeSettings);
            }}
          >
            <h2 className="text-lg font-extrabold text-navy">Quiz settings</h2>
            <Field label="Title" htmlFor="qs-title">
              <Input
                id="qs-title"
                value={activeSettings.title ?? ''}
                disabled={!canEditSettings}
                onChange={(event) =>
                  setSettingsForm({ ...activeSettings, title: event.target.value })
                }
                required
              />
            </Field>
            <Field label="Description" htmlFor="qs-desc">
              <Textarea
                id="qs-desc"
                value={activeSettings.description ?? ''}
                disabled={!canEditSettings}
                onChange={(event) =>
                  setSettingsForm({ ...activeSettings, description: event.target.value })
                }
              />
            </Field>
            <Field
              label="Questions per test"
              htmlFor="qs-count"
              hint={`Question bank has ${settings.data?.total_questions_available ?? 0} questions`}
            >
              <Input
                id="qs-count"
                type="number"
                min={1}
                disabled={!canEditSettings}
                value={activeSettings.questions_per_test ?? 10}
                onChange={(event) =>
                  setSettingsForm({
                    ...activeSettings,
                    questions_per_test: Number(event.target.value) || 1,
                  })
                }
                required
              />
            </Field>
            {canEditSettings ? (
            <Button type="submit" loading={saveSettings.isPending}>
              Save settings
            </Button>
            ) : null}
          </form>
        </QueryState>
      ) : null}

      {tab === 'attempts' ? (
        <QueryState
          isLoading={attempts.isLoading}
          isError={attempts.isError}
          error={attempts.error}
          onRetry={() => void attempts.refetch()}
        >
          {attempts.data?.length ? (
            <ul className="space-y-3">
              {attempts.data.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white px-5 py-4"
                >
                  <div>
                    <p className="font-extrabold text-navy">
                      {item.score}/{item.total}
                    </p>
                    <p className="text-xs text-muted">
                      {formatDateTime(item.completed_at || item.created_at)}
                    </p>
                  </div>
                  <p className="text-xs font-semibold text-muted">
                    {item.user_id ? 'Signed-in user' : 'Guest'}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="No attempts yet" body="Completed quizzes will show up here." />
          )}
        </QueryState>
      ) : null}

      {tab === 'questions' ? (
        <div className="grid gap-6 xl:grid-cols-[420px_1fr]">
          <form
            className="h-fit space-y-4 rounded-2xl border border-line bg-white p-5"
            onSubmit={(event) => {
              event.preventDefault();
              if (form.options.some((option) => !option.trim())) {
                toast('Fill all four options', 'error');
                return;
              }
              saveQuestion.mutate();
            }}
          >
            <h2 className="text-xl font-extrabold text-navy">
              {editingId ? 'Edit question' : 'New question'}
            </h2>

            <Field label="Question *" htmlFor="q-text">
              <Textarea
                id="q-text"
                placeholder="Question"
                value={form.question}
                onChange={(event) => setForm({ ...form, question: event.target.value })}
                required
              />
            </Field>

            <fieldset className="space-y-2">
              <legend className="mb-1.5 block text-sm font-semibold text-ink">
                Options (select the correct one) *
              </legend>
              {form.options.map((option, index) => (
                <label key={letters[index]} className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="correct-option"
                    className="h-4 w-4 accent-brand"
                    checked={form.correct_option === index}
                    onChange={() => setForm({ ...form, correct_option: index })}
                  />
                  <span className="w-5 text-sm font-bold text-muted">{letters[index]}</span>
                  <Input
                    placeholder={`Option ${letters[index]}`}
                    value={option}
                    onChange={(event) => {
                      const options = [...form.options];
                      options[index] = event.target.value;
                      setForm({ ...form, options });
                    }}
                    required
                  />
                </label>
              ))}
            </fieldset>

            <Field label="Explanation (optional)" htmlFor="q-explain">
              <Input
                id="q-explain"
                placeholder="Explanation (optional)"
                value={form.explanation ?? ''}
                onChange={(event) => setForm({ ...form, explanation: event.target.value })}
              />
            </Field>

            <Field label="Reference (optional)" htmlFor="q-ref">
              <Input
                id="q-ref"
                placeholder="e.g. MoRTH 5th Rev., Clause 903.2"
                value={form.reference ?? ''}
                onChange={(event) => setForm({ ...form, reference: event.target.value })}
              />
            </Field>

            <div className="flex gap-2">
              <Button type="submit" loading={saveQuestion.isPending}>
                Save
              </Button>
              {editingId ? (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setEditingId(null);
                    setForm(blank());
                  }}
                >
                  Cancel
                </Button>
              ) : null}
            </div>
          </form>

          <QueryState
            isLoading={questions.isLoading}
            isError={questions.isError}
            error={questions.error}
            onRetry={() => void questions.refetch()}
          >
            {questions.data?.length ? (
              <ul className="space-y-3">
                {questions.data.map((item) => (
                  <li key={item.id} className="rounded-2xl border border-line bg-white p-5">
                    <p className="text-xs font-bold uppercase tracking-wide text-brand">
                      Correct {letters[item.correct_option] ?? item.correct_option}
                      {item.reference ? ` · ${item.reference}` : ''}
                    </p>
                    <h3 className="mt-1 font-extrabold text-navy">{item.question}</h3>
                    <ul className="mt-3 space-y-1 text-sm text-muted">
                      {item.options.map((option, optionIndex) => (
                        <li key={`${item.id}-${optionIndex}`}>
                          <span className="font-bold text-ink">{letters[optionIndex]}.</span>{' '}
                          {option}
                        </li>
                      ))}
                    </ul>
                    <div className="mt-4 flex gap-2">
                      <Button size="sm" variant="secondary" onClick={() => edit(item)}>
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => removeQuestion.mutate(item.id)}
                      >
                        Delete
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                title="No questions yet"
                body="Add a question on the left. Users get a random set sized by quiz settings."
              />
            )}
          </QueryState>
        </div>
      ) : null}
    </div>
  );
}
