import { ServiceUnavailableException } from '@nestjs/common';

import { resolveModelId } from '../resolve-model-id.helper';

const models = { free: 'kimi-k2.6', paid: 'kimi-k3' };

describe('resolveModelId', () => {
  it('resolves the free-tier model for a FREE plan', () => {
    expect(resolveModelId('FREE', models)).toBe('kimi-k2.6');
  });

  it('resolves the paid-tier model for a PAID plan', () => {
    expect(resolveModelId('PAID', models)).toBe('kimi-k3');
  });

  it('fails loudly when the free-tier model env var is missing', () => {
    expect(() => resolveModelId('FREE', { free: undefined, paid: 'kimi-k3' })).toThrow(
      ServiceUnavailableException,
    );
  });

  it('fails loudly when the paid-tier model env var is missing', () => {
    expect(() => resolveModelId('PAID', { free: 'kimi-k2.6', paid: undefined })).toThrow(
      ServiceUnavailableException,
    );
  });
});
