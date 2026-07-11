import { CloseIcon } from '@/common/components/icons';
import { IconButton } from '@/common/components/ui';
import { useTranslation } from '@/common/i18n';
import { useToastStore } from '@/common/store/toast.store';

export function ToastHost() {
  const { t } = useTranslation();
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);

  if (toasts.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed top-4 left-1/2 z-[70] flex w-full max-w-[360px] -translate-x-1/2 flex-col gap-2 px-4"
      aria-live="polite"
    >
      {toasts.map((toastEntry) => (
        <div
          key={toastEntry.id}
          role="status"
          className={`pointer-events-auto flex items-center gap-3 rounded-[10px] border px-3.5 py-2.5 shadow-[var(--shadow-md)] backdrop-blur-[6px] ${
            toastEntry.variant === 'error'
              ? 'border-rose-400/25 bg-bg-overlay text-rose-300'
              : 'border-border-default bg-bg-overlay text-text-primary'
          }`}
        >
          <span className="min-w-0 flex-1 text-[13px] leading-snug">{toastEntry.message}</span>
          <IconButton
            type="button"
            onClick={() => dismiss(toastEntry.id)}
            aria-label={t('common.dismiss')}
            tooltip={t('common.dismiss')}
            className="h-5 w-5 shrink-0"
          >
            <CloseIcon size={12} />
          </IconButton>
        </div>
      ))}
    </div>
  );
}
