import { useState } from 'react';

import type { FeedbackType } from '@mellon/shared';

import { Button, FormError, SegmentedControl } from '@/common/components/ui';
import { useErrorMessage } from '@/common/hooks/use-error-message';
import { useTranslation } from '@/common/i18n';
import { toast } from '@/common/store/toast.store';
import { useSubmitFeedback } from '@/features/feedback/hooks/use-submit-feedback';

const MIN_MESSAGE_LENGTH = 5;

export function SettingsFeedbackForm() {
  const { t } = useTranslation();
  const errorMessage = useErrorMessage();
  const [type, setType] = useState<FeedbackType>('bug');
  const [message, setMessage] = useState('');
  const submitFeedback = useSubmitFeedback();

  const typeOptions: { value: FeedbackType; label: string }[] = [
    { value: 'feature', label: t('feedback.typeFeature') },
    { value: 'improvement', label: t('feedback.typeImprovement') },
    { value: 'bug', label: t('feedback.typeBug') },
  ];

  const trimmedMessage = message.trim();
  const canSubmit = trimmedMessage.length >= MIN_MESSAGE_LENGTH && !submitFeedback.isPending;

  const handleSubmit = async () => {
    if (!canSubmit) return;

    try {
      await submitFeedback.mutateAsync({ type, message: trimmedMessage });
      setMessage('');
      toast.success(t('feedback.sendSuccess'));
    } catch (err) {
      toast.error(errorMessage(err) ?? t('feedback.sendFailed'));
    }
  };

  return (
    <section className="mt-10 w-full border-t border-border-subtle pt-8">
      <div className="mb-1 text-[14px] font-medium tracking-[-0.01em] text-text-primary">
        {t('feedback.shareFeedback')}
      </div>
      <p className="mb-5 text-[13px] text-text-secondary">{t('feedback.shareFeedbackHint')}</p>

      <div className="mb-4">
        <div className="mb-2 text-[12px] font-medium text-text-muted">{t('feedback.type')}</div>
        <SegmentedControl<FeedbackType>
          value={type}
          onChange={setType}
          options={typeOptions}
          className="flex w-full"
        />
      </div>

      <div className="mb-4">
        <label
          className="mb-2 block text-[12px] font-medium text-text-muted"
          htmlFor="settings-feedback-message"
        >
          {t('feedback.message')}
        </label>
        <textarea
          id="settings-feedback-message"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          rows={4}
          placeholder={t('feedback.messagePlaceholder')}
          className="w-full resize-y rounded-lg border border-border-default bg-bg-surface px-3 py-2.5 text-[13.5px] text-text-primary transition-colors placeholder:text-text-muted focus:border-accent-border disabled:cursor-not-allowed disabled:opacity-60"
        />
      </div>

      {submitFeedback.isError ? (
        <FormError className="mb-3">{errorMessage(submitFeedback.error)}</FormError>
      ) : null}

      <Button size="sm" variant="secondary" onClick={handleSubmit} disabled={!canSubmit}>
        {submitFeedback.isPending ? t('feedback.sending') : t('feedback.send')}
      </Button>
    </section>
  );
}
