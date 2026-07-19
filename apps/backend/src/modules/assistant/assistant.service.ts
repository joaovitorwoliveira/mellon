import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { File } from '@prisma/client';

import {
  computeSearchText,
  type AssistantSessionDto,
  type AssistantStreamEvent,
  type AssistantUsageDto,
  type FileWithContentDto,
  type JsonValue,
  type Locale,
  type UserPlan,
} from '@mellon/shared';

import { LLM_PROVIDER } from '../../llm/llm.tokens';
import type { LlmProvider } from '../../llm/types';
import { AuthService } from '../auth/auth.service';
import { FilesService } from '../files/files.service';
import { WorkspacesService } from '../workspaces/workspaces.service';
import { AssistantRepository } from './assistant.repository';
import { resolveModelId } from './core/helpers/resolve-model-id.helper';
import { getSessionUseCase } from './core/use-cases/read/get-session.use-case';
import { getUsageUseCase } from './core/use-cases/read/get-usage.use-case';
import { clearSessionUseCase } from './core/use-cases/write/clear-session.use-case';
import { materializeDiagramCanvasUseCase } from './core/use-cases/write/materialize-diagram-canvas.use-case';
import {
  materializeStageDocumentUseCase,
  type PreviousStageDocument,
} from './core/use-cases/write/materialize-stage-document.use-case';
import { sendMessageUseCase } from './core/use-cases/write/send-message.use-case';
import type { GenerateDiagramCanvasDto } from './dtos/generate-diagram-canvas.dto';
import type { MaterializeStageDocumentDto } from './dtos/materialize-stage-document.dto';
import type { SendAssistantMessageDto } from './dtos/send-assistant-message.dto';

@Injectable()
export class AssistantService {
  private readonly logger = new Logger(AssistantService.name);
  private readonly modelIds: { free: string | undefined; paid: string | undefined };

  constructor(
    private readonly repository: AssistantRepository,
    @Inject(LLM_PROVIDER) private readonly llmProvider: LlmProvider,
    private readonly workspacesService: WorkspacesService,
    private readonly authService: AuthService,
    private readonly filesService: FilesService,
    config: ConfigService,
  ) {
    this.modelIds = {
      free: config.get<string>('MOONSHOT_MODEL_FREE'),
      paid: config.get<string>('MOONSHOT_MODEL_PAID'),
    };
  }

  private readonly findOwnerPlan = async (workspaceId: string): Promise<UserPlan | null> => {
    const workspace = await this.workspacesService.findById(workspaceId);
    if (!workspace) return null;
    return this.authService.findPlanById(workspace.ownerId);
  };

  private readonly resolveModel = (plan: UserPlan): string => resolveModelId(plan, this.modelIds);

  private readonly logProviderError = (message: string, error: unknown): void => {
    this.logger.error(message, error instanceof Error ? error.stack : error);
  };

  private readonly findFilesByIds = async (workspaceId: string, ids: string[]) => {
    const files = await this.filesService.findManyByIds(workspaceId, ids);
    return files.map((file: File) => ({
      id: file.id,
      name: file.name,
      type: file.type,
      content: file.content as JsonValue,
    }));
  };

  private async resolvePreviousDocument(
    workspaceId: string,
    previousDocumentId: string | null | undefined,
  ): Promise<PreviousStageDocument | null> {
    if (!previousDocumentId) return null;

    const file = await this.filesService.getFile(workspaceId, previousDocumentId);
    if (file.type !== 'MARKDOWN' && file.type !== 'NOTE') {
      return null;
    }

    return {
      id: file.id,
      name: file.name,
      content: computeSearchText(file.type, file.content),
    };
  }

  getSession(workspaceId: string, userId: string): Promise<AssistantSessionDto> {
    return getSessionUseCase({ repository: this.repository }, { workspaceId, userId });
  }

  sendMessage(
    workspaceId: string,
    userId: string,
    dto: SendAssistantMessageDto,
    locale: Locale,
    signal: AbortSignal,
  ): AsyncGenerator<AssistantStreamEvent> {
    return sendMessageUseCase(
      {
        repository: this.repository,
        llmProvider: this.llmProvider,
        findOwnerPlan: this.findOwnerPlan,
        resolveModel: this.resolveModel,
        findFilesByIds: this.findFilesByIds,
        now: () => new Date(),
        logProviderError: this.logProviderError,
      },
      {
        workspaceId,
        userId,
        content: dto.content,
        skillId: dto.skillId,
        mentionedFileIds: dto.mentionedFileIds,
        openFileId: dto.openFileId,
        locale,
        signal,
      },
    );
  }

  async materializeStageDocument(
    workspaceId: string,
    userId: string,
    dto: MaterializeStageDocumentDto,
    locale: Locale,
    signal: AbortSignal,
  ): Promise<FileWithContentDto> {
    const previousDocument = await this.resolvePreviousDocument(
      workspaceId,
      dto.previousDocumentId,
    );

    return materializeStageDocumentUseCase(
      {
        repository: this.repository,
        llmProvider: this.llmProvider,
        createFile: (input) =>
          this.filesService.create(input.workspaceId, input.createdById, {
            name: input.name,
            type: input.type,
            folderId: input.folderId,
            content: input.content,
          }),
        listSiblingNames: (wsId, folderId) =>
          this.filesService.listSiblingFileNames(wsId, folderId),
        findOwnerPlan: this.findOwnerPlan,
        resolveModel: this.resolveModel,
        now: () => new Date(),
        logProviderError: this.logProviderError,
      },
      {
        workspaceId,
        userId,
        skillId: dto.skillId,
        locale,
        folderId: dto.folderId,
        previousDocument,
        signal,
      },
    );
  }

  generateDiagramCanvas(
    workspaceId: string,
    userId: string,
    dto: GenerateDiagramCanvasDto,
    signal: AbortSignal,
  ): Promise<FileWithContentDto> {
    return materializeDiagramCanvasUseCase(
      {
        repository: this.repository,
        llmProvider: this.llmProvider,
        createFile: (input) =>
          this.filesService.create(input.workspaceId, input.createdById, {
            name: input.name,
            type: input.type,
            folderId: input.folderId,
            content: input.content,
          }),
        listSiblingNames: (wsId, folderId) =>
          this.filesService.listSiblingFileNames(wsId, folderId),
        findOwnerPlan: this.findOwnerPlan,
        findFilesByIds: this.findFilesByIds,
        resolveModel: this.resolveModel,
        now: () => new Date(),
        logProviderError: this.logProviderError,
      },
      {
        workspaceId,
        userId,
        folderId: dto.folderId,
        openFileId: dto.openFileId,
        signal,
      },
    );
  }

  clearSession(workspaceId: string, userId: string): Promise<void> {
    return clearSessionUseCase({ repository: this.repository }, { workspaceId, userId });
  }

  getUsage(workspaceId: string): Promise<AssistantUsageDto> {
    return getUsageUseCase(
      { repository: this.repository, findOwnerPlan: this.findOwnerPlan, now: () => new Date() },
      { workspaceId },
    );
  }
}
