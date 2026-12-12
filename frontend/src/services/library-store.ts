import {
  categories,
  chapters,
  codes,
  labs,
  roadItems,
  sampleNotice,
  seedCirculars,
  seedNotices,
  seedQuestions,
  toSorItem,
  type SeedQuizQuestion,
} from '@/data/catalog';
import type {
  Circular,
  CircularInput,
  HomePayload,
  Notice,
  NoticeInput,
  Overview,
  Page,
  SearchPayload,
  SorCategoryDetail,
  SorItem,
} from '@/types/content';

const STORAGE_KEY = 'infralyze.library';

type EditableLibrary = {
  circulars: Circular[];
  notices: Notice[];
  questions: SeedQuizQuestion[];
};

function cloneSeed(): EditableLibrary {
  return {
    circulars: structuredClone(seedCirculars),
    notices: structuredClone(seedNotices),
    questions: structuredClone(seedQuestions),
  };
}

function load(): EditableLibrary {
  const seed = cloneSeed();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seed;
    const saved = JSON.parse(raw) as Partial<EditableLibrary>;
    return {
      circulars: saved.circulars ?? seed.circulars,
      notices: saved.notices ?? seed.notices,
      questions: saved.questions ?? seed.questions,
    };
  } catch {
    return seed;
  }
}

const state = load();

function persist(): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function missing(label: string): never {
  throw new Error(`${label} not found`);
}

function nextId(rows: Array<{ id: number }>): number {
  return rows.reduce((max, row) => Math.max(max, row.id), 0) + 1;
}

function includes(query: string, ...parts: Array<string | undefined>): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return parts.some((part) => part?.toLowerCase().includes(needle));
}

export const library = {
  home(): HomePayload {
    const publishedCirculars = state.circulars.filter((row) => row.is_published).length;
    return {
      stats: [
        { label: 'SOR categories', value: String(categories.length) },
        { label: 'Sample SOR rows', value: String(roadItems.length) },
        { label: 'Circulars', value: String(publishedCirculars) },
        { label: 'Codes & lab notes', value: String(codes.length + labs.length) },
      ],
      categories,
      notices: state.notices.filter((row) => row.is_active),
      sample_notice: sampleNotice,
    };
  },
  categories() {
    return categories;
  },
  category(slug: string): SorCategoryDetail {
    const category = categories.find((row) => row.slug === slug);
    if (!category) missing('SOR category');
    return { ...category, chapters: category.slug === 'road-and-bridge' ? chapters : [] };
  },
  items(slug: string, params: { q?: string; chapter_id?: number; page?: number }): Page<SorItem> {
    const category = categories.find((row) => row.slug === slug);
    if (!category) missing('SOR category');
    const page = params.page ?? 1;
    const pageSize = 20;
    if (category.status !== 'published') return { items: [], total: 0, page, page_size: pageSize };
    const rows = roadItems
      .filter((row) => (params.chapter_id ? row.chapter_id === params.chapter_id : true))
      .filter((row) => includes(params.q ?? '', row.item_code, row.description, row.scope))
      .map(toSorItem);
    const start = (page - 1) * pageSize;
    return {
      items: rows.slice(start, start + pageSize),
      total: rows.length,
      page,
      page_size: pageSize,
    };
  },
  item(id: number): SorItem {
    const row = roadItems.find((entry) => entry.id === id);
    if (!row) missing('SOR item');
    return toSorItem(row);
  },
  circulars(q?: string, includeUnpublished = false): Page<Circular> {
    const rows = state.circulars
      .filter((row) => includeUnpublished || row.is_published)
      .filter((row) => includes(q ?? '', row.title, row.summary, row.department, row.reference_no))
      .sort((a, b) => b.published_on.localeCompare(a.published_on));
    return { items: rows, total: rows.length, page: 1, page_size: 100 };
  },
  circular(id: number, includeUnpublished = false): Circular {
    const row = state.circulars.find((entry) => entry.id === id);
    if (!row || (!includeUnpublished && !row.is_published)) missing('Circular');
    return row;
  },
  saveCircular(input: CircularInput, id?: number): Circular {
    if (id) {
      const index = state.circulars.findIndex((row) => row.id === id);
      if (index < 0) missing('Circular');
      const next = { ...state.circulars[index], ...input };
      state.circulars[index] = next;
      persist();
      return next;
    }
    const created: Circular = {
      ...input,
      id: nextId(state.circulars),
      created_at: new Date().toISOString(),
    };
    state.circulars = [created, ...state.circulars];
    persist();
    return created;
  },
  deleteCircular(id: number): void {
    if (!state.circulars.some((row) => row.id === id)) missing('Circular');
    state.circulars = state.circulars.filter((row) => row.id !== id);
    persist();
  },
  codes(params?: { q?: string; family?: string }) {
    return codes.filter((row) => {
      if (params?.family && row.family !== params.family) return false;
      return includes(params?.q ?? '', row.title, row.code, row.summary);
    });
  },
  code(slug: string) {
    const row = codes.find((entry) => entry.slug === slug);
    if (!row) missing('Code');
    return row;
  },
  labs() {
    return labs;
  },
  lab(slug: string) {
    const row = labs.find((entry) => entry.slug === slug);
    if (!row) missing('Lab note');
    return row;
  },
  notices(activeOnly: boolean): Notice[] {
    return state.notices.filter((row) => (activeOnly ? row.is_active : true));
  },
  saveNotice(input: NoticeInput, id?: number): Notice {
    if (id) {
      const index = state.notices.findIndex((row) => row.id === id);
      if (index < 0) missing('Notice');
      const next = { ...state.notices[index], ...input };
      state.notices[index] = next;
      persist();
      return next;
    }
    const created: Notice = {
      ...input,
      id: nextId(state.notices),
      created_at: new Date().toISOString(),
    };
    state.notices = [created, ...state.notices];
    persist();
    return created;
  },
  deleteNotice(id: number): void {
    if (!state.notices.some((row) => row.id === id)) missing('Notice');
    state.notices = state.notices.filter((row) => row.id !== id);
    persist();
  },
  search(q: string): SearchPayload {
    const query = q.trim();
    if (query.length < 2) return { query, hits: [] };
    const hits: SearchPayload['hits'] = [];
    roadItems
      .filter((row) => includes(query, row.item_code, row.description))
      .slice(0, 8)
      .forEach((row) => {
        const full = toSorItem(row);
        hits.push({
          kind: 'sor_item',
          id: full.id,
          title: `${full.item_code} ${full.description}`,
          subtitle: full.category_title,
          category_slug: full.category_slug,
        });
      });
    state.circulars
      .filter(
        (row) => row.is_published && includes(query, row.title, row.reference_no, row.summary),
      )
      .slice(0, 6)
      .forEach((row) => {
        hits.push({
          kind: 'circular',
          id: row.id,
          title: row.title,
          subtitle: row.department || row.reference_no,
        });
      });
    codes
      .filter((row) => includes(query, row.title, row.code, row.summary))
      .slice(0, 6)
      .forEach((row) => {
        hits.push({
          kind: 'code',
          id: row.id,
          title: `${row.code} — ${row.title}`,
          subtitle: row.family,
          slug: row.slug,
        });
      });
    return { query, hits };
  },
  overview(): Overview {
    const publishedCirculars = state.circulars.filter((row) => row.is_published).length;
    const questions = state.questions.filter((row) => row.is_published).length;
    const cards = [
      { key: 'circulars', label: 'Circulars', value: publishedCirculars },
      { key: 'sor_items', label: 'SOR items', value: roadItems.length },
      { key: 'quiz', label: 'Quiz questions', value: questions },
      { key: 'open_feedback', label: 'Open requests', value: 0 },
    ];
    return {
      cards,
      chart: cards.map((card) => ({ label: card.label, value: card.value })),
      notices: [...state.notices].sort((a, b) => b.created_at.localeCompare(a.created_at)),
    };
  },
};
