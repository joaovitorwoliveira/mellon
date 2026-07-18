import { computeSearchText, type JsonValue } from '@mellon/shared';

describe('computeSearchText', () => {
  it('extracts markdown content for MARKDOWN files', () => {
    expect(computeSearchText('MARKDOWN', { markdown: '# Title\n\nBody' })).toBe('# Title\n\nBody');
  });

  it('returns empty string for CANVAS files', () => {
    expect(computeSearchText('CANVAS', { elements: [], appState: {}, files: {} })).toBe('');
  });

  it('collects text from NOTE block trees', () => {
    const blocks: JsonValue[] = [
      {
        type: 'paragraph',
        content: 'Hello',
      },
      {
        type: 'paragraph',
        content: 'world',
      },
    ];
    expect(computeSearchText('NOTE', { schemaVersion: 1, blocks, assets: {} })).toBe('Hello world');
  });

  it('collects nested text from NOTE blocks', () => {
    const blocks: JsonValue[] = [
      {
        type: 'heading',
        props: { level: 1 },
        content: 'Title',
        children: [
          {
            type: 'paragraph',
            content: 'nested',
          },
        ],
      },
    ];
    expect(computeSearchText('NOTE', { schemaVersion: 1, blocks, assets: {} })).toBe(
      'Title nested',
    );
  });

  it('returns empty string for NOTE blocks without text', () => {
    const blocks: JsonValue[] = [
      {
        type: 'image',
        props: { url: 'https://example.com/image.png' },
      },
    ];
    expect(computeSearchText('NOTE', { schemaVersion: 1, blocks, assets: {} })).toBe('');
  });

  it('handles null or partial content gracefully', () => {
    expect(computeSearchText('MARKDOWN', null)).toBe('');
    expect(computeSearchText('NOTE', { schemaVersion: 1 })).toBe('');
  });
});
