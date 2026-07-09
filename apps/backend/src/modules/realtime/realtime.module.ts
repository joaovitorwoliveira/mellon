import { forwardRef, Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { FilesModule } from '../files/files.module';
import { WorkspacesModule } from '../workspaces/workspaces.module';
import { CanvasSessionService } from './canvas-session.service';
import { RealtimeGateway } from './realtime.gateway';
import { RealtimeService } from './realtime.service';

@Module({
  imports: [AuthModule, WorkspacesModule, forwardRef(() => FilesModule)],
  providers: [RealtimeGateway, RealtimeService, CanvasSessionService],
  exports: [RealtimeService],
})
export class RealtimeModule {}
