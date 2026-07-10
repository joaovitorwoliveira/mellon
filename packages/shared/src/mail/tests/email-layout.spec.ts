import { describe, expect, it } from 'vitest';

import {
  ctaButton,
  escapeHtml,
  mutedFooter,
  paragraph,
  rawLink,
  renderEmail,
} from '../email-layout.js';
import { EMAIL_TOKENS } from '../email-tokens.js';

describe('escapeHtml', () => {
  it('escapes ampersands, angle brackets, and quotes', () => {
    expect(escapeHtml(`& < > "`)).toBe('&amp; &lt; &gt; &quot;');
  });

  it('leaves safe text untouched', () => {
    expect(escapeHtml('Acme Docs')).toBe('Acme Docs');
  });
});

describe('font tokens', () => {
  it('never use double quotes so they cannot break a double-quoted style attribute', () => {
    expect(EMAIL_TOKENS.fontBody).not.toContain('"');
    expect(EMAIL_TOKENS.fontButton).not.toContain('"');
  });

  it('keep the color declaration intact after the font-family in a rendered block', () => {
    const html = paragraph('Body copy');
    const styleMatch = html.match(/style="([^"]*)"/);

    expect(styleMatch).not.toBeNull();
    expect(styleMatch?.[1]).toContain(`font-family:${EMAIL_TOKENS.fontBody}`);
    expect(styleMatch?.[1]).toContain(`color:${EMAIL_TOKENS.textSecondary}`);
  });
});

describe('renderEmail', () => {
  it('wraps body blocks in the branded container and wordmark', () => {
    const html = renderEmail({ heading: 'Hello', bodyBlocks: ['<tr><td>Body</td></tr>'] });

    expect(html).toContain('Mellon');
    expect(html).toContain('Hello');
    expect(html).toContain('<tr><td>Body</td></tr>');
  });

  it('escapes the heading', () => {
    const html = renderEmail({ heading: '<script>alert(1)</script>', bodyBlocks: [] });

    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('&lt;script&gt;');
  });

  it('includes a hidden preheader when previewText is given', () => {
    const html = renderEmail({ previewText: 'Preview me', heading: 'Hi', bodyBlocks: [] });

    expect(html).toContain('Preview me');
  });

  it('sets an explicit light color on the wordmark and heading', () => {
    const html = renderEmail({ heading: 'Hi', bodyBlocks: [] });

    expect(html).toContain(`color:${EMAIL_TOKENS.textPrimary};`);
  });

  it('uses the editor mono font stack for the wordmark and heading', () => {
    const html = renderEmail({ heading: 'Hi', bodyBlocks: [] });

    expect(html).toContain(`font-family:${EMAIL_TOKENS.fontBody};`);
    expect(EMAIL_TOKENS.fontBody).toContain('JetBrains Mono');
    expect(EMAIL_TOKENS.fontBody).toMatch(/monospace$/);
  });
});

describe('paragraph', () => {
  it('sets an explicit light secondary text color', () => {
    const html = paragraph('Body copy');

    expect(html).toContain(`color:${EMAIL_TOKENS.textSecondary};`);
    expect(html).toContain(`font-family:${EMAIL_TOKENS.fontBody};`);
  });
});

describe('rawLink', () => {
  it('sets an explicit light secondary text color on the raw url', () => {
    const html = rawLink('https://app.example/verify');

    expect(html).toContain(`color:${EMAIL_TOKENS.textSecondary};`);
    expect(html).toContain(`font-family:${EMAIL_TOKENS.fontBody};`);
  });
});

describe('mutedFooter', () => {
  it('sets an explicit light muted text color', () => {
    const html = mutedFooter();

    expect(html).toContain(`color:${EMAIL_TOKENS.textMuted};`);
    expect(html).toContain(`font-family:${EMAIL_TOKENS.fontBody};`);
  });

  it('renders pt-BR copy when requested', () => {
    const html = mutedFooter('pt-BR');

    expect(html).toContain('conta do Mellon');
    expect(html).not.toContain("You're receiving this email");
  });
});

describe('ctaButton', () => {
  it('keeps the sans font stack and dark glyph on indigo background', () => {
    const html = ctaButton('Confirm email', 'https://app.example/verify');

    expect(html).toContain(`background-color:${EMAIL_TOKENS.accentIndigo};`);
    expect(html).toContain(`color:${EMAIL_TOKENS.accentFg};`);
    expect(html).toContain(`font-family:${EMAIL_TOKENS.fontButton};`);
    expect(html).not.toContain(EMAIL_TOKENS.fontBody);
  });
});
