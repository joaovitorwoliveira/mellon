import type { SubmitFeedbackRequest } from '@mellon/shared';

import { apiClient } from '@/common/api/client';

export function submitFeedback(input: SubmitFeedbackRequest): Promise<void> {
  return apiClient.post<void>('/feedback', input);
}
