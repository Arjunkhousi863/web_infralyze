const KEY = 'infralyze.quiz.session';

export type StoredQuizSession = {
  attempt_id: string;
  guest_token: string | null;
};

export function saveQuizSession(session: StoredQuizSession): void {
  if (!session.attempt_id) return;
  sessionStorage.setItem(
    KEY,
    JSON.stringify({
      attempt_id: session.attempt_id,
      guest_token: session.guest_token || null,
    }),
  );
}

export function readQuizSession(): StoredQuizSession | null {
  const raw = sessionStorage.getItem(KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<StoredQuizSession>;
    if (!parsed.attempt_id) return null;
    return {
      attempt_id: parsed.attempt_id,
      guest_token: parsed.guest_token || null,
    };
  } catch {
    return null;
  }
}

export function clearQuizSession(): void {
  sessionStorage.removeItem(KEY);
}
