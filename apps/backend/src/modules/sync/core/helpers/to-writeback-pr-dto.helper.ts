import type { WritebackPrStatus as PrismaWritebackPrStatus, WritebackPr } from '@prisma/client';

import type { WritebackPrDto, WritebackPrRef, WritebackPrStatus } from '@mellon/shared';

const STATUS_BY_ENUM: Record<PrismaWritebackPrStatus, WritebackPrStatus> = {
  OPEN: 'open',
  MERGED: 'merged',
};

export function toWritebackPrRef(pr: WritebackPr): WritebackPrRef {
  return { id: pr.id, number: pr.number, htmlUrl: pr.htmlUrl };
}

export function toWritebackPrDto(pr: WritebackPr, fileIds: string[]): WritebackPrDto {
  return {
    id: pr.id,
    number: pr.number,
    htmlUrl: pr.htmlUrl,
    headBranch: pr.headBranch,
    status: STATUS_BY_ENUM[pr.status],
    fileIds,
  };
}
