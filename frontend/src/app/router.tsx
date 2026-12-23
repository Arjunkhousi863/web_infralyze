import { createBrowserRouter, Navigate } from 'react-router-dom';
import { RootShell } from '@/components/auth/session-replaced-host';
import { AdminLayout } from '@/components/layout/admin-layout';
import { SiteLayout } from '@/components/layout/site-layout';
import { ProfilePage } from '@/pages/account/ProfilePage';
import { CircularCategoriesAdminPage } from '@/pages/admin/CircularCategoriesAdminPage';
import { CircularIssuersAdminPage } from '@/pages/admin/CircularIssuersAdminPage';
import { CircularsAdminPage } from '@/pages/admin/CircularsAdminPage';
import { ConstructionOperationsAdminPage } from '@/pages/admin/ConstructionOperationsAdminPage';
import { ContactMessagesAdminPage } from '@/pages/admin/ContactMessagesAdminPage';
import { DashboardPage } from '@/pages/admin/DashboardPage';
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
import { BillingPage } from '@/pages/billing/BillingPage';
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
          {
            element: <GuestOnly />,
            children: [
              { path: 'login', element: <LoginPage /> },
              { path: 'register', element: <RegisterPage /> },
              { path: 'forgot-password', element: <ForgotPasswordPage /> },
            ],
          },
          { path: 'auth/google/callback', element: <GoogleCallbackPage /> },
          {
            element: <RequireAuth />,
            children: [
              { path: 'account', element: <ProfilePage /> },
              { path: 'billing', element: <BillingPage /> },
            ],
          },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
      {
        path: '/admin',
        element: <AdminRoute />,
        children: [
          {
            element: <AdminLayout />,
            children: [
              { index: true, element: <DashboardPage /> },
              { path: 'profile', element: <ProfileAdminPage /> },
              { path: 'users', element: <UsersAdminPage /> },
              { path: 'roles', element: <RolesPermissionsAdminPage /> },
              { path: 'reviews', element: <ChangeRequestsAdminPage /> },
              { path: 'billing', element: <BillingAdminPage /> },
              { path: 'billing/users/:userId', element: <BillingUserDetailPage /> },
              { path: 'billing/payments/:paymentId', element: <BillingPaymentDetailPage /> },
              { path: 'feedback', element: <FeedbackAdminPage /> },
              { path: 'contact-messages', element: <ContactMessagesAdminPage /> },
              { path: 'project-categories', element: <ProjectCategoriesAdminPage /> },
              { path: 'chapters', element: <ChaptersAdminPage /> },
              { path: 'chapters/:categoryId', element: <ChaptersAdminPage /> },
              { path: 'labs', element: <LabsAdminPage /> },
              { path: 'test-types', element: <TestTypesAdminPage /> },
              { path: 'test-materials', element: <TestMaterialsAdminPage /> },
              { path: 'construction-operations', element: <ConstructionOperationsAdminPage /> },
              { path: 'test-on', element: <TestOnAdminPage /> },
              { path: 'circulars', element: <CircularsAdminPage /> },
              { path: 'circular-categories', element: <CircularCategoriesAdminPage /> },
              { path: 'circular-issuers', element: <CircularIssuersAdminPage /> },
              { path: 'quiz', element: <QuizAdminPage /> },
              { path: 'important-links', element: <ImportantLinksAdminPage /> },
              { path: '*', element: <Navigate to="/admin" replace /> },
            ],
          },
        ],
      },
    ],
  },
]);
