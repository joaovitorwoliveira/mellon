import { ApiError } from '@/common/api/client';

const GENERIC_MESSAGE = 'Something went wrong. Please try again.';

export function toErrorMessage(error: unknown): string | null {
  if (!error) return null;
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return GENERIC_MESSAGE;
}
