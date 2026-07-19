import { describe, expect, it } from 'vitest';

import { insertAssistantMention } from './insert-assistant-mention';

describe('insertAssistantMention', () => {
  it('replaces the @query with @name and places the caret after it', () => {
    expect(insertAssistantMention('see @wor', 4, 8, 'roadmap')).toEqual({
      text: 'see @roadmap',
      caret: 12,
    });
  });

  it('inserts at the start of the composer', () => {
    expect(insertAssistantMention('@', 0, 1, 'ideas')).toEqual({
      text: '@ideas',
      caret: 6,
    });
  });
});
