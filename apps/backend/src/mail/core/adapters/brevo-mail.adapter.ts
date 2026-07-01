import type { MailConfig, MailMessage } from '../../types';

const BREVO_SEND_URL = 'https://api.brevo.com/v3/smtp/email';

type BrevoErrorResponse = {
  message?: string;
  code?: string;
};

export async function sendViaBrevo(
  config: MailConfig,
  message: MailMessage,
): Promise<void> {
  const response = await fetch(BREVO_SEND_URL, {
    method: 'POST',
    headers: {
      'api-key': config.apiKey,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      sender: { name: config.fromName, email: config.fromEmail },
      to: [{ email: message.to }],
      subject: message.subject,
      htmlContent: message.html,
      textContent: message.text,
    }),
  });

  if (response.ok) {
    return;
  }

  let detail = `HTTP ${response.status}`;
  const text = await response.text();
  if (text) {
    try {
      const body = JSON.parse(text) as BrevoErrorResponse;
      detail = body.message ?? text;
    } catch {
      detail = text;
    }
  }

  throw new Error(`Brevo mail delivery failed: ${detail}`);
}
