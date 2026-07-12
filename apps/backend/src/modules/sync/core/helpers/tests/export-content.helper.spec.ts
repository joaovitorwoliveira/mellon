import { exportContentFor } from '../export-content.helper';
import { importContentFor } from '../import-content.helper';

describe('exportContentFor', () => {
  it('round-trips a markdown file byte-identically, including a trailing newline', () => {
    const original = '# Title\n\nSome body text.\n';
    const imported = importContentFor('readme.md', original);

    const exported = exportContentFor(imported.type, imported.content);

    expect(exported).toBe(original);
  });

  it('round-trips a text file byte-identically', () => {
    const original = 'line one\nline two';
    const imported = importContentFor('notes.txt', original);

    const exported = exportContentFor(imported.type, imported.content);

    expect(exported).toBe(original);
  });

  it('extracts markdown content from a MARKDOWN file', () => {
    expect(exportContentFor('MARKDOWN', { markdown: '# Title' })).toBe('# Title');
  });

  it('extracts text content from a TEXT file', () => {
    expect(exportContentFor('TEXT', { text: 'hello' })).toBe('hello');
  });

  it('throws when the markdown field is missing', () => {
    expect(() => exportContentFor('MARKDOWN', {})).toThrow(/markdown/i);
  });

  it('throws when the markdown field is not a string', () => {
    expect(() => exportContentFor('MARKDOWN', { markdown: 42 })).toThrow(/markdown/i);
  });

  it('throws when the text field is missing', () => {
    expect(() => exportContentFor('TEXT', {})).toThrow(/text/i);
  });

  it('throws for a non-md/txt file type', () => {
    expect(() => exportContentFor('CANVAS', {})).toThrow(/MARKDOWN or TEXT/);
  });

  it('throws when content is not an object', () => {
    expect(() => exportContentFor('MARKDOWN', 'not-an-object')).toThrow(/markdown/i);
  });
});
