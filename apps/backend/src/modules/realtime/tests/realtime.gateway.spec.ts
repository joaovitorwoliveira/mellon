import { ForbiddenException, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { WsException } from '@nestjs/websockets';
import type { Server } from 'socket.io';

import type { AuthRepository } from '../../auth/auth.repository';
import type { WorkspacesService } from '../../workspaces/workspaces.service';
import type { CanvasSessionService } from '../canvas-session.service';
import { CanvasSessionNotLoadedError } from '../canvas-session.store';
import { RealtimeGateway } from '../realtime.gateway';
import { RealtimeService } from '../realtime.service';
import type { SocketWithUser } from '../types/socket-with-user';

type SocketMocks = {
  join: jest.Mock;
  leave: jest.Mock;
  disconnect: jest.Mock;
  emit: jest.Mock;
};

function makeSocket(overrides: Partial<SocketWithUser> = {}): {
  client: SocketWithUser;
  mocks: SocketMocks;
} {
  const mocks: SocketMocks = {
    join: jest.fn(),
    leave: jest.fn(),
    disconnect: jest.fn(),
    emit: jest.fn(),
  };
  const client = {
    id: 'socket-1',
    handshake: { auth: { token: 'valid-token' } },
    data: {
      user: { userId: 'user-1', email: 'a@b.com' },
      userName: 'Alice',
    },
    ...mocks,
    ...overrides,
  } as unknown as SocketWithUser;
  return { client, mocks };
}

describe('RealtimeGateway', () => {
  const jwtService = {
    verify: jest.fn().mockReturnValue({ sub: 'user-1', email: 'a@b.com' }),
  } as unknown as JwtService;

  const authRepository = {
    findById: jest.fn().mockResolvedValue({
      id: 'user-1',
      email: 'a@b.com',
      name: 'Alice',
    }),
  } as unknown as AuthRepository;

  const workspacesService = {
    findMembership: jest.fn(),
  } as unknown as WorkspacesService;

  const realtimeService = new RealtimeService();
  const canvasSessionService = {
    join: jest.fn(),
    leave: jest.fn(),
    commit: jest.fn(),
    getParticipantSocketIds: jest.fn(),
  } as unknown as CanvasSessionService;

  function makeGateway() {
    const gateway = new RealtimeGateway(
      jwtService,
      authRepository,
      workspacesService,
      realtimeService,
      canvasSessionService,
    );
    gateway.server = { to: jest.fn() } as unknown as Server;
    return gateway;
  }

  it('disconnects clients without a token', async () => {
    const gateway = makeGateway();
    const { client, mocks } = makeSocket({
      handshake: { auth: {} },
    } as Partial<SocketWithUser>);

    await gateway.handleConnection(client);
    expect(mocks.disconnect).toHaveBeenCalled();
  });

  it('emits connection:ready after a valid handshake', async () => {
    const gateway = makeGateway();
    const { client, mocks } = makeSocket();

    await gateway.handleConnection(client);
    expect(mocks.emit).toHaveBeenCalledWith('connection:ready');
  });

  it('rejects workspace join when the user is not a member', async () => {
    const gateway = makeGateway();
    const { client } = makeSocket();
    (workspacesService.findMembership as jest.Mock).mockResolvedValue(null);

    await expect(
      gateway.handleWorkspaceJoin(client, { workspaceId: 'workspace-1' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('joins the workspace room when membership exists', async () => {
    const gateway = makeGateway();
    const { client, mocks } = makeSocket();
    (workspacesService.findMembership as jest.Mock).mockResolvedValue({
      id: 'member-1',
    });

    await gateway.handleWorkspaceJoin(client, { workspaceId: 'workspace-1' });

    expect(mocks.join).toHaveBeenCalledWith('workspace:workspace-1');
    expect(client.data.workspaceId).toBe('workspace-1');
  });

  it('throws once a socket floods events past the rate limit', () => {
    const gateway = makeGateway();
    const { client } = makeSocket();
    client.data.workspaceId = 'workspace-1';

    const EVENT_RATE_LIMIT = 40;
    for (let i = 0; i < EVENT_RATE_LIMIT; i += 1) {
      gateway.handleFileEnter(client, { fileId: 'file-1' });
    }

    expect(() => gateway.handleFileEnter(client, { fileId: 'file-1' })).toThrow(WsException);
  });

  it('denies canvas commits from guests', async () => {
    const gateway = makeGateway();
    const { client, mocks } = makeSocket();
    client.data.workspaceId = 'workspace-1';
    client.data.canvasFileId = 'file-1';
    client.data.canvasRole = 'GUEST';

    await gateway.handleCanvasCommit(client, {
      fileId: 'file-1',
      elements: [],
    });

    expect(mocks.emit).toHaveBeenCalledWith(
      'canvas:error',
      expect.objectContaining({ code: 'guest_readonly' }),
    );
    expect(canvasSessionService.commit).not.toHaveBeenCalled();
  });

  it('emits no_session when a commit targets an unloaded canvas session', async () => {
    const gateway = makeGateway();
    const { client, mocks } = makeSocket();
    client.data.workspaceId = 'workspace-1';
    client.data.canvasFileId = 'file-1';
    client.data.canvasRole = 'MEMBER';
    (canvasSessionService.commit as jest.Mock).mockRejectedValue(
      new CanvasSessionNotLoadedError('file-1'),
    );

    await gateway.handleCanvasCommit(client, { fileId: 'file-1', elements: [] });

    expect(mocks.emit).toHaveBeenCalledWith(
      'canvas:error',
      expect.objectContaining({ code: 'no_session' }),
    );
  });

  it('logs the real error and emits internal for unexpected commit failures', async () => {
    const gateway = makeGateway();
    const { client, mocks } = makeSocket();
    client.data.workspaceId = 'workspace-1';
    client.data.canvasFileId = 'file-1';
    client.data.canvasRole = 'MEMBER';
    const commitError = new Error('S3 presign failed');
    (canvasSessionService.commit as jest.Mock).mockRejectedValue(commitError);
    const loggerErrorSpy = jest
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);

    await gateway.handleCanvasCommit(client, { fileId: 'file-1', elements: [] });

    expect(mocks.emit).toHaveBeenCalledWith(
      'canvas:error',
      expect.objectContaining({ code: 'internal' }),
    );
    expect(loggerErrorSpy).toHaveBeenCalledWith(
      expect.stringContaining('file-1'),
      commitError.stack,
    );
    loggerErrorSpy.mockRestore();
  });

  it('sends the current session state when joining a canvas', async () => {
    const gateway = makeGateway();
    const { client, mocks } = makeSocket();
    client.data.workspaceId = 'workspace-1';
    (workspacesService.findMembership as jest.Mock).mockResolvedValue({ role: 'MEMBER' });
    (canvasSessionService.join as jest.Mock).mockResolvedValue({
      fileId: 'file-1',
      elements: [],
      files: {},
      contentVersion: 3,
    });

    await gateway.handleCanvasJoin(client, { fileId: 'file-1' });

    expect(mocks.join).toHaveBeenCalledWith('canvas:file-1');
    expect(client.data.canvasRole).toBe('MEMBER');
    expect(mocks.emit).toHaveBeenCalledWith(
      'canvas:state',
      expect.objectContaining({ contentVersion: 3 }),
    );
  });
});
