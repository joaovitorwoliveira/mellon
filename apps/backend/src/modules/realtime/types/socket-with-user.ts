import type { DefaultEventsMap, Socket } from 'socket.io';

import type { AuthenticatedUser } from '../../auth/types';

export type SocketData = {
  user: AuthenticatedUser;
  userName: string;
  workspaceId?: string;
  fileId?: string;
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
};
