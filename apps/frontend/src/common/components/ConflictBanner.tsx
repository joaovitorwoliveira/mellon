import type { FileContentConflict } from '@mellon/shared';

import { Button } from '@/common/components/ui';

type ConflictBannerProps = {
  conflict: FileContentConflict;
  onReload: () => void;
  onKeepMine: () => void;
};

export function ConflictBanner({ conflict: _conflict, onReload, onKeepMine }: ConflictBannerProps) {
  return (
    <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border-subtle bg-bg-elevated px-4 py-2 text-[13px] text-text-secondary">
      <span>
        Someone else saved a newer version while you were editing. You can load theirs or keep
        yours.
      </span>
      <div className="flex shrink-0 items-center gap-2">
        <Button variant="secondary" size="xs" onClick={onReload}>
          Load theirs
        </Button>
        <Button variant="primary" size="xs" onClick={onKeepMine}>
          Keep mine
        </Button>
      </div>
    </div>
  );
}
