import { useState } from 'react';

import type { FeedbackType } from '@mellon/shared';

import { Button, FormError, SegmentedControl } from '@/common/components/ui';
import { toast } from '@/common/store/toast.store';
import { toErrorMessage } from '@/common/utils/error';
import { useSubmitFeedback } from '@/features/feedback/hooks/use-submit-feedback';

const MIN_MESSAGE_LENGTH = 5;

const TYPE_OPTIONS: { value: FeedbackType; label: string }[] = [
  { value: 'feature', label: 'Feature' },
  { value: 'improvement', label: 'Improvement' },
  { value: 'bug', label: 'Bug' },
];

export function RoadmapFeedbackForm() {
  const [type, setType] = useState<FeedbackType>('feature');
  const [message, setMessage] = useState('');
  const submitFeedback = useSubmitFeedback();

  const trimmedMessage = message.trim();
  const canSubmit = trimmedMessage.length >= MIN_MESSAGE_LENGTH && !submitFeedback.isPending;

  const handleSubmit = async () => {
    if (!canSubmit) return;

    try {
      await submitFeedback.mutateAsync({ type, message: trimmedMessage });
      setMessage('');
      toast.success('Thanks — your feedback was sent.');
    } catch (err) {
      toast.error(toErrorMessage(err) ?? 'Could not send feedback.');
    }
  };

  return (
    <section className="mt-10 border-t border-border-subtle pt-8">
      <div className="mb-1 text-[18px] font-bold tracking-[-0.01em]">Share feedback</div>
      <p className="mb-5 text-[13px] text-text-secondary">
        Suggest a feature, an improvement, or report a bug. Your account email is included so we can
        follow up if needed.
      </p>

      <div className="mb-4">
        <div className="mb-2 text-[12px] font-medium text-text-muted">Type</div>
        <SegmentedControl<FeedbackType>
          value={type}
          onChange={setType}
          options={TYPE_OPTIONS}
          className="flex w-full"
        />
      </div>

      <div className="mb-4">
        <label
          className="mb-2 block text-[12px] font-medium text-text-muted"
          htmlFor="feedback-message"
        >
          Message
        </label>
        <textarea
          id="feedback-message"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          rows={4}
          placeholder="What's on your mind?"
          className="w-full resize-y rounded-lg border border-border-default bg-bg-surface px-3 py-2.5 text-[13.5px] text-text-primary transition-colors placeholder:text-text-muted focus:border-accent-border disabled:cursor-not-allowed disabled:opacity-60"
        />
      </div>

      {submitFeedback.isError ? (
        <FormError className="mb-3">{toErrorMessage(submitFeedback.error)}</FormError>
      ) : null}

      <Button size="sm" onClick={handleSubmit} disabled={!canSubmit}>
        {submitFeedback.isPending ? 'Sending…' : 'Send feedback'}
      </Button>
    </section>
  );
}
