import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';

import type { AuthResponse, FileSearchResult, FileWithContentDto, FolderDto } from '@mellon/shared';

import { AppModule } from '../../../app.module';
import { PrismaService } from '../../../prisma/prisma.service';

describe('Files (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let token: string;
  const email = `e2e-files-${Date.now()}@test.com`;
  const password = 'plaintext1';
  const auth = () => ({ Authorization: `Bearer ${token}` });

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
    prisma = app.get(PrismaService);

    const res = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email, password })
      .expect(201);
    token = (res.body as AuthResponse).accessToken;
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email } });
    await app.close();
  });

  it('rejects unauthenticated access', async () => {
    await request(app.getHttpServer()).get('/files').expect(401);
  });

  it('creates one file of each type with default content', async () => {
    for (const type of ['TEXT', 'MARKDOWN', 'CANVAS', 'NOTE'] as const) {
      const res = await request(app.getHttpServer())
        .post('/files')
        .set(auth())
        .send({ name: `f.${type}`, type })
        .expect(201);
      const body = res.body as FileWithContentDto;
      expect(body.type).toBe(type);
      expect(body.content).toBeDefined();
    }
  });

  it('persists and reloads updated content', async () => {
    const created = await request(app.getHttpServer())
      .post('/files')
      .set(auth())
      .send({ name: 'note.txt', type: 'TEXT' })
      .expect(201);
    const id = (created.body as FileWithContentDto).id;

    await request(app.getHttpServer())
      .patch(`/files/${id}/content`)
      .set(auth())
      .send({ content: { text: 'persisted' } })
      .expect(200);

    const reloaded = await request(app.getHttpServer()).get(`/files/${id}`).set(auth()).expect(200);
    expect((reloaded.body as FileWithContentDto).content).toEqual({
      text: 'persisted',
    });
  });

  it('moves a file into a folder and lists it there', async () => {
    const folder = await request(app.getHttpServer())
      .post('/folders')
      .set(auth())
      .send({ name: 'bucket' })
      .expect(201);
    const folderId = (folder.body as FolderDto).id;

    const file = await request(app.getHttpServer())
      .post('/files')
      .set(auth())
      .send({ name: 'movable.txt', type: 'TEXT' })
      .expect(201);
    const fileId = (file.body as FileWithContentDto).id;

    await request(app.getHttpServer())
      .patch(`/files/${fileId}/move`)
      .set(auth())
      .send({ folderId })
      .expect(200);

    const listed = await request(app.getHttpServer())
      .get(`/files?folderId=${folderId}`)
      .set(auth())
      .expect(200);
    expect((listed.body as FileWithContentDto[]).map((f) => f.id)).toContain(fileId);
  });

  it('rejects creating a file in a folder owned by nobody', async () => {
    await request(app.getHttpServer())
      .post('/files')
      .set(auth())
      .send({
        name: 'orphan.txt',
        type: 'TEXT',
        folderId: '00000000-0000-4000-8000-000000000000',
      })
      .expect(404);
  });

  it('finds a file by content and returns a highlighted snippet', async () => {
    await request(app.getHttpServer())
      .post('/files')
      .set(auth())
      .send({
        name: 'quarterly.md',
        type: 'MARKDOWN',
        content: { markdown: 'Our quarterly xylophone budget review' },
      })
      .expect(201);

    const res = await request(app.getHttpServer())
      .get('/files/search?q=xylophone')
      .set(auth())
      .expect(200);

    const results = res.body as FileSearchResult[];
    const match = results.find((r) => r.name === 'quarterly.md');
    expect(match).toBeDefined();
    expect(match?.snippet).toContain('xylophone');
  });

  it('rejects a search query shorter than the minimum length', async () => {
    await request(app.getHttpServer()).get('/files/search?q=a').set(auth()).expect(400);
  });

  it('rejects unauthenticated search', async () => {
    await request(app.getHttpServer()).get('/files/search?q=budget').expect(401);
  });

  it('deletes a file', async () => {
    const created = await request(app.getHttpServer())
      .post('/files')
      .set(auth())
      .send({ name: 'doomed.txt', type: 'TEXT' })
      .expect(201);
    const id = (created.body as FileWithContentDto).id;

    await request(app.getHttpServer()).delete(`/files/${id}`).set(auth()).expect(204);

    await request(app.getHttpServer()).get(`/files/${id}`).set(auth()).expect(404);
  });
});
