import { SpinnerIcon } from '@/common/components/icons';

import { useCyclingLabel } from '../hooks/use-cycling-label';

type AssistantActivityIndicatorProps = {
  labels: readonly string[];
  active: boolean;
  intervalMs?: number;
};

export function AssistantActivityIndicator({
  labels,
  active,
  intervalMs = 2600,
}: AssistantActivityIndicatorProps) {
  const label = useCyclingLabel(labels, active, intervalMs);
  if (!active || labels.length === 0) return null;

  return (
    <div
      className="flex flex-col gap-2 rounded-lg border border-border-subtle bg-bg-elevated/60 px-3 py-2.5"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="flex items-center gap-2.5">
        <span className="relative flex size-5 flex-none items-center justify-center">
          <span className="absolute inset-0 animate-pulse rounded-full bg-accent/15" />
          <SpinnerIcon size={13} className="relative text-accent" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[12.5px] font-medium text-text-primary">{label}</p>
        </div>
      </div>
      <div className="h-0.5 overflow-hidden rounded-full bg-bg-overlay">
        <div className="assistant-activity-bar h-full rounded-full bg-accent/70" />
      </div>
    </div>
  );
}
