import { BadRequestException } from '@nestjs/common';

const PARENT_SEGMENT = '..';

export function normalizeRepoPath(raw: string): string {
  const segments = raw
    .trim()
    .split('/')
    .filter((segment) => segment.length > 0);
  if (segments.some((segment) => segment === PARENT_SEGMENT)) {
    throw new BadRequestException('Repository path must not contain ".." segments.');
  }
  return segments.join('/');
}
