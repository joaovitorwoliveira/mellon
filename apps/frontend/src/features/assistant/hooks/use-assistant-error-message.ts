import { useCallback } from 'react';

import { isPlanLimitError } from '@/common/api/client';
import { useErrorMessage } from '@/common/hooks/use-error-message';
import { formatDate, useTranslation } from '@/common/i18n';

import { useAssistantUsage } from './use-assistant-session';

const QUOTA_RESET_DATE_FORMAT: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' };

export function useAssistantErrorMessage(): (error: unknown) => string | null {
  const { t, locale } = useTranslation();
  const errorMessage = useErrorMessage();
  const { data: usage } = useAssistantUsage();

  return useCallback(
    (error: unknown): string | null => {
      if (isPlanLimitError(error, 'maxLlmTokensPerMonth') && usage) {
        return t('assistant.errors.quotaExhausted', {
          date: formatDate(usage.periodEnd, locale, QUOTA_RESET_DATE_FORMAT),
        });
      }
      return errorMessage(error);
    },
    [errorMessage, locale, t, usage],
  );
}
