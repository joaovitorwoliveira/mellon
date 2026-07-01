import type { FileContentConflict } from '@mellon/shared';

import { Button } from '@/common/components/ui';

type ConflictBannerProps = {
  conflict: FileContentConflict;
  onReload: () => void;
  onKeepMine: () => void;
};

export function ConflictBanner({ conflict: _conflict, onReload, onKeepMine }: ConflictBannerProps) {
  return (
    <div className="flex shrink-0 items-center justify-between gap-3 border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-[13px] text-amber-100">
      <span>This file was changed by someone else while you were editing.</span>
      <div className="flex shrink-0 items-center gap-2">
        <Button variant="warning" size="xs" onClick={onReload}>
          Reload
        </Button>
        <Button variant="warning-solid" size="xs" onClick={onKeepMine}>
          Keep my changes
        </Button>
      </div>
    </div>
  );
}
