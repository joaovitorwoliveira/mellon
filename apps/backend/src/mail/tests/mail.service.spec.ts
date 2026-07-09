import { ConfigService } from '@nestjs/config';

import { MailService } from '../mail.service';

const fetchMock = jest.fn();
global.fetch = fetchMock as typeof fetch;

describe('MailService', () => {
  function makeService(nodeEnv = 'development') {
    const config = {
      get: jest.fn((key: string) => {
        const values: Record<string, string> = {
          BREVO_API_KEY: 'brevo-key',
          MAIL_FROM_EMAIL: 'hello@example.com',
          MAIL_FROM_NAME: 'Mellon',
          NODE_ENV: nodeEnv,
        };
        return values[key];
      }),
    } as unknown as ConfigService;

    return new MailService(config);
  }

  beforeEach(() => {
    fetchMock.mockReset();
  });

  it('throws when mail config is missing at construction', () => {
    const config = {
      get: jest.fn(() => undefined),
    } as unknown as ConfigService;

    expect(() => new MailService(config)).toThrow('BREVO_API_KEY is not configured');
  });

  it('sends mail through the Brevo API', async () => {
    const service = makeService();
    fetchMock.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({}),
    });

    await service.send({
      to: 'user@example.com',
      subject: 'Hello',
      html: '<p>Hello</p>',
      text: 'Hello',
    });

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.brevo.com/v3/smtp/email',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          'api-key': 'brevo-key',
        }) as Record<string, string>,
      }),
    );
  });

  it('surfaces Brevo API errors with actionable messages', async () => {
    const service = makeService();
    fetchMock.mockResolvedValue({
      ok: false,
      status: 401,
      text: () => Promise.resolve(JSON.stringify({ message: 'Key not found' })),
    });

    await expect(
      service.send({
        to: 'user@example.com',
        subject: 'Hello',
        html: '<p>Hello</p>',
        text: 'Hello',
      }),
    ).rejects.toThrow('Brevo mail delivery failed: Key not found');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('retries transient fetch failures before succeeding', async () => {
    const service = makeService();
    fetchMock
      .mockRejectedValueOnce(new TypeError('fetch failed'))
      .mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({}),
      });

    await service.send({
      to: 'user@example.com',
      subject: 'Hello',
      html: '<p>Hello</p>',
      text: 'Hello',
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
