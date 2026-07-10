import type { FilePresenceEntry } from '@mellon/shared';

type PresenceBannerProps = {
  viewers: FilePresenceEntry[];
};

function formatNames(
  people: FilePresenceEntry[],
  verbSingular: string,
  verbPlural: string,
): string {
  const first = people[0];
  if (!first) return '';
  if (people.length === 1) return `${first.userName} ${verbSingular}`;
  if (people.length === 2 && people[1]) {
    return `${first.userName} and ${people[1].userName} ${verbPlural}`;
  }
  return `${first.userName} and ${people.length - 1} others ${verbPlural}`;
}

function formatPresence(viewers: FilePresenceEntry[]): string {
  const editors = viewers.filter((v) => v.mode === 'editing');
  const watchers = viewers.filter((v) => v.mode !== 'editing');

  if (editors.length > 0 && watchers.length === 0) {
    return formatNames(editors, 'is editing this file', 'are editing this file');
  }

  if (editors.length > 0) {
    const editorLabel =
      editors.length === 1
        ? `${editors[0]?.userName ?? 'Someone'} is editing`
        : `${editors.length} people are editing`;
    const watcherLabel =
      watchers.length === 1
        ? `${watchers[0]?.userName ?? 'Someone'} is viewing`
        : `${watchers.length} others are viewing`;
    return `${editorLabel}; ${watcherLabel}`;
  }

  return formatNames(viewers, 'is also viewing this file', 'are also viewing this file');
}

export function PresenceBanner({ viewers }: PresenceBannerProps) {
  if (viewers.length === 0) return null;

  return (
    <div className="flex shrink-0 items-center gap-2 border-b border-border-subtle bg-bg-elevated px-4 py-1.5 text-[12px] text-text-muted">
      <span className="inline-flex h-1.5 w-1.5 rounded-full bg-accent" />
      <span>{formatPresence(viewers)}</span>
    </div>
  );
}
