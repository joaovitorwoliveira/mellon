import { useEffect, useRef } from 'react';

import { Button } from '@/common/components/ui';
import { useFocusTrap } from '@/common/hooks/use-focus-trap';

type ConfirmDialogProps = {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'default';
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmDialog({
  title,
  message,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  variant = 'danger',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef, true);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  return (
    <div
      role="presentation"
      onClick={onCancel}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(0,0,0,0.46)] backdrop-blur-[3px]"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        onClick={(e) => e.stopPropagation()}
        className="w-[400px] max-w-[92vw] rounded-[13px] border border-border-default bg-bg-overlay p-6 shadow-[var(--shadow-md)]"
      >
        <div
          id="confirm-dialog-title"
          className="mb-2 text-[15px] font-semibold tracking-[-0.01em] text-text-primary"
        >
          {title}
        </div>
        <div className="mb-6 text-[13px] leading-relaxed text-text-secondary">{message}</div>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" size="lg" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button
            variant={variant === 'danger' ? 'danger' : 'accent-subtle'}
            size="lg"
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
