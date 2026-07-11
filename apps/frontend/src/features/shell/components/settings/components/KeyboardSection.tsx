import { Kbd } from '@/common/components/ui';
import { useTranslation } from '@/common/i18n';
import { modKeyLabel } from '@/common/utils/platform';
import { getShortcutGroups } from '@/features/prefs/constants/settings';

import { SectionTitle } from './SectionTitle';

export function KeyboardSection() {
  const { t } = useTranslation();
  const mod = modKeyLabel();
  const shortcutGroups = getShortcutGroups();

  return (
    <>
      <SectionTitle title={t('shell.keyboard.title')} subtitle={t('shell.keyboard.subtitle')} />
      <p className="mb-6 max-w-[480px] text-[13px] leading-relaxed text-text-secondary">
        {t('shell.keyboard.descriptionPrefix')}
        <span className="font-mono text-[12px] text-text-muted">{mod}K</span>
        {t('shell.keyboard.descriptionSuffix')}
      </p>
      <div className="flex flex-col gap-6">
        {shortcutGroups.map((group) => (
          <div key={group.nameKey}>
            <div className="mb-2 pl-[2px] font-mono text-[10px] font-medium uppercase tracking-widest text-text-muted">
              {t(group.nameKey)}
            </div>
            <div className="overflow-hidden rounded-[11px] border border-border-subtle">
              {group.items.map((s) => (
                <div
                  key={s.labelKey}
                  className="flex h-[46px] items-center justify-between border-b border-border-subtle bg-bg-surface px-4 last:border-b-0"
                >
                  <span className="text-[13px] text-text-secondary">{t(s.labelKey)}</span>
                  <span className="flex gap-[5px]">
                    {s.keys.map((k, i) => (
                      <Kbd key={i}>{k}</Kbd>
                    ))}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
