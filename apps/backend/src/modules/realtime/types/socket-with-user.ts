import type { DefaultEventsMap, Socket } from 'socket.io';

import type { FilePresenceMode, WorkspaceRole } from '@mellon/shared';

import type { AuthenticatedUser } from '../../auth/types';

export type SocketData = {
  user: AuthenticatedUser;
  userName: string;
  workspaceId?: string;
  fileId?: string;
  canvasFileId?: string;
  canvasRole?: WorkspaceRole;
};

export type SocketWithUser = Socket<
  DefaultEventsMap,
  DefaultEventsMap,
  DefaultEventsMap,
  SocketData
>;

export type PresenceSocketEntry = {
  socketId: string;
  userId: string;
  userName: string;
  mode?: FilePresenceMode;
};
