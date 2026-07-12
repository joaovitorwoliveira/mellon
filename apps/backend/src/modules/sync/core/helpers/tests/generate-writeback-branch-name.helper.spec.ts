import { generateWritebackBranchName } from '../generate-writeback-branch-name.helper';

describe('generateWritebackBranchName', () => {
  it('builds a mellon-writeback branch name scoped to the binding, timestamp and random suffix', () => {
    const result = generateWritebackBranchName({
      bindingId: 'binding-1',
      timestampMs: 1_720_000_000_000,
      randomSuffix: 'a1b2c3',
    });

    expect(result).toBe('mellon-writeback/binding-1/1720000000000-a1b2c3');
  });

  it('produces different names for different random suffixes', () => {
    const first = generateWritebackBranchName({
      bindingId: 'binding-1',
      timestampMs: 1,
      randomSuffix: 'aaaaaa',
    });
    const second = generateWritebackBranchName({
      bindingId: 'binding-1',
      timestampMs: 1,
      randomSuffix: 'bbbbbb',
    });

    expect(first).not.toBe(second);
  });
});
