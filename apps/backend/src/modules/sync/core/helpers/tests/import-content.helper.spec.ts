import { importContentFor } from '../import-content.helper';

describe('importContentFor', () => {
  it('maps a markdown file to markdown content', () => {
    expect(importContentFor('readme.md', '# Title')).toEqual({
      type: 'MARKDOWN',
      content: { markdown: '# Title' },
    });
  });

  it('maps a text file to text content', () => {
    expect(importContentFor('notes.txt', 'hello')).toEqual({
      type: 'TEXT',
      content: { text: 'hello' },
    });
  });

  it('matches the extension case-insensitively', () => {
    expect(importContentFor('README.MD', 'x').type).toBe('MARKDOWN');
  });

  it('throws for an unsupported extension', () => {
    expect(() => importContentFor('diagram.canvas', '{}')).toThrow(/\.md or \.txt/);
  });
});
