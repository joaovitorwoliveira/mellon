import { ForbiddenException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
} from '@nestjs/websockets';
import type { Server } from 'socket.io';

import type { FilePresenceEntry, FilePresenceUpdate } from '@mellon/shared';

import { AuthRepository } from '../auth/auth.repository';
import type { AuthenticatedUser, JwtPayload } from '../auth/types';
import { WorkspacesService } from '../workspaces/workspaces.service';
import { RealtimeService } from './realtime.service';
import type { PresenceSocketEntry, SocketWithUser } from './types/socket-with-user';

type FilePresencePayload = { fileId: string };
type WorkspaceJoinPayload = { workspaceId: string };

const EVENT_RATE_LIMIT = 40;
const EVENT_RATE_WINDOW_MS = 10_000;

@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL ?? 'http://localhost:5173',
    credentials: true,
  },
})
export class RealtimeGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  private readonly presenceByWorkspace = new Map<
    string,
    Map<string, Map<string, PresenceSocketEntry>>
  >();

  private readonly eventRateBySocket = new Map<string, { count: number; windowStart: number }>();

  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly jwtService: JwtService,
    private readonly authRepository: AuthRepository,
    private readonly workspacesService: WorkspacesService,
    private readonly realtimeService: RealtimeService,
  ) {}

  afterInit(server: Server): void {
    this.realtimeService.setServer(server);
  }

  async handleConnection(client: SocketWithUser): Promise<void> {
    const token = client.handshake.auth?.token as string | undefined;
    if (!token) {
      client.disconnect();
      return;
    }

    try {
      const payload = this.jwtService.verify<JwtPayload>(token);
      const user: AuthenticatedUser = {
        userId: payload.sub,
        email: payload.email,
      };
      const row = await this.authRepository.findById(user.userId);
      if (!row) {
        client.disconnect();
        return;
      }
      client.data.user = user;
      client.data.userName = row.name ?? row.email;
      await client.join(`user:${user.userId}`);
      client.emit('connection:ready');
    } catch {
      client.disconnect();
    }
  }

  handleDisconnect(client: SocketWithUser): void {
    const { workspaceId, fileId } = client.data;
    if (workspaceId && fileId) {
      this.removePresence(client, workspaceId, fileId);
    }
    if (workspaceId) {
      void client.leave(`workspace:${workspaceId}`);
    }
    this.eventRateBySocket.delete(client.id);
  }

  private enforceRateLimit(client: SocketWithUser): void {
    const now = Date.now();
    const entry = this.eventRateBySocket.get(client.id);
    if (!entry || now - entry.windowStart >= EVENT_RATE_WINDOW_MS) {
      this.eventRateBySocket.set(client.id, { count: 1, windowStart: now });
      return;
    }
    entry.count += 1;
    if (entry.count > EVENT_RATE_LIMIT) {
      throw new WsException('Rate limit exceeded');
    }
  }

  @SubscribeMessage('workspace:join')
  async handleWorkspaceJoin(
    @ConnectedSocket() client: SocketWithUser,
    @MessageBody() body: WorkspaceJoinPayload,
  ): Promise<{ ok: true }> {
    this.enforceRateLimit(client);
    const { workspaceId } = body;
    const membership = await this.workspacesService.findMembership(
      workspaceId,
      client.data.user.userId,
    );
    if (!membership) {
      throw new ForbiddenException('You are not a member of this workspace');
    }

    if (client.data.workspaceId && client.data.workspaceId !== workspaceId) {
      await client.leave(`workspace:${client.data.workspaceId}`);
    }

    await client.join(`workspace:${workspaceId}`);
    client.data.workspaceId = workspaceId;
    return { ok: true };
  }

  @SubscribeMessage('workspace:leave')
  async handleWorkspaceLeave(
    @ConnectedSocket() client: SocketWithUser,
    @MessageBody() body: WorkspaceJoinPayload,
  ): Promise<void> {
    this.enforceRateLimit(client);
    const { workspaceId } = body;
    if (client.data.fileId) {
      this.removePresence(client, workspaceId, client.data.fileId);
      client.data.fileId = undefined;
    }
    await client.leave(`workspace:${workspaceId}`);
    if (client.data.workspaceId === workspaceId) {
      client.data.workspaceId = undefined;
    }
  }

  @SubscribeMessage('file:enter')
  handleFileEnter(
    @ConnectedSocket() client: SocketWithUser,
    @MessageBody() body: FilePresencePayload,
  ): void {
    this.enforceRateLimit(client);
    const workspaceId = client.data.workspaceId;
    if (!workspaceId) return;

    if (client.data.fileId && client.data.fileId !== body.fileId) {
      this.removePresence(client, workspaceId, client.data.fileId);
    }

    client.data.fileId = body.fileId;
    this.addPresence(client, workspaceId, body.fileId);
  }

  @SubscribeMessage('file:leave')
  handleFileLeave(
    @ConnectedSocket() client: SocketWithUser,
    @MessageBody() body: FilePresencePayload,
  ): void {
    this.enforceRateLimit(client);
    const workspaceId = client.data.workspaceId;
    if (!workspaceId) return;
    this.removePresence(client, workspaceId, body.fileId);
    if (client.data.fileId === body.fileId) {
      client.data.fileId = undefined;
    }
  }

  private addPresence(client: SocketWithUser, workspaceId: string, fileId: string): void {
    const workspaceMap =
      this.presenceByWorkspace.get(workspaceId) ??
      new Map<string, Map<string, PresenceSocketEntry>>();
    const fileMap = workspaceMap.get(fileId) ?? new Map<string, PresenceSocketEntry>();
    fileMap.set(client.id, {
      socketId: client.id,
      userId: client.data.user.userId,
      userName: client.data.userName,
    });
    workspaceMap.set(fileId, fileMap);
    this.presenceByWorkspace.set(workspaceId, workspaceMap);
    this.broadcastPresence(workspaceId, fileId);
  }

  private removePresence(client: SocketWithUser, workspaceId: string, fileId: string): void {
    const workspaceMap = this.presenceByWorkspace.get(workspaceId);
    if (!workspaceMap) return;
    const fileMap = workspaceMap.get(fileId);
    if (!fileMap) return;
    fileMap.delete(client.id);
    if (fileMap.size === 0) {
      workspaceMap.delete(fileId);
    }
    if (workspaceMap.size === 0) {
      this.presenceByWorkspace.delete(workspaceId);
    }
    this.broadcastPresence(workspaceId, fileId);
  }

  private broadcastPresence(workspaceId: string, fileId: string): void {
    const viewers = this.collectViewers(workspaceId, fileId);
    const update: FilePresenceUpdate = { workspaceId, fileId, viewers };
    this.realtimeService.emitPresence(update);
  }

  private collectViewers(workspaceId: string, fileId: string): FilePresenceEntry[] {
    const workspaceMap = this.presenceByWorkspace.get(workspaceId);
    const fileMap = workspaceMap?.get(fileId);
    if (!fileMap) return [];

    const byUser = new Map<string, FilePresenceEntry>();
    for (const entry of fileMap.values()) {
      if (!byUser.has(entry.userId)) {
        byUser.set(entry.userId, {
          userId: entry.userId,
          userName: entry.userName,
        });
      }
    }
    return [...byUser.values()];
  }
}
