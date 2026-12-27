import { useQuery } from '@tanstack/react-query';
import { contentService } from '@/services/content.service';
import { adminService } from '@/services/admin.service';
import type { ContactMessageListParams } from '@/services/contact-messages.service';
import { contactMessagesService } from '@/services/contact-messages.service';
import type { FeedbackListParams } from '@/services/feedback.service';
import {
  circularCategoriesService,
  circularIssuersService,
} from '@/services/circular-lookups.service';
import { importantLinksService } from '@/services/important-links.service';
import { labsService } from '@/services/labs.service';
import { projectCategoriesService } from '@/services/project-categories.service';
import { quizService } from '@/services/quiz.service';
import {
  constructionOperationsService,
  testMaterialsService,
  testOnService,
  testTypesService,
} from '@/services/test-lookups.service';
import { testsService } from '@/services/tests.service';
import { circularsService } from '@/services/circulars.service';
import { chapterItemsService } from '@/services/chapter-items.service';
import { chapterItemTestsService } from '@/services/chapter-item-tests.service';
import { chaptersService } from '@/services/chapters.service';
import { usersService } from '@/services/users.service';
import { rolePermissionsService } from '@/services/role-permissions.service';
import { changeRequestsService } from '@/services/change-requests.service';
import { billingService } from '@/services/billing.service';
import { analyticsService } from '@/services/analytics.service';
import type { ChangeRequestListParams } from '@/types/change-requests';
import type { AdminUserListParams } from '@/types/content';
import type { LabListParams } from '@/types/content';
import type { AdminEntitlementListParams, AdminPaymentListParams } from '@/types/billing';

export const queryKeys = {
  home: ['home'] as const,
  categories: ['sors'] as const,
  circulars: (q: string) => ['circulars', q] as const,
  circular: (id: number) => ['circular', id] as const,
  circularRecords: (admin: boolean) => ['circulars', 'records', admin ? 'admin' : 'user'] as const,
  circularRecord: (id: string, admin: boolean) =>
    ['circulars', 'record', admin ? 'admin' : 'user', id] as const,
  circularLookups: ['circulars', 'lookups'] as const,
  codes: (q: string, family: string) => ['codes', q, family] as const,
  code: (slug: string) => ['code', slug] as const,
  labs: ['labs'] as const,
  lab: (id: string) => ['lab', id] as const,
  adminLabs: (labType: string, search: string) => ['admin', 'labs', labType, search] as const,
  quizSettings: ['quiz', 'settings'] as const,
  quizMyAttempts: ['quiz', 'me', 'attempts'] as const,
  search: (q: string) => ['search', q] as const,
  importantLinks: ['important-links'] as const,
  overview: ['admin', 'overview'] as const,
  feedback: (status: string, type: string) => ['admin', 'feedback', status, type] as const,
  contactMessages: (status: string) => ['admin', 'contact-messages', status] as const,
  adminCirculars: ['admin', 'circulars'] as const,
  adminQuizSettings: ['admin', 'quiz', 'settings'] as const,
  adminQuizQuestions: ['admin', 'quiz', 'questions'] as const,
  adminQuizAttempts: ['admin', 'quiz', 'attempts'] as const,
  adminNotices: ['admin', 'notices'] as const,
  adminImportantLinks: ['admin', 'important-links'] as const,
  adminCircularCategories: ['admin', 'circular-categories'] as const,
  adminCircularIssuers: ['admin', 'circular-issuers'] as const,
  projectCategories: ['project-categories'] as const,
  adminProjectCategories: ['admin', 'project-categories'] as const,
  adminTestTypes: ['admin', 'test-types'] as const,
  adminTestMaterials: ['admin', 'test-materials'] as const,
  adminConstructionOperations: ['admin', 'construction-operations'] as const,
  adminTestOn: ['admin', 'test-on'] as const,
  masterTests: ['tests'] as const,
  standardMaterials: ['standard-materials'] as const,
  acceptanceCriteria: ['acceptance-criteria'] as const,
  chapters: (admin: boolean, categoryId: string) =>
    ['chapters', admin ? 'admin' : 'user', categoryId] as const,
  chapter: (admin: boolean, chapterId: string) =>
    ['chapter', admin ? 'admin' : 'user', chapterId] as const,
  chapterItems: (admin: boolean, chapterId: string) =>
    ['chapter-items', admin ? 'admin' : 'user', chapterId] as const,
  chapterItem: (admin: boolean, itemId: string) =>
    ['chapter-item', admin ? 'admin' : 'user', itemId] as const,
  chapterItemTestsGrouped: (admin: boolean, itemId: string) =>
    ['chapter-item-tests', 'grouped', admin ? 'admin' : 'user', itemId] as const,
  materialTests: (materialId: string) => ['material-tests', materialId] as const,
  adminUsers: (role: string, search: string) => ['admin', 'users', role, search] as const,
  adminRolePermissions: ['admin', 'role-permissions'] as const,
  myRolePermissions: ['role-permissions', 'me'] as const,
  publicRolePermissions: ['role-permissions', 'public'] as const,
  changeRequests: (params: ChangeRequestListParams = {}) =>
    [
      'change-requests',
      params.status ?? '',
      params.table_name ?? '',
      params.action ?? '',
      params.requested_by ?? '',
      params.mine ? 'mine' : '',
      params.limit ?? 100,
      params.offset ?? 0,
    ] as const,
  adminBillingPlans: (projectCategoryId = '') =>
    ['admin', 'billing', 'plans', projectCategoryId] as const,
  adminBillingSummary: ['admin', 'billing', 'summary'] as const,
  adminBillingPayments: (status = '', userId = '', planId = '') =>
    ['admin', 'billing', 'payments', status, userId, planId] as const,
  adminBillingPayment: (paymentId: string) =>
    ['admin', 'billing', 'payment', paymentId] as const,
  adminBillingEntitlements: (activeOnly = false, userId = '', planId = '') =>
    ['admin', 'billing', 'entitlements', activeOnly ? 'active' : 'all', userId, planId] as const,
  adminUserBilling: (userId: string) => ['admin', 'billing', 'user', userId] as const,
  billingPlans: (projectCategoryId = '') =>
    ['billing', 'plans', projectCategoryId] as const,
  billingCheckoutConfig: ['billing', 'checkout-config'] as const,
  myBillingEntitlements: ['billing', 'me', 'entitlements'] as const,
  myBillingPayments: ['billing', 'me', 'payments'] as const,
  planAccessCatalog: ['billing', 'access'] as const,
  adminPlanAccessCatalog: ['admin', 'billing', 'access'] as const,
  analyticsDashboard: ['admin', 'analytics', 'dashboard'] as const,
  analyticsContent: ['admin', 'analytics', 'content'] as const,
  analyticsUserActivity: (days: number) =>
    ['admin', 'analytics', 'user-activity', days] as const,
  analyticsPageActivity: (pagesDays: number, viewsDays: number) =>
    ['admin', 'analytics', 'page-activity', pagesDays, viewsDays] as const,
  testLookups: ['tests', 'lookups'] as const,
};

export function useHome() {
  return useQuery({ queryKey: queryKeys.home, queryFn: () => contentService.home() });
}

export function useCategories() {
  return useQuery({ queryKey: queryKeys.categories, queryFn: () => contentService.categories() });
}

export function useCirculars(q: string) {
  return useQuery({ queryKey: queryKeys.circulars(q), queryFn: () => contentService.circulars(q) });
}

export function useCircularRecords(enabled: boolean, admin: boolean) {
  return useQuery({
    queryKey: queryKeys.circularRecords(admin),
    queryFn: () => circularsService.list(admin),
    enabled,
  });
}

export function useCircularRecord(id: string, admin: boolean, enabled = true) {
  return useQuery({
    queryKey: queryKeys.circularRecord(id, admin),
    queryFn: () => circularsService.get(id, admin),
    enabled: enabled && Boolean(id),
  });
}

export function useCircularLookups(admin: boolean) {
  return useQuery({
    queryKey: [...queryKeys.circularLookups, admin ? 'admin' : 'user'],
    queryFn: async () => {
      const [categories, issuers] = await Promise.all([
        admin ? circularCategoriesService.list() : circularCategoriesService.listPublic(),
        admin ? circularIssuersService.list() : circularIssuersService.listPublic(),
      ]);
      const byOrder = <T extends { sort_order?: number; name: string }>(items: T[]) =>
        [...items].sort(
          (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.name.localeCompare(b.name),
        );
      return {
        categories: byOrder(Array.isArray(categories) ? categories : []),
        issuers: byOrder(Array.isArray(issuers) ? issuers : []),
      };
    },
  });
}

export function useCircular(id: number) {
  return useQuery({
    queryKey: queryKeys.circular(id),
    queryFn: () => contentService.circular(id),
    enabled: Number.isInteger(id) && id > 0,
  });
}

export function useCodes(q: string, family: string) {
  return useQuery({
    queryKey: queryKeys.codes(q, family),
    queryFn: () => contentService.codes({ q: q || undefined, family: family || undefined }),
  });
}

export function useCode(slug: string) {
  return useQuery({
    queryKey: queryKeys.code(slug),
    queryFn: () => contentService.code(slug),
    enabled: Boolean(slug),
  });
}

export function useLabs(enabled = true) {
  return useQuery({
    queryKey: queryKeys.labs,
    queryFn: () => labsService.listPublic(),
    enabled,
  });
}

export function useLab(labId: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.lab(labId),
    queryFn: () => labsService.getPublic(labId),
    enabled: enabled && Boolean(labId),
  });
}

export function useAdminLabs(params: LabListParams = {}) {
  const labType = params.lab_type ?? 'all';
  const search = params.search?.trim() ?? '';
  return useQuery({
    queryKey: queryKeys.adminLabs(labType, search),
    queryFn: () => labsService.listAdmin({ ...params, lab_type: labType, search }),
  });
}

export function useQuizSettings() {
  return useQuery({ queryKey: queryKeys.quizSettings, queryFn: () => quizService.settings() });
}

export function useMyQuizAttempts(enabled = false) {
  return useQuery({
    queryKey: queryKeys.quizMyAttempts,
    queryFn: () => quizService.myAttempts(),
    enabled,
  });
}

export function useSearch(q: string) {
  return useQuery({
    queryKey: queryKeys.search(q),
    queryFn: () => contentService.search(q),
    enabled: q.trim().length >= 2,
  });
}

export function useOverview() {
  return useQuery({ queryKey: queryKeys.overview, queryFn: () => adminService.overview() });
}

export function useAdminFeedback(params: FeedbackListParams = {}) {
  const status = params.status ?? 'all';
  const type = params.type ?? 'all';
  return useQuery({
    queryKey: queryKeys.feedback(status, type),
    queryFn: () => adminService.feedback({ status, type }),
  });
}

export function useAdminContactMessages(params: ContactMessageListParams = {}) {
  const status = params.status ?? 'all';
  return useQuery({
    queryKey: queryKeys.contactMessages(status),
    queryFn: () => contactMessagesService.list({ status }),
  });
}

export function useAdminCirculars() {
  return useQuery({ queryKey: queryKeys.adminCirculars, queryFn: () => adminService.circulars() });
}

export function useAdminQuizSettings() {
  return useQuery({
    queryKey: queryKeys.adminQuizSettings,
    queryFn: () => quizService.adminSettings(),
  });
}

export function useAdminQuizQuestions() {
  return useQuery({
    queryKey: queryKeys.adminQuizQuestions,
    queryFn: () => quizService.adminQuestions(),
  });
}

export function useAdminQuizAttempts() {
  return useQuery({
    queryKey: queryKeys.adminQuizAttempts,
    queryFn: () => quizService.adminAttempts(),
  });
}

export function useAdminNotices() {
  return useQuery({ queryKey: queryKeys.adminNotices, queryFn: () => adminService.notices() });
}

export function useImportantLinks() {
  return useQuery({
    queryKey: queryKeys.importantLinks,
    queryFn: () => importantLinksService.listPublic(),
  });
}

export function useAdminImportantLinks() {
  return useQuery({
    queryKey: queryKeys.adminImportantLinks,
    queryFn: () => importantLinksService.listAdmin(),
  });
}

export function useAdminCircularCategories() {
  return useQuery({
    queryKey: queryKeys.adminCircularCategories,
    queryFn: () => circularCategoriesService.list(),
  });
}

export function useAdminCircularIssuers() {
  return useQuery({
    queryKey: queryKeys.adminCircularIssuers,
    queryFn: () => circularIssuersService.list(),
  });
}

export function useProjectCategories() {
  return useQuery({
    queryKey: queryKeys.projectCategories,
    queryFn: () => projectCategoriesService.listPublic(),
  });
}

export function useAdminProjectCategories() {
  return useQuery({
    queryKey: queryKeys.adminProjectCategories,
    queryFn: () => projectCategoriesService.listAdmin(),
  });
}

export function useAdminUsers(params: AdminUserListParams = {}, enabled = true) {
  const role = params.role || '';
  const search = params.search?.trim() || '';
  return useQuery({
    queryKey: queryKeys.adminUsers(role, search),
    queryFn: () => usersService.list({ role: role || undefined, search: search || undefined }),
    enabled,
  });
}

export function useAdminRolePermissions(enabled = true) {
  return useQuery({
    queryKey: queryKeys.adminRolePermissions,
    queryFn: () => rolePermissionsService.adminGet(),
    enabled,
  });
}

export function useChangeRequests(params: ChangeRequestListParams = {}, enabled = true) {
  return useQuery({
    queryKey: queryKeys.changeRequests(params),
    queryFn: () => changeRequestsService.list(params),
    enabled,
  });
}

export function useAdminBillingPlans(projectCategoryId?: string | null, enabled = true) {
  const categoryId = projectCategoryId || '';
  return useQuery({
    queryKey: queryKeys.adminBillingPlans(categoryId),
    queryFn: () => billingService.adminListPlans(categoryId || null),
    enabled,
  });
}

export function useBillingPlans(
  projectCategoryId?: string | null,
  enabled = true,
  signedIn = true,
) {
  const categoryId = projectCategoryId || '';
  return useQuery({
    queryKey: [...queryKeys.billingPlans(categoryId), signedIn ? 'user' : 'guest'],
    queryFn: () => billingService.listPlans(categoryId || null),
    enabled,
  });
}

export function useMyBillingEntitlements(enabled = true) {
  return useQuery({
    queryKey: queryKeys.myBillingEntitlements,
    queryFn: () => billingService.myEntitlements(),
    enabled,
  });
}

export function useBillingCheckoutConfig(enabled = true) {
  return useQuery({
    queryKey: queryKeys.billingCheckoutConfig,
    queryFn: () => billingService.checkoutConfig(),
    enabled,
  });
}

export function usePlanAccessCatalog(enabled = true) {
  return useQuery({
    queryKey: queryKeys.planAccessCatalog,
    queryFn: () => billingService.planAccessCatalog(),
    enabled,
    retry: false,
  });
}

export function useAdminPlanAccessCatalog(enabled = true) {
  return useQuery({
    queryKey: queryKeys.adminPlanAccessCatalog,
    queryFn: () => billingService.adminAccessCatalog(),
    enabled,
    retry: false,
  });
}

export function useMyBillingPayments(enabled = true) {
  return useQuery({
    queryKey: queryKeys.myBillingPayments,
    queryFn: () => billingService.myPayments(),
    enabled,
  });
}

export function useAdminBillingSummary(enabled = true) {
  return useQuery({
    queryKey: queryKeys.adminBillingSummary,
    queryFn: () => billingService.adminSummary(),
    enabled,
  });
}

export function useAdminBillingPayments(params: AdminPaymentListParams = {}, enabled = true) {
  const status = params.status || '';
  const userId = params.user_id || '';
  const planId = params.plan_id || '';
  return useQuery({
    queryKey: queryKeys.adminBillingPayments(status, userId, planId),
    queryFn: () => billingService.adminListPayments(params),
    enabled,
  });
}

export function useAdminBillingPayment(paymentId: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.adminBillingPayment(paymentId),
    queryFn: () => billingService.adminGetPayment(paymentId),
    enabled: enabled && Boolean(paymentId),
  });
}

export function useAdminBillingEntitlements(
  params: AdminEntitlementListParams = {},
  enabled = true,
) {
  const userId = params.user_id || '';
  const planId = params.plan_id || '';
  return useQuery({
    queryKey: queryKeys.adminBillingEntitlements(Boolean(params.active_only), userId, planId),
    queryFn: () => billingService.adminListEntitlements(params),
    enabled,
  });
}

export function useAdminUserBilling(userId: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.adminUserBilling(userId),
    queryFn: () => billingService.adminUserBilling(userId),
    enabled: enabled && Boolean(userId),
  });
}

export function useAnalyticsDashboard(enabled = true) {
  return useQuery({
    queryKey: queryKeys.analyticsDashboard,
    queryFn: () => analyticsService.dashboard(),
    enabled,
  });
}

export function useAnalyticsContent(enabled = true) {
  return useQuery({
    queryKey: queryKeys.analyticsContent,
    queryFn: () => analyticsService.content(),
    enabled,
  });
}

export function useAnalyticsUserActivity(days = 7, enabled = true) {
  return useQuery({
    queryKey: queryKeys.analyticsUserActivity(days),
    queryFn: () => analyticsService.userActivity({ days, recent_limit: 50 }),
    enabled,
  });
}

export function useAnalyticsPageActivity(
  pagesDays = 30,
  viewsDays = 7,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.analyticsPageActivity(pagesDays, viewsDays),
    queryFn: () =>
      analyticsService.pageActivity({
        pages_days: pagesDays,
        views_days: viewsDays,
        top_limit: 15,
        recent_limit: 50,
      }),
    enabled,
  });
}

export function useMyRolePermissions(enabled = true) {
  return useQuery({
    queryKey: queryKeys.myRolePermissions,
    queryFn: () => rolePermissionsService.me(),
    enabled,
  });
}

export function useAdminTestTypes() {
  return useQuery({
    queryKey: queryKeys.adminTestTypes,
    queryFn: () => testTypesService.list(),
  });
}

export function useAdminTestMaterials() {
  return useQuery({
    queryKey: queryKeys.adminTestMaterials,
    queryFn: () => testMaterialsService.list(),
  });
}

export function useAdminConstructionOperations() {
  return useQuery({
    queryKey: queryKeys.adminConstructionOperations,
    queryFn: () => constructionOperationsService.list(),
  });
}

export function useAdminTestOn() {
  return useQuery({
    queryKey: queryKeys.adminTestOn,
    queryFn: () => testOnService.list(),
  });
}

export function useStandardMaterials(enabled: boolean, signedIn: boolean) {
  return useQuery({
    queryKey: [...queryKeys.standardMaterials, signedIn ? 'user' : 'public'],
    queryFn: () => testsService.listStandardMaterials(signedIn),
    enabled,
  });
}

export function useMasterTests(enabled: boolean, admin: boolean) {
  return useQuery({
    queryKey: [...queryKeys.masterTests, admin ? 'admin' : 'user'],
    queryFn: () => testsService.listTests(admin),
    enabled,
  });
}

export function useChapters(enabled: boolean, admin: boolean, categoryId: string) {
  return useQuery({
    queryKey: queryKeys.chapters(admin, categoryId),
    queryFn: () => chaptersService.list(admin, { project_category_id: categoryId }),
    enabled: enabled && Boolean(categoryId),
  });
}

export function useChapter(enabled: boolean, admin: boolean, chapterId: string) {
  return useQuery({
    queryKey: queryKeys.chapter(admin, chapterId),
    queryFn: () => chaptersService.get(chapterId, admin),
    enabled: enabled && Boolean(chapterId),
  });
}

export function useChapterItems(enabled: boolean, admin: boolean, chapterId: string) {
  return useQuery({
    queryKey: queryKeys.chapterItems(admin, chapterId),
    queryFn: () => chapterItemsService.list(admin, { chapter_id: chapterId }),
    enabled: enabled && Boolean(chapterId),
  });
}

export function useChapterItem(enabled: boolean, admin: boolean, itemId: string) {
  return useQuery({
    queryKey: queryKeys.chapterItem(admin, itemId),
    queryFn: () => chapterItemsService.get(itemId, admin),
    enabled: enabled && Boolean(itemId),
  });
}

export function useChapterItemTestsGrouped(enabled: boolean, admin: boolean, itemId: string) {
  return useQuery({
    queryKey: queryKeys.chapterItemTestsGrouped(admin, itemId),
    queryFn: () => chapterItemTestsService.listGrouped(itemId, admin),
    enabled: enabled && Boolean(itemId),
  });
}

export function useMaterialTests(enabled: boolean, materialId: string) {
  return useQuery({
    queryKey: queryKeys.materialTests(materialId),
    queryFn: () => testsService.listMaterialTests(materialId),
    enabled: enabled && Boolean(materialId),
    staleTime: 5 * 60_000,
  });
}

export function useAcceptanceCriteria(enabled: boolean, admin: boolean) {
  return useQuery({
    queryKey: [...queryKeys.acceptanceCriteria, admin ? 'admin' : 'user'],
    queryFn: () => testsService.listCriteria(admin),
    enabled,
  });
}

export function useTestLookups(enabled = true) {
  return useQuery({
    queryKey: queryKeys.testLookups,
    enabled,
    queryFn: async () => {
      const [types, materials, testOn, operations] = await Promise.all([
        testsService.listTypes(),
        testsService.listMaterials(),
        testsService.listTestOn(),
        testsService.listOperations(),
      ]);
      return { types, materials, testOn, operations };
    },
  });
}
