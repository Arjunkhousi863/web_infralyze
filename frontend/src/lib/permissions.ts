/** Permission keys used by screens that exist in this web app. */
export const PERM = {
  chaptersCreate: 'chapters.create',
  chaptersEdit: 'chapters.edit',
  chaptersDelete: 'chapters.delete',
  chaptersSeeDateAdded: 'chapters.see_date_added',
  chaptersSeeDescription: 'chapters.see_description',

  chapterItemsCreate: 'chapter_items.create',
  chapterItemsEdit: 'chapter_items.edit',
  chapterItemsDelete: 'chapter_items.delete',
  chapterItemsSeeDateAdded: 'chapter_items.see_date_added',

  chapterItemDetailsCreate: 'chapter_item_details.create',
  chapterItemDetailsEdit: 'chapter_item_details.edit',
  chapterItemDetailsDelete: 'chapter_item_details.delete',

  testsAccess: 'tests.access',
  testsCreate: 'tests.create',
  testsEdit: 'tests.edit',
  testsDelete: 'tests.delete',
  testRefsManage: 'test_refs.manage',

  acceptanceCriteriaAccess: 'acceptance_criteria.access',
  acceptanceCriteriaCreate: 'acceptance_criteria.create',
  acceptanceCriteriaEdit: 'acceptance_criteria.edit',
  acceptanceCriteriaDelete: 'acceptance_criteria.delete',

  sorCategoriesManage: 'sor_categories.manage',

  circularsCreate: 'circulars.create',
  circularsEdit: 'circulars.edit',
  circularsDelete: 'circulars.delete',
  circularsSeeUploader: 'circulars.see_uploader',
  circularRefsManage: 'circular_refs.manage',

  labsView: 'labs.view',
  labsCreate: 'labs.create',
  labsEdit: 'labs.edit',
  labsDelete: 'labs.delete',

  importantLinksManage: 'important_links.manage',

  quizQuestionsManage: 'quiz_questions.manage',
  quizSettingsView: 'quiz_settings.view',
  quizSettingsEdit: 'quiz_settings.edit',
  quizAttemptsView: 'quiz_attempts.view',

  feedbackView: 'feedback.view',
  feedbackManage: 'feedback.manage',
  messagesView: 'messages.view',
  messagesManage: 'messages.manage',

  analyticsView: 'analytics.view',
  billingView: 'billing.view',
  billingManage: 'billing.manage',

  changeReviewBypass: 'changes.bypass_review',
} as const;

export const CHAPTER_WRITE_PERMS = [
  PERM.chaptersCreate,
  PERM.chaptersEdit,
  PERM.chaptersDelete,
  'chapters.manage',
] as const;

export const CHAPTER_ITEM_WRITE_PERMS = [
  PERM.chapterItemsCreate,
  PERM.chapterItemsEdit,
  PERM.chapterItemsDelete,
  'chapter_items.manage',
] as const;

export const CHAPTER_ITEM_DETAIL_WRITE_PERMS = [
  PERM.chapterItemDetailsCreate,
  PERM.chapterItemDetailsEdit,
  PERM.chapterItemDetailsDelete,
] as const;

export const TEST_WRITE_PERMS = [PERM.testsCreate, PERM.testsEdit, PERM.testsDelete] as const;

export const ACCEPTANCE_WRITE_PERMS = [
  PERM.acceptanceCriteriaCreate,
  PERM.acceptanceCriteriaEdit,
  PERM.acceptanceCriteriaDelete,
] as const;

export const CIRCULAR_WRITE_PERMS = [
  PERM.circularsCreate,
  PERM.circularsEdit,
  PERM.circularsDelete,
] as const;

export const LAB_WRITE_PERMS = [PERM.labsCreate, PERM.labsEdit, PERM.labsDelete] as const;

export const QUIZ_ADMIN_PERMS = [
  PERM.quizQuestionsManage,
  PERM.quizSettingsView,
  PERM.quizSettingsEdit,
  PERM.quizAttemptsView,
] as const;

export const ADMIN_DESK_PERMS = [
  ...CHAPTER_WRITE_PERMS,
  ...CHAPTER_ITEM_WRITE_PERMS,
  ...CHAPTER_ITEM_DETAIL_WRITE_PERMS,
  PERM.testsAccess,
  ...TEST_WRITE_PERMS,
  PERM.testRefsManage,
  PERM.acceptanceCriteriaAccess,
  ...ACCEPTANCE_WRITE_PERMS,
  PERM.sorCategoriesManage,
  ...CIRCULAR_WRITE_PERMS,
  PERM.circularRefsManage,
  ...LAB_WRITE_PERMS,
  PERM.importantLinksManage,
  ...QUIZ_ADMIN_PERMS,
  PERM.feedbackView,
  PERM.feedbackManage,
  PERM.messagesView,
  PERM.messagesManage,
  PERM.analyticsView,
  PERM.billingView,
  PERM.billingManage,
  PERM.changeReviewBypass,
] as const;

export function permissionMatches(granted: string[], permission: string): boolean {
  if (granted.includes(permission)) return true;
  if (permission.endsWith('.*')) {
    const prefix = permission.slice(0, -1);
    return granted.some((item) => item.startsWith(prefix));
  }
  const dot = permission.lastIndexOf('.');
  if (dot > 0) {
    const resource = permission.slice(0, dot);
    const action = permission.slice(dot + 1);
    if (['create', 'edit', 'delete'].includes(action) && granted.includes(`${resource}.manage`)) {
      return true;
    }
  }
  return false;
}

export function isBypassReviewPermission(permission: string, label = ''): boolean {
  const haystack = `${permission} ${label}`.toLowerCase();
  return haystack.includes('bypass') && (haystack.includes('review') || haystack.includes('change'));
}
