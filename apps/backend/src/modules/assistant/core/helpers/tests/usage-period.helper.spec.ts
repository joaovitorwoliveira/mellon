import { getUtcMonthStart, getUtcNextMonthStart } from '../usage-period.helper';

describe('getUtcMonthStart', () => {
  it('returns the first instant of the given UTC month', () => {
    const result = getUtcMonthStart(new Date('2026-07-19T13:04:22.000Z'));
    expect(result.toISOString()).toBe('2026-07-01T00:00:00.000Z');
  });

  it('is stable when already at month start', () => {
    const result = getUtcMonthStart(new Date('2026-01-01T00:00:00.000Z'));
    expect(result.toISOString()).toBe('2026-01-01T00:00:00.000Z');
  });
});

describe('getUtcNextMonthStart', () => {
  it('rolls over to the next month', () => {
    const result = getUtcNextMonthStart(new Date('2026-07-01T00:00:00.000Z'));
    expect(result.toISOString()).toBe('2026-08-01T00:00:00.000Z');
  });

  it('rolls over the year boundary', () => {
    const result = getUtcNextMonthStart(new Date('2026-12-01T00:00:00.000Z'));
    expect(result.toISOString()).toBe('2027-01-01T00:00:00.000Z');
  });
});
