import type { FileContentConflict } from '@mellon/shared';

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
        <button
          type="button"
          onClick={onReload}
          className="rounded-[6px] border border-amber-500/40 px-2.5 py-1 text-[12px] hover:bg-amber-500/20"
        >
          Reload
        </button>
        <button
          type="button"
          onClick={onKeepMine}
          className="rounded-[6px] bg-amber-500/25 px-2.5 py-1 text-[12px] hover:bg-amber-500/35"
        >
          Keep my changes
        </button>
      </div>
    </div>
  );
}
