import { QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import { queryClient } from '@/common/api/query-client';
import { LoginScreen } from '@/features/auth/components/LoginScreen';
import { ProtectedRoute } from '@/features/auth/components/ProtectedRoute';
import { PublicOnlyRoute } from '@/features/auth/components/PublicOnlyRoute';
import { RegisterScreen } from '@/features/auth/components/RegisterScreen';
import { Workspace } from '@/features/shell/Workspace';
import { WorkspaceGate } from '@/features/workspaces/components/WorkspaceGate';

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<LoginScreen />} />
            <Route path="/register" element={<RegisterScreen />} />
          </Route>
          <Route element={<ProtectedRoute />}>
            <Route element={<WorkspaceGate />}>
              <Route path="/workspace" element={<Workspace />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/workspace" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
