import { GithubIcon } from '@/common/components/icons';
import { useTranslation } from '@/common/i18n';

export function SyncedFileBanner() {
  const { t } = useTranslation();

  return (
    <div className="flex shrink-0 items-center gap-2 border-b border-border-subtle bg-bg-elevated px-4 py-1.5 text-[12px] text-text-muted">
      <GithubIcon size={13} className="flex-none" />
      <span>{t('editors.synced.readOnlyBanner')}</span>
    </div>
  );
}
