export async function copyText(value: string): Promise<boolean> {
  const text = value.trim();
  if (!text) return false;

  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to execCommand.
  }

  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.left = '-9999px';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

export function textFromTarget(target: EventTarget | null): string | null {
  if (!(target instanceof HTMLElement)) return null;

  const explicit = target.closest<HTMLElement>('[data-copy]');
  if (explicit?.dataset.copy != null) {
    return explicit.dataset.copy || explicit.innerText;
  }

  if (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement
  ) {
    return String(target.value ?? '');
  }

  const cell = target.closest('td, th, [data-copyable]');
  if (cell instanceof HTMLElement) {
    return cell.innerText;
  }

  return null;
}
