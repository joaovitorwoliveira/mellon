import { buildWritebackPrBody } from '../build-writeback-pr-body.helper';

describe('buildWritebackPrBody', () => {
  it('lists each group under its own heading', () => {
    const body = buildWritebackPrBody({
      added: ['docs/new.md'],
      edited: ['docs/readme.md'],
      deleted: ['docs/old.md'],
    });

    expect(body).toBe(
      [
        '**Added**',
        '- docs/new.md',
        '',
        '**Edited**',
        '- docs/readme.md',
        '',
        '**Deleted**',
        '- docs/old.md',
      ].join('\n'),
    );
  });

  it('omits empty groups', () => {
    const body = buildWritebackPrBody({ added: [], edited: ['docs/readme.md'], deleted: [] });

    expect(body).toBe('**Edited**\n- docs/readme.md');
  });

  it('lists multiple paths within a group', () => {
    const body = buildWritebackPrBody({ added: ['a.md', 'b.md'], edited: [], deleted: [] });

    expect(body).toBe('**Added**\n- a.md\n- b.md');
  });

  it('returns an empty string when nothing changed', () => {
    expect(buildWritebackPrBody({ added: [], edited: [], deleted: [] })).toBe('');
  });
});
