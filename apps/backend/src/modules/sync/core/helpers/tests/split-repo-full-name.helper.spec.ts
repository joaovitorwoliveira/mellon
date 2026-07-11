import { splitRepoFullName } from '../split-repo-full-name.helper';

describe('splitRepoFullName', () => {
  it('splits an owner/repo pair', () => {
    expect(splitRepoFullName('acme/docs')).toEqual({ owner: 'acme', repo: 'docs' });
  });

  it('throws when the name is not in owner/repo form', () => {
    expect(() => splitRepoFullName('docs')).toThrow(/owner\/repo/);
    expect(() => splitRepoFullName('/docs')).toThrow(/owner\/repo/);
    expect(() => splitRepoFullName('acme/')).toThrow(/owner\/repo/);
  });
});
