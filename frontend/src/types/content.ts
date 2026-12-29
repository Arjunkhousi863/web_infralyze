import type { ContentLock } from '@/types/billing';

export type Page<T> = {
  items: T[];
  total: number;
  page: number;
  page_size: number;
};

export type Stat = { label: string; value: string };

export type Notice = {
  id: number;
  title: string;
  body: string;
  is_active: boolean;
  created_at: string;
};

export type SorCategory = {
  id: number;
  slug: string;
  title: string;
  summary: string;
  description: string;
  status: string;
  accent: string;
  sort_order: number;
};

export type SorChapter = {
  id: number;
  code: string;
  title: string;
  sort_order: number;
};

export type SorCategoryDetail = SorCategory & { chapters: SorChapter[] };

export type SorItem = {
  id: number;
  item_code: string;
  description: string;
  unit: string;
  rate: string;
  rate_note: string;
  scope: string;
  materials: string;
  method: string;
  acceptance: string;
  opening_to_traffic: string;
  chapter_id: number;
  chapter_code: string;
  chapter_title: string;
  category_slug: string;
  category_title: string;
};

export type Circular = {
  id: number;
  title: string;
  summary: string;
  department: string;
  reference_no: string;
  published_on: string;
  body: string;
  is_published: boolean;
  created_at: string;
};

export type CircularInput = {
  title: string;
  summary: string;
  department: string;
  reference_no: string;
  published_on: string;
  body: string;
  is_published: boolean;
};

export type CodeStandard = {
  id: number;
  slug: string;
  family: string;
  code: string;
  title: string;
  summary: string;
  key_points: string[];
  body: string;
};

/** Seed QC test notes kept in the offline library/search. */
export type LabNote = {
  id: number;
  slug: string;
  name: string;
  material: string;
  summary: string;
  frequency: string;
  method: string;
  acceptance: string;
  equipment: string;
};

export type LabType = 'private' | 'government';

export type Lab = ContentLock & {
  id: string;
  name: string;
  lab_type: string;
  contact_person?: string | null;
  contact_mobile?: string | null;
  address?: string | null;
  email?: string | null;
  website?: string | null;
  description?: string | null;
  logo_path?: string | null;
  logo_url?: string | null;
  map_url?: string | null;
  uploaded_by?: string | null;
  created_at: string;
  sort_order?: number;
};

export type LabWrite = {
  name?: string | null;
  lab_type?: string | null;
  contact_person?: string | null;
  contact_mobile?: string | null;
  address?: string | null;
  email?: string | null;
  website?: string | null;
  description?: string | null;
  map_url?: string | null;
  clear_logo?: boolean;
  logo?: File | null;
};

export type LabListParams = {
  lab_type?: LabType | 'all';
  search?: string;
  limit?: number;
  offset?: number;
};

export type HomePayload = {
  stats: Stat[];
  categories: SorCategory[];
  notices: Notice[];
  sample_notice: string;
};

export type SearchHit = {
  kind: string;
  id: number;
  title: string;
  subtitle: string;
  slug?: string | null;
  category_slug?: string | null;
};

export type SearchPayload = { query: string; hits: SearchHit[] };

export type QuizSettings = {
  title: string;
  description: string;
  questions_per_test: number;
  total_questions_available: number;
  updated_at?: string;
};

export type QuizSettingsUpdate = {
  title?: string;
  description?: string;
  questions_per_test?: number;
};

export type QuizPublicQuestion = {
  id: string;
  question: string;
  options: string[];
};

export type QuizSession = {
  attempt_id: string;
  guest_token: string | null;
  title: string;
  description: string;
  total: number;
  questions: QuizPublicQuestion[];
};

export type QuizAnswer = {
  question_id: string;
  selected_option: number;
};

export type QuizSubmitResult = {
  attempt_id: string;
  score: number;
  total: number;
  message: string;
  answer_key_available: boolean;
  login_required_for_answers: boolean;
};

export type QuizAnswerKeyItem = {
  question_id: string;
  question: string;
  options: string[];
  selected_option: number | null;
  correct_option: number;
  is_correct: boolean;
  explanation?: string | null;
  reference?: string | null;
};

export type QuizAttemptDetail = {
  attempt_id: string;
  score: number;
  total: number;
  created_at?: string;
  completed_at?: string | null;
  answer_key?: QuizAnswerKeyItem[] | null;
  login_required_for_answers: boolean;
};

export type QuizAttemptSummary = {
  id: string;
  user_id?: string | null;
  score: number;
  total: number;
  created_at: string;
  completed_at?: string | null;
};

export type QuizAdminQuestion = {
  id: string;
  question: string;
  options: string[];
  correct_option: number;
  explanation?: string | null;
  reference?: string | null;
  sort_order: number;
  created_at: string;
};

export type QuizAdminQuestionInput = {
  question: string;
  options: string[];
  correct_option: number;
  explanation?: string;
  reference?: string;
  sort_order?: number;
};

export type FeedbackType = 'feedback' | 'bug' | 'feature';
export type FeedbackStatus = 'new' | 'read' | 'resolved';

export type Feedback = {
  id: string;
  name: string;
  email: string;
  type: string;
  message: string;
  submitted_by?: string | null;
  status: string;
  created_at: string;
};

export type FeedbackInput = {
  name: string;
  email: string;
  type: FeedbackType;
  message: string;
};

export type ContactMessage = {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  submitted_by?: string | null;
  status: string;
  screenshot_path?: string | null;
  screenshot_url?: string | null;
  created_at: string;
};

export type ContactMessageInput = {
  name: string;
  email: string;
  subject: string;
  message: string;
};

export type NamedCount = { label: string; value: number };
export type CountCard = { key: string; label: string; value: number };

export type Overview = {
  cards: CountCard[];
  chart: NamedCount[];
  notices: Notice[];
};

export type NoticeInput = {
  title: string;
  body: string;
  is_active: boolean;
};

export type ImportantLink = {
  id: string;
  name: string;
  url: string;
  sort_order: number;
  created_at: string;
};

export type ImportantLinkInput = {
  name: string;
  url: string;
  sort_order: number;
};

export type CircularCategory = {
  id: string;
  name: string;
  sort_order: number;
  created_at: string;
};

export type CircularCategoryInput = {
  name: string;
  sort_order: number;
};

export type CircularIssuer = {
  id: string;
  name: string;
  sort_order: number;
  created_at: string;
};

export type CircularIssuerInput = {
  name: string;
  sort_order: number;
};

export type CircularRecord = ContentLock & {
  id: string;
  title: string;
  circular_date: string;
  category: string;
  issued_by: string;
  description: string;
  description_html: string;
  notify_push: boolean;
  file_path: string;
  file_name: string;
  file_url: string;
  download_url: string;
  uploaded_by: string;
  uploader_name: string;
  created_at: string;
  data_version: number;
};

export type CircularWrite = {
  title: string;
  issued_by: string;
  category?: string;
  circular_date: string;
  description?: string;
  notify_push?: boolean;
  data_version?: number;
  file?: File | null;
};

export type TestLookup = {
  id: string;
  name: string;
  sort_order: number;
  created_at: string;
};

export type TestLookupInput = {
  name: string;
  sort_order: number;
};

export type TestMaterial = TestLookup & {
  is_standard: boolean;
};

export type TestMaterialInput = TestLookupInput & {
  is_standard?: boolean;
};

export type MasterTest = ContentLock & {
  id: string;
  name: string;
  test_type: string;
  test_on: string;
  targets: string;
  method: string;
  created_at: string;
  posted_by: string;
  test_type_id?: string;
  test_on_id?: string;
  material_ids?: string[];
  operation_ids?: string[];
  material_names: string[];
  data_version: number;
};

export type MasterTestInput = {
  test_name: string;
  test_type: string;
  test_material: string[];
  test_method: string;
  test_on: string;
  data_version: number;
};

export type AcceptanceCriterion = ContentLock & {
  id: string;
  name: string;
  criteria: string;
  criteria_html: string;
  posted_by: string;
  created_at: string;
  data_version: number;
};

export type AcceptanceCriterionInput = {
  name: string;
  criteria_text: string;
  data_version: number;
};

export type Chapter = ContentLock & {
  id: string;
  project_category_id: string;
  project_category_name?: string | null;
  project_category_slug?: string | null;
  chapter_number: string;
  title: string;
  description?: string | null;
  sort_order: number;
  data_version: number;
  added_by?: string | null;
  added_by_name?: string | null;
  created_at: string;
};

export type ChapterWrite = {
  project_category_id?: string;
  chapter_number?: string;
  title?: string;
  description?: string;
  sort_order?: number;
  data_version?: number;
};

export type ChapterListParams = {
  project_category_id?: string;
  data_version?: number;
  search?: string;
};

export type ChapterItemTest = {
  id: string;
  chapter_item_id: string;
  test_id: string;
  test_name: string;
  test_type?: string | null;
  test_method?: string | null;
  test_on?: string | null;
  test_material?: string[];
  frequency?: string | null;
  acceptance_criteria?: string | null;
  reference?: string | null;
  remark?: string | null;
  group_value?: string | null;
  sort_order: number;
  data_version: number;
  created_at: string;
};

export type ChapterItemTestWrite = {
  test_id: string;
  group_value?: string;
  frequency?: string;
  acceptance_criteria?: string;
  reference?: string;
  remark?: string;
  sort_order?: number;
  data_version?: number;
};

export type ChapterItemTestGroup = {
  group_value: string;
  tests: ChapterItemTest[];
};

export type ChapterItemTestsGrouped = {
  chapter_item_id: string;
  groups: ChapterItemTestGroup[];
};

export type ChapterItemMaterialTest = {
  id?: string;
  test_id?: string;
  test_name: string;
  test_type?: string | null;
  test_method?: string | null;
  frequency?: string | null;
  acceptance_criteria?: string | null;
  reference?: string | null;
  group_value?: string | null;
  sort_order: number;
};

export type MaterialTest = ChapterItemMaterialTest & {
  test_on?: string | null;
  test_material?: string[];
  remark?: string | null;
  data_version?: number;
  linked_item_count?: number;
};

export type MaterialTests = {
  material_id: string;
  material: string;
  is_standard: boolean;
  tests: MaterialTest[];
};

export type ChapterItemMaterialTests = {
  chapter_item_id: string;
  material: string;
  is_standard: boolean;
  tests: ChapterItemMaterialTest[];
};

export type ChapterItem = ContentLock & {
  id: string;
  chapter_id: string;
  chapter_number?: string | null;
  chapter_title?: string | null;
  item_number: string;
  title: string;
  description?: string | null;
  scope?: string | null;
  material?: string[];
  job_mix_formula?: string | null;
  construction_operation?: string | null;
  construction_operations?: string[];
  opening_to_traffic?: string | null;
  tips_and_tricks?: string | null;
  unit?: string | null;
  rate?: number | null;
  sort_order: number;
  data_version: number;
  added_by?: string | null;
  added_by_name?: string | null;
  created_at: string;
  tests?: ChapterItemTest[];
};

export type ChapterItemWrite = {
  chapter_id?: string;
  item_number?: string;
  title?: string;
  description?: string;
  scope?: string;
  material?: string[];
  job_mix_formula?: string;
  construction_operation?: string;
  construction_operations?: string[];
  opening_to_traffic?: string;
  tips_and_tricks?: string;
  unit?: string;
  rate?: number | null;
  sort_order?: number;
  data_version?: number;
};

export type ChapterItemListParams = {
  chapter_id?: string;
  data_version?: number;
  search?: string;
};

export type ProjectCategory = ContentLock & {
  id: string;
  name: string;
  slug: string;
  image_path?: string | null;
  image_url?: string | null;
  sort_order: number;
  coming_soon: boolean;
  icon?: string | null;
  created_at: string;
};

export type ProjectCategoryWrite = {
  name?: string | null;
  slug?: string | null;
  sort_order?: number | null;
  coming_soon?: boolean | null;
  icon?: string | null;
  clear_image?: boolean;
  image?: File | null;
};

export type AdminUserRole = 'admin' | 'maintainer' | 'consumer' | 'viewer';

export type AdminUser = {
  id: string;
  first_name?: string | null;
  last_name?: string | null;
  email?: string | null;
  mobile?: string | null;
  role: string;
  avatar_path?: string | null;
  created_at: string;
  login_method?: string | null;
  last_sign_in_at?: string | null;
  email_confirmed?: boolean;
};

export type AdminUserListParams = {
  role?: AdminUserRole | '';
  search?: string;
};

export type AdminUserCreate = {
  email: string;
  password: string;
  first_name?: string;
  last_name?: string;
  mobile?: string;
  role?: AdminUserRole;
  avatar_path?: string;
};

export type AdminUserUpdate = {
  first_name?: string;
  last_name?: string;
  email?: string;
  mobile?: string;
  role?: AdminUserRole;
  avatar_path?: string;
};

export type AdminUserPasswordUpdate = {
  password: string;
};
