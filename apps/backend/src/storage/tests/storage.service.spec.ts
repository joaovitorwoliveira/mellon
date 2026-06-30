import { BadRequestException } from '@nestjs/common';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { ConfigService } from '@nestjs/config';
import { StorageService } from '../storage.service';

jest.mock('@aws-sdk/s3-request-presigner', () => ({
  getSignedUrl: jest.fn(),
}));

describe('StorageService', () => {
  const getSignedUrlMock = getSignedUrl as jest.MockedFunction<
    typeof getSignedUrl
  >;

  function makeService() {
    const s3 = {
      send: jest.fn(),
    } as unknown as S3Client;
    const config = {
      get: jest.fn((key: string) => {
        if (key === 'S3_BUCKET') return 'mellon';
        return undefined;
      }),
    } as unknown as ConfigService;
    return { service: new StorageService(s3, s3, config), s3 };
  }

  beforeEach(() => {
    getSignedUrlMock.mockReset();
  });

  it('rejects invalid mime types before signing', async () => {
    const { service } = makeService();

    await expect(
      service.createPresignedPutUrl({
        scope: 'AVATAR',
        key: 'avatars/user-1/test.png',
        contentType: 'image/gif',
        contentLength: 100,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(getSignedUrlMock).not.toHaveBeenCalled();
  });

  it('creates a presigned put url for valid avatar uploads', async () => {
    const { service } = makeService();
    getSignedUrlMock.mockResolvedValue('https://signed.example/put');

    const result = await service.createPresignedPutUrl({
      scope: 'AVATAR',
      key: 'avatars/user-1/test.png',
      contentType: 'image/png',
      contentLength: 100,
    });

    expect(result.url).toBe('https://signed.example/put');
    expect(getSignedUrlMock).toHaveBeenCalledWith(
      expect.anything(),
      expect.any(PutObjectCommand),
      expect.objectContaining({ expiresIn: 300 }),
    );
  });
});
