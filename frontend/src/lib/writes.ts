export function isPendingChange(value: unknown): boolean {
  return Boolean(
    value &&
      typeof value === 'object' &&
      'status' in value &&
      (value as { status?: unknown }).status === 'pending',
  );
}

export function writeSuccessMessage(result: unknown, savedMessage: string): string {
  return isPendingChange(result) ? 'Sent for admin approval' : savedMessage;
}
