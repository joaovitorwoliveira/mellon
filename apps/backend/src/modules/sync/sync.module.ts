import { Module } from '@nestjs/common';

import { GithubAppModule } from '../../github-app/github-app.module';
import { FilesModule } from '../files/files.module';
import { FoldersModule } from '../folders/folders.module';
import { RealtimeModule } from '../realtime/realtime.module';
import { WorkspacesModule } from '../workspaces/workspaces.module';
import { SyncWebhookController } from './sync-webhook.controller';
import { SyncController } from './sync.controller';
import { SyncRepository } from './sync.repository';
import { SyncService } from './sync.service';

@Module({
  imports: [WorkspacesModule, GithubAppModule, FoldersModule, FilesModule, RealtimeModule],
  controllers: [SyncController, SyncWebhookController],
  providers: [SyncService, SyncRepository],
})
export class SyncModule {}
