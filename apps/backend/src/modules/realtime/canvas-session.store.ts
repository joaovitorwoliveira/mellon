import {
  mergeCanvasElements,
  type CanvasElementLike,
  type CanvasFileRef,
  type JsonValue,
} from '@mellon/shared';

export type CanvasSession = {
  fileId: string;
  elements: CanvasElementLike[];
  files: Record<string, CanvasFileRef>;
  contentVersion: number;
  appState?: JsonValue;
  workspaceId: string;
  dirty: boolean;
  revision: number;
  firstDirtyAt?: number;
  lastActorUserId?: string;
  flushTimer?: ReturnType<typeof setTimeout>;
  participantSocketIds: Set<string>;
};

export type CreateCanvasSession = Omit<
  CanvasSession,
  'dirty' | 'revision' | 'firstDirtyAt' | 'flushTimer' | 'participantSocketIds' | 'fileId'
> & { fileId?: string };

export type CanvasSessionStore = {
  get(fileId: string): CanvasSession | undefined;
  ensureLoaded(fileId: string, load: () => Promise<CreateCanvasSession>): Promise<CanvasSession>;
  applyCommit(
    fileId: string,
    elements: CanvasElementLike[],
    files?: Record<string, CanvasFileRef>,
    actorUserId?: string,
  ): CanvasSession;
  addParticipant(fileId: string, socketId: string): boolean;
  removeParticipant(fileId: string, socketId: string): number;
  getParticipantSocketIds(fileId: string): string[];
  markFlushed(fileId: string, revision: number, contentVersion: number): void;
  dispose(fileId: string): void;
  listDirtySessions(): CanvasSession[];
};

export class CanvasSessionNotLoadedError extends Error {
  constructor(fileId: string) {
    super(`Canvas session ${fileId} is not loaded`);
    this.name = 'CanvasSessionNotLoadedError';
  }
}

export class InMemoryCanvasSessionStore implements CanvasSessionStore {
  private readonly sessions = new Map<string, CanvasSession>();

  private readonly loading = new Map<string, Promise<CanvasSession>>();

  get(fileId: string): CanvasSession | undefined {
    return this.sessions.get(fileId);
  }

  async ensureLoaded(
    fileId: string,
    load: () => Promise<CreateCanvasSession>,
  ): Promise<CanvasSession> {
    const existing = this.sessions.get(fileId);
    if (existing) return existing;

    const inFlight = this.loading.get(fileId);
    if (inFlight) return inFlight;

    const loading = load()
      .then((session) => {
        const created: CanvasSession = {
          ...session,
          fileId,
          dirty: false,
          revision: 0,
          participantSocketIds: new Set(),
        };
        this.sessions.set(fileId, created);
        return created;
      })
      .finally(() => {
        this.loading.delete(fileId);
      });
    this.loading.set(fileId, loading);
    return loading;
  }

  applyCommit(
    fileId: string,
    elements: CanvasElementLike[],
    files?: Record<string, CanvasFileRef>,
    actorUserId?: string,
  ): CanvasSession {
    const session = this.requireSession(fileId);
    session.elements = mergeCanvasElements(session.elements, elements);
    session.files = { ...session.files, ...files };
    if (!session.dirty) session.firstDirtyAt = Date.now();
    session.dirty = true;
    session.revision += 1;
    session.lastActorUserId = actorUserId;
    return session;
  }

  addParticipant(fileId: string, socketId: string): boolean {
    const session = this.sessions.get(fileId);
    if (!session) return false;
    session.participantSocketIds.add(socketId);
    return true;
  }

  removeParticipant(fileId: string, socketId: string): number {
    const session = this.sessions.get(fileId);
    if (!session) return 0;
    session.participantSocketIds.delete(socketId);
    return session.participantSocketIds.size;
  }

  getParticipantSocketIds(fileId: string): string[] {
    return [...(this.sessions.get(fileId)?.participantSocketIds ?? [])];
  }

  markFlushed(fileId: string, revision: number, contentVersion: number): void {
    const session = this.sessions.get(fileId);
    if (!session) return;
    session.contentVersion = contentVersion;
    if (session.revision === revision) {
      session.dirty = false;
      session.firstDirtyAt = undefined;
    }
  }

  dispose(fileId: string): void {
    const session = this.sessions.get(fileId);
    if (!session) return;
    if (session.flushTimer) clearTimeout(session.flushTimer);
    this.sessions.delete(fileId);
  }

  listDirtySessions(): CanvasSession[] {
    return [...this.sessions.values()].filter((session) => session.dirty);
  }

  private requireSession(fileId: string): CanvasSession {
    const session = this.sessions.get(fileId);
    if (!session) throw new CanvasSessionNotLoadedError(fileId);
    return session;
  }
}
