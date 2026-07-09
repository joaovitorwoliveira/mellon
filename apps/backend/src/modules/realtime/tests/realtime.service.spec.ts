import type { Server } from 'socket.io';

import type { WorkspaceEvent } from '@mellon/shared';

import { RealtimeService } from '../realtime.service';

describe('RealtimeService', () => {
  it('emits workspace events to the workspace room', () => {
    const emit = jest.fn();
    const except = jest.fn().mockReturnValue({ emit });
    const to = jest.fn().mockReturnValue({ except, emit });
    const server = { to } as unknown as Server;

    const service = new RealtimeService();
    service.setServer(server);

    const event: WorkspaceEvent = {
      type: 'file.created',
      workspaceId: 'workspace-1',
      fileId: 'file-1',
      actorUserId: 'user-1',
    };

    service.emitToWorkspace('workspace-1', event, 'socket-1');

    expect(to).toHaveBeenCalledWith('workspace:workspace-1');
    expect(except).toHaveBeenCalledWith('socket-1');
    expect(emit).toHaveBeenCalledWith('workspace:event', event);
  });

  it('excludes every requested socket from workspace events', () => {
    const emit = jest.fn();
    const emitter = { except: jest.fn(), emit };
    emitter.except.mockReturnValue(emitter);
    const to = jest.fn().mockReturnValue(emitter);
    const server = { to } as unknown as Server;
    const service = new RealtimeService();
    service.setServer(server);
    const event: WorkspaceEvent = {
      type: 'file.deleted',
      workspaceId: 'workspace-1',
      fileId: 'file-1',
      actorUserId: 'user-1',
    };

    service.emitToWorkspace('workspace-1', event, ['socket-1', 'socket-2']);

    expect(emitter.except).toHaveBeenNthCalledWith(1, 'socket-1');
    expect(emitter.except).toHaveBeenNthCalledWith(2, 'socket-2');
    expect(emit).toHaveBeenCalledWith('workspace:event', event);
  });
});
