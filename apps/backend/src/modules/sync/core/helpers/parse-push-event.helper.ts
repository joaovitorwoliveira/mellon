import type { PushEventInfo } from '../../types';

const BRANCH_REF_PREFIX = 'refs/heads/';

type RawPushPayload = {
  ref?: unknown;
  repository?: { full_name?: unknown } | null;
  installation?: { id?: unknown } | null;
};

export function parsePushEvent(payload: unknown): PushEventInfo | null {
  if (payload === null || typeof payload !== 'object') {
    return null;
  }
  const { ref, repository, installation } = payload as RawPushPayload;

  if (typeof ref !== 'string' || !ref.startsWith(BRANCH_REF_PREFIX)) {
    return null;
  }
  const branch = ref.slice(BRANCH_REF_PREFIX.length);
  if (branch.length === 0) {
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

  return { installationId, repoFullName, branch };
}
