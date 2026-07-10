import { useRef, useState } from 'react';

import { Button, FormError } from '@/common/components/ui';
import { useErrorMessage } from '@/common/hooks/use-error-message';
import { useFocusTrap } from '@/common/hooks/use-focus-trap';
import { useShortcut } from '@/common/hooks/use-shortcut';
import { useTranslation } from '@/common/i18n';
import { toast } from '@/common/store/toast.store';
import { useSubmitFeedback } from '@/features/feedback/hooks/use-submit-feedback';

type PaidPlanInterestDialogProps = {
  context?: string;
  onClose: () => void;
};

export function PaidPlanInterestDialog({ context, onClose }: PaidPlanInterestDialogProps) {
  const { t } = useTranslation();
  const errorMessage = useErrorMessage();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [message, setMessage] = useState('');
  const submitFeedback = useSubmitFeedback();

  useFocusTrap(dialogRef, true);
  useShortcut('escape', onClose);

  const trimmedMessage = message.trim();
  const canSubmit = !submitFeedback.isPending;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    const prefix = context ? `[Paid plan interest — ${context}]` : '[Paid plan interest]';
    const body = trimmedMessage || 'Interested in upgrading when paid plans are available.';
    try {
      await submitFeedback.mutateAsync({
        type: 'feature',
        message: `${prefix} ${body}`,
      });
      toast.success(t('feedback.paidPlan.thanks'));
      onClose();
    } catch (err) {
      toast.error(errorMessage(err) ?? t('feedback.paidPlan.sendFailed'));
    }
  };

  return (
    <div
      role="presentation"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(0,0,0,0.46)] backdrop-blur-[3px]"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="paid-plan-dialog-title"
        onClick={(e) => e.stopPropagation()}
        className="w-[440px] max-w-[92vw] rounded-[13px] border border-border-default bg-bg-overlay p-6 shadow-[var(--shadow-md)]"
      >
        <div
          id="paid-plan-dialog-title"
          className="mb-2 text-[15px] font-semibold tracking-[-0.01em] text-text-primary"
        >
          {t('feedback.paidPlan.title')}
        </div>
        <p className="mb-4 text-[13px] leading-relaxed text-text-secondary">
          {t('feedback.paidPlan.description')}
        </p>
        <label
          className="mb-2 block text-[12px] font-medium text-text-muted"
          htmlFor="paid-plan-message"
        >
          {t('feedback.paidPlan.messageLabel')}
        </label>
        <textarea
          id="paid-plan-message"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          rows={3}
          placeholder={t('feedback.paidPlan.messagePlaceholder')}
          className="mb-4 w-full resize-y rounded-lg border border-border-default bg-bg-surface px-3 py-2.5 text-[13.5px] text-text-primary transition-colors placeholder:text-text-muted focus:border-accent-border"
        />
        {submitFeedback.isError ? (
          <FormError className="mb-3">{errorMessage(submitFeedback.error)}</FormError>
        ) : null}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" size="lg" onClick={onClose}>
            {t('common.actions.cancel')}
          </Button>
          <Button size="lg" onClick={() => void handleSubmit()} disabled={!canSubmit}>
            {submitFeedback.isPending ? t('feedback.sending') : t('feedback.paidPlan.sendInterest')}
          </Button>
        </div>
      </div>
    </div>
  );
}
