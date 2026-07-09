import { Injectable } from '@nestjs/common';
import type { Server } from 'socket.io';

import type { FilePresenceUpdate, UserEvent, WorkspaceEvent } from '@mellon/shared';

@Injectable()
export class RealtimeService {
  private server: Server | null = null;

  setServer(server: Server): void {
    this.server = server;
  }

  emitToWorkspace(
    workspaceId: string,
    event: WorkspaceEvent,
    excludeSocketIds?: string | string[],
  ): void {
    if (!this.server) return;
    const room = `workspace:${workspaceId}`;
    const excluded = excludeSocketIds
      ? Array.isArray(excludeSocketIds)
        ? excludeSocketIds
        : [excludeSocketIds]
      : [];
    if (excluded.length > 0) {
      let emitter = this.server.to(room);
      for (const socketId of excluded) {
        emitter = emitter.except(socketId);
      }
      emitter.emit('workspace:event', event);
      return;
    }
    this.server.to(room).emit('workspace:event', event);
  }

  emitToCanvasRoom(
    fileId: string,
    eventName: string,
    payload: unknown,
    excludeSocketId?: string,
  ): void {
    if (!this.server) return;
    const emitter = this.server.to(`canvas:${fileId}`);
    if (excludeSocketId) {
      emitter.except(excludeSocketId).emit(eventName, payload);
      return;
    }
    emitter.emit(eventName, payload);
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
