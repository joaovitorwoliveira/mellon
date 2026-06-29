import { defaultContentFor } from '../default-content.helper';

describe('defaultContentFor', () => {
  it('returns an empty text body for TEXT', () => {
    expect(defaultContentFor('TEXT')).toEqual({ text: '' });
  });

  it('returns an empty ProseMirror doc for MARKDOWN', () => {
    expect(defaultContentFor('MARKDOWN')).toEqual({
      doc: { type: 'doc', content: [] },
    });
  });

  it('returns an empty scene for CANVAS', () => {
    expect(defaultContentFor('CANVAS')).toEqual({
      elements: [],
      appState: {},
      files: {},
    });
  });
});
