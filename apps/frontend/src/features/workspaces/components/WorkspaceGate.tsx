import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { useWorkspaces } from '../hooks/use-workspaces';
import { useActiveWorkspace } from '../store/active-workspace.store';
import { OnboardingScreen } from './OnboardingScreen';

export function WorkspaceGate() {
  const { data: workspaces, isLoading } = useWorkspaces();
  const { activeWorkspaceId, setActiveWorkspace } = useActiveWorkspace();

  useEffect(() => {
    if (!workspaces?.length) return;

    const isCurrentValid = workspaces.some((w) => w.id === activeWorkspaceId);
    if (!isCurrentValid) {
      setActiveWorkspace(workspaces[0]);
    } else {
      const current = workspaces.find((w) => w.id === activeWorkspaceId);
      if (current) setActiveWorkspace(current);
    }
  }, [workspaces, activeWorkspaceId, setActiveWorkspace]);

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-bg-base">
        <div className="h-4 w-4 animate-spin rounded-full border-2 border-accent border-t-transparent" />
      </div>
    );
  }

  if (!workspaces?.length) {
    return <OnboardingScreen />;
  }

  return <Outlet />;
}
