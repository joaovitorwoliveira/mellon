import { Module } from '@nestjs/common';

import { GithubAppModule } from '../../github-app/github-app.module';
import { WorkspacesModule } from '../workspaces/workspaces.module';
import { SyncController } from './sync.controller';
import { SyncRepository } from './sync.repository';
import { SyncService } from './sync.service';

@Module({
  imports: [WorkspacesModule, GithubAppModule],
  controllers: [SyncController],
  providers: [SyncService, SyncRepository],
})
export class SyncModule {}
