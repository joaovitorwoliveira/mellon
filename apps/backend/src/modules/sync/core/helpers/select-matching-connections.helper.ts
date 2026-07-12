import type { RepoConnection } from '@prisma/client';

import type { PushEventInfo } from '../../types';

export function selectMatchingConnections(
  connections: RepoConnection[],
  info: PushEventInfo,
): RepoConnection[] {
  return connections.filter(
    (connection) =>
      connection.installationId === info.installationId &&
      connection.repoFullName === info.repoFullName &&
      connection.branch === info.branch,
  );
}
