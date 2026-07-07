const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

export function createAvatarPreviewUrl(file: File): string {
  if (!file.type.startsWith('image/')) {
    throw new Error('Choose an image file');
  }
  if (file.size > MAX_AVATAR_BYTES) {
    throw new Error('Image must be under 2 MB');
  }
  return URL.createObjectURL(file);
}
