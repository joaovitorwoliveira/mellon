import {
  DeleteObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  type S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { validateUpload } from './core/helpers/mime-allowlist.helper';
import { S3_CLIENT, S3_PRESIGN_CLIENT } from './storage.tokens';
import type {
  ObjectHead,
  PresignedUpload,
  StoredObject,
  UploadScope,
} from './types';

const PUT_EXPIRES_SECONDS = 300;
const GET_EXPIRES_SECONDS = 3600;

@Injectable()
export class StorageService {
  private readonly bucket: string;

  constructor(
    @Inject(S3_CLIENT) private readonly s3: S3Client,
    @Inject(S3_PRESIGN_CLIENT) private readonly presignS3: S3Client,
    config: ConfigService,
  ) {
    const bucket = config.get<string>('S3_BUCKET');
    if (!bucket) {
      throw new Error('S3_BUCKET is not configured');
    }
    this.bucket = bucket;
  }

  async createPresignedPutUrl(input: {
    scope: UploadScope;
    key: string;
    contentType: string;
    contentLength: number;
  }): Promise<PresignedUpload> {
    validateUpload(input.scope, input.contentType, input.contentLength);

    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: input.key,
      ContentType: input.contentType,
      ContentLength: input.contentLength,
    });

    const url = await getSignedUrl(this.presignS3, command, {
      expiresIn: PUT_EXPIRES_SECONDS,
    });

    return { url, expiresInSeconds: PUT_EXPIRES_SECONDS };
  }

  async putObject(input: {
    key: string;
    body: Uint8Array;
    contentType: string;
  }): Promise<void> {
    await this.s3.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: input.key,
        Body: input.body,
        ContentType: input.contentType,
      }),
    );
  }

  async headObject(key: string): Promise<ObjectHead | null> {
    try {
      const result = await this.s3.send(
        new HeadObjectCommand({ Bucket: this.bucket, Key: key }),
      );
      if (!result.ContentType || result.ContentLength === undefined) {
        return null;
      }
      return {
        contentType: result.ContentType,
        contentLength: result.ContentLength,
      };
    } catch (error) {
      const name = (error as { name?: string }).name;
      if (name === 'NotFound' || name === 'NoSuchKey') {
        return null;
      }
      throw error;
    }
  }

  async createPresignedGetUrl(
    key: string,
    expiresInSeconds = GET_EXPIRES_SECONDS,
  ): Promise<string> {
    const { GetObjectCommand } = await import('@aws-sdk/client-s3');
    const command = new GetObjectCommand({ Bucket: this.bucket, Key: key });
    return getSignedUrl(this.presignS3, command, {
      expiresIn: expiresInSeconds,
    });
  }

  async deleteObject(key: string): Promise<void> {
    await this.s3.send(
      new DeleteObjectCommand({ Bucket: this.bucket, Key: key }),
    );
  }

  async listObjects(prefix: string): Promise<StoredObject[]> {
    const objects: StoredObject[] = [];
    let continuationToken: string | undefined;

    do {
      const result = await this.s3.send(
        new ListObjectsV2Command({
          Bucket: this.bucket,
          Prefix: prefix,
          ContinuationToken: continuationToken,
        }),
      );
      for (const object of result.Contents ?? []) {
        if (!object.Key || !object.LastModified) continue;
        objects.push({ key: object.Key, lastModified: object.LastModified });
      }
      continuationToken = result.IsTruncated
        ? result.NextContinuationToken
        : undefined;
    } while (continuationToken);

    return objects;
  }

  async rejectInvalidObject(
    scope: UploadScope,
    key: string,
    head: ObjectHead | null,
  ): Promise<void> {
    if (!head) {
      throw new BadRequestException('Uploaded object not found');
    }
    try {
      validateUpload(scope, head.contentType, head.contentLength);
    } catch {
      await this.deleteObject(key).catch(() => undefined);
      throw new BadRequestException('Uploaded object failed validation');
    }
  }
}
