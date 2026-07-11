import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { GithubAppService } from './github-app.service';

@Module({
  imports: [ConfigModule],
  providers: [GithubAppService],
  exports: [GithubAppService],
})
export class GithubAppModule {}
