import { describe, expect, it } from 'vitest';

import { detectAssistantMentionTrigger } from './detect-assistant-mention-trigger';

describe('detectAssistantMentionTrigger', () => {
  it('returns an empty query when @ is at the start of the composer', () => {
    expect(detectAssistantMentionTrigger('@', 1)).toEqual({ triggerStart: 0, query: '' });
  });

  it('returns the query when @ is mid-line after whitespace', () => {
    expect(detectAssistantMentionTrigger('see @wor', 8)).toEqual({
      triggerStart: 4,
      query: 'wor',
    });
  });

  it('returns null when @ is part of an email address', () => {
    expect(detectAssistantMentionTrigger('hi user@ex', 10)).toBeNull();
  });

  it('returns null when the caret is before the @', () => {
    expect(detectAssistantMentionTrigger('@foo', 0)).toBeNull();
  });

  it('returns null when the caret is outside the trigger', () => {
    expect(detectAssistantMentionTrigger('@foo bar', 8)).toBeNull();
  });

  it('returns null when the query spans a newline', () => {
    expect(detectAssistantMentionTrigger('@foo\nbar', 8)).toBeNull();
  });

  it('returns null when the query contains another @', () => {
    expect(detectAssistantMentionTrigger('@foo@', 5)).toBeNull();
  });
});
