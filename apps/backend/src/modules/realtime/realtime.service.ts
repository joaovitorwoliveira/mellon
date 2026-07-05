import { Injectable } from '@nestjs/common';
import type { Server } from 'socket.io';

import type { FilePresenceUpdate, UserEvent, WorkspaceEvent } from '@mellon/shared';

@Injectable()
export class RealtimeService {
  private server: Server | null = null;

  setServer(server: Server): void {
    this.server = server;
  }

  emitToWorkspace(workspaceId: string, event: WorkspaceEvent, excludeSocketId?: string): void {
    if (!this.server) return;
    const room = `workspace:${workspaceId}`;
    if (excludeSocketId) {
      this.server.to(room).except(excludeSocketId).emit('workspace:event', event);
      return;
    }
    this.server.to(room).emit('workspace:event', event);
  }

  emitToUser(userId: string, event: UserEvent): void {
    if (!this.server) return;
    this.server.to(`user:${userId}`).emit('user:event', event);
  }

  emitPresence(update: FilePresenceUpdate, excludeSocketId?: string): void {
    if (!this.server) return;
    const room = `workspace:${update.workspaceId}`;
    if (excludeSocketId) {
      this.server.to(room).except(excludeSocketId).emit('presence:update', update);
      return;
    }
    this.server.to(room).emit('presence:update', update);
  }
}
