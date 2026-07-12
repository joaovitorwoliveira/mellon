import { parsePullRequestEvent } from '../parse-pull-request-event.helper';

function payload(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    action: 'closed',
    repository: { full_name: 'acme/docs' },
    installation: { id: 42 },
    pull_request: { number: 7, merged: true, merge_commit_sha: 'merge-sha' },
    ...overrides,
  };
}

describe('parsePullRequestEvent', () => {
  it('parses a closed-and-merged pull_request payload', () => {
    expect(parsePullRequestEvent(payload())).toEqual({
      installationId: 42,
      repoFullName: 'acme/docs',
      prNumber: 7,
      merged: true,
      action: 'closed',
      mergeCommitSha: 'merge-sha',
    });
  });

  it('parses a closed-but-not-merged payload, keeping merged false', () => {
    const result = parsePullRequestEvent(
      payload({ pull_request: { number: 7, merged: false, merge_commit_sha: null } }),
    );

    expect(result).toEqual({
      installationId: 42,
      repoFullName: 'acme/docs',
      prNumber: 7,
      merged: false,
      action: 'closed',
      mergeCommitSha: null,
    });
  });

  it('parses a non-closed action (e.g. opened) without judging actionability', () => {
    const result = parsePullRequestEvent(
      payload({
        action: 'opened',
        pull_request: { number: 7, merged: false, merge_commit_sha: null },
      }),
    );

    expect(result?.action).toBe('opened');
  });

  it('returns null for a non-object payload', () => {
    expect(parsePullRequestEvent(null)).toBeNull();
    expect(parsePullRequestEvent('nope')).toBeNull();
  });

  it('returns null when the action is missing', () => {
    expect(parsePullRequestEvent(payload({ action: undefined }))).toBeNull();
  });

  it('returns null when the repository full_name is missing', () => {
    expect(parsePullRequestEvent(payload({ repository: {} }))).toBeNull();
  });

  it('returns null when the installation id is missing', () => {
    expect(parsePullRequestEvent(payload({ installation: {} }))).toBeNull();
  });

  it('returns null when the pull request number is missing', () => {
    expect(parsePullRequestEvent(payload({ pull_request: { merged: true } }))).toBeNull();
  });

  it('returns null when merged is not a boolean', () => {
    expect(
      parsePullRequestEvent(payload({ pull_request: { number: 7, merged: 'yes' } })),
    ).toBeNull();
  });
});
