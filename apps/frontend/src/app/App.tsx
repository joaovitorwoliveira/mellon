import { QueryClientProvider } from '@tanstack/react-query';
import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useSearchParams } from 'react-router-dom';

import { queryClient } from '@/common/api/query-client';
import { ToastHost } from '@/common/components/ToastHost';
import { I18nProvider, useTranslation } from '@/common/i18n';
import { toast } from '@/common/store/toast.store';
import { AuthCallbackScreen } from '@/features/auth/components/callback/AuthCallbackScreen';
import { ForgotPasswordScreen } from '@/features/auth/components/forgot-password/ForgotPasswordScreen';
import { LoginScreen } from '@/features/auth/components/login/LoginScreen';
import { RegisterScreen } from '@/features/auth/components/register/RegisterScreen';
import { ResetPasswordScreen } from '@/features/auth/components/reset-password/ResetPasswordScreen';
import { EmailVerificationGate } from '@/features/auth/components/routes/EmailVerificationGate';
import { ProtectedRoute } from '@/features/auth/components/routes/ProtectedRoute';
import { PublicOnlyRoute } from '@/features/auth/components/routes/PublicOnlyRoute';
import { VerifyEmailChangeScreen } from '@/features/auth/components/verify-email-change/VerifyEmailChangeScreen';
import { VerifyEmailScreen } from '@/features/auth/components/verify-email/VerifyEmailScreen';
import { useAppPrefs } from '@/features/prefs/store/app-prefs.store';
import { RealtimeProvider } from '@/features/realtime/RealtimeProvider';
import { AppShell } from '@/features/shell/AppShell';
import { useThemeAttributes } from '@/features/shell/hooks/use-theme-attributes';
import { GithubSetupScreen } from '@/features/sync/components/GithubSetupScreen';
import { WorkspaceGate } from '@/features/workspaces/components/WorkspaceGate';

function LoginWithOAuthError() {
  const [params] = useSearchParams();
  const { t } = useTranslation();

  useEffect(() => {
    if (params.get('error') === 'oauth_failed') {
      toast.error(t('auth.login.oauthFailed'));
    }
  }, [params, t]);

  return <LoginScreen />;
}

function App() {
  useThemeAttributes();
  const locale = useAppPrefs((s) => s.locale);

  return (
    <I18nProvider locale={locale}>
      <QueryClientProvider client={queryClient}>
        <ToastHost />
        <BrowserRouter>
          <RealtimeProvider>
            <Routes>
              <Route element={<PublicOnlyRoute />}>
                <Route path="/login" element={<LoginWithOAuthError />} />
                <Route path="/register" element={<RegisterScreen />} />
                <Route path="/forgot-password" element={<ForgotPasswordScreen />} />
                <Route path="/reset-password" element={<ResetPasswordScreen />} />
                <Route path="/auth/callback" element={<AuthCallbackScreen />} />
              </Route>
              <Route path="/verify-email-change" element={<VerifyEmailChangeScreen />} />
              <Route path="/verify-email" element={<VerifyEmailScreen />} />
              <Route element={<ProtectedRoute />}>
                <Route element={<EmailVerificationGate />}>
                  <Route element={<WorkspaceGate />}>
                    <Route path="/workspace/*" element={<AppShell />} />
                    <Route path="/github/setup" element={<GithubSetupScreen />} />
                  </Route>
                </Route>
              </Route>
              <Route path="*" element={<Navigate to="/workspace" replace />} />
            </Routes>
          </RealtimeProvider>
        </BrowserRouter>
      </QueryClientProvider>
    </I18nProvider>
  );
}

export default App;
