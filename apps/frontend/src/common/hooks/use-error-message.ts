import { useCallback } from 'react';

import { DIAGRAM_GENERATION_INVALID_ERROR_CODE, PLAN_LIMIT_ERROR_CODE } from '@mellon/shared';

import { ApiError, UPLOAD_TOO_LARGE_ERROR_CODE } from '@/common/api/client';
import { useTranslation } from '@/common/i18n';
import type { TranslationKey } from '@/common/i18n';

const CODE_MESSAGE_KEYS: Record<string, TranslationKey> = {
  [PLAN_LIMIT_ERROR_CODE]: 'errors.codes.planLimitReached',
  [UPLOAD_TOO_LARGE_ERROR_CODE]: 'errors.codes.uploadTooLarge',
  [DIAGRAM_GENERATION_INVALID_ERROR_CODE]: 'assistant.errors.diagramGenerationInvalid',
};

export function useErrorMessage(): (error: unknown) => string | null {
  const { t } = useTranslation();

  return useCallback(
    (error: unknown): string | null => {
      if (!error) return null;
      if (error instanceof ApiError) {
        if (!error.code) return error.message;
        const key = CODE_MESSAGE_KEYS[error.code];
        return t(key ?? 'errors.generic');
      }
      if (error instanceof Error) return error.message;
      return t('errors.generic');
    },
    [t],
  );
}
