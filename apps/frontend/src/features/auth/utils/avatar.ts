const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

export type AvatarValidationErrorCode = 'invalid_type' | 'too_large';

export class AvatarValidationError extends Error {
  readonly code: AvatarValidationErrorCode;

  constructor(code: AvatarValidationErrorCode, message: string) {
    super(message);
    this.name = 'AvatarValidationError';
    this.code = code;
  }
}

export function createAvatarPreviewUrl(file: File): string {
  if (!file.type.startsWith('image/')) {
    throw new AvatarValidationError('invalid_type', 'Choose an image file');
  }
  if (file.size > MAX_AVATAR_BYTES) {
    throw new AvatarValidationError('too_large', 'Image must be under 2 MB');
  }
  return URL.createObjectURL(file);
}
