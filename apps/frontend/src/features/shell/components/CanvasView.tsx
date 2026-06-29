import { ToolArrowIcon, ToolCircleIcon, ToolFrameIcon, ToolPlusIcon, ToolRectIcon } from './icons';

/** Read-only canvas mock: dotted grid, floating toolbar, sample connected nodes. */
export function CanvasView() {
  return (
    <div
      className="relative min-h-0 flex-1 overflow-hidden bg-bg-base"
      style={{
        backgroundImage: 'radial-gradient(circle, var(--border-subtle) 1px, transparent 1px)',
        backgroundSize: '24px 24px',
      }}
    >
      {/* floating toolbar */}
      <div className="absolute left-1/2 top-[18px] z-[5] flex -translate-x-1/2 items-center gap-[2px] rounded-[11px] border border-border-default bg-bg-overlay p-[5px] shadow-[var(--shadow-md)]">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-subtle text-accent">
          <ToolPlusIcon size={16} />
        </div>
        {[ToolRectIcon, ToolCircleIcon, ToolArrowIcon].map((Tool, i) => (
          <button
            key={i}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border-none bg-transparent text-text-muted transition-colors hover:bg-bg-elevated hover:text-text-secondary"
          >
            <Tool size={16} />
          </button>
        ))}
        <div className="mx-1 h-[18px] w-px bg-border-default" />
        <button className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border-none bg-transparent text-text-muted transition-colors hover:bg-bg-elevated hover:text-text-secondary">
          <ToolFrameIcon size={16} />
        </button>
      </div>

      {/* connectors */}
      <svg className="pointer-events-none absolute inset-0 h-full w-full">
        <defs>
          <marker id="mln-arrow" markerWidth="9" markerHeight="9" refX="6" refY="4.5" orient="auto">
            <path
              d="M1 1 L7 4.5 L1 8"
              fill="none"
              stroke="var(--text-muted)"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </marker>
        </defs>
        <path
          d="M252 168 C 320 168, 330 132, 392 132"
          fill="none"
          stroke="var(--text-muted)"
          strokeWidth="1.6"
          markerEnd="url(#mln-arrow)"
        />
        <path
          d="M252 196 C 330 196, 340 244, 404 244"
          fill="none"
          stroke="var(--text-muted)"
          strokeWidth="1.6"
          markerEnd="url(#mln-arrow)"
        />
      </svg>

      {/* nodes */}
      <div className="absolute left-[96px] top-[150px] w-[156px] rounded-[10px] border border-accent-border bg-bg-surface px-4 py-[14px] shadow-[var(--shadow-sm)]">
        <div className="mb-1 text-[13px] font-semibold text-text-primary">Capture</div>
        <div className="text-[11.5px] leading-normal text-text-muted">
          Everything starts as a quick note.
        </div>
      </div>
      <div className="absolute left-[392px] top-[108px] w-[148px] rounded-[10px] border border-border-default bg-bg-surface px-[15px] py-[13px] shadow-[var(--shadow-sm)]">
        <div className="text-[12.5px] font-medium text-text-secondary">Organize</div>
      </div>
      <div className="absolute left-[404px] top-[222px] w-[148px] rounded-[10px] border border-border-default bg-bg-surface px-[15px] py-[13px] shadow-[var(--shadow-sm)]">
        <div className="text-[12.5px] font-medium text-text-secondary">Connect on canvas</div>
      </div>
      <div className="absolute left-[150px] top-[300px] -rotate-3 font-mono text-[11.5px] text-text-muted">
        ↑ the loop
      </div>

      <div className="absolute bottom-6 right-10 flex items-center gap-2 rounded-lg border border-border-default bg-bg-overlay px-[9px] py-[5px] text-[11px] text-text-muted">
        <span className="font-mono">100%</span>
      </div>
    </div>
  );
}
