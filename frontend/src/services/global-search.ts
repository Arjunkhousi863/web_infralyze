import { chapterItemsService } from '@/services/chapter-items.service';
import { chaptersService } from '@/services/chapters.service';
import { circularsService } from '@/services/circulars.service';
import { contentService } from '@/services/content.service';
import { labsService } from '@/services/labs.service';
import { projectCategoriesService } from '@/services/project-categories.service';
import { testsService } from '@/services/tests.service';
import { labSearchBlob } from '@/lib/lab';
import type { PlanRequiredPlan } from '@/types/billing';
import type {
  Chapter,
  ChapterItem,
  Lab,
  MasterTest,
  AcceptanceCriterion,
  ProjectCategory,
  TestMaterial,
} from '@/types/content';

export type GlobalSearchKind =
  | 'section'
  | 'page'
  | 'lab'
  | 'test'
  | 'material'
  | 'criteria'
  | 'circular'
  | 'sor_item'
  | 'sor_chapter'
  | 'sor_category'
  | 'code';

export type GlobalSearchHit = {
  id: string;
  kind: GlobalSearchKind;
  title: string;
  subtitle: string;
  href: string;
  score: number;
  exactSection?: boolean;
  locked?: boolean;
  plans?: PlanRequiredPlan[];
  section?: string;
};

type SearchOptions = {
  signedIn: boolean;
  admin: boolean;
  staff: boolean;
};

type SiteIndex = {
  labs: Lab[];
  categories: ProjectCategory[];
  chapters: Chapter[];
  chapterItems: ChapterItem[];
  tests: MasterTest[];
  criteria: AcceptanceCriterion[];
  materials: TestMaterial[];
};

const sections: Array<{
  title: string;
  href: string;
  aliases: string[];
  kind: 'section' | 'page';
  subtitle: string;
  signedInOnly?: boolean;
  staffOnly?: boolean;
  userOnly?: boolean;
}> = [
  { title: 'Home', href: '/', aliases: ['home'], kind: 'page', subtitle: 'Start page' },
  {
    title: 'SORs',
    href: '/sors',
    aliases: ['sor', 'sors', 'schedule of rates', 'schedules of rates', 'rates'],
    kind: 'section',
    subtitle: 'Schedule of rates',
  },
  {
    title: 'Circulars',
    href: '/circulars',
    aliases: ['circular', 'circulars'],
    kind: 'section',
    subtitle: 'Department circulars',
  },
  {
    title: 'Master Tests',
    href: '/tests',
    aliases: ['test', 'tests', 'master test', 'master tests'],
    kind: 'section',
    subtitle: 'Test types and materials',
    staffOnly: true,
  },
  {
    title: 'Acceptance Criteria',
    href: '/acceptance-criteria',
    aliases: ['acceptance', 'acceptance criteria', 'acceptance criterion', 'criteria'],
    kind: 'section',
    subtitle: 'Acceptance criteria across tests',
    staffOnly: true,
  },
  {
    title: 'Construction Materials',
    href: '/standard-materials',
    aliases: [
      'construction material',
      'construction materials',
      'standard material',
      'standard materials',
      'material',
      'materials',
    ],
    kind: 'section',
    subtitle: 'Construction materials used in quality-control tests',
    userOnly: true,
  },
  {
    title: 'Labs',
    href: '/labs',
    aliases: ['lab', 'labs', 'laboratory', 'laboratories', 'testing lab', 'testing labs'],
    kind: 'section',
    subtitle: 'Testing laboratories',
  },
  { title: 'Quiz', href: '/quiz', aliases: ['quiz', 'quizzes'], kind: 'section', subtitle: 'Quality control quiz' },
  {
    title: 'Codes & standards',
    href: '/codes',
    aliases: ['code', 'codes', 'standard', 'standards', 'codes and standards'],
    kind: 'section',
    subtitle: 'Codes and standards',
  },
  { title: 'About', href: '/about', aliases: ['about', 'about us'], kind: 'page', subtitle: 'About Infralyze' },
  {
    title: 'Contact Us',
    href: '/contact',
    aliases: ['contact', 'contact us'],
    kind: 'page',
    subtitle: 'Contact Infralyze',
  },
  {
    title: 'Privacy Policy',
    href: '/privacy',
    aliases: ['privacy', 'privacy policy'],
    kind: 'page',
    subtitle: 'Privacy policy',
  },
  {
    title: 'Terms of Service',
    href: '/terms',
    aliases: ['terms', 'terms of service'],
    kind: 'page',
    subtitle: 'Terms of service',
  },
  { title: 'Log in', href: '/login', aliases: ['login', 'log in', 'sign in'], kind: 'page', subtitle: 'Sign in' },
  {
    title: 'Sign up',
    href: '/register',
    aliases: ['register', 'sign up', 'create account'],
    kind: 'page',
    subtitle: 'Create an account',
  },
  {
    title: 'Profile',
    href: '/account',
    aliases: ['profile', 'account', 'my account'],
    kind: 'page',
    subtitle: 'Your account',
    signedInOnly: true,
  },
];

let cache: { key: string; at: number; promise: Promise<SiteIndex> } | null = null;

export function clearSearchCache() {
  cache = null;
}

function normalize(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

async function settled<T>(promise: Promise<T>, fallback: T): Promise<T> {
  try {
    return await promise;
  } catch {
    return fallback;
  }
}

function scoreText(query: string, title: string, extra: string): number {
  const q = normalize(query);
  const heading = normalize(title);
  const body = normalize(extra);
  if (!q) return 0;
  if (heading === q) return 100;
  if (heading.startsWith(q)) return 82;
  if (heading.includes(q)) return 64;
  if (body.includes(q)) return 36;
  const words = q.split(' ').filter(Boolean);
  if (words.length > 1 && words.every((word) => heading.includes(word) || body.includes(word))) {
    return 28;
  }
  return 0;
}

async function loadIndex(options: SearchOptions): Promise<SiteIndex> {
  const key = `${options.signedIn ? 'in' : 'out'}:${options.admin ? 'admin' : options.staff ? 'staff' : 'user'}`;
  if (cache && cache.key === key && Date.now() - cache.at < 30_000) return cache.promise;

  const promise = (async () => {
    const [labs, categories, chapters, chapterItems, tests, criteria, materials] = await Promise.all([
      settled(labsService.listPublic(), []),
      settled(projectCategoriesService.listPublic(), []),
      settled(chaptersService.list(options.admin), []),
      settled(chapterItemsService.list(options.admin), []),
      options.staff ? settled(testsService.listTests(options.admin), []) : Promise.resolve([]),
      options.staff ? settled(testsService.listCriteria(options.admin), []) : Promise.resolve([]),
      settled(testsService.listStandardMaterials(options.signedIn), []),
    ]);
    return {
      labs: Array.isArray(labs) ? labs : [],
      categories: Array.isArray(categories) ? categories : [],
      chapters: Array.isArray(chapters) ? chapters : [],
      chapterItems: Array.isArray(chapterItems) ? chapterItems : [],
      tests: Array.isArray(tests) ? tests : [],
      materials: Array.isArray(materials) ? materials : [],
      criteria: Array.isArray(criteria) ? criteria : [],
    };
  })();

  cache = { key, at: Date.now(), promise };
  try {
    return await promise;
  } catch (error) {
    cache = null;
    throw error;
  }
}

function categorySlug(
  categories: ProjectCategory[],
  categoryId?: string | null,
  slug?: string | null,
): string | null {
  if (slug) return slug;
  if (!categoryId) return null;
  return categories.find((category) => category.id === categoryId)?.slug ?? null;
}

export function globalKindLabel(kind: GlobalSearchKind): string {
  if (kind === 'section') return 'Section';
  if (kind === 'page') return 'Page';
  if (kind === 'lab') return 'Lab';
  if (kind === 'test') return 'Master test';
  if (kind === 'material') return 'Construction material';
  if (kind === 'criteria') return 'Acceptance criteria';
  if (kind === 'circular') return 'Circular';
  if (kind === 'sor_item') return 'SOR item';
  if (kind === 'sor_chapter') return 'Chapter';
  if (kind === 'sor_category') return 'SOR';
  if (kind === 'code') return 'Code';
  return 'Result';
}

export async function searchSite(query: string, options: SearchOptions): Promise<GlobalSearchHit[]> {
  const q = normalize(query);
  if (q.length < 2) return [];

  const index = await loadIndex(options);
  const hits: GlobalSearchHit[] = [];

  for (const section of sections) {
    if (section.signedInOnly && !options.signedIn) continue;
    if (section.staffOnly && !options.staff) continue;
    if (section.userOnly && options.staff) continue;
    const exact = section.aliases.includes(q) || normalize(section.title) === q;
    const prefix = q.length >= 3 && section.aliases.some((alias) => alias.startsWith(q));
    const contained = section.aliases.some((alias) => alias.includes(q)) || normalize(section.title).includes(q);
    if (!exact && !prefix && !contained) continue;
    hits.push({
      id: section.href,
      kind: section.kind,
      title: section.title,
      subtitle: section.subtitle,
      href: section.href,
      score: exact ? 140 : prefix ? 96 : 70,
      exactSection: exact,
    });
  }

  for (const category of index.categories) {
    const score = scoreText(q, category.name, category.slug);
    if (!score) continue;
    hits.push({
      id: category.id,
      kind: 'sor_category',
      title: category.name,
      subtitle: category.locked ? 'Locked SOR category' : category.coming_soon ? 'Coming soon' : 'SOR category',
      href: `/sors/${category.slug}`,
      score: score + 4,
      locked: category.locked === true,
      plans: category.plans ?? [],
      section: 'sors',
    });
  }

  for (const lab of index.labs) {
    const score = scoreText(q, lab.name, lab.locked ? lab.lab_type : labSearchBlob(lab));
    if (!score) continue;
    hits.push({
      id: lab.id,
      kind: 'lab',
      title: lab.name,
      subtitle: lab.locked
        ? 'Locked lab'
        : options.signedIn
          ? [lab.lab_type, lab.address].filter(Boolean).join(' · ') || 'Testing lab'
          : lab.lab_type || 'Testing lab',
      href: `/labs/${lab.id}`,
      score,
      locked: lab.locked === true,
      plans: lab.plans ?? [],
      section: 'labs',
    });
  }

  for (const material of index.materials) {
    if (!material.is_standard) continue;
    const score = scoreText(q, material.name, 'construction material');
    if (!score) continue;
    hits.push({
      id: material.id,
      kind: 'material',
      title: material.name,
      subtitle: 'Construction material',
      href: `/standard-materials/${material.id}`,
      score,
    });
  }

  for (const test of index.tests) {
    const extra = test.locked
      ? [test.test_type, test.test_on, test.posted_by].filter(Boolean).join(' ')
      : [test.test_type, test.test_on, test.targets, test.method, test.posted_by, ...(test.material_names ?? [])]
          .filter(Boolean)
          .join(' ');
    const score = scoreText(q, test.name, extra);
    if (!score) continue;
    hits.push({
      id: test.id,
      kind: 'test',
      title: test.name,
      subtitle: test.locked
        ? 'Locked master test'
        : [test.test_type, test.test_on].filter(Boolean).join(' · ') || 'Master test',
      href: `/tests?q=${encodeURIComponent(test.name)}`,
      score,
      locked: test.locked === true,
      plans: test.plans ?? [],
      section: 'tests',
    });
  }

  for (const item of index.criteria) {
    const score = scoreText(q, item.name, `${item.locked ? '' : item.criteria} ${item.posted_by}`);
    if (!score) continue;
    hits.push({
      id: item.id,
      kind: 'criteria',
      title: item.name,
      subtitle: item.locked
        ? 'Locked acceptance criteria'
        : item.posted_by
          ? `Posted by ${item.posted_by}`
          : 'Acceptance criteria',
      href: `/acceptance-criteria?q=${encodeURIComponent(item.name)}&id=${encodeURIComponent(item.id)}`,
      score,
      locked: item.locked === true,
      plans: item.plans ?? [],
      section: 'acceptance_criteria',
    });
  }

  const circulars = await settled(circularsService.list(options.admin), []);
  for (const circular of circulars) {
    const score = scoreText(
      q,
      circular.title,
      `${circular.category} ${circular.issued_by} ${circular.locked ? '' : circular.description} ${circular.uploader_name}`,
    );
    if (!score) continue;
    hits.push({
      id: circular.id,
      kind: 'circular',
      title: circular.title,
      subtitle: circular.locked
        ? 'Locked circular'
        : [circular.category, circular.issued_by].filter(Boolean).join(' · ') || 'Circular',
      href: `/circulars?id=${encodeURIComponent(circular.id)}`,
      score,
      locked: circular.locked === true,
      plans: circular.plans ?? [],
      section: 'circulars',
    });
  }

  const chaptersById = new Map(index.chapters.map((chapter) => [chapter.id, chapter]));

  for (const chapter of index.chapters) {
    const score = scoreText(
      q,
      `${chapter.chapter_number} ${chapter.title}`,
      `${chapter.locked ? '' : (chapter.description ?? '')} ${chapter.project_category_name ?? ''}`,
    );
    if (!score) continue;
    const slug = categorySlug(
      index.categories,
      chapter.project_category_id,
      chapter.project_category_slug,
    );
    hits.push({
      id: chapter.id,
      kind: 'sor_chapter',
      title: `${chapter.chapter_number} ${chapter.title}`,
      subtitle: chapter.locked ? 'Locked chapter' : chapter.project_category_name || 'SOR chapter',
      href: slug ? `/sors/${slug}/chapters/${chapter.id}` : '/sors',
      score: score + 2,
      locked: chapter.locked === true,
      plans: chapter.plans ?? [],
      section: 'chapters',
    });
  }

  for (const item of index.chapterItems) {
    const score = scoreText(
      q,
      `${item.item_number} ${item.title}`,
      `${item.locked ? '' : (item.description ?? '')} ${item.locked ? '' : (item.scope ?? '')} ${item.chapter_title ?? ''} ${item.chapter_number ?? ''}`,
    );
    if (!score) continue;
    const chapter = chaptersById.get(item.chapter_id);
    const slug = categorySlug(
      index.categories,
      chapter?.project_category_id,
      chapter?.project_category_slug,
    );
    hits.push({
      id: item.id,
      kind: 'sor_item',
      title: `${item.item_number} ${item.title}`,
      subtitle: item.locked
        ? 'Locked SOR item'
        : [item.chapter_number, item.chapter_title].filter(Boolean).join(' · ') ||
          chapter?.project_category_name ||
          'SOR item',
      href:
        slug && item.chapter_id
          ? `/sors/${slug}/chapters/${item.chapter_id}/items/${item.id}`
          : slug
            ? `/sors/${slug}`
            : '/sors',
      score,
      locked: item.locked === true,
      plans: item.plans ?? [],
      section: 'chapter_items',
    });
  }

  const codes = await settled(contentService.codes(), []);
  for (const code of codes) {
    const score = scoreText(q, `${code.code} ${code.title}`, `${code.summary} ${code.family}`);
    if (!score) continue;
    hits.push({
      id: String(code.id),
      kind: 'code',
      title: `${code.code} — ${code.title}`,
      subtitle: code.family,
      href: `/codes/${code.slug}`,
      score,
    });
  }

  return hits
    .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title))
    .slice(0, 40);
}

export function bestDestination(query: string, hits: GlobalSearchHit[]): string {
  const exact = hits.find((hit) => hit.exactSection);
  if (exact) return exact.href;
  if (hits[0]) return hits[0].href;
  return `/search?q=${encodeURIComponent(query.trim())}`;
}
