import { useRef, useState } from 'react';
import { useAuth } from '@/features/auth/store/auth.store';
import { userDisplayName } from '@/common/utils/user-display';
import { MellonLogo } from '@/common/components/MellonLogo';
import { UserAvatar } from '@/common/components/UserAvatar';
import { useClickOutside } from '@/common/hooks/use-click-outside';
import { modKeyLabel } from '@/common/utils/platform';
import { useMyInvitations, useWorkspaces } from '@/features/workspaces/hooks/use-workspaces';
import { useActiveWorkspace } from '@/features/workspaces/store/active-workspace.store';
import { NotificationsPanel } from '@/features/workspaces/components/NotificationsPanel';
import { useNavigation } from '@/features/explorer/store/navigation.store';
import { useAppPrefs } from '@/features/prefs/store/app-prefs.store';
import { useOverlays } from '@/features/shell/store/overlays.store';
import { useSettingsNavigation } from '@/features/shell/hooks/use-settings-navigation';
import { FileTree } from '@/features/explorer/components/FileTree';
import { BellIcon, MoonIcon, SearchIcon, SettingsIcon, SunIcon } from '@/common/components/icons';
import { Tooltip } from '@/common/components/ui/Tooltip';
import { IconButton } from '@/common/components/ui/primitives';

function WorkspaceSwitcher() {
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
          <button
            onClick={() => {
              goHome();
              if (hasMany) setOpen((o) => !o);
            }}
            className="-m-1 flex flex-1 cursor-pointer items-center gap-[10px] rounded-lg border-none bg-transparent p-1 text-left"
          >
            <div className="flex h-[26px] w-[26px] flex-none items-center justify-center overflow-hidden rounded-[7px] border border-border-default bg-bg-elevated">
              <MellonLogo size={18} theme={theme} />
            </div>
            <div className="min-w-0">
              <div className="text-[13px] font-semibold leading-tight tracking-[-0.01em] text-text-primary">
                {activeWorkspace?.name ?? 'Workspace'}
              </div>
              <div className="text-[11px] leading-tight text-text-muted">
                {activeWorkspace?.isOwner ? 'Owner' : 'Member'}
              </div>
            </div>
          </button>
        </Tooltip>
      </div>

      {open && hasMany && (
        <div className="absolute left-2 right-2 top-full z-50 rounded-[10px] border border-border-default bg-bg-surface shadow-[var(--shadow-md)]">
          {workspaces?.map((ws) => (
            <button
              key={ws.id}
              onClick={() => {
                if (ws.id !== activeWorkspace?.id) goHome();
                setActiveWorkspace(ws);
                setOpen(false);
              }}
              className={`flex w-full items-center gap-3 rounded-[8px] px-3 py-2 text-left text-[13px] transition-colors hover:bg-bg-elevated ${
                ws.id === activeWorkspace?.id ? 'text-accent' : 'text-text-primary'
              }`}
            >
              <div className="flex h-5 w-5 flex-none items-center justify-center overflow-hidden rounded-[5px] border border-border-default bg-bg-elevated">
                <MellonLogo size={14} theme={theme} />
              </div>
              <span className="truncate">{ws.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function SearchBox() {
  const openPalette = useOverlays((s) => s.openPalette);
  const mod = modKeyLabel();

  return (
    <div className="px-3 pb-3 pt-[2px]">
      <Tooltip label={`Search (${mod}K)`} className="block w-full">
        <button
          onClick={openPalette}
          className="flex h-[32px] w-full cursor-pointer items-center gap-2 rounded-lg border border-border-default bg-bg-base px-[10px] transition-colors hover:border-border-default"
        >
        <SearchIcon size={14} className="flex-none text-text-muted" />
        <span className="flex-1 text-left text-[12.5px] text-text-muted">Search</span>
        <span className="rounded-[4px] border border-border-default px-[5px] py-px font-mono text-[10px] text-text-muted">
          {mod}K
        </span>
        </button>
      </Tooltip>
    </div>
  );
}

function SidebarFooter() {
  const theme = useAppPrefs((s) => s.theme);
  const toggleTheme = useAppPrefs((s) => s.toggleTheme);
  const openSettings = useSettingsNavigation().openSettings;
  const user = useAuth((s) => s.user);
  const [bellOpen, setBellOpen] = useState(false);
  const { data: myInvitations } = useMyInvitations();
  const bellRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const mod = modKeyLabel();

  useClickOutside([bellRef, panelRef], () => setBellOpen(false), bellOpen);

  const email = user?.email ?? '';
  const displayName = userDisplayName(user);
  const plan = user?.plan === 'PAID' ? 'Paid plan' : 'Free plan';
  const pendingCount = myInvitations?.length ?? 0;

  return (
    <div className="flex items-center gap-[9px] border-t border-border-subtle px-3 py-[10px]">
      <UserAvatar user={user} size={26} className="text-[11px]" />
      <div className="min-w-0 flex-1">
        <div className="truncate text-[12px] font-medium leading-tight text-text-primary">
          {displayName}
        </div>
        <div className="truncate text-[10.5px] leading-tight text-text-muted">
          {user?.name ? email : plan}
        </div>
      </div>
      <div ref={bellRef} className="relative flex-none">
        <IconButton
          onClick={() => setBellOpen((o) => !o)}
          className="h-[28px] w-[28px]"
          aria-label="Notifications"
          aria-expanded={bellOpen}
          tooltip="Notifications"
        >
          <BellIcon size={15} />
        </IconButton>
        {pendingCount > 0 && (
          <span className="pointer-events-none absolute -right-0.5 -top-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-accent text-[9px] font-bold text-accent-fg">
            {pendingCount > 9 ? '9+' : pendingCount}
          </span>
        )}
        {bellOpen && (
          <NotificationsPanel panelRef={panelRef} onClose={() => setBellOpen(false)} />
        )}
      </div>
      <IconButton
        onClick={() => openSettings()}
        className="h-[28px] w-[28px]"
        aria-label="Settings"
        tooltip={`Settings (${mod},)`}
      >
        <SettingsIcon size={15} />
      </IconButton>
      <IconButton
        onClick={toggleTheme}
        className="h-[28px] w-[28px]"
        aria-label="Toggle theme"
        tooltip={theme === 'dark' ? 'Light mode' : 'Dark mode'}
      >
        {theme === 'dark' ? <SunIcon size={15} /> : <MoonIcon size={15} />}
      </IconButton>
    </div>
  );
}

export function Sidebar() {
  return (
    <aside className="flex w-[264px] flex-none flex-col border-r border-border-subtle bg-bg-surface">
      <WorkspaceSwitcher />
      <SearchBox />
      <FileTree />
      <SidebarFooter />
    </aside>
  );
}
