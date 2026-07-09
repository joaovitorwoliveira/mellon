import type {
  CanvasAwarenessPayload,
  CanvasAwarenessRequest,
  CanvasCommitRequest,
  CanvasJoinRequest,
  CanvasLeaveRequest,
  CanvasStatePayload,
  CanvasUpdatePayload,
  FilePresenceMode,
} from '@mellon/shared';

import { getRealtimeSocket } from './realtime-client';

export function joinCanvasSession(fileId: string): void {
  const payload: CanvasJoinRequest = { fileId };
  getRealtimeSocket()?.emit('canvas:join', payload);
}

export function leaveCanvasSession(fileId: string): void {
  const payload: CanvasLeaveRequest = { fileId };
  getRealtimeSocket()?.emit('canvas:leave', payload);
}

export function commitCanvasSession(payload: CanvasCommitRequest): void {
  getRealtimeSocket()?.emit('canvas:commit', payload);
}

export function emitCanvasAwareness(payload: CanvasAwarenessRequest): void {
  getRealtimeSocket()?.emit('canvas:awareness', payload);
}

export function enterFilePresence(fileId: string, mode?: FilePresenceMode): void {
  getRealtimeSocket()?.emit('file:enter', { fileId, mode });
}

export type {
  CanvasStatePayload,
  CanvasUpdatePayload,
  CanvasAwarenessPayload,
};
