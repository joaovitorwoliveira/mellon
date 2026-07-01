import { QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import { queryClient } from '@/common/api/query-client';
import { ToastHost } from '@/common/components/ToastHost';
import { LoginScreen } from '@/features/auth/components/login/LoginScreen';
import { ProtectedRoute } from '@/features/auth/components/routes/ProtectedRoute';
import { PublicOnlyRoute } from '@/features/auth/components/routes/PublicOnlyRoute';
import { RegisterScreen } from '@/features/auth/components/register/RegisterScreen';
import { RealtimeProvider } from '@/features/realtime/RealtimeProvider';
import { AppShell } from '@/features/shell/AppShell';
import { WorkspaceGate } from '@/features/workspaces/components/WorkspaceGate';

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastHost />
      <BrowserRouter>
        <RealtimeProvider>
          <Routes>
            <Route element={<PublicOnlyRoute />}>
              <Route path="/login" element={<LoginScreen />} />
              <Route path="/register" element={<RegisterScreen />} />
            </Route>
            <Route element={<ProtectedRoute />}>
              <Route element={<WorkspaceGate />}>
                <Route path="/workspace/*" element={<AppShell />} />
              </Route>
            </Route>
            <Route path="*" element={<Navigate to="/workspace" replace />} />
          </Routes>
        </RealtimeProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
