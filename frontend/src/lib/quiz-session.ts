const KEY = 'infralyze.quiz.session';

export type StoredQuizSession = {
  attempt_id: string;
  guest_token: string;
};

export function saveQuizSession(session: StoredQuizSession): void {
  sessionStorage.setItem(KEY, JSON.stringify(session));
}

export function readQuizSession(): StoredQuizSession | null {
  const raw = sessionStorage.getItem(KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as StoredQuizSession;
    if (!parsed.attempt_id || !parsed.guest_token) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearQuizSession(): void {
  sessionStorage.removeItem(KEY);
}
