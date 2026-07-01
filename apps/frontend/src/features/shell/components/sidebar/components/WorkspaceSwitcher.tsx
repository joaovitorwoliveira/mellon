import { useRef, useState } from 'react';

import { MellonLogo } from '@/common/components/MellonLogo';
import { Button } from '@/common/components/ui';
import { useClickOutside } from '@/common/hooks/use-click-outside';
import { useNavigation } from '@/features/explorer/store/navigation.store';
import { useAppPrefs } from '@/features/prefs/store/app-prefs.store';
import { useCreateWorkspace, useWorkspaces } from '@/features/workspaces/hooks/use-workspaces';
import { workspaceRoleLabel } from '@/features/workspaces/utils/workspace-role-label';
import { useActiveWorkspace } from '@/features/workspaces/store/active-workspace.store';

export function WorkspaceSwitcher() {
  const goHome = useNavigation((s) => s.goHome);
  const theme = useAppPrefs((s) => s.theme);
  const { activeWorkspace, setActiveWorkspace } = useActiveWorkspace();
  const { data: workspaces } = useWorkspaces();
  const createWorkspace = useCreateWorkspace();
  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [createName, setCreateName] = useState('');
  const [creating, setCreating] = useState(false);

  const hasMany = (workspaces?.length ?? 0) > 1;
  const ownsWorkspace = (workspaces ?? []).some((ws) => ws.isOwner);

  useClickOutside([containerRef], () => setOpen(false), open);

  return (
    <div ref={containerRef} className="relative">
      <div className="flex items-center gap-[10px] py-[13px] pl-[14px] pr-3">
        <Button
          variant="ghost"
          onClick={() => {
            goHome();
            if (hasMany) setOpen((o) => !o);
          }}
          className="h-auto flex-1 justify-start gap-[10px] p-1"
        >
          <div className="flex h-[26px] w-[26px] flex-none items-center justify-center overflow-hidden rounded-[7px] border border-border-default bg-bg-elevated">
            <MellonLogo size={18} theme={theme} />
          </div>
          <div className="min-w-0 text-left">
            <div className="text-[13px] font-semibold leading-tight tracking-[-0.01em] text-text-primary">
              {activeWorkspace?.name ?? 'Workspace'}
            </div>
            <div className="text-[11px] font-normal leading-tight text-text-muted">
              {activeWorkspace ? workspaceRoleLabel(activeWorkspace.role) : 'Member'}
            </div>
          </div>
        </Button>
      </div>

      {open && hasMany && (
        <div className="absolute left-2 right-2 top-full z-50 rounded-[10px] border border-border-default bg-bg-surface shadow-[var(--shadow-md)]">
          {workspaces?.map((ws) => (
            <Button
              key={ws.id}
              variant="ghost"
              onClick={() => {
                if (ws.id !== activeWorkspace?.id) goHome();
                setActiveWorkspace(ws);
                setOpen(false);
              }}
              className={`h-auto w-full justify-start gap-3 rounded-[8px] px-3 py-2 text-[13px] ${
                ws.id === activeWorkspace?.id ? 'text-accent' : 'text-text-primary'
              }`}
            >
              <div className="flex h-5 w-5 flex-none items-center justify-center overflow-hidden rounded-[5px] border border-border-default bg-bg-elevated">
                <MellonLogo size={14} theme={theme} />
              </div>
              <span className="truncate">{ws.name}</span>
              <span className="ml-auto text-[11px] text-text-muted">
                {workspaceRoleLabel(ws.role)}
              </span>
            </Button>
          ))}
          {!ownsWorkspace && (
            <div className="border-t border-border-subtle px-2 py-2">
              {creating ? (
                <form
                  className="flex flex-col gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!createName.trim()) return;
                    void createWorkspace
                      .mutateAsync({ name: createName.trim() })
                      .then((workspace) => {
                        setActiveWorkspace(workspace);
                        setCreating(false);
                        setCreateName('');
                        setOpen(false);
                        goHome();
                      });
                  }}
                >
                  <input
                    value={createName}
                    onChange={(e) => setCreateName(e.target.value)}
                    placeholder="Workspace name"
                    className="rounded-[8px] border border-border-default bg-bg-elevated px-2 py-1.5 text-[13px]"
                  />
                  <Button type="submit" size="sm" disabled={createWorkspace.isPending}>
                    Create
                  </Button>
                </form>
              ) : (
                <Button
                  variant="ghost"
                  onClick={() => setCreating(true)}
                  className="h-auto w-full justify-start rounded-[8px] px-3 py-2 text-[13px] text-text-secondary"
                >
                  Create workspace
                </Button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
