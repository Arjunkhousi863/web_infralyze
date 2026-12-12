const BEST_KEY = 'infralyze.quiz.best';
const LAST_KEY = 'infralyze.quiz.last';

export type QuizRecord = {
  correct: number;
  total: number;
};

function read(key: string): QuizRecord | null {
  const raw = localStorage.getItem(key);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as QuizRecord;
    if (
      typeof parsed.correct !== 'number' ||
      typeof parsed.total !== 'number' ||
      parsed.total <= 0
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function readBestScore(): QuizRecord | null {
  return read(BEST_KEY);
}

export function readLastScore(): QuizRecord | null {
  return read(LAST_KEY);
}

export function recordQuizScore(score: QuizRecord): void {
  localStorage.setItem(LAST_KEY, JSON.stringify(score));
  const best = read(BEST_KEY);
  const nextRatio = score.correct / score.total;
  const bestRatio = best ? best.correct / best.total : -1;
  if (!best || nextRatio > bestRatio || (nextRatio === bestRatio && score.correct > best.correct)) {
    localStorage.setItem(BEST_KEY, JSON.stringify(score));
  }
}

export function formatScore(score: QuizRecord | null): string {
  if (!score) return '—';
  return `${score.correct}/${score.total}`;
}
