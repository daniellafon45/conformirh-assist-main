import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { useCompany } from "@/hooks/useCompany";
import { CompanyProvider } from "@/contexts/CompanyContext";
import { AuthPage } from "@/components/AuthPage";
import { OnboardingWizard } from "@/components/OnboardingWizard";
import { AppLayout } from "@/components/AppLayout";
import { ThemeApplier } from "@/components/ThemeApplier";
import { DashboardPage } from "@/pages/Dashboard";
import { JobsListPage } from "@/pages/JobsList";
import { NewJobPage } from "@/pages/NewJob";
import { JobDetailPage } from "@/pages/JobDetail";
import { DocumentsListPage } from "@/pages/DocumentsList";
import { DocumentEditorPage } from "@/pages/DocumentEditor";
import { CompliancePage } from "@/pages/Compliance";
import { TemplateLibraryPage } from "@/pages/TemplateLibrary";
import { CompanyProfilePage } from "@/pages/CompanyProfile";
import { CompaniesPage } from "@/pages/Companies";
import { SettingsPage } from "@/pages/Settings";
import AdminSetup from "@/pages/AdminSetup";
import { AdminLoginPage } from "@/pages/admin/AdminLoginPage";
import { AdminDashboardPage } from "@/pages/admin/AdminDashboardPage";
import { AdminTemplatesPage } from "@/pages/admin/AdminTemplatesPage";
import { AdminTrainingPage } from "@/pages/admin/AdminTrainingPage";
import { AdminPromptsPage } from "@/pages/admin/AdminPromptsPage";
import { AdminAnnouncementsPage } from "@/pages/admin/AdminAnnouncementsPage";
import { AdminLegalWatchPage } from "@/pages/admin/AdminLegalWatchPage";
import { AdminLegalMentionsPage } from "@/pages/admin/AdminLegalMentionsPage";
import { AdminUsersPage } from "@/pages/admin/AdminUsersPage";
import { AdminSettingsPage } from "@/pages/admin/AdminSettingsPage";
import { AdminGuard } from "@/components/admin/AdminGuard";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { SignupPage } from "@/pages/SignupPage";
import { VerifyEmailPage } from "@/pages/VerifyEmailPage";
import { Verify2FAPage } from "@/pages/Verify2FAPage";
import { AuthCallbackPage } from "@/pages/AuthCallbackPage";
import { ForgotPasswordPage } from "@/pages/ForgotPasswordPage";
import { ResetPasswordPage } from "@/pages/ResetPasswordPage";
import { useProfile } from "@/hooks/useProfile";
import { WelcomeOnboardingPage } from "@/pages/WelcomeOnboardingPage";
import { applyPublicAuthPageTheme, cleanupLegacyThemeKeys, loadUserTheme } from "@/lib/theme";
import { isPublicAuthPathname } from "@/lib/public-auth-routes";
import NotFound from "./pages/NotFound";
import { syncI18nextLanguageFromStorage } from "@/lib/i18n";

const queryClient = new QueryClient();

function ProtectedRoute({ allowOnboarding = false }: { allowOnboarding?: boolean }) {
  const { t } = useTranslation();
  const { user, loading } = useAuth();
  const { profile, isLoading: profileLoading } = useProfile();
  const location = useLocation();
  const { companies, isLoading: companyLoading } = useCompany();

  if (loading || companyLoading || profileLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <div className="flex items-center justify-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center">
              <span className="text-white text-lg">🛡️</span>
            </div>
            <h1 className="text-2xl font-extrabold text-primary">
              Conformi<span className="text-accent">RH</span>
            </h1>
          </div>
          <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-muted-foreground">{t('protected.loading')}</p>
        </div>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  const onboardingCompleted = profile?.onboarding_completed ?? companies.length > 0;

  if (!allowOnboarding && !onboardingCompleted) return <Navigate to="/onboarding" replace />;
  if (allowOnboarding && onboardingCompleted && location.pathname === '/onboarding') {
    return <Navigate to="/dashboard" replace />;
  }
  return <Outlet />;
}

function UserAppRoutes() {
  return (
    <AppLayout>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/jobs" element={<JobsListPage />} />
        <Route path="/entreprises" element={<CompaniesPage />} />
        <Route path="/jobs/nouveau" element={<NewJobPage />} />
        <Route path="/jobs/:id" element={<JobDetailPage />} />
        <Route path="/documents" element={<DocumentsListPage />} />
        <Route path="/documents/templates/:templateId/edit" element={<DocumentEditorPage />} />
        <Route path="/documents/:id" element={<DocumentEditorPage />} />
        <Route path="/conformite" element={<CompliancePage />} />
        <Route path="/bibliotheque" element={<TemplateLibraryPage />} />
        <Route path="/entreprise" element={<CompanyProfilePage />} />
        <Route path="/parametres" element={<SettingsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/profile" element={<SettingsPage />} />
        <Route path="/admin-setup" element={<AdminSetup />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </AppLayout>
  );
}

function AppRoutes() {
  const location = useLocation();
  const { user } = useAuth();

  useEffect(() => {
    cleanupLegacyThemeKeys();
    localStorage.removeItem('conformirh_lang');
    localStorage.removeItem('language');
    localStorage.removeItem('lang');
    syncI18nextLanguageFromStorage();
  }, []);

  /** Connexion : écrans publics = bleu fixe. App authentifiée = thème profil (paramètres utilisateur). */
  useEffect(() => {
    if (isPublicAuthPathname(location.pathname)) {
      applyPublicAuthPageTheme();
      return;
    }
    if (user?.id) {
      loadUserTheme(user.id).catch(() => {});
    }
  }, [location.pathname, user?.id]);

  return (
    <Routes>
      <Route path="/login" element={<AuthPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />
      <Route path="/verify-2fa" element={<Verify2FAPage />} />
      <Route path="/auth/callback" element={<AuthCallbackPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      <Route element={<ProtectedRoute allowOnboarding={true} />}>
        <Route path="/onboarding" element={<OnboardingWizard />} />
        <Route path="/welcome" element={<WelcomeOnboardingPage />} />
      </Route>

      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
      <Route element={<AdminGuard />}>
        <Route element={<AdminLayout />}>
          <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
          <Route path="/admin/modeles" element={<AdminTemplatesPage />} />
          <Route path="/admin/formation-ia" element={<AdminTrainingPage />} />
          <Route path="/admin/prompts" element={<AdminPromptsPage />} />
          <Route path="/admin/annonces" element={<AdminAnnouncementsPage />} />
          <Route path="/admin/veille-legale" element={<AdminLegalWatchPage />} />
          <Route path="/admin/mentions-legales" element={<AdminLegalMentionsPage />} />
          <Route path="/admin/utilisateurs" element={<AdminUsersPage />} />
          <Route path="/admin/parametres" element={<AdminSettingsPage />} />
        </Route>
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route path="/*" element={<UserAppRoutes />} />
      </Route>
    </Routes>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <CompanyProvider>
            <ThemeApplier />
            <AppRoutes />
          </CompanyProvider>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
