import { useEffect, useRef } from 'react';
import { Navigate, useLocation } from 'react-router-dom';

import { ChevronLeftIcon, CloseIcon } from '@/common/components/icons';
import { Button, Kbd, NavItem, Tooltip } from '@/common/components/ui';
import { useTranslation } from '@/common/i18n';
import {
  isBareSettingsPath,
  settingsPath,
  settingsSectionFromPath,
} from '@/common/utils/settings-path';
import { useAuth } from '@/features/auth/store/auth.store';
import { getSettingsNavGroups } from '@/features/prefs/constants/settings';
import { useAppPrefs } from '@/features/prefs/store/app-prefs.store';
import type { SettingsSection } from '@/features/prefs/types/app-prefs.types';
import { SidebarFooter, SidebarResizeHandle } from '@/features/shell/components/sidebar/components';
import { useSettingsNavigation } from '@/features/shell/hooks/use-settings-navigation';
import { useSidebarResize } from '@/features/shell/hooks/use-sidebar-resize';
import { MembersSection } from '@/features/workspaces/components/MembersSection';
import { WorkspaceSection } from '@/features/workspaces/components/WorkspaceSection';
import { useActiveWorkspace } from '@/features/workspaces/store/active-workspace.store';

import {
  AboutSection,
  AccountSection,
  AppearanceSection,
  DesignSystemSection,
  EditorSection,
  KeyboardSection,
  RoadmapSection,
} from './components';

export function Settings() {
  const { t } = useTranslation();
  const location = useLocation();
  const { closeSettings, setSection } = useSettingsNavigation();
  const activeWorkspace = useActiveWorkspace((s) => s.activeWorkspace);
  const user = useAuth((s) => s.user);
  const sidebarCollapsed = useAppPrefs((s) => s.sidebarCollapsed);
  const { effectiveWidth } = useSidebarResize();
  const navButtonRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const isAdmin = user?.role === 'ADMIN';

  const navGroups = getSettingsNavGroups({
    hasWorkspace: Boolean(activeWorkspace),
    isAdmin,
  });
  const nav = navGroups.flatMap((group) => group.items);

  const rawSection = settingsSectionFromPath(location.pathname);
  const validKeys = nav.map((item) => item.key);
  const section: SettingsSection =
    rawSection && validKeys.includes(rawSection) ? rawSection : 'account';
  const shouldRedirect = rawSection !== section || isBareSettingsPath(location.pathname);

  const sectionIndex = nav.findIndex((item) => item.key === section);
  const activeIndex = sectionIndex >= 0 ? sectionIndex : 0;

  useEffect(() => {
    if (shouldRedirect) return;
    navButtonRefs.current[activeIndex]?.focus();
  }, [activeIndex, shouldRedirect]);

  const focusNavItem = (index: number) => {
    const item = nav[index];
    if (!item) return;
    setSection(item.key);
    navButtonRefs.current[index]?.focus();
  };

  const onNavKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' && e.key !== 'Home' && e.key !== 'End') {
      return;
    }

    e.preventDefault();

    if (e.key === 'Home') {
      focusNavItem(0);
      return;
    }
    if (e.key === 'End') {
      focusNavItem(nav.length - 1);
      return;
    }

    const delta = e.key === 'ArrowDown' ? 1 : -1;
    const next = Math.min(nav.length - 1, Math.max(0, activeIndex + delta));
    if (next !== activeIndex) focusNavItem(next);
  };

  if (shouldRedirect) {
    return <Navigate to={settingsPath(section)} replace />;
  }

  return (
    <>
      <div className="fixed inset-0 z-[45] flex flex-col bg-bg-base text-text-primary">
        <div className="grid h-[52px] flex-none grid-cols-[1fr_auto_1fr] items-center border-b border-border-subtle px-5">
          <Button
            variant="ghost"
            onClick={closeSettings}
            className="h-auto justify-self-start gap-1.5 py-1 pl-0 pr-2 text-[13px] font-medium"
          >
            <ChevronLeftIcon size={16} />
            {t('shell.settings.backToWorkspace')}
          </Button>
          <div className="text-[14px] font-semibold tracking-[-0.01em]">
            {t('shell.settings.title')}
          </div>
          <Tooltip label={t('common.actions.close')}>
            <button
              type="button"
              onClick={closeSettings}
              aria-label={t('common.actions.close')}
              className="flex h-[30px] cursor-pointer items-center gap-[7px] justify-self-end rounded-[7px] border-none bg-transparent py-0 pl-2 pr-[10px] text-[12px] text-text-muted transition-colors hover:bg-bg-elevated"
            >
              <CloseIcon size={16} />
              <Kbd>esc</Kbd>
            </button>
          </Tooltip>
        </div>

        <div className="flex min-h-0 flex-1">
          <div
            className="relative flex flex-none flex-col border-r border-border-subtle bg-bg-surface"
            style={{ width: `${effectiveWidth}px` }}
          >
            <SidebarResizeHandle />
            {sidebarCollapsed ? (
              <nav
                aria-label={t('shell.settings.sectionsAriaLabel')}
                className="flex min-h-0 flex-1 flex-col items-center gap-1 overflow-y-auto p-2 pt-[18px]"
                onKeyDown={onNavKeyDown}
              >
                {nav.map((n) => {
                  const index = nav.findIndex((item) => item.key === n.key);
                  const Icon = n.icon;
                  const label = t(n.labelKey);
                  return (
                    <NavItem
                      key={n.key}
                      ref={(el) => {
                        navButtonRefs.current[index] = el;
                      }}
                      active={section === n.key}
                      icon={<Icon size={15} />}
                      onClick={() => setSection(n.key)}
                      aria-current={section === n.key ? 'page' : undefined}
                      collapsed
                      tooltip={label}
                    >
                      {label}
                    </NavItem>
                  );
                })}
              </nav>
            ) : (
              <nav
                aria-label={t('shell.settings.sectionsAriaLabel')}
                className="min-h-0 flex-1 overflow-y-auto p-3 pt-[18px]"
                onKeyDown={onNavKeyDown}
              >
                {navGroups.map((group, groupIndex) => (
                  <div key={group.titleKey} className={groupIndex > 0 ? 'mt-5' : undefined}>
                    <div className="px-2 pb-1.5 text-[11px] font-medium uppercase tracking-[0.06em] text-text-muted">
                      {t(group.titleKey)}
                    </div>
                    {group.items.map((n) => {
                      const index = nav.findIndex((item) => item.key === n.key);
                      const Icon = n.icon;
                      return (
                        <NavItem
                          key={n.key}
                          ref={(el) => {
                            navButtonRefs.current[index] = el;
                          }}
                          active={section === n.key}
                          icon={<Icon size={15} />}
                          onClick={() => setSection(n.key)}
                          aria-current={section === n.key ? 'page' : undefined}
                        >
                          {t(n.labelKey)}
                        </NavItem>
                      );
                    })}
                  </div>
                ))}
              </nav>
            )}

            <SidebarFooter collapsed={sidebarCollapsed} />
          </div>

          <div className="min-w-0 flex-1 overflow-y-auto">
            <div
              className={`mx-auto px-10 pb-20 pt-10 ${section === 'roadmap' || section === 'design-system' ? 'max-w-[920px]' : 'max-w-[620px]'}`}
            >
              {section === 'account' && <AccountSection />}
              {section === 'appearance' && <AppearanceSection />}
              {section === 'keyboard' && <KeyboardSection />}
              {section === 'editor' && <EditorSection />}
              {section === 'about' && <AboutSection />}
              {section === 'workspace' && <WorkspaceSection />}
              {section === 'members' && <MembersSection />}
              {section === 'roadmap' && <RoadmapSection />}
              {section === 'design-system' && <DesignSystemSection />}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
