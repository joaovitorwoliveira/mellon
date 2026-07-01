import { useState } from 'react';

import { MellonLogo } from '@/common/components/MellonLogo';
import { Button, Tooltip } from '@/common/components/ui';
import { useNavigation } from '@/features/explorer/store/navigation.store';
import { useAppPrefs } from '@/features/prefs/store/app-prefs.store';
import { useWorkspaces } from '@/features/workspaces/hooks/use-workspaces';
import { useActiveWorkspace } from '@/features/workspaces/store/active-workspace.store';

export function WorkspaceSwitcher() {
  const goHome = useNavigation((s) => s.goHome);
  const theme = useAppPrefs((s) => s.theme);
  const { activeWorkspace, setActiveWorkspace } = useActiveWorkspace();
  const { data: workspaces } = useWorkspaces();
  const [open, setOpen] = useState(false);

  const hasMany = (workspaces?.length ?? 0) > 1;

  return (
    <div className="relative">
      <div className="flex items-center gap-[10px] py-[13px] pl-[14px] pr-3">
        <Tooltip label={hasMany ? 'Switch workspace' : 'Workspace home'}>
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
                {activeWorkspace?.isOwner ? 'Owner' : 'Member'}
              </div>
            </div>
          </Button>
        </Tooltip>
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
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
