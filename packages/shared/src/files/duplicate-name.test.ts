import { describe, expect, it } from 'vitest';

import { buildCopyName, nameCollides } from './duplicate-name.js';

describe('buildCopyName', () => {
  it('inserts _copy before the extension for each allowed extension', () => {
    expect(buildCopyName({ originalName: 'report.md', isFolder: false, siblingNames: [] })).toBe(
      'report_copy.md',
    );
    expect(buildCopyName({ originalName: 'notes.txt', isFolder: false, siblingNames: [] })).toBe(
      'notes_copy.txt',
    );
    expect(buildCopyName({ originalName: 'board.canvas', isFolder: false, siblingNames: [] })).toBe(
      'board_copy.canvas',
    );
    expect(buildCopyName({ originalName: 'journal.note', isFolder: false, siblingNames: [] })).toBe(
      'journal_copy.note',
    );
  });

  it('appends _copy for folders', () => {
    expect(buildCopyName({ originalName: 'Notes', isFolder: true, siblingNames: [] })).toBe(
      'Notes_copy',
    );
  });

  it('escalates to a numbered suffix when the copy name already exists', () => {
    expect(
      buildCopyName({
        originalName: 'report.md',
        isFolder: false,
        siblingNames: ['report_copy.md'],
      }),
    ).toBe('report_copy 2.md');

    expect(
      buildCopyName({
        originalName: 'report.md',
        isFolder: false,
        siblingNames: ['report_copy.md', 'report_copy 2.md'],
      }),
    ).toBe('report_copy 3.md');

    expect(
      buildCopyName({
        originalName: 'Notes',
        isFolder: true,
        siblingNames: ['Notes_copy', 'Notes_copy 2'],
      }),
    ).toBe('Notes_copy 3');
  });

  it('is case-insensitive when checking for existing sibling names', () => {
    expect(
      buildCopyName({
        originalName: 'report.md',
        isFolder: false,
        siblingNames: ['REPORT_COPY.MD'],
      }),
    ).toBe('report_copy 2.md');
  });
});

describe('nameCollides', () => {
  it('returns true when a sibling shares the exact name', () => {
    expect(nameCollides({ name: 'report.md', siblingNames: ['report.md'] })).toBe(true);
  });

  it('returns false when no sibling matches', () => {
    expect(nameCollides({ name: 'report.md', siblingNames: ['other.md'] })).toBe(false);
  });

  it('is case-insensitive by default', () => {
    expect(nameCollides({ name: 'Report.md', siblingNames: ['report.md'] })).toBe(true);
  });

  it('is case-sensitive when caseInsensitive is set to false', () => {
    expect(
      nameCollides({ name: 'Report.md', siblingNames: ['report.md'], caseInsensitive: false }),
    ).toBe(false);
  });
});
