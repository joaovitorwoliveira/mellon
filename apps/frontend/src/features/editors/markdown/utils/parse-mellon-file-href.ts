import { MELLON_FILE_LINK_SCHEME } from '@mellon/shared';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function parseMellonFileHref(href: string | undefined): string | null {
  if (!href?.startsWith(MELLON_FILE_LINK_SCHEME)) return null;
  const fileId = href.slice(MELLON_FILE_LINK_SCHEME.length);
  return UUID_PATTERN.test(fileId) ? fileId : null;
}
