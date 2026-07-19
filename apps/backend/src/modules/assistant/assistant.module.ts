import { Module } from '@nestjs/common';

import { LlmModule } from '../../llm/llm.module';
import { FilesModule } from '../files/files.module';
import { WorkspacesModule } from '../workspaces/workspaces.module';
import { AssistantController } from './assistant.controller';
import { AssistantRepository } from './assistant.repository';
import { AssistantService } from './assistant.service';
import { UserRateLimitGuard } from './guards/user-rate-limit.guard';

@Module({
  imports: [WorkspacesModule, LlmModule, FilesModule],
  controllers: [AssistantController],
  providers: [AssistantService, AssistantRepository, UserRateLimitGuard],
})
export class AssistantModule {}
