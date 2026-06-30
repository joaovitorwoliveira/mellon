import { S3Client } from '@aws-sdk/client-s3';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { S3_CLIENT, S3_PRESIGN_CLIENT } from './storage.tokens';
import { StorageService } from './storage.service';

function createS3Client(config: ConfigService, endpoint: string): S3Client {
  const accessKeyId = config.get<string>('S3_ACCESS_KEY');
  const secretAccessKey = config.get<string>('S3_SECRET_KEY');
  if (!accessKeyId || !secretAccessKey) {
    throw new Error('S3 credentials are not configured');
  }
  return new S3Client({
    endpoint,
    region: config.get<string>('S3_REGION', 'us-east-1'),
    credentials: { accessKeyId, secretAccessKey },
    forcePathStyle: config.get<string>('S3_FORCE_PATH_STYLE') === 'true',
  });
}

function requireEndpoint(config: ConfigService, key: string): string {
  const endpoint = config.get<string>(key);
  if (!endpoint) {
    throw new Error(`${key} is not configured`);
  }
  return endpoint;
}

@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: S3_CLIENT,
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        createS3Client(config, requireEndpoint(config, 'S3_ENDPOINT')),
    },
    {
      provide: S3_PRESIGN_CLIENT,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const endpoint =
          config.get<string>('S3_PUBLIC_ENDPOINT') ??
          requireEndpoint(config, 'S3_ENDPOINT');
        return createS3Client(config, endpoint);
      },
    },
    StorageService,
  ],
  exports: [StorageService],
})
export class StorageModule {}
