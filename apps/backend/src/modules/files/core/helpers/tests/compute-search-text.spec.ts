import { computeSearchText, type JsonValue } from '@mellon/shared';

describe('computeSearchText', () => {
  it('extracts plain text content for TEXT files', () => {
    expect(computeSearchText('TEXT', { text: 'hello world' })).toBe('hello world');
  });

  it('extracts markdown source for MARKDOWN files', () => {
    expect(computeSearchText('MARKDOWN', { markdown: '# Title\n\nBody' })).toBe('# Title\n\nBody');
  });

  it('returns empty text for CANVAS files', () => {
    expect(computeSearchText('CANVAS', { elements: [], appState: {}, files: {} })).toBe('');
  });

  it('flattens nested NOTE blocks, collecting only text-keyed strings', () => {
    const blocks: JsonValue[] = [
      {
        id: 'b1',
        type: 'heading',
        props: { level: 1 },
        content: [{ type: 'text', text: 'Roadmap', styles: {} }],
        children: [],
      },
      {
        id: 'b2',
        type: 'bulletListItem',
        content: [{ type: 'text', text: 'first item', styles: {} }],
        children: [
          {
            id: 'b3',
            type: 'paragraph',
            content: [{ type: 'text', text: 'nested detail', styles: {} }],
            children: [],
          },
        ],
      },
    ];

    expect(computeSearchText('NOTE', { schemaVersion: 1, blocks, assets: {} })).toBe(
      'Roadmap first item nested detail',
    );
  });

  it('flattens NOTE blocks whose content is a bare string (BlockNote authoring shorthand)', () => {
    const blocks: JsonValue[] = [
      { type: 'heading', props: { level: 1 }, content: 'Block docs' },
      { type: 'paragraph', content: 'Type / for slash commands.' },
    ];

    expect(computeSearchText('NOTE', { schemaVersion: 1, blocks, assets: {} })).toBe(
      'Block docs Type / for slash commands.',
    );
  });

  it('ignores non-text keys such as type/id/props when flattening NOTE blocks', () => {
    const blocks = [
      {
        id: 'b1',
        type: 'image',
        props: { assetId: 'asset-1', url: 'https://example.com/text.png' },
        content: [],
        children: [],
      },
    ];

    expect(computeSearchText('NOTE', { schemaVersion: 1, blocks, assets: {} })).toBe('');
  });

  it('returns empty text when content does not match the expected shape', () => {
    expect(computeSearchText('TEXT', null)).toBe('');
    expect(computeSearchText('NOTE', { schemaVersion: 1 })).toBe('');
  });
});
