import type { Id, JsonValue } from '../common/types.js';

export type WorkspaceEvent =
  | {
      type: 'file.content.updated';
      workspaceId: Id;
      fileId: Id;
      content: JsonValue;
      updatedAt: string;
      contentVersion: number;
      actorUserId: Id;
    }
  | {
      type: 'file.created' | 'file.deleted' | 'file.moved' | 'file.renamed';
      workspaceId: Id;
      fileId: Id;
      actorUserId: Id;
    }
  | {
      type: 'folder.created' | 'folder.deleted' | 'folder.moved' | 'folder.renamed';
      workspaceId: Id;
      folderId: Id;
      actorUserId: Id;
    }
  | {
      type: 'sync.fileState.changed';
      workspaceId: Id;
      actorUserId: Id;
    };

export type UserEvent = {
  type: 'invitation.created' | 'invitation.revoked';
  workspaceName: string;
};

export type {
  CanvasSessionScene,
  CanvasJoinRequest,
  CanvasLeaveRequest,
  CanvasCommitRequest,
  CanvasStatePayload,
  CanvasUpdatePayload,
  CanvasAwarenessPointer,
  CanvasAwarenessRequest,
  CanvasAwarenessPayload,
  CanvasSessionErrorCode,
  CanvasSessionError,
  FilePresenceMode,
  FilePresenceEntry,
  FilePresenceUpdate,
  FilePresencePayload,
} from './canvas-session.js';

export type { CanvasElementLike } from './canvas-element.js';

export {
  isCanvasElementLike,
  shouldPreferLocalElement,
  orderCanvasElementsByIndex,
  mergeCanvasElements,
  pruneDeletedCanvasElements,
} from './canvas-element.js';
