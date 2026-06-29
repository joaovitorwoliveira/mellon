type ConfirmDialogProps = {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmDialog({
  title,
  message,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <div
      onClick={onCancel}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(0,0,0,0.46)] backdrop-blur-[3px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-[400px] max-w-[92vw] rounded-[13px] border border-border-default bg-bg-overlay p-6 shadow-[var(--shadow-md)]"
      >
        <div className="mb-2 text-[15px] font-semibold tracking-[-0.01em] text-text-primary">
          {title}
        </div>
        <div className="mb-6 text-[13px] leading-relaxed text-text-secondary">{message}</div>
        <div className="flex justify-end gap-2">
          <button
            onClick={onCancel}
            className="h-[34px] cursor-pointer rounded-lg border border-border-default bg-bg-surface px-4 text-[13px] text-text-primary transition-colors hover:bg-bg-elevated"
          >
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            className="h-[34px] cursor-pointer rounded-lg border border-red-500/30 bg-red-500/10 px-4 text-[13px] font-medium text-red-400 transition-colors hover:bg-red-500/20"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
