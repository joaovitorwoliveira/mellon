import { describe, expect, it } from 'vitest';

import { productFeedback } from '../product-feedback.js';

describe('productFeedback', () => {
  it('returns a non-empty branded template containing the feedback details', () => {
    const template = productFeedback({
      type: 'bug',
      message: 'The tree view flickers on drag.',
      userEmail: 'user@example.com',
      userId: 'usr_1',
      workspaceId: 'wsp_1',
    });

    expect(template.subject).toContain('user@example.com');
    expect(template.html).toContain('Mellon');
    expect(template.html).toContain('The tree view flickers on drag.');
    expect(template.text).toContain('The tree view flickers on drag.');
  });

  it('escapes a feedback message containing HTML', () => {
    const template = productFeedback({
      type: 'improvement',
      message: '<script>alert(1)</script>',
      userEmail: 'user@example.com',
      userId: 'usr_1',
    });

    expect(template.html).not.toContain('<script>alert(1)</script>');
    expect(template.html).toContain('&lt;script&gt;');
  });
});
