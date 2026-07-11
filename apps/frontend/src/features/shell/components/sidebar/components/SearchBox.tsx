import { SearchIcon } from '@/common/components/icons';
import { Button, Kbd, Tooltip } from '@/common/components/ui';
import { useTranslation } from '@/common/i18n';
import { formatBinding } from '@/common/utils/platform';
import { SHORTCUTS } from '@/common/utils/shortcuts';
import { useOverlays } from '@/features/shell/store/overlays.store';

export function SearchBox() {
  const { t } = useTranslation();
  const openPalette = useOverlays((s) => s.openPalette);
  const shortcut = formatBinding(SHORTCUTS.commandPalette.binding).join('');

  return (
    <div className="px-3 pb-3 pt-[2px]">
      <Tooltip label={t('shell.sidebar.searchWithShortcut', { shortcut })} className="block w-full">
        <Button
          variant="secondary"
          onClick={openPalette}
          className="h-[32px] w-full justify-start gap-2 rounded-lg border-border-default bg-bg-base px-[10px] hover:border-border-default"
        >
          <SearchIcon size={14} className="flex-none text-text-muted" />
          <span className="flex-1 text-left text-[12.5px] font-normal text-text-muted">
            {t('shell.sidebar.search')}
          </span>
          <Kbd>{shortcut}</Kbd>
        </Button>
      </Tooltip>
    </div>
  );
}
