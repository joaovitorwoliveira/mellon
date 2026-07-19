import { BotIcon } from '@/common/components/icons';
import { Tooltip } from '@/common/components/ui';
import { useTranslation } from '@/common/i18n';
import { formatBinding } from '@/common/utils/platform';
import { SHORTCUTS } from '@/common/utils/shortcuts';
import { useAppPrefs } from '@/features/prefs/store/app-prefs.store';
import { useWorkspaceCanEdit } from '@/features/workspaces/hooks/use-workspace-can-edit';

export function AssistantLauncherButton() {
  const { t } = useTranslation();
  const canUseAssistant = useWorkspaceCanEdit();
  const assistantPanelOpen = useAppPrefs((s) => s.assistantPanelOpen);
  const setAssistantPanelOpen = useAppPrefs((s) => s.setAssistantPanelOpen);
  const shortcut = formatBinding(SHORTCUTS.toggleAssistant.binding).join('');

  if (!canUseAssistant || assistantPanelOpen) return null;

  return (
    <Tooltip label={t('assistant.launcher.tooltip', { shortcut })} side="left">
      <button
        type="button"
        onClick={() => setAssistantPanelOpen(true)}
        aria-label={t('assistant.launcher.tooltip', { shortcut })}
        className="flex h-[28px] w-[28px] cursor-pointer items-center justify-center rounded-[7px] border-none bg-accent text-accent-fg transition-colors hover:opacity-90"
      >
        <BotIcon size={16} />
      </button>
    </Tooltip>
  );
}
