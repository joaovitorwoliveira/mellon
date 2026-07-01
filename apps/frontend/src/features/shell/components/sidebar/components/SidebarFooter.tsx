import { useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { BellIcon, MoonIcon, SettingsIcon, SunIcon } from '@/common/components/icons';
import { IconButton, MenuItem } from '@/common/components/ui';
import { UserAvatar } from '@/common/components/UserAvatar';
import { useClickOutside } from '@/common/hooks/use-click-outside';
import { formatBinding } from '@/common/utils/platform';
import { isSettingsPath } from '@/common/utils/settings-path';
import { SHORTCUTS } from '@/common/utils/shortcuts';
import { userDisplayName } from '@/common/utils/user-display';
import { useLogout } from '@/features/auth/hooks/use-auth';
import { useAuth } from '@/features/auth/store/auth.store';
import { useAppPrefs } from '@/features/prefs/store/app-prefs.store';
import { useSettingsNavigation } from '@/features/shell/hooks/use-settings-navigation';
import { NotificationsPanel } from '@/features/workspaces/components/NotificationsPanel';
import { useMyInvitations } from '@/features/workspaces/hooks/use-workspaces';

export function SidebarFooter() {
  const location = useLocation();
  const theme = useAppPrefs((s) => s.theme);
  const toggleTheme = useAppPrefs((s) => s.toggleTheme);
  const { openSettings, closeSettings } = useSettingsNavigation();
  const logout = useLogout();
  const user = useAuth((s) => s.user);
  const [bellOpen, setBellOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const { data: myInvitations } = useMyInvitations();
  const bellRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const accountMenuPanelRef = useRef<HTMLDivElement>(null);
  const settingsShortcut = formatBinding(SHORTCUTS.openSettings.binding).join('');
  const inSettings = isSettingsPath(location.pathname);

  useClickOutside([bellRef, panelRef], () => setBellOpen(false), bellOpen);
  useClickOutside(
    [accountMenuRef, accountMenuPanelRef],
    () => setAccountMenuOpen(false),
    accountMenuOpen,
  );

  const email = user?.email ?? '';
  const displayName = userDisplayName(user);
  const plan = user?.plan === 'PAID' ? 'Paid plan' : 'Free plan';
  const pendingCount = myInvitations?.length ?? 0;

  const openAccountMenu = () => {
    setBellOpen(false);
    setAccountMenuOpen((open) => !open);
  };

  const openBell = () => {
    setAccountMenuOpen(false);
    setBellOpen((open) => !open);
  };

  return (
    <>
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
            onClick={openBell}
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
          onClick={toggleTheme}
          className="h-[28px] w-[28px]"
          aria-label="Toggle theme"
          tooltip={theme === 'dark' ? 'Light mode' : 'Dark mode'}
        >
          {theme === 'dark' ? <SunIcon size={15} /> : <MoonIcon size={15} />}
        </IconButton>
        <div ref={accountMenuRef} className="relative flex-none">
          <IconButton
            onClick={openAccountMenu}
            className="h-[28px] w-[28px]"
            aria-label="Account menu"
            aria-expanded={accountMenuOpen}
            aria-haspopup="menu"
            tooltip={`Settings (${settingsShortcut})`}
          >
            <SettingsIcon size={15} />
          </IconButton>
          {accountMenuOpen && (
            <div
              ref={accountMenuPanelRef}
              role="menu"
              className="absolute bottom-[calc(100%+8px)] right-0 z-50 min-w-[176px] overflow-hidden rounded-[9px] border border-border-default bg-bg-surface py-1 shadow-[var(--shadow-md)]"
            >
              {inSettings ? (
                <MenuItem
                  role="menuitem"
                  onClick={() => {
                    setAccountMenuOpen(false);
                    closeSettings();
                  }}
                >
                  Back to workspace
                </MenuItem>
              ) : (
                <MenuItem
                  role="menuitem"
                  onClick={() => {
                    setAccountMenuOpen(false);
                    openSettings();
                  }}
                >
                  Go to settings
                </MenuItem>
              )}
              <MenuItem
                role="menuitem"
                variant="danger"
                onClick={() => {
                  setAccountMenuOpen(false);
                  setLogoutOpen(true);
                }}
              >
                Log out
              </MenuItem>
            </div>
          )}
        </div>
      </div>

      {logoutOpen && (
        <ConfirmDialog
          title="Log out?"
          message="You'll need to sign in again to access your workspace."
          confirmLabel="Log out"
          cancelLabel="Cancel"
          variant="default"
          onCancel={() => setLogoutOpen(false)}
          onConfirm={() => {
            setLogoutOpen(false);
            if (inSettings) closeSettings();
            logout();
          }}
        />
      )}
    </>
  );
}
