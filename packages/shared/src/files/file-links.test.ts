import { describe, expect, it } from 'vitest';

import type { JsonValue } from '../common/types.js';
import {
  extractFileLinks,
  MELLON_FILE_LINK_PATTERN,
  MELLON_FILE_LINK_SCHEME,
  rewriteFileLinks,
} from './file-links.js';

const FILE_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const FILE_B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const FILE_C = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

function noteContent(blocks: JsonValue[]): JsonValue {
  return { schemaVersion: 1, blocks, assets: {} };
}

describe('MELLON_FILE_LINK_PATTERN', () => {
  it('matches mellon file links and exposes capture groups', () => {
    const pattern = new RegExp(MELLON_FILE_LINK_PATTERN.source, MELLON_FILE_LINK_PATTERN.flags);
    const match = pattern.exec(`See [Doc A](${MELLON_FILE_LINK_SCHEME}${FILE_A}) here.`);

    expect(match?.[1]).toBe('Doc A');
    expect(match?.[2]).toBe(FILE_A);
  });
});

describe('extractFileLinks', () => {
  it('returns target ids from markdown content', () => {
    const content = {
      markdown: `Before [One](${MELLON_FILE_LINK_SCHEME}${FILE_A}) after.`,
    };

    expect(extractFileLinks('MARKDOWN', content)).toEqual([FILE_A]);
  });

  it('returns target ids from note content, walking nested inline content', () => {
    const content = noteContent([
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: 'See ' },
          { type: 'fileLink', props: { fileId: FILE_A, text: 'Doc A' } },
          { type: 'text', text: ' and ' },
          {
            type: 'link',
            href: 'https://example.com',
            content: [{ type: 'text', text: 'external' }],
          },
        ],
      },
      {
        type: 'heading',
        props: { level: 2 },
        content: 'Title',
        children: [
          {
            type: 'paragraph',
            content: [{ type: 'fileLink', props: { fileId: FILE_B, text: 'Doc B' } }],
          },
        ],
      },
    ]);

    expect(extractFileLinks('NOTE', content)).toEqual([FILE_A, FILE_B]);
  });

  it('returns an empty result for canvas content', () => {
    expect(
      extractFileLinks('CANVAS', {
        elements: [{ type: 'text', text: `[x](${MELLON_FILE_LINK_SCHEME}${FILE_A})` }],
        appState: {},
        files: {},
      }),
    ).toEqual([]);
  });

  it('collapses duplicate references to a single id', () => {
    const content = {
      markdown: `[A](${MELLON_FILE_LINK_SCHEME}${FILE_A}) and again [B](${MELLON_FILE_LINK_SCHEME}${FILE_A}).`,
    };

    expect(extractFileLinks('MARKDOWN', content)).toEqual([FILE_A]);
  });

  it('ignores ordinary markdown links and external URLs', () => {
    const content = {
      markdown: [
        '[Docs](https://example.com/docs)',
        '[Relative](./notes.md)',
        `[Mellon](${MELLON_FILE_LINK_SCHEME}${FILE_A})`,
      ].join(' '),
    };

    expect(extractFileLinks('MARKDOWN', content)).toEqual([FILE_A]);
  });

  it('ignores malformed mellon targets', () => {
    const content = {
      markdown: [
        '[Empty]()',
        `[No id](${MELLON_FILE_LINK_SCHEME})`,
        `[Bad id](${MELLON_FILE_LINK_SCHEME}not-a-uuid)`,
        `[Truncated](mellon://fil/${FILE_A})`,
        `[Mellon](${MELLON_FILE_LINK_SCHEME}${FILE_A})`,
      ].join(' '),
    };

    expect(extractFileLinks('MARKDOWN', content)).toEqual([FILE_A]);
  });

  it('ignores note inline nodes with invalid file ids', () => {
    const content = noteContent([
      {
        type: 'paragraph',
        content: [
          { type: 'fileLink', props: { fileId: 'not-a-uuid', text: 'Broken' } },
          { type: 'fileLink', props: { fileId: FILE_A, text: 'Valid' } },
        ],
      },
    ]);

    expect(extractFileLinks('NOTE', content)).toEqual([FILE_A]);
  });

  it('ignores inline nodes that carry a file id but are not file links', () => {
    const content = noteContent([
      {
        type: 'paragraph',
        content: [
          { type: 'mention', props: { fileId: FILE_B, text: 'Not a link' } },
          { type: 'fileLink', props: { fileId: FILE_A, text: 'Doc A' } },
        ],
      },
    ]);

    expect(extractFileLinks('NOTE', content)).toEqual([FILE_A]);
  });

  it('does not mutate the content it is given', () => {
    const content = {
      markdown: `[Doc](${MELLON_FILE_LINK_SCHEME}${FILE_A})`,
    };
    const snapshot = structuredClone(content);

    extractFileLinks('MARKDOWN', content);

    expect(content).toEqual(snapshot);
  });
});

describe('rewriteFileLinks', () => {
  it('replaces only ids present in the map and leaves unmapped ids untouched', () => {
    const content = {
      markdown: `[A](${MELLON_FILE_LINK_SCHEME}${FILE_A}) [B](${MELLON_FILE_LINK_SCHEME}${FILE_B})`,
    };
    const map = { [FILE_A]: FILE_C };

    expect(rewriteFileLinks('MARKDOWN', content, map)).toEqual({
      markdown: `[A](${MELLON_FILE_LINK_SCHEME}${FILE_C}) [B](${MELLON_FILE_LINK_SCHEME}${FILE_B})`,
    });
  });

  it('returns equivalent content when there are no links', () => {
    const content = { markdown: 'No links here.' };

    expect(rewriteFileLinks('MARKDOWN', content, { [FILE_A]: FILE_C })).toBe(content);
  });

  it('preserves the display text of every link it rewrites', () => {
    const content = {
      markdown: `[Display **Name**](${MELLON_FILE_LINK_SCHEME}${FILE_A})`,
    };

    expect(rewriteFileLinks('MARKDOWN', content, { [FILE_A]: '../docs/target.md' })).toEqual({
      markdown: '[Display **Name**](../docs/target.md)',
    });
  });

  it('rewrites markdown links using bare uuid map values as mellon scheme links', () => {
    const content = {
      markdown: `[Doc](${MELLON_FILE_LINK_SCHEME}${FILE_A})`,
    };

    expect(rewriteFileLinks('MARKDOWN', content, { [FILE_A]: FILE_B })).toEqual({
      markdown: `[Doc](${MELLON_FILE_LINK_SCHEME}${FILE_B})`,
    });
  });

  it('rewrites note file link nodes without changing display text', () => {
    const content = noteContent([
      {
        type: 'paragraph',
        content: [{ type: 'fileLink', props: { fileId: FILE_A, text: 'Doc A' } }],
      },
    ]);

    expect(rewriteFileLinks('NOTE', content, { [FILE_A]: FILE_B })).toEqual(
      noteContent([
        {
          type: 'paragraph',
          content: [{ type: 'fileLink', props: { fileId: FILE_B, text: 'Doc A' } }],
        },
      ]),
    );
  });

  it('returns canvas content unchanged', () => {
    const content = {
      elements: [],
      appState: {},
      files: {},
    };

    expect(rewriteFileLinks('CANVAS', content, { [FILE_A]: FILE_B })).toBe(content);
  });

  it('does not mutate the content it is given', () => {
    const content = noteContent([
      {
        type: 'paragraph',
        content: [{ type: 'fileLink', props: { fileId: FILE_A, text: 'Doc A' } }],
      },
    ]);
    const snapshot = structuredClone(content);

    rewriteFileLinks('NOTE', content, { [FILE_A]: FILE_B });

    expect(content).toEqual(snapshot);
  });

  it('degrades unmapped markdown links to plain text when requested', () => {
    const content = {
      markdown: `[Inside](${MELLON_FILE_LINK_SCHEME}${FILE_A}) [Outside](${MELLON_FILE_LINK_SCHEME}${FILE_B})`,
    };

    expect(
      rewriteFileLinks(
        'MARKDOWN',
        content,
        { [FILE_A]: '../target.md' },
        { unmapped: 'plain-text' },
      ),
    ).toEqual({
      markdown: '[Inside](../target.md) Outside',
    });
  });

  it('degrades unmapped note file links to plain text when requested', () => {
    const content = noteContent([
      {
        type: 'paragraph',
        content: [
          { type: 'fileLink', props: { fileId: FILE_A, text: 'Inside' } },
          { type: 'fileLink', props: { fileId: FILE_B, text: 'Outside' } },
        ],
      },
    ]);

    expect(
      rewriteFileLinks('NOTE', content, { [FILE_A]: '../target.md' }, { unmapped: 'plain-text' }),
    ).toEqual(
      noteContent([
        {
          type: 'paragraph',
          content: [
            { type: 'fileLink', props: { fileId: '../target.md', text: 'Inside' } },
            { type: 'text', text: 'Outside' },
          ],
        },
      ]),
    );
  });
});
