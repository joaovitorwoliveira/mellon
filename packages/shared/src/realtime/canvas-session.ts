import type { Id } from '../common/types.js';
import type { CanvasFileRef, CanvasFileRefWithUrl } from '../files/types.js';
import type { CanvasElementLike } from './canvas-element.js';

export type CanvasSessionScene = {
  elements: CanvasElementLike[];
  files: Record<string, CanvasFileRef>;
};

export type CanvasJoinRequest = {
  fileId: Id;
};

export type CanvasLeaveRequest = {
  fileId: Id;
};

export type CanvasCommitRequest = {
  fileId: Id;
  elements: CanvasElementLike[];
  files?: Record<string, CanvasFileRef>;
};

export type CanvasStatePayload = {
  fileId: Id;
  elements: CanvasElementLike[];
  files: Record<string, CanvasFileRefWithUrl | CanvasFileRef>;
  contentVersion: number;
};

export type CanvasUpdatePayload = {
  fileId: Id;
  elements: CanvasElementLike[];
  files: Record<string, CanvasFileRefWithUrl | CanvasFileRef>;
  actorUserId: Id;
};

export type CanvasAwarenessPointer = {
  x: number;
  y: number;
};

export type CanvasAwarenessRequest = {
  fileId: Id;
  pointer: CanvasAwarenessPointer | null;
};

export type CanvasAwarenessPayload = {
  fileId: Id;
  userId: Id;
  userName: string;
  pointer: CanvasAwarenessPointer | null;
};

export type CanvasSessionErrorCode =
  'not_a_canvas' | 'not_a_member' | 'guest_readonly' | 'no_session' | 'rate_limited' | 'internal';

export type CanvasSessionError = {
  fileId?: Id;
  code: CanvasSessionErrorCode;
  message: string;
};

export type FilePresenceMode = 'viewing' | 'editing';

export type FilePresenceEntry = {
  userId: Id;
  userName: string;
  mode?: FilePresenceMode;
};

export type FilePresenceUpdate = {
  workspaceId: Id;
  fileId: Id;
  viewers: FilePresenceEntry[];
};

export type FilePresencePayload = {
  fileId: Id;
  mode?: FilePresenceMode;
};
