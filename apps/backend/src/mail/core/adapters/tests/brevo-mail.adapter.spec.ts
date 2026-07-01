import { sendViaBrevo } from '../brevo-mail.adapter';

const fetchMock = jest.fn();
global.fetch = fetchMock as typeof fetch;

describe('sendViaBrevo', () => {
  const config = {
    apiKey: 'brevo-key',
    fromEmail: 'hello@example.com',
    fromName: 'Mellon',
  };

  beforeEach(() => {
    fetchMock.mockReset();
  });

  it('posts the expected payload to Brevo', async () => {
    fetchMock.mockResolvedValue({ ok: true, json: () => Promise.resolve({}) });

    await sendViaBrevo(config, {
      to: 'user@example.com',
      subject: 'Subject',
      html: '<p>HTML</p>',
      text: 'Text',
    });

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.brevo.com/v3/smtp/email',
      {
        method: 'POST',
        headers: {
          'api-key': 'brevo-key',
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          sender: { name: 'Mellon', email: 'hello@example.com' },
          to: [{ email: 'user@example.com' }],
          subject: 'Subject',
          htmlContent: '<p>HTML</p>',
          textContent: 'Text',
        }),
      },
    );
  });
});
