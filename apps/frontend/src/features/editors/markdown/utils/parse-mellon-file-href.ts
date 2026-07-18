import { MELLON_FILE_LINK_SCHEME, UUID_REGEX } from '@mellon/shared';

export function parseMellonFileHref(href: string | undefined): string | null {
  if (!href?.startsWith(MELLON_FILE_LINK_SCHEME)) return null;
  const fileId = href.slice(MELLON_FILE_LINK_SCHEME.length);
  return UUID_REGEX.test(fileId) ? fileId : null;
}
