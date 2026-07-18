import { describe, expect, it } from 'vitest';

import { clampPickerPosition } from './textarea-caret-position';

describe('clampPickerPosition', () => {
  it('keeps the picker inside the container', () => {
    expect(clampPickerPosition({ top: 500, left: 900 }, 280, 240, 640, 480)).toEqual({
      top: 232,
      left: 352,
    });
  });

  it('applies a minimum inset from the edges', () => {
    expect(clampPickerPosition({ top: 0, left: 0 }, 280, 240, 640, 480)).toEqual({
      top: 20,
      left: 8,
    });
  });
});
