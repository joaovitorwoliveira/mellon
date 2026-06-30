import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';

import { Skeleton } from '@/common/components/ui/Skeleton';

import { useWorkspaces } from '../hooks/use-workspaces';
import { useActiveWorkspace } from '../store/active-workspace.store';
import { OnboardingScreen } from './OnboardingScreen';

function WorkspaceLoadingSkeleton() {
  return (
    <div className="flex h-screen w-full bg-bg-base" aria-hidden="true">
      <aside className="flex w-[264px] flex-none flex-col border-r border-border-subtle bg-bg-surface">
        <div className="flex items-center gap-[10px] px-[14px] py-[13px]">
          <Skeleton className="h-[26px] w-[26px] rounded-[7px]" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-[13px] w-24" />
            <Skeleton className="h-[10px] w-14" />
          </div>
        </div>
        <div className="px-3 pb-3">
          <Skeleton className="h-8 w-full rounded-lg" />
        </div>
        <div className="flex-1 px-3">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton
              key={i}
              className="mb-[5px] h-[13px]"
              style={{ width: `${50 + (i % 3) * 15}%`, marginLeft: (i % 2) * 15 }}
            />
          ))}
        </div>
      </aside>
      <main className="flex flex-1 flex-col">
        <Skeleton className="h-[48px] w-full rounded-none" />
        <div className="flex flex-1 flex-col gap-3 p-10">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-[14px]" style={{ width: `${40 + i * 10}%` }} />
          ))}
        </div>
      </main>
    </div>
  );
}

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
    return <WorkspaceLoadingSkeleton />;
  }

  if (!workspaces?.length) {
    return <OnboardingScreen />;
  }

  return <Outlet />;
}
