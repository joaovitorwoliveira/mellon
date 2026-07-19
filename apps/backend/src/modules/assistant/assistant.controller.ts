import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';

import type {
  AssistantSessionDto,
  AssistantStreamEvent,
  AssistantUsageDto,
  FileWithContentDto,
  Locale,
} from '@mellon/shared';

import { RequestLocale } from '../../common/decorators/request-locale.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { AuthenticatedUser } from '../auth/types';
import { CurrentWorkspace } from '../workspaces/decorators/current-workspace.decorator';
import { RequireWorkspaceWriteGuard } from '../workspaces/guards/require-workspace-write.guard';
import { WorkspaceMemberGuard } from '../workspaces/guards/workspace-member.guard';
import type { WorkspaceContext } from '../workspaces/types';
import { AssistantService } from './assistant.service';
import { GenerateDiagramCanvasDto } from './dtos/generate-diagram-canvas.dto';
import { MaterializeStageDocumentDto } from './dtos/materialize-stage-document.dto';
import { SendAssistantMessageDto } from './dtos/send-assistant-message.dto';
import { UserRateLimitGuard } from './guards/user-rate-limit.guard';

const ASSISTANT_MESSAGE_RATE_LIMIT = 5;
const ASSISTANT_MESSAGE_RATE_TTL_MS = 60_000;

function formatSseEvent(event: AssistantStreamEvent): string {
  return `data: ${JSON.stringify(event)}\n\n`;
}

function writeSseEvent(res: Response, event: AssistantStreamEvent): void {
  if (res.writableEnded) return;
  res.write(formatSseEvent(event));
}

@Controller('assistant')
@UseGuards(JwtAuthGuard, WorkspaceMemberGuard)
export class AssistantController {
  constructor(private readonly assistantService: AssistantService) {}

  @Get('session')
  @UseGuards(RequireWorkspaceWriteGuard)
  getSession(
    @CurrentUser() user: AuthenticatedUser,
    @CurrentWorkspace() workspace: WorkspaceContext,
  ): Promise<AssistantSessionDto> {
    return this.assistantService.getSession(workspace.workspaceId, user.userId);
  }

  @Post('messages')
  @UseGuards(RequireWorkspaceWriteGuard, UserRateLimitGuard)
  @Throttle({
    default: { limit: ASSISTANT_MESSAGE_RATE_LIMIT, ttl: ASSISTANT_MESSAGE_RATE_TTL_MS },
  })
  async sendMessage(
    @CurrentUser() user: AuthenticatedUser,
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Body() dto: SendAssistantMessageDto,
    @RequestLocale() locale: Locale,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    const abortController = new AbortController();
    const abort = () => {
      if (!abortController.signal.aborted) abortController.abort();
    };
    req.once('close', abort);
    res.once('close', () => {
      if (!res.writableFinished) abort();
    });
    res.on('error', () => undefined);

    const events = this.assistantService.sendMessage(
      workspace.workspaceId,
      user.userId,
      dto,
      locale,
      abortController.signal,
    );

    try {
      const first = await events.next();
      if (first.done) {
        res.status(HttpStatus.NO_CONTENT).end();
        return;
      }

      res.status(HttpStatus.OK);
      res.set({
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      });
      res.flushHeaders();
      writeSseEvent(res, first.value);

      for await (const event of events) {
        if (abortController.signal.aborted || res.writableEnded) break;
        writeSseEvent(res, event);
      }
    } finally {
      await events.return(undefined);
      if (res.headersSent && !res.writableEnded) {
        res.end();
      }
    }
  }

  @Post('materialize')
  @UseGuards(RequireWorkspaceWriteGuard, UserRateLimitGuard)
  @Throttle({
    default: { limit: ASSISTANT_MESSAGE_RATE_LIMIT, ttl: ASSISTANT_MESSAGE_RATE_TTL_MS },
  })
  materializeStageDocument(
    @CurrentUser() user: AuthenticatedUser,
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Body() dto: MaterializeStageDocumentDto,
    @RequestLocale() locale: Locale,
    @Req() req: Request,
  ): Promise<FileWithContentDto> {
    const abortController = new AbortController();
    const abort = () => {
      if (!abortController.signal.aborted) abortController.abort();
    };
    req.once('close', abort);
    return this.assistantService.materializeStageDocument(
      workspace.workspaceId,
      user.userId,
      dto,
      locale,
      abortController.signal,
    );
  }

  @Post('generate-diagram')
  @UseGuards(RequireWorkspaceWriteGuard, UserRateLimitGuard)
  @Throttle({
    default: { limit: ASSISTANT_MESSAGE_RATE_LIMIT, ttl: ASSISTANT_MESSAGE_RATE_TTL_MS },
  })
  generateDiagramCanvas(
    @CurrentUser() user: AuthenticatedUser,
    @CurrentWorkspace() workspace: WorkspaceContext,
    @Body() dto: GenerateDiagramCanvasDto,
    @RequestLocale() locale: Locale,
    @Req() req: Request,
  ): Promise<FileWithContentDto> {
    const abortController = new AbortController();
    const abort = () => {
      if (!abortController.signal.aborted) abortController.abort();
    };
    req.once('close', abort);
    return this.assistantService.generateDiagramCanvas(
      workspace.workspaceId,
      user.userId,
      dto,
      locale,
      abortController.signal,
    );
  }

  @Delete('session')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(RequireWorkspaceWriteGuard)
  clearSession(
    @CurrentUser() user: AuthenticatedUser,
    @CurrentWorkspace() workspace: WorkspaceContext,
  ): Promise<void> {
    return this.assistantService.clearSession(workspace.workspaceId, user.userId);
  }

  @Get('usage')
  @UseGuards(RequireWorkspaceWriteGuard)
  getUsage(@CurrentWorkspace() workspace: WorkspaceContext): Promise<AssistantUsageDto> {
    return this.assistantService.getUsage(workspace.workspaceId);
  }
}
