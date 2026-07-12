import { deriveEffectiveDivergence } from '../derive-divergence.helper';

describe('deriveEffectiveDivergence', () => {
  it('stays NONE when the content version matches the last synced version', () => {
    expect(
      deriveEffectiveDivergence({
        storedDivergence: 'NONE',
        contentVersion: 3,
        syncedContentVersion: 3,
      }),
    ).toBe('NONE');
  });

  it('becomes EDITED when the file was written since the last sync', () => {
    expect(
      deriveEffectiveDivergence({
        storedDivergence: 'NONE',
        contentVersion: 4,
        syncedContentVersion: 3,
      }),
    ).toBe('EDITED');
  });

  it('passes a stored BEHIND value through untouched regardless of content version', () => {
    expect(
      deriveEffectiveDivergence({
        storedDivergence: 'BEHIND',
        contentVersion: 3,
        syncedContentVersion: 3,
      }),
    ).toBe('BEHIND');
  });

  it('passes a stored EDITED value through untouched', () => {
    expect(
      deriveEffectiveDivergence({
        storedDivergence: 'EDITED',
        contentVersion: 5,
        syncedContentVersion: 5,
      }),
    ).toBe('EDITED');
  });

  it('passes a stored DELETED value through untouched, forward-compatible with pending-deletion divergence', () => {
    expect(
      deriveEffectiveDivergence({
        storedDivergence: 'DELETED',
        contentVersion: 1,
        syncedContentVersion: 1,
      }),
    ).toBe('DELETED');
  });
});
