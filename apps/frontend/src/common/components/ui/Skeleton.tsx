import type { CSSProperties } from 'react';

type SkeletonProps = {
  className?: string;
  style?: CSSProperties;
};

export function Skeleton({ className = '', style }: SkeletonProps) {
  return (
    <div
      className={`animate-pulse rounded-[5px] bg-bg-elevated ${className}`}
      style={style}
      aria-hidden="true"
    />
  );
}

export function TreeSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-[5px] px-2 py-1" aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          className="flex items-center gap-[6px]"
          style={{ paddingLeft: 10 + (i % 3) * 15 }}
        >
          <Skeleton className="h-4 w-4 shrink-0" />
          <Skeleton className="h-[13px] flex-1" style={{ maxWidth: `${55 + (i % 4) * 12}%` }} />
        </div>
      ))}
    </div>
  );
}

export function EditorSkeleton() {
  return (
    <div className="flex min-h-0 flex-1 flex-col" aria-hidden="true">
      <div className="flex h-[48px] items-center gap-3 border-b border-border-subtle px-[22px]">
        <Skeleton className="h-[13px] w-24" />
        <Skeleton className="h-[13px] w-16" />
        <div className="flex-1" />
        <Skeleton className="h-[11px] w-32" />
      </div>
      <div className="flex flex-1 flex-col gap-3 p-[22px]">
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="h-[14px]" style={{ width: `${70 + (i % 3) * 10}%` }} />
        ))}
      </div>
    </div>
  );
}

export function MembersSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-hidden="true">
      {Array.from({ length: 3 }, (_, i) => (
        <div
          key={i}
          className="flex items-center gap-3 rounded-[10px] border border-border-subtle bg-bg-surface px-4 py-2.5"
        >
          <Skeleton className="h-7 w-7 shrink-0 rounded-full" />
          <Skeleton className="h-[13px] flex-1" />
        </div>
      ))}
    </div>
  );
}

export function CanvasSkeleton() {
  return (
    <div
      className="min-h-0 flex-1 bg-bg-base"
      style={{
        backgroundImage:
          'radial-gradient(circle, color-mix(in srgb, var(--text-muted) 28%, transparent) 1px, transparent 1px)',
        backgroundSize: '24px 24px',
      }}
      aria-hidden="true"
    />
  );
}

export function MarkdownPreviewSkeleton({ wide }: { wide?: boolean }) {
  return (
    <div
      className={`flex min-h-0 flex-1 flex-col gap-3 p-[22px] ${wide ? '' : 'border-l border-border-subtle'}`}
      aria-hidden="true"
    >
      <Skeleton className="h-5 w-2/5" />
      <Skeleton className="h-[14px] w-full" />
      <Skeleton className="h-[14px] w-[92%]" />
      <Skeleton className="h-[14px] w-[85%]" />
      <div className="h-3" />
      <Skeleton className="h-[14px] w-[78%]" />
      <Skeleton className="h-[14px] w-[88%]" />
      <Skeleton className="h-[14px] w-[70%]" />
    </div>
  );
}

export function InvitationsSkeleton({ rows = 2 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-2 py-2" aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          className="flex items-center justify-between rounded-[8px] border border-border-subtle bg-bg-elevated px-3 py-2.5"
        >
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <Skeleton className="h-[13px] w-32" />
            <Skeleton className="h-[11px] w-24" />
          </div>
          <div className="ml-3 flex gap-2">
            <Skeleton className="h-7 w-16 rounded-[6px]" />
            <Skeleton className="h-7 w-16 rounded-[6px]" />
          </div>
        </div>
      ))}
    </div>
  );
}
