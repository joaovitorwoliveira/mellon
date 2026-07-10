import type { FilePresenceEntry } from '@mellon/shared';

import { useTranslation } from '@/common/i18n';
import type { TranslationKey } from '@/common/i18n';

type PresenceBannerProps = {
  viewers: FilePresenceEntry[];
};

function formatNames(
  people: FilePresenceEntry[],
  t: (key: TranslationKey, params?: Record<string, string | number>) => string,
  oneKey: TranslationKey,
  twoKey: TranslationKey,
  manyKey: TranslationKey,
): string {
  const first = people[0];
  if (!first) return '';
  if (people.length === 1) return t(oneKey, { name: first.userName });
  if (people.length === 2 && people[1]) {
    return t(twoKey, { name: first.userName, name2: people[1].userName });
  }
  return t(manyKey, { name: first.userName, count: people.length - 1 });
}

function formatPresence(
  viewers: FilePresenceEntry[],
  t: (key: TranslationKey, params?: Record<string, string | number>) => string,
): string {
  const editors = viewers.filter((v) => v.mode === 'editing');
  const watchers = viewers.filter((v) => v.mode !== 'editing');

  if (editors.length > 0 && watchers.length === 0) {
    return formatNames(
      editors,
      t,
      'common.presence.editingOne',
      'common.presence.editingTwo',
      'common.presence.editingMany',
    );
  }

  if (editors.length > 0) {
    const editorLabel =
      editors.length === 1
        ? t('common.presence.oneEditing', {
            name: editors[0]?.userName ?? t('common.presence.someone'),
          })
        : t('common.presence.manyEditing', { count: editors.length });
    const watcherLabel =
      watchers.length === 1
        ? t('common.presence.oneViewing', {
            name: watchers[0]?.userName ?? t('common.presence.someone'),
          })
        : t('common.presence.manyViewing', { count: watchers.length });
    return t('common.presence.editorsAndWatchers', { editorLabel, watcherLabel });
  }

  return formatNames(
    viewers,
    t,
    'common.presence.viewingOne',
    'common.presence.viewingTwo',
    'common.presence.viewingMany',
  );
}

export function PresenceBanner({ viewers }: PresenceBannerProps) {
  const { t } = useTranslation();
  if (viewers.length === 0) return null;

  return (
    <div className="flex shrink-0 items-center gap-2 border-b border-border-subtle bg-bg-elevated px-4 py-1.5 text-[12px] text-text-muted">
      <span className="inline-flex h-1.5 w-1.5 rounded-full bg-accent" />
      <span>{formatPresence(viewers, t)}</span>
    </div>
  );
}
