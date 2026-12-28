import { createBrowserRouter, Navigate } from 'react-router-dom';
import { RootShell } from '@/components/auth/session-replaced-host';
import { AdminLayout } from '@/components/layout/admin-layout';
import { AuthLayout } from '@/components/layout/auth-layout';
import { SiteLayout } from '@/components/layout/site-layout';
import { ProfilePage } from '@/pages/account/ProfilePage';
import { CircularCategoriesAdminPage } from '@/pages/admin/CircularCategoriesAdminPage';
import { CircularIssuersAdminPage } from '@/pages/admin/CircularIssuersAdminPage';
import { CircularsAdminPage } from '@/pages/admin/CircularsAdminPage';
import { ConstructionOperationsAdminPage } from '@/pages/admin/ConstructionOperationsAdminPage';
import { ContactMessagesAdminPage } from '@/pages/admin/ContactMessagesAdminPage';
import { AdminIndexPage } from '@/pages/admin/AdminIndexPage';
import { FeedbackAdminPage } from '@/pages/admin/FeedbackAdminPage';
import { ImportantLinksAdminPage } from '@/pages/admin/ImportantLinksAdminPage';
import { LabsAdminPage } from '@/pages/admin/LabsAdminPage';
import { ProfileAdminPage } from '@/pages/admin/ProfileAdminPage';
import { ChaptersAdminPage } from '@/pages/admin/ChaptersAdminPage';
import { ProjectCategoriesAdminPage } from '@/pages/admin/ProjectCategoriesAdminPage';
import { UsersAdminPage } from '@/pages/admin/UsersAdminPage';
import { RolesPermissionsAdminPage } from '@/pages/admin/RolesPermissionsAdminPage';
import { ChangeRequestsAdminPage } from '@/pages/admin/ChangeRequestsAdminPage';
import { BillingAdminPage } from '@/pages/admin/BillingAdminPage';
import { BillingPaymentDetailPage } from '@/pages/admin/BillingPaymentDetailPage';
import { BillingUserDetailPage } from '@/pages/admin/BillingUserDetailPage';
import { QuizAdminPage } from '@/pages/admin/QuizAdminPage';
import { TestMaterialsAdminPage } from '@/pages/admin/TestMaterialsAdminPage';
import { TestOnAdminPage } from '@/pages/admin/TestOnAdminPage';
import { TestTypesAdminPage } from '@/pages/admin/TestTypesAdminPage';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';
import { GoogleCallbackPage } from '@/pages/auth/GoogleCallbackPage';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage';
import { CircularDetailPage } from '@/pages/circulars/CircularDetailPage';
import { CircularsPage } from '@/pages/circulars/CircularsPage';
import { CircularViewPage } from '@/pages/circulars/CircularViewPage';
import { CodeDetailPage } from '@/pages/codes/CodeDetailPage';
import { CodesPage } from '@/pages/codes/CodesPage';
import { HomePage } from '@/pages/home/HomePage';
import { LabDetailPage } from '@/pages/labs/LabDetailPage';
import { LabsPage } from '@/pages/labs/LabsPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { QuizPage } from '@/pages/quiz/QuizPage';
import { SearchPage } from '@/pages/search/SearchPage';
import { PlansPage } from '@/pages/billing/PlansPage';
import { AcceptanceCriteriaPage } from '@/pages/tests/AcceptanceCriteriaPage';
import { MasterTestsPage } from '@/pages/tests/MasterTestsPage';
import { StandardMaterialDetailPage } from '@/pages/tests/StandardMaterialDetailPage';
import { StandardMaterialsPage } from '@/pages/tests/StandardMaterialsPage';
import { ChapterItemDetailPage } from '@/pages/sor/ChapterItemDetailPage';
import { ChapterItemsPage } from '@/pages/sor/ChapterItemsPage';
import { ChaptersPage } from '@/pages/sor/ChaptersPage';
import { SorListPage } from '@/pages/sor/SorListPage';
import { AboutPage } from '@/pages/static/AboutPage';
import { ContactPage } from '@/pages/static/ContactPage';
import { PrivacyPage } from '@/pages/static/PrivacyPage';
import { TermsPage } from '@/pages/static/TermsPage';
import { RequirePermission } from '@/components/auth/permission-gate';
import { PERM, QUIZ_ADMIN_PERMS } from '@/lib/permissions';
import { AdminRoute, GuestOnly, RequireAuth } from '@/routes/guards';

export const router = createBrowserRouter([
  {
    element: <RootShell />,
    children: [
      {
        element: <SiteLayout />,
        children: [
          { index: true, element: <HomePage /> },
          { path: 'sors', element: <SorListPage /> },
          { path: 'sors/road-and-bridge', element: <Navigate to="/sors" replace /> },
          { path: 'sors/:slug/items-lookup', element: <Navigate to="/sors" replace /> },
          { path: 'sors/:slug/items/:itemId', element: <Navigate to="/sors" replace /> },
          { path: 'sors/:slug', element: <ChaptersPage /> },
          { path: 'sors/:slug/chapters/:chapterId', element: <ChapterItemsPage /> },
          {
            path: 'sors/:slug/chapters/:chapterId/items/:itemId',
            element: <ChapterItemDetailPage />,
          },
          { path: 'circulars', element: <CircularsPage /> },
          { path: 'circulars/view/:circularId', element: <CircularViewPage /> },
          { path: 'circular/view/:circularId', element: <CircularViewPage /> },
          { path: 'circulars/:id', element: <CircularDetailPage /> },
          { path: 'codes', element: <CodesPage /> },
          { path: 'codes/:slug', element: <CodeDetailPage /> },
          { path: 'labs', element: <LabsPage /> },
          { path: 'labs/:labId', element: <LabDetailPage /> },
          { path: 'plans', element: <PlansPage /> },
          { path: 'billing', element: <Navigate to="/plans" replace /> },
          { path: 'quiz', element: <QuizPage /> },
          { path: 'search', element: <SearchPage /> },
          { path: 'tests', element: <MasterTestsPage /> },
          { path: 'standard-materials', element: <StandardMaterialsPage /> },
          { path: 'standard-materials/:materialId', element: <StandardMaterialDetailPage /> },
          { path: 'acceptance-criteria', element: <AcceptanceCriteriaPage /> },
          { path: 'about', element: <AboutPage /> },
          { path: 'contact', element: <ContactPage /> },
          { path: 'privacy', element: <PrivacyPage /> },
          { path: 'terms', element: <TermsPage /> },
          { path: 'auth/google/callback', element: <GoogleCallbackPage /> },
          {
            element: <RequireAuth />,
            children: [
              { path: 'account', element: <ProfilePage /> },
            ],
          },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
      {
        element: <AuthLayout />,
        children: [
          { path: 'reset-password', element: <ResetPasswordPage /> },
          {
            element: <GuestOnly />,
            children: [
              { path: 'login', element: <LoginPage /> },
              { path: 'register', element: <RegisterPage /> },
              { path: 'forgot-password', element: <ForgotPasswordPage /> },
            ],
          },
        ],
      },
      {
        path: '/admin',
        element: <AdminRoute />,
        children: [
          {
            element: <AdminLayout />,
            children: [
              { index: true, element: <AdminIndexPage /> },
              { path: 'profile', element: <ProfileAdminPage /> },
              {
                path: 'users',
                element: (
                  <RequirePermission adminOnly>
                    <UsersAdminPage />
                  </RequirePermission>
                ),
              },
              {
                path: 'roles-permissions',
                element: (
                  <RequirePermission adminOnly>
                    <RolesPermissionsAdminPage />
                  </RequirePermission>
                ),
              },
              { path: 'roles', element: <Navigate to="/admin/roles-permissions" replace /> },
              {
                path: 'reviews',
                element: (
                  <RequirePermission adminOnly>
                    <ChangeRequestsAdminPage />
                  </RequirePermission>
                ),
              },
              {
                path: 'billing',
                element: (
                  <RequirePermission anyOf={[PERM.billingView, PERM.billingManage]}>
                    <BillingAdminPage />
                  </RequirePermission>
                ),
              },
              {
                path: 'billing/users/:userId',
                element: (
                  <RequirePermission anyOf={[PERM.billingView, PERM.billingManage]}>
                    <BillingUserDetailPage />
                  </RequirePermission>
                ),
              },
              {
                path: 'billing/payments/:paymentId',
                element: (
                  <RequirePermission anyOf={[PERM.billingView, PERM.billingManage]}>
                    <BillingPaymentDetailPage />
                  </RequirePermission>
                ),
              },
              {
                path: 'feedback',
                element: (
                  <RequirePermission anyOf={[PERM.feedbackView, PERM.feedbackManage]}>
                    <FeedbackAdminPage />
                  </RequirePermission>
                ),
              },
              {
                path: 'contact-messages',
                element: (
                  <RequirePermission anyOf={[PERM.messagesView, PERM.messagesManage]}>
                    <ContactMessagesAdminPage />
                  </RequirePermission>
                ),
              },
              {
                path: 'project-categories',
                element: (
                  <RequirePermission permission={PERM.sorCategoriesManage}>
                    <ProjectCategoriesAdminPage />
                  </RequirePermission>
                ),
              },
              {
                path: 'chapters',
                element: (
                  <RequirePermission
                    anyOf={[PERM.chaptersCreate, PERM.chaptersEdit, PERM.chaptersDelete]}
                  >
                    <ChaptersAdminPage />
                  </RequirePermission>
                ),
              },
              {
                path: 'chapters/:categoryId',
                element: (
                  <RequirePermission
                    anyOf={[PERM.chaptersCreate, PERM.chaptersEdit, PERM.chaptersDelete]}
                  >
                    <ChaptersAdminPage />
                  </RequirePermission>
                ),
              },
              {
                path: 'labs',
                element: (
                  <RequirePermission anyOf={[PERM.labsCreate, PERM.labsEdit, PERM.labsDelete]}>
                    <LabsAdminPage />
                  </RequirePermission>
                ),
              },
              {
                path: 'test-types',
                element: (
                  <RequirePermission permission={PERM.testRefsManage}>
                    <TestTypesAdminPage />
                  </RequirePermission>
                ),
              },
              {
                path: 'test-materials',
                element: (
                  <RequirePermission permission={PERM.testRefsManage}>
                    <TestMaterialsAdminPage />
                  </RequirePermission>
                ),
              },
              {
                path: 'construction-operations',
                element: (
                  <RequirePermission permission={PERM.testRefsManage}>
                    <ConstructionOperationsAdminPage />
                  </RequirePermission>
                ),
              },
              {
                path: 'test-on',
                element: (
                  <RequirePermission permission={PERM.testRefsManage}>
                    <TestOnAdminPage />
                  </RequirePermission>
                ),
              },
              {
                path: 'circulars',
                element: (
                  <RequirePermission
                    anyOf={[PERM.circularsCreate, PERM.circularsEdit, PERM.circularsDelete]}
                  >
                    <CircularsAdminPage />
                  </RequirePermission>
                ),
              },
              {
                path: 'circular-categories',
                element: (
                  <RequirePermission permission={PERM.circularRefsManage}>
                    <CircularCategoriesAdminPage />
                  </RequirePermission>
                ),
              },
              {
                path: 'circular-issuers',
                element: (
                  <RequirePermission permission={PERM.circularRefsManage}>
                    <CircularIssuersAdminPage />
                  </RequirePermission>
                ),
              },
              {
                path: 'quiz',
                element: (
                  <RequirePermission anyOf={QUIZ_ADMIN_PERMS}>
                    <QuizAdminPage />
                  </RequirePermission>
                ),
              },
              {
                path: 'important-links',
                element: (
                  <RequirePermission permission={PERM.importantLinksManage}>
                    <ImportantLinksAdminPage />
                  </RequirePermission>
                ),
              },
              { path: '*', element: <Navigate to="/admin" replace /> },
            ],
          },
        ],
      },
    ],
  },
]);
