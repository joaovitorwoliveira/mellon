import { useRef, useState } from 'react';

import { BellIcon, MoonIcon, SettingsIcon, SunIcon } from '@/common/components/icons';
import { IconButton } from '@/common/components/ui';
import { UserAvatar } from '@/common/components/UserAvatar';
import { useClickOutside } from '@/common/hooks/use-click-outside';
import { modKeyLabel } from '@/common/utils/platform';
import { userDisplayName } from '@/common/utils/user-display';
import { useAuth } from '@/features/auth/store/auth.store';
import { useAppPrefs } from '@/features/prefs/store/app-prefs.store';
import { NotificationsPanel } from '@/features/workspaces/components/NotificationsPanel';
import { useMyInvitations } from '@/features/workspaces/hooks/use-workspaces';
import { useSettingsNavigation } from '@/features/shell/hooks/use-settings-navigation';

export function SidebarFooter() {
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
