import { DEFAULT_LOCALE, type Locale } from '../common/locale.js';
import { EMAIL_TOKENS } from './email-tokens.js';

export type EmailBlock = string;

export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function paragraph(html: string): EmailBlock {
  return `<tr><td style="padding:0 0 16px;font-family:${EMAIL_TOKENS.fontBody};font-size:14px;line-height:1.6;color:${EMAIL_TOKENS.textSecondary};">${html}</td></tr>`;
}

export function strong(html: string): string {
  return `<strong style="color:${EMAIL_TOKENS.textPrimary};">${html}</strong>`;
}

export function ctaButton(label: string, href: string): EmailBlock {
  const safeHref = escapeHtml(href);
  const safeLabel = escapeHtml(label);
  return `<tr><td style="padding:8px 0 16px;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td style="border-radius:${EMAIL_TOKENS.radius};background-color:${EMAIL_TOKENS.accentIndigo};"><a href="${safeHref}" style="display:inline-block;padding:12px 24px;font-family:${EMAIL_TOKENS.fontButton};font-size:14px;font-weight:600;color:${EMAIL_TOKENS.accentFg};text-decoration:none;border-radius:${EMAIL_TOKENS.radius};">${safeLabel}</a></td></tr></table></td></tr>`;
}

export function rawLink(href: string): EmailBlock {
  const safeHref = escapeHtml(href);
  return `<tr><td style="padding:0 0 16px;font-family:${EMAIL_TOKENS.fontBody};font-size:12px;line-height:1.6;color:${EMAIL_TOKENS.textSecondary};word-break:break-all;">${safeHref}</td></tr>`;
}

export function divider(): EmailBlock {
  return `<tr><td style="padding:8px 0 24px;"><div style="border-top:1px solid ${EMAIL_TOKENS.borderDefault};line-height:0;font-size:0;">&nbsp;</div></td></tr>`;
}

const EMAIL_FOOTER_COPY: Record<Locale, string> = {
  en: "You're receiving this email because it's tied to a Mellon account. If you weren't expecting it, you can safely ignore it.",
  'pt-BR':
    'Você está recebendo este e-mail porque ele está vinculado a uma conta do Mellon. Se você não esperava este e-mail, pode ignorá-lo com segurança.',
};

export function mutedFooter(locale: Locale = DEFAULT_LOCALE): EmailBlock {
  const copy = EMAIL_FOOTER_COPY[locale] ?? EMAIL_FOOTER_COPY[DEFAULT_LOCALE];
  return `<tr><td style="padding:24px 0 0;font-family:${EMAIL_TOKENS.fontBody};font-size:12px;line-height:1.5;color:${EMAIL_TOKENS.textMuted};">${copy}</td></tr>`;
}

export function renderEmail(input: {
  previewText?: string;
  heading: string;
  bodyBlocks: EmailBlock[];
  locale?: Locale;
}): string {
  const locale = input.locale ?? DEFAULT_LOCALE;
  const htmlLang = locale === 'pt-BR' ? 'pt-BR' : 'en';
  const preheader = input.previewText
    ? `<div style="display:none;overflow:hidden;line-height:1px;opacity:0;max-height:0;max-width:0;">${escapeHtml(input.previewText)}</div>`
    : '';

  return `<!doctype html>
<html lang="${htmlLang}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Mellon</title>
  </head>
  <body style="margin:0;padding:0;background-color:${EMAIL_TOKENS.bgBase};">
    ${preheader}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${EMAIL_TOKENS.bgBase};">
      <tr>
        <td align="center" style="padding:40px 16px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:${EMAIL_TOKENS.containerWidth};background-color:${EMAIL_TOKENS.bgSurface};border:1px solid ${EMAIL_TOKENS.borderDefault};border-radius:${EMAIL_TOKENS.radius};">
            <tr>
              <td style="padding:32px 32px 24px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td style="padding:0 0 24px;font-family:${EMAIL_TOKENS.fontBody};font-size:15px;font-weight:600;letter-spacing:0.02em;color:${EMAIL_TOKENS.textPrimary};">
                      Mellon
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:0 0 16px;font-family:${EMAIL_TOKENS.fontBody};font-size:18px;font-weight:600;line-height:1.35;color:${EMAIL_TOKENS.textPrimary};">
                      ${escapeHtml(input.heading)}
                    </td>
                  </tr>
                  ${input.bodyBlocks.join('\n')}
                  ${divider()}
                  ${mutedFooter(locale)}
                </table>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}
