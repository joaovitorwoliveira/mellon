import { useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

import { ConfirmDialog } from '@/common/components/ConfirmDialog';
import { BellIcon, PanelLeftIcon, SettingsIcon, SparklesIcon } from '@/common/components/icons';
import { IconButton, MenuItem, Tooltip } from '@/common/components/ui';
import { UserAvatar } from '@/common/components/UserAvatar';
import { useClickOutside } from '@/common/hooks/use-click-outside';
import { useTranslation } from '@/common/i18n';
import { formatBinding } from '@/common/utils/platform';
import { isSettingsPath } from '@/common/utils/settings-path';
import { SHORTCUTS } from '@/common/utils/shortcuts';
import { userDisplayName } from '@/common/utils/user-display';
import { useLogout } from '@/features/auth/hooks/use-auth';
import { useAuth } from '@/features/auth/store/auth.store';
import { useAppPrefs } from '@/features/prefs/store/app-prefs.store';
import { useSettingsNavigation } from '@/features/shell/hooks/use-settings-navigation';
import { NotificationsPanel } from '@/features/workspaces/components/NotificationsPanel';
import { useWorkspaceCanEdit } from '@/features/workspaces/hooks/use-workspace-can-edit';
import { useMyInvitations } from '@/features/workspaces/hooks/use-workspaces';

type SidebarFooterProps = {
  collapsed?: boolean;
};

const accountMenuPanelClass =
  'absolute bottom-[calc(100%+8px)] left-0 z-50 min-w-[176px] overflow-hidden rounded-[9px] border border-border-default bg-bg-surface py-1 shadow-[var(--shadow-md)]';

export function SidebarFooter({ collapsed = false }: SidebarFooterProps) {
  const { t } = useTranslation();
  const location = useLocation();
  const { openSettings, closeSettings } = useSettingsNavigation();
  const logout = useLogout();
  const toggleSidebar = useAppPrefs((s) => s.toggleSidebar);
  const toggleAssistantPanel = useAppPrefs((s) => s.toggleAssistantPanel);
  const canUseAssistant = useWorkspaceCanEdit();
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
  const sidebarShortcut = formatBinding(SHORTCUTS.toggleSidebar.binding).join('');
  const assistantShortcut = formatBinding(SHORTCUTS.toggleAssistant.binding).join('');
  const inSettings = isSettingsPath(location.pathname);

  useClickOutside([bellRef, panelRef], () => setBellOpen(false), bellOpen);
  useClickOutside(
    [accountMenuRef, accountMenuPanelRef],
    () => setAccountMenuOpen(false),
    accountMenuOpen,
  );

  const email = user?.email ?? '';
  const displayName = userDisplayName(user, t('common.fallbackName'));
  const plan = user?.plan === 'PAID' ? t('shell.sidebar.paidPlan') : t('shell.sidebar.freePlan');
  const pendingCount = myInvitations?.length ?? 0;

  const openAccountMenu = () => {
    setBellOpen(false);
    setAccountMenuOpen((open) => !open);
  };

  const openBell = () => {
    setAccountMenuOpen(false);
    setBellOpen((open) => !open);
  };

  if (collapsed) {
    return (
      <>
        <div className="flex flex-col items-center gap-2 border-t border-border-subtle py-2">
          <div ref={bellRef} className="relative flex-none">
            <IconButton
              onClick={openBell}
              className="h-[36px] w-[36px]"
              aria-label={t('shell.sidebar.notifications')}
              aria-expanded={bellOpen}
            >
              <BellIcon size={15} />
            </IconButton>
            {pendingCount > 0 && (
              <span className="pointer-events-none absolute -right-0.5 -top-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-accent text-[9px] font-bold text-accent-fg">
                {pendingCount > 9 ? '9+' : pendingCount}
              </span>
            )}
            {bellOpen && (
              <NotificationsPanel
                panelRef={panelRef}
                onClose={() => setBellOpen(false)}
                placement="right"
              />
            )}
          </div>
          <div ref={accountMenuRef} className="relative flex-none">
            <IconButton
              onClick={openAccountMenu}
              className="h-[36px] w-[36px]"
              aria-label={t('shell.sidebar.settings')}
              aria-expanded={accountMenuOpen}
              aria-haspopup="menu"
            >
              <SettingsIcon size={15} />
            </IconButton>
            {accountMenuOpen && (
              <div ref={accountMenuPanelRef} role="menu" className={accountMenuPanelClass}>
                {inSettings ? (
                  <MenuItem
                    role="menuitem"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      closeSettings();
                    }}
                  >
                    {t('shell.settings.backToWorkspace')}
                  </MenuItem>
                ) : (
                  <MenuItem
                    role="menuitem"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      openSettings();
                    }}
                  >
                    {t('shell.sidebar.goToSettings')}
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
                  {t('shell.sidebar.logOut')}
                </MenuItem>
              </div>
            )}
          </div>
          <Tooltip
            label={t('shell.sidebar.toggleSidebarWithShortcut', { shortcut: sidebarShortcut })}
            side="right"
          >
            <IconButton
              onClick={toggleSidebar}
              className="h-[36px] w-[36px]"
              aria-label={t('shell.sidebar.toggleSidebar')}
            >
              <PanelLeftIcon size={15} />
            </IconButton>
          </Tooltip>
          {canUseAssistant && (
            <Tooltip
              label={t('shell.sidebar.toggleAssistantWithShortcut', {
                shortcut: assistantShortcut,
              })}
              side="right"
            >
              <IconButton
                onClick={toggleAssistantPanel}
                className="h-[36px] w-[36px]"
                aria-label={t('shell.sidebar.toggleAssistant')}
              >
                <SparklesIcon size={15} />
              </IconButton>
            </Tooltip>
          )}
        </div>

        {logoutOpen && (
          <ConfirmDialog
            title={t('shell.sidebar.logOutTitle')}
            message={t('shell.sidebar.logOutMessage')}
            confirmLabel={t('shell.sidebar.logOut')}
            cancelLabel={t('common.actions.cancel')}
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
            aria-label={t('shell.sidebar.notifications')}
            aria-expanded={bellOpen}
            tooltip={t('shell.sidebar.notifications')}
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
        <div ref={accountMenuRef} className="relative flex-none">
          <IconButton
            onClick={openAccountMenu}
            className="h-[28px] w-[28px]"
            aria-label={t('shell.sidebar.accountMenu')}
            aria-expanded={accountMenuOpen}
            aria-haspopup="menu"
            tooltip={t('shell.sidebar.settingsWithShortcut', { shortcut: settingsShortcut })}
          >
            <SettingsIcon size={15} />
          </IconButton>
          {accountMenuOpen && (
            <div ref={accountMenuPanelRef} role="menu" className={accountMenuPanelClass}>
              {inSettings ? (
                <MenuItem
                  role="menuitem"
                  onClick={() => {
                    setAccountMenuOpen(false);
                    closeSettings();
                  }}
                >
                  {t('shell.settings.backToWorkspace')}
                </MenuItem>
              ) : (
                <MenuItem
                  role="menuitem"
                  onClick={() => {
                    setAccountMenuOpen(false);
                    openSettings();
                  }}
                >
                  {t('shell.sidebar.goToSettings')}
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
                {t('shell.sidebar.logOut')}
              </MenuItem>
            </div>
          )}
        </div>
        {canUseAssistant && (
          <IconButton
            onClick={toggleAssistantPanel}
            className="h-[28px] w-[28px]"
            aria-label={t('shell.sidebar.toggleAssistant')}
            tooltip={t('shell.sidebar.toggleAssistantWithShortcut', {
              shortcut: assistantShortcut,
            })}
          >
            <SparklesIcon size={15} />
          </IconButton>
        )}
        <IconButton
          onClick={toggleSidebar}
          className="h-[28px] w-[28px]"
          aria-label={t('shell.sidebar.toggleSidebar')}
          tooltip={t('shell.sidebar.toggleSidebarWithShortcut', { shortcut: sidebarShortcut })}
        >
          <PanelLeftIcon size={15} />
        </IconButton>
      </div>

      {logoutOpen && (
        <ConfirmDialog
          title={t('shell.sidebar.logOutTitle')}
          message={t('shell.sidebar.logOutMessage')}
          confirmLabel={t('shell.sidebar.logOut')}
          cancelLabel={t('common.actions.cancel')}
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
