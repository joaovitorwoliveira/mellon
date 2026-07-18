import { defaultUrlTransform } from 'react-markdown';

import { MELLON_FILE_LINK_SCHEME } from '@mellon/shared';

export function markdownUrlTransform(url: string): string {
  if (url.startsWith(MELLON_FILE_LINK_SCHEME)) return url;
  return defaultUrlTransform(url);
}
