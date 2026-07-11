import {
  forwardRef,
  Inject,
  Injectable,
  NotFoundException,
  type OnModuleDestroy,
} from '@nestjs/common';

import {
  isCanvasElementLike,
  pruneDeletedCanvasElements,
  type CanvasElementLike,
  type CanvasFileRef,
  type CanvasFileRefWithUrl,
  type CanvasStatePayload,
  type CanvasUpdatePayload,
  type JsonValue,
} from '@mellon/shared';

import { FilesService } from '../files/files.service';
import {
  InMemoryCanvasSessionStore,
  type CanvasSession,
  type CanvasSessionStore,
} from './canvas-session.store';

const FLUSH_DEBOUNCE_MS = 3_000;
const FLUSH_MAX_MS = 5_000;

@Injectable()
export class CanvasSessionService implements OnModuleDestroy {
  private readonly store: CanvasSessionStore = new InMemoryCanvasSessionStore();

  constructor(
    @Inject(forwardRef(() => FilesService))
    private readonly filesService: FilesService,
  ) {}

  async onModuleDestroy(): Promise<void> {
    await Promise.all(this.store.listDirtySessions().map((session) => this.flush(session.fileId)));
  }

  async join(workspaceId: string, fileId: string, socketId: string): Promise<CanvasStatePayload> {
    const session = await this.loadSession(workspaceId, fileId);
    if (!this.store.addParticipant(fileId, socketId)) {
      const reloaded = await this.loadSession(workspaceId, fileId);
      if (!this.store.addParticipant(fileId, socketId)) {
        throw new NotFoundException('Canvas file not found');
      }
      return this.toStatePayload(fileId, reloaded);
    }
    return this.toStatePayload(fileId, session);
  }

  async commit(
    fileId: string,
    elements: unknown,
    files: unknown,
    actorUserId: string,
  ): Promise<CanvasUpdatePayload> {
    const safeElements = sanitizeCommitElements(elements);
    const safeFiles = sanitizeCanvasFiles(files);
    const session = this.store.applyCommit(fileId, safeElements, safeFiles, actorUserId);
    this.scheduleFlush(fileId);
    return {
      fileId,
      elements: session.elements,
      files: await this.hydrateFiles(session.files),
      actorUserId,
    };
  }

  async leave(fileId: string, socketId: string): Promise<void> {
    const participantCount = this.store.removeParticipant(fileId, socketId);
    if (participantCount > 0) return;
    await this.flush(fileId, [socketId]);
    if (this.store.getParticipantSocketIds(fileId).length === 0) {
      this.store.dispose(fileId);
    }
  }

  getParticipantSocketIds(fileId: string): string[] {
    return this.store.getParticipantSocketIds(fileId);
  }

  async flush(fileId: string, extraExcludeSocketIds: string[] = []): Promise<void> {
    const session = this.store.get(fileId);
    if (!session?.dirty) return;
    if (session.flushTimer) {
      clearTimeout(session.flushTimer);
      session.flushTimer = undefined;
    }

    const revision = session.revision;
    const content = this.toPersistedContent(session);
    const actorUserId = session.lastActorUserId;
    if (!actorUserId) return;
    const excludeSocketIds = [
      ...new Set([...this.store.getParticipantSocketIds(fileId), ...extraExcludeSocketIds]),
    ];
    const file = await this.filesService.flushCanvasContent(
      session.workspaceId,
      fileId,
      content,
      actorUserId,
      excludeSocketIds,
    );
    this.store.markFlushed(fileId, revision, file.contentVersion);
    if (this.store.get(fileId)?.dirty) this.scheduleFlush(fileId);
  }

  private async loadSession(workspaceId: string, fileId: string): Promise<CanvasSession> {
    const existing = this.store.get(fileId);
    if (existing && existing.workspaceId !== workspaceId) {
      throw new NotFoundException('Canvas file not found');
    }

    return this.store.ensureLoaded(fileId, async () => {
      const file = await this.filesService.getFile(workspaceId, fileId);
      if (file.type !== 'CANVAS') throw new NotFoundException('Canvas file not found');
      const content = parseCanvasContent(file.content);
      return {
        workspaceId,
        elements: content.elements,
        files: content.files,
        appState: content.appState,
        contentVersion: file.contentVersion,
      };
    });
  }

  private scheduleFlush(fileId: string): void {
    const session = this.store.get(fileId);
    if (!session) return;
    if (session.flushTimer) clearTimeout(session.flushTimer);
    const firstDirtyAt = session.firstDirtyAt ?? Date.now();
    session.firstDirtyAt = firstDirtyAt;
    const elapsed = Date.now() - firstDirtyAt;
    const delay = Math.min(FLUSH_DEBOUNCE_MS, Math.max(0, FLUSH_MAX_MS - elapsed));
    session.flushTimer = setTimeout(() => {
      void this.flush(fileId);
    }, delay);
  }

  private async toStatePayload(
    fileId: string,
    session: CanvasSession,
  ): Promise<CanvasStatePayload> {
    return {
      fileId,
      elements: session.elements,
      files: await this.hydrateFiles(session.files),
      contentVersion: session.contentVersion,
    };
  }

  private async hydrateFiles(
    files: Record<string, CanvasFileRef>,
  ): Promise<Record<string, CanvasFileRefWithUrl>> {
    const entries = await Promise.all(
      Object.entries(files).map(async ([id, ref]) => {
        const url = await this.filesService.createPresignedGetUrl(ref.key);
        return [id, { ...ref, url }] as const;
      }),
    );
    return Object.fromEntries(entries);
  }

  private toPersistedContent(session: CanvasSession): JsonValue {
    const elements = pruneDeletedCanvasElements(session.elements);
    const referencedFileIds = new Set(
      elements.flatMap((element) => {
        const fileId = element.fileId;
        return typeof fileId === 'string' ? [fileId] : [];
      }),
    );
    const files = Object.fromEntries(
      Object.entries(session.files).filter(([fileId]) => referencedFileIds.has(fileId)),
    );
    return {
      elements,
      files,
      ...(session.appState === undefined ? {} : { appState: session.appState }),
    } as JsonValue;
  }
}

type ParsedCanvasContent = {
  elements: CanvasElementLike[];
  files: Record<string, CanvasFileRef>;
  appState?: JsonValue;
};

function parseCanvasContent(content: JsonValue): ParsedCanvasContent {
  if (!content || typeof content !== 'object' || Array.isArray(content)) {
    return { elements: [], files: {} };
  }
  const record = content as Record<string, JsonValue>;
  const elements = Array.isArray(record.elements)
    ? record.elements.filter(isCanvasElementLike)
    : [];
  const files = sanitizeCanvasFiles(record.files);
  return {
    elements: elements as CanvasElementLike[],
    files,
    ...(record.appState === undefined ? {} : { appState: record.appState }),
  };
}

function sanitizeCommitElements(value: unknown): CanvasElementLike[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isCanvasElementLike);
}

function sanitizeCanvasFiles(value: unknown): Record<string, CanvasFileRef> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return Object.fromEntries(
    Object.entries(value).flatMap(([id, file]) => {
      if (!file || typeof file !== 'object' || Array.isArray(file)) return [];
      const record = file as Record<string, unknown>;
      if (typeof record.mimeType !== 'string' || typeof record.key !== 'string') return [];
      return [[id, { id, mimeType: record.mimeType, key: record.key }]];
    }),
  );
}
