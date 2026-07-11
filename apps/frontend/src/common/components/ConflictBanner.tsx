import type { FileContentConflict } from '@mellon/shared';

import { Button } from '@/common/components/ui';
import { useTranslation } from '@/common/i18n';

type ConflictBannerProps = {
  conflict: FileContentConflict;
  onReload: () => void;
  onKeepMine: () => void;
};

export function ConflictBanner({ conflict: _conflict, onReload, onKeepMine }: ConflictBannerProps) {
  const { t } = useTranslation();

  return (
    <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border-subtle bg-bg-elevated px-4 py-2 text-[13px] text-text-secondary">
      <span>{t('common.conflict.message')}</span>
      <div className="flex shrink-0 items-center gap-2">
        <Button variant="secondary" size="xs" onClick={onReload}>
          {t('common.conflict.loadTheirs')}
        </Button>
        <Button variant="primary" size="xs" onClick={onKeepMine}>
          {t('common.conflict.keepMine')}
        </Button>
      </div>
    </div>
  );
}
