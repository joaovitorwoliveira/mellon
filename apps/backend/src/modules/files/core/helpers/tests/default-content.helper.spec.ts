import { defaultContentFor } from '../default-content.helper';

describe('defaultContentFor', () => {
  it('returns an empty text body for TEXT', () => {
    expect(defaultContentFor('TEXT')).toEqual({ text: '' });
  });

  it('returns an empty markdown body for MARKDOWN', () => {
    expect(defaultContentFor('MARKDOWN')).toEqual({ markdown: '' });
  });

  it('returns an empty scene for CANVAS', () => {
    expect(defaultContentFor('CANVAS')).toEqual({
      elements: [],
      appState: {},
      files: {},
    });
  });

  it('returns an empty envelope for NOTE', () => {
    expect(defaultContentFor('NOTE')).toEqual({
      schemaVersion: 1,
      blocks: [],
      assets: {},
    });
  });
});
