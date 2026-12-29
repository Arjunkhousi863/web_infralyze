import { readCriteria } from '@/lib/criteria-document';
import { sanitizeHtml } from '@/lib/sanitize-html';
import { authHttp } from '@/lib/http';
import { isPendingChange } from '@/lib/writes';
import { env } from '@/lib/env';
import { readContentLock } from '@/lib/plan-access';
import type { CircularRecord, CircularWrite } from '@/types/content';

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : value == null ? '' : String(value);
}

function unwrapList(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  const record = asRecord(data);
  if (Array.isArray(record.items)) return record.items;
  if (Array.isArray(record.results)) return record.results;
  if (Array.isArray(record.data)) return record.data;
  return [];
}

export function normalizeCircular(value: unknown): CircularRecord {
  const record = asRecord(value);
  const parsed = readCriteria(record.description_json, record.description);
  const html = parsed.html ? sanitizeHtml(parsed.html) : '';
  const version = Number(record.data_version);
  return {
    id: asString(record.id),
    title: asString(record.title),
    circular_date: asString(record.circular_date),
    category: asString(record.category),
    issued_by: asString(record.issued_by),
    description: parsed.text || asString(record.description),
    description_html: html,
    notify_push: Boolean(record.notify_push),
    file_path: asString(record.file_path),
    file_name: asString(record.file_name),
    file_url: asString(record.file_url),
    download_url: asString(record.download_url),
    uploaded_by: asString(record.uploaded_by),
    uploader_name: asString(record.uploader_name) || '—',
    created_at: asString(record.created_at),
    data_version: Number.isFinite(version) && version > 0 ? version : 1,
    ...readContentLock(record),
  };
}

function listParams(offset: number, limit: number) {
  return { limit, offset };
}

function appendForm(body: FormData, input: CircularWrite) {
  if (input.title != null) body.append('title', input.title);
  if (input.issued_by != null) body.append('issued_by', input.issued_by);
  if (input.category) body.append('category', input.category);
  if (input.circular_date != null && String(input.circular_date).trim()) {
    body.append('circular_date', String(input.circular_date).trim());
  }
  if (input.description != null) body.append('description', input.description);
  if (input.notify_push != null) body.append('notify_push', String(input.notify_push));
  if (input.data_version != null) body.append('data_version', String(input.data_version));
  if (input.file) body.append('file', input.file);
}

export function circularFileUrl(value?: string | null): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.pathname.startsWith('/api/')) return `${parsed.pathname}${parsed.search}`;
      if (parsed.pathname.startsWith('/auth-service/')) {
        return `${parsed.pathname.slice('/auth-service'.length)}${parsed.search}`;
      }
      return trimmed;
    } catch {
      return null;
    }
  }
  if (trimmed.startsWith('/auth-service/')) return trimmed.slice('/auth-service'.length);
  if (trimmed.startsWith('/')) return trimmed;
  if (trimmed.startsWith('api/')) return `/${trimmed}`;
  return `${env.authBaseUrl}/${trimmed}`.replace(`${env.authBaseUrl}/`, '/');
}

async function asPdf(blob: Blob): Promise<Blob> {
  if (blob.type.includes('json') || blob.type.includes('text')) {
    const text = await blob.text();
    throw new Error(text.slice(0, 180) || 'Could not load the PDF.');
  }
  if (!blob.type || blob.type === 'application/octet-stream') {
    return new Blob([blob], { type: 'application/pdf' });
  }
  return blob;
}

async function fetchFile(url: string): Promise<Blob> {
  const absolute = circularFileUrl(url);
  if (!absolute) throw new Error('This circular has no PDF.');
  if (absolute.startsWith('/')) {
    const { data } = await authHttp.get<Blob>(absolute, { responseType: 'blob' });
    return asPdf(data);
  }
  const response = await fetch(absolute);
  if (!response.ok) throw new Error('Could not load the PDF.');
  return asPdf(await response.blob());
}

const pageSize = 10;
let listCache: { admin: boolean; at: number; promise: Promise<CircularRecord[]> } | null = null;
let snapshot: { admin: boolean; items: CircularRecord[] } | null = null;

export function clearCircularCache() {
  listCache = null;
  snapshot = null;
}

export function cachedCirculars(admin: boolean): CircularRecord[] | null {
  return snapshot && snapshot.admin === admin ? snapshot.items : null;
}

async function listPage(admin: boolean, offset: number, limit = pageSize): Promise<CircularRecord[]> {
  const path = admin ? '/api/v1/circulars/admin' : '/api/v1/user/circulars';
  const { data } = await authHttp.get<unknown>(path, {
    params: listParams(offset, limit),
    timeout: 60000,
  });
  return unwrapList(data).map(normalizeCircular);
}

function appendUnique(target: CircularRecord[], seen: Set<string>, page: CircularRecord[]) {
  for (const item of page) {
    if (item.id && seen.has(item.id)) continue;
    if (item.id) seen.add(item.id);
    target.push(item);
  }
}

async function loadCirculars(
  admin: boolean,
  onUpdate?: (items: CircularRecord[]) => void,
): Promise<CircularRecord[]> {
  const items: CircularRecord[] = [];
  const seen = new Set<string>();
  const first = await listPage(admin, 0);
  appendUnique(items, seen, first);
  onUpdate?.(items.slice());
  if (first.length < pageSize) {
    snapshot = { admin, items: items.slice() };
    return items;
  }
  let offset = pageSize;
  for (;;) {
    const offsets = [offset, offset + pageSize, offset + pageSize * 2, offset + pageSize * 3];
    const pages = await Promise.all(offsets.map((value) => listPage(admin, value)));
    let done = false;
    for (const page of pages) {
      appendUnique(items, seen, page);
      if (page.length < pageSize) {
        done = true;
        break;
      }
    }
    onUpdate?.(items.slice());
    if (done || offset >= 2000) break;
    offset += pageSize * 4;
  }
  snapshot = { admin, items: items.slice() };
  return items;
}

export const circularsService = {
  listPage,
  async list(admin: boolean, onUpdate?: (items: CircularRecord[]) => void): Promise<CircularRecord[]> {
    if (!onUpdate && snapshot && snapshot.admin === admin) {
      if (!listCache || listCache.admin !== admin || Date.now() - listCache.at >= 600000) {
        const promise = loadCirculars(admin);
        listCache = { admin, at: Date.now(), promise };
        promise.catch(() => {
          if (listCache?.promise === promise) listCache = null;
        });
      }
      return snapshot.items;
    }
    if (!onUpdate && listCache && listCache.admin === admin && Date.now() - listCache.at < 600000) {
      return listCache.promise;
    }
    const promise = loadCirculars(admin, onUpdate);
    listCache = { admin, at: Date.now(), promise };
    promise.catch(() => {
      if (listCache?.promise === promise) listCache = null;
    });
    return promise;
  },
  async get(id: string, admin: boolean): Promise<CircularRecord> {
    const path = admin ? `/api/v1/circulars/admin/${id}` : `/api/v1/user/circulars/${id}`;
    const { data } = await authHttp.get<unknown>(path);
    return normalizeCircular(data);
  },
  async create(input: CircularWrite): Promise<CircularRecord | { status: string }> {
    const body = new FormData();
    appendForm(body, input);
    const { data } = await authHttp.post<unknown>('/api/v1/circulars/admin', body);
    clearCircularCache();
    if (isPendingChange(data)) return data as { status: string };
    return normalizeCircular(data);
  },
  async update(id: string, input: CircularWrite): Promise<CircularRecord | { status: string }> {
    const body = new FormData();
    appendForm(body, input);
    const { data } = await authHttp.patch<unknown>(`/api/v1/circulars/admin/${id}`, body);
    clearCircularCache();
    if (isPendingChange(data)) return data as { status: string };
    return normalizeCircular(data);
  },
  async remove(id: string): Promise<unknown> {
    const { data } = await authHttp.delete(`/api/v1/circulars/admin/${id}`);
    clearCircularCache();
    return data;
  },
  async fileBlob(item: CircularRecord, download = false): Promise<Blob> {
    const source = download
      ? item.download_url || item.file_url
      : item.file_url || item.download_url;
    try {
      return await fetchFile(source);
    } catch (error) {
      const fallback = download ? item.file_url : item.download_url;
      if (fallback && fallback !== source) return fetchFile(fallback);
      throw error;
    }
  },
};

export async function downloadCircular(item: CircularRecord): Promise<void> {
  const blob = await circularsService.fileBlob(item, true);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = item.file_name || `${item.title || 'circular'}.pdf`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
