import { ForbiddenException, Logger, NotFoundException } from '@nestjs/common';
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

import type {
  CanvasAwarenessRequest,
  CanvasCommitRequest,
  CanvasJoinRequest,
  CanvasLeaveRequest,
  CanvasSessionError,
  FilePresenceEntry,
  FilePresencePayload,
  FilePresenceUpdate,
} from '@mellon/shared';

import { AuthRepository } from '../auth/auth.repository';
import type { AuthenticatedUser, JwtPayload } from '../auth/types';
import { WorkspacesService } from '../workspaces/workspaces.service';
import { CanvasSessionService } from './canvas-session.service';
import { CanvasSessionNotLoadedError } from './canvas-session.store';
import { RealtimeService } from './realtime.service';
import type { PresenceSocketEntry, SocketWithUser } from './types/socket-with-user';

type WorkspaceJoinPayload = { workspaceId: string };

const EVENT_RATE_LIMIT = 40;
const EVENT_RATE_WINDOW_MS = 10_000;
const AWARENESS_RATE_LIMIT = 200;
const AWARENESS_RATE_WINDOW_MS = 10_000;

@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL ?? 'http://localhost:5173',
    credentials: true,
  },
})
export class RealtimeGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(RealtimeGateway.name);

  private readonly presenceByWorkspace = new Map<
    string,
    Map<string, Map<string, PresenceSocketEntry>>
  >();

  private readonly eventRateBySocket = new Map<string, { count: number; windowStart: number }>();

  private readonly awarenessRateBySocket = new Map<
    string,
    { count: number; windowStart: number }
  >();

  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly jwtService: JwtService,
    private readonly authRepository: AuthRepository,
    private readonly workspacesService: WorkspacesService,
    private readonly realtimeService: RealtimeService,
    private readonly canvasSessionService: CanvasSessionService,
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
    const { workspaceId, fileId, canvasFileId } = client.data;
    if (workspaceId && fileId) {
      this.removePresence(client, workspaceId, fileId);
    }
    if (canvasFileId) {
      void this.canvasSessionService.leave(canvasFileId, client.id);
      client.data.canvasFileId = undefined;
      client.data.canvasRole = undefined;
    }
    if (workspaceId) {
      void client.leave(`workspace:${workspaceId}`);
    }
    this.eventRateBySocket.delete(client.id);
    this.awarenessRateBySocket.delete(client.id);
  }

  private enforceRateLimit(client: SocketWithUser): boolean {
    const now = Date.now();
    const entry = this.eventRateBySocket.get(client.id);
    if (!entry || now - entry.windowStart >= EVENT_RATE_WINDOW_MS) {
      this.eventRateBySocket.set(client.id, { count: 1, windowStart: now });
      return true;
    }
    entry.count += 1;
    return entry.count <= EVENT_RATE_LIMIT;
  }

  private enforceAwarenessRateLimit(client: SocketWithUser): boolean {
    const now = Date.now();
    const entry = this.awarenessRateBySocket.get(client.id);
    if (!entry || now - entry.windowStart >= AWARENESS_RATE_WINDOW_MS) {
      this.awarenessRateBySocket.set(client.id, { count: 1, windowStart: now });
      return true;
    }
    entry.count += 1;
    return entry.count <= AWARENESS_RATE_LIMIT;
  }

  private requireEventBudget(client: SocketWithUser, fileId?: string): boolean {
    if (this.enforceRateLimit(client)) return true;
    if (fileId) {
      this.emitCanvasError(client, fileId, 'rate_limited', 'Rate limit exceeded');
      return false;
    }
    throw new WsException('Rate limit exceeded');
  }

  @SubscribeMessage('workspace:join')
  async handleWorkspaceJoin(
    @ConnectedSocket() client: SocketWithUser,
    @MessageBody() body: WorkspaceJoinPayload,
  ): Promise<{ ok: true }> {
    if (!this.requireEventBudget(client)) return { ok: true };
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
    if (!this.requireEventBudget(client)) return;
    const { workspaceId } = body;
    if (client.data.fileId) {
      this.removePresence(client, workspaceId, client.data.fileId);
      client.data.fileId = undefined;
    }
    if (client.data.canvasFileId) {
      await this.leaveCanvas(client, client.data.canvasFileId);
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
    if (!this.requireEventBudget(client)) return;
    const workspaceId = client.data.workspaceId;
    if (!workspaceId) return;

    if (client.data.fileId && client.data.fileId !== body.fileId) {
      this.removePresence(client, workspaceId, client.data.fileId);
    }

    client.data.fileId = body.fileId;
    this.addPresence(client, workspaceId, body.fileId, body.mode);
  }

  @SubscribeMessage('file:leave')
  handleFileLeave(
    @ConnectedSocket() client: SocketWithUser,
    @MessageBody() body: FilePresencePayload,
  ): void {
    if (!this.requireEventBudget(client)) return;
    const workspaceId = client.data.workspaceId;
    if (!workspaceId) return;
    this.removePresence(client, workspaceId, body.fileId);
    if (client.data.fileId === body.fileId) {
      client.data.fileId = undefined;
    }
  }

  @SubscribeMessage('canvas:join')
  async handleCanvasJoin(
    @ConnectedSocket() client: SocketWithUser,
    @MessageBody() body: CanvasJoinRequest,
  ): Promise<void> {
    if (!this.requireEventBudget(client, body.fileId)) return;
    const workspaceId = client.data.workspaceId;
    if (!workspaceId) {
      this.emitCanvasError(
        client,
        body.fileId,
        'not_a_member',
        'Join the workspace before joining a canvas',
      );
      return;
    }
    const membership = await this.workspacesService.findMembership(
      workspaceId,
      client.data.user.userId,
    );
    if (!membership) {
      this.emitCanvasError(
        client,
        body.fileId,
        'not_a_member',
        'You are not a member of this workspace',
      );
      return;
    }
    if (client.data.canvasFileId && client.data.canvasFileId !== body.fileId) {
      await this.leaveCanvas(client, client.data.canvasFileId);
    }
    try {
      const state = await this.canvasSessionService.join(workspaceId, body.fileId, client.id);
      await client.join(`canvas:${body.fileId}`);
      client.data.canvasFileId = body.fileId;
      client.data.canvasRole = membership.role;
      client.emit('canvas:state', state);
    } catch (error) {
      if (error instanceof NotFoundException) {
        this.emitCanvasError(client, body.fileId, 'not_a_canvas', 'Canvas file not found');
        return;
      }
      throw error;
    }
  }

  @SubscribeMessage('canvas:leave')
  async handleCanvasLeave(
    @ConnectedSocket() client: SocketWithUser,
    @MessageBody() body: CanvasLeaveRequest,
  ): Promise<void> {
    if (!this.requireEventBudget(client, body.fileId)) return;
    await this.leaveCanvas(client, body.fileId);
  }

  @SubscribeMessage('canvas:commit')
  async handleCanvasCommit(
    @ConnectedSocket() client: SocketWithUser,
    @MessageBody() body: CanvasCommitRequest,
  ): Promise<void> {
    if (!this.requireEventBudget(client, body.fileId)) return;
    if (!client.data.workspaceId || client.data.canvasFileId !== body.fileId) {
      this.emitCanvasError(
        client,
        body.fileId,
        'no_session',
        'Join the canvas before committing changes',
      );
      return;
    }
    if (!client.data.canvasRole) {
      this.emitCanvasError(
        client,
        body.fileId,
        'not_a_member',
        'You are not a member of this workspace',
      );
      return;
    }
    if (client.data.canvasRole === 'GUEST') {
      this.emitCanvasError(client, body.fileId, 'guest_readonly', 'Guests cannot edit canvases');
      return;
    }
    try {
      const update = await this.canvasSessionService.commit(
        body.fileId,
        body.elements,
        body.files,
        client.data.user.userId,
      );
      this.realtimeService.emitToCanvasRoom(body.fileId, 'canvas:update', update);
    } catch (error) {
      if (error instanceof CanvasSessionNotLoadedError) {
        this.emitCanvasError(client, body.fileId, 'no_session', 'Canvas session is unavailable');
        return;
      }
      this.logger.error(
        `Canvas commit failed for file ${body.fileId}`,
        error instanceof Error ? error.stack : error,
      );
      this.emitCanvasError(client, body.fileId, 'internal', 'Failed to save canvas changes');
    }
  }

  @SubscribeMessage('canvas:awareness')
  handleCanvasAwareness(
    @ConnectedSocket() client: SocketWithUser,
    @MessageBody() body: CanvasAwarenessRequest,
  ): void {
    if (!this.enforceAwarenessRateLimit(client)) {
      this.emitCanvasError(client, body.fileId, 'rate_limited', 'Rate limit exceeded');
      return;
    }
    if (
      !client.data.workspaceId ||
      client.data.canvasFileId !== body.fileId ||
      !client.data.canvasRole
    ) {
      return;
    }
    this.realtimeService.emitToCanvasRoom(
      body.fileId,
      'canvas:awareness',
      {
        fileId: body.fileId,
        userId: client.data.user.userId,
        userName: client.data.userName,
        pointer: body.pointer,
      },
      client.id,
    );
  }

  private async leaveCanvas(client: SocketWithUser, fileId: string): Promise<void> {
    if (client.data.canvasFileId !== fileId) return;
    await client.leave(`canvas:${fileId}`);
    client.data.canvasFileId = undefined;
    client.data.canvasRole = undefined;
    await this.canvasSessionService.leave(fileId, client.id);
  }

  private emitCanvasError(
    client: SocketWithUser,
    fileId: string,
    code: CanvasSessionError['code'],
    message: string,
  ): void {
    client.emit('canvas:error', { fileId, code, message } satisfies CanvasSessionError);
  }

  private addPresence(
    client: SocketWithUser,
    workspaceId: string,
    fileId: string,
    mode?: FilePresencePayload['mode'],
  ): void {
    const workspaceMap =
      this.presenceByWorkspace.get(workspaceId) ??
      new Map<string, Map<string, PresenceSocketEntry>>();
    const fileMap = workspaceMap.get(fileId) ?? new Map<string, PresenceSocketEntry>();
    fileMap.set(client.id, {
      socketId: client.id,
      userId: client.data.user.userId,
      userName: client.data.userName,
      mode,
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
      const existing = byUser.get(entry.userId);
      if (!existing) {
        byUser.set(entry.userId, {
          userId: entry.userId,
          userName: entry.userName,
          mode: entry.mode,
        });
      } else if (entry.mode === 'editing') {
        existing.mode = 'editing';
      }
    }
    return [...byUser.values()];
  }
}
