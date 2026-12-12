import type { Lab } from '@/types/content';

export function labTypeLabel(value?: string | null): string {
  if (value === 'government') return 'Government';
  if (value === 'private') return 'Private';
  return value?.trim() || 'Lab';
}

export function wordCount(value: string): number {
  const trimmed = value.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function websiteHref(value?: string | null): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function labSearchBlob(lab: Lab): string {
  return [
    lab.name,
    lab.address,
    lab.contact_person,
    lab.contact_mobile,
    lab.email,
    lab.website,
    lab.description,
  ]
    .filter(Boolean)
    .join(' ');
}

export function safeHttpUrl(value?: string | null): string | null {
  const trimmed = value?.trim();
  if (!trimmed || !/^https?:\/\//i.test(trimmed)) return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol === 'http:' || url.protocol === 'https:') return trimmed;
  } catch {
    return null;
  }
  return null;
}

export function safeMediaUrl(value?: string | null): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  return safeHttpUrl(trimmed);
}

export function telHref(value: string): string {
  return `tel:${value.replace(/[^\d+]/g, '')}`;
}
