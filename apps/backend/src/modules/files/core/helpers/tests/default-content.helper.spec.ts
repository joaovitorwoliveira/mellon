import { defaultContentFor } from '../default-content.helper';

describe('defaultContentFor', () => {
  it('returns an empty markdown body for MARKDOWN', () => {
    expect(defaultContentFor('MARKDOWN')).toEqual({ markdown: '' });
  });
});
