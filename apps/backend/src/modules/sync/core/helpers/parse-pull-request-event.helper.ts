import type { PullRequestEventInfo } from '../../types';

type RawPullRequestPayload = {
  action?: unknown;
  repository?: { full_name?: unknown } | null;
  installation?: { id?: unknown } | null;
  pull_request?: { number?: unknown; merged?: unknown; merge_commit_sha?: unknown } | null;
};

export function parsePullRequestEvent(payload: unknown): PullRequestEventInfo | null {
  if (payload === null || typeof payload !== 'object') {
    return null;
  }
  const {
    action,
    repository,
    installation,
    pull_request: pullRequest,
  } = payload as RawPullRequestPayload;

  if (typeof action !== 'string') {
    return null;
  }

  const repoFullName = repository?.full_name;
  if (typeof repoFullName !== 'string' || repoFullName.length === 0) {
    return null;
  }

  const installationId = installation?.id;
  if (typeof installationId !== 'number') {
    return null;
  }

  const prNumber = pullRequest?.number;
  if (typeof prNumber !== 'number') {
    return null;
  }

  const merged = pullRequest?.merged;
  if (typeof merged !== 'boolean') {
    return null;
  }

  const mergeCommitSha = pullRequest?.merge_commit_sha;
  if (
    mergeCommitSha !== null &&
    mergeCommitSha !== undefined &&
    typeof mergeCommitSha !== 'string'
  ) {
    return null;
  }

  return {
    installationId,
    repoFullName,
    prNumber,
    merged,
    action,
    mergeCommitSha: mergeCommitSha ?? null,
  };
}
