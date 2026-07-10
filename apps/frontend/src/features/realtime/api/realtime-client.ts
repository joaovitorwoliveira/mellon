import { io, type Socket } from 'socket.io-client';

import { setSocketIdProvider } from '@/common/api/client';

const DEFAULT_API_URL = 'http://localhost:3000';

function resolveRealtimeUrl(): string {
  const apiUrl = import.meta.env.VITE_API_URL ?? DEFAULT_API_URL;
  if (apiUrl.startsWith('/')) {
    return window.location.origin;
  }
  return apiUrl;
}

let socket: Socket | null = null;
let pendingWorkspaceId: string | null = null;
let pendingFileId: string | null = null;
let pendingFileMode: 'viewing' | 'editing' | undefined;
let workspaceJoined = false;
let connectionEpoch = 0;

const connectionListeners = new Set<() => void>();

function notifyConnectionChange(): void {
  connectionEpoch += 1;
  connectionListeners.forEach((listener) => listener());
}

function subscribeConnection(listener: () => void): () => void {
  connectionListeners.add(listener);
  return () => connectionListeners.delete(listener);
}

function getConnectionEpoch(): number {
  return connectionEpoch;
}

export function subscribeRealtimeConnection(listener: () => void): () => void {
  return subscribeConnection(listener);
}

export function getRealtimeConnectionEpoch(): number {
  return getConnectionEpoch();
}

export function isSocketConnected(): boolean {
  return Boolean(socket?.connected);
}

export function isRealtimeReady(): boolean {
  return Boolean(socket?.connected && workspaceJoined);
}

function emitFileEnter(fileId: string, mode?: 'viewing' | 'editing'): void {
  socket?.emit('file:enter', { fileId, ...(mode ? { mode } : {}) });
}

function flushWorkspaceJoin(): void {
  if (!socket?.connected || !pendingWorkspaceId) return;

  const workspaceId = pendingWorkspaceId;
  socket.emit('workspace:join', { workspaceId }, (ack: { ok?: boolean } | undefined) => {
    if (!ack?.ok) return;
    workspaceJoined = true;
    notifyConnectionChange();
    if (pendingFileId) {
      emitFileEnter(pendingFileId, pendingFileMode);
    }
  });
}

function bindSocket(sock: Socket): void {
  sock.on('connection:ready', () => {
    flushWorkspaceJoin();
  });

  sock.on('disconnect', () => {
    workspaceJoined = false;
    notifyConnectionChange();
  });

  sock.on('connect', () => {
    workspaceJoined = false;
    notifyConnectionChange();
  });
}

export function getRealtimeSocket(): Socket | null {
  return socket;
}

export function getSocketId(): string | undefined {
  return socket?.connected ? socket.id : undefined;
}

setSocketIdProvider(getSocketId);

export function connectRealtime(token: string): Socket {
  if (socket?.connected) return socket;
  if (socket) {
    socket.auth = { token };
    socket.connect();
    return socket;
  }

  socket = io(resolveRealtimeUrl(), {
    auth: { token },
    autoConnect: true,
    transports: ['websocket', 'polling'],
  });

  bindSocket(socket);
  return socket;
}

export function disconnectRealtime(): void {
  if (!socket) return;
  socket.disconnect();
  socket = null;
  pendingWorkspaceId = null;
  pendingFileId = null;
  pendingFileMode = undefined;
  workspaceJoined = false;
  notifyConnectionChange();
}

export function joinWorkspace(workspaceId: string): void {
  pendingWorkspaceId = workspaceId;
  workspaceJoined = false;
  notifyConnectionChange();
  flushWorkspaceJoin();
}

export function leaveWorkspace(workspaceId: string): void {
  if (pendingWorkspaceId === workspaceId) {
    pendingWorkspaceId = null;
  }
  workspaceJoined = false;
  notifyConnectionChange();
  socket?.emit('workspace:leave', { workspaceId });
}

export function enterFile(fileId: string, mode?: 'viewing' | 'editing'): void {
  pendingFileId = fileId;
  pendingFileMode = mode;
  if (workspaceJoined) {
    emitFileEnter(fileId, mode);
  }
}

export function leaveFile(fileId: string): void {
  if (pendingFileId === fileId) {
    pendingFileId = null;
    pendingFileMode = undefined;
  }
  socket?.emit('file:leave', { fileId });
}
