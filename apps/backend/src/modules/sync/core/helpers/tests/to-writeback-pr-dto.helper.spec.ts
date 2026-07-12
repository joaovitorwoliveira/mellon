import type { WritebackPr } from '@prisma/client';

import { toWritebackPrDto, toWritebackPrRef } from '../to-writeback-pr-dto.helper';

const ISO = '2026-01-01T00:00:00.000Z';

const pr: WritebackPr = {
  id: 'pr-1',
  bindingId: 'binding-1',
  number: 7,
  headBranch: 'mellon-writeback/binding-1/1-abcdef',
  htmlUrl: 'https://github.com/acme/repo/pull/7',
  baseSha: 'base-sha',
  status: 'OPEN',
  createdById: 'user-1',
  createdAt: new Date(ISO),
  updatedAt: new Date(ISO),
};

describe('toWritebackPrRef', () => {
  it('maps the row to a minimal ref', () => {
    expect(toWritebackPrRef(pr)).toEqual({
      id: 'pr-1',
      number: 7,
      htmlUrl: 'https://github.com/acme/repo/pull/7',
    });
  });
});

describe('toWritebackPrDto', () => {
  it('maps the row and file ids to the transport shape', () => {
    expect(toWritebackPrDto(pr, ['file-1', 'file-2'])).toEqual({
      id: 'pr-1',
      number: 7,
      htmlUrl: 'https://github.com/acme/repo/pull/7',
      headBranch: 'mellon-writeback/binding-1/1-abcdef',
      status: 'open',
      fileIds: ['file-1', 'file-2'],
    });
  });

  it('lowercases the MERGED status', () => {
    expect(toWritebackPrDto({ ...pr, status: 'MERGED' }, []).status).toBe('merged');
  });
});
