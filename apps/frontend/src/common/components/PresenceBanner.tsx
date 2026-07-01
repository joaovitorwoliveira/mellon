import type { FilePresenceEntry } from '@mellon/shared';

type PresenceBannerProps = {
  viewers: FilePresenceEntry[];
};

function formatViewers(viewers: FilePresenceEntry[]): string {
  if (viewers.length === 1) {
    return `${viewers[0].userName} is also viewing this file`;
  }
  if (viewers.length === 2) {
    return `${viewers[0].userName} and ${viewers[1].userName} are also viewing this file`;
  }
  return `${viewers[0].userName} and ${viewers.length - 1} others are also viewing this file`;
}

export function PresenceBanner({ viewers }: PresenceBannerProps) {
  if (viewers.length === 0) return null;

  return (
    <div className="flex shrink-0 items-center gap-2 border-b border-border-subtle bg-bg-elevated px-4 py-1.5 text-[12px] text-text-muted">
      <span className="inline-flex h-1.5 w-1.5 rounded-full bg-accent" />
      <span>{formatViewers(viewers)}</span>
    </div>
  );
}
