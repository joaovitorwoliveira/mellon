import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';

import type { AuthResponse, FolderDto, FolderTreeNode, WorkspaceDto } from '@mellon/shared';

import { AppModule } from '../../../app.module';
import { PrismaService } from '../../../prisma/prisma.service';

describe('Folders (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let token: string;
  let workspaceId: string;
  const email = `e2e-folders-${Date.now()}@test.com`;
  const password = 'plaintext1';
  const auth = () => ({
    Authorization: `Bearer ${token}`,
    'x-workspace-id': workspaceId,
  });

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

    const workspace = await request(app.getHttpServer())
      .post('/workspaces')
      .set({ Authorization: `Bearer ${token}` })
      .send({ name: 'E2E workspace' })
      .expect(201);
    workspaceId = (workspace.body as WorkspaceDto).id;
  });

  afterAll(async () => {
    const user = await prisma.user.findUnique({ where: { email } });
    if (user) {
      await prisma.workspace.deleteMany({ where: { ownerId: user.id } });
    }
    await prisma.user.deleteMany({ where: { email } });
    await app.close();
  });

  it('rejects unauthenticated access', async () => {
    await request(app.getHttpServer()).get('/folders').expect(401);
  });

  it('builds a nested tree and reads a subtree', async () => {
    const root = await request(app.getHttpServer())
      .post('/folders')
      .set(auth())
      .send({ name: 'root' })
      .expect(201);
    const rootId = (root.body as FolderDto).id;

    const child = await request(app.getHttpServer())
      .post('/folders')
      .set(auth())
      .send({ name: 'child', parentId: rootId })
      .expect(201);
    const childId = (child.body as FolderDto).id;

    await request(app.getHttpServer())
      .post('/folders')
      .set(auth())
      .send({ name: 'grandchild', parentId: childId })
      .expect(201);

    const tree = await request(app.getHttpServer())
      .get(`/folders/${rootId}/tree`)
      .set(auth())
      .expect(200);
    const node = tree.body as FolderTreeNode;

    expect(node.id).toBe(rootId);
    expect(node.children[0].id).toBe(childId);
    expect(node.children[0].children[0].name).toBe('grandchild');

    const crumb = await request(app.getHttpServer())
      .get(`/folders/${childId}/breadcrumb`)
      .set(auth())
      .expect(200);
    expect((crumb.body as FolderDto[]).map((f) => f.name)).toEqual(['root', 'child']);
  });

  it('rejects a move that would create a cycle', async () => {
    const parent = await request(app.getHttpServer())
      .post('/folders')
      .set(auth())
      .send({ name: 'p' })
      .expect(201);
    const parentId = (parent.body as FolderDto).id;

    const sub = await request(app.getHttpServer())
      .post('/folders')
      .set(auth())
      .send({ name: 's', parentId })
      .expect(201);
    const subId = (sub.body as FolderDto).id;

    await request(app.getHttpServer())
      .patch(`/folders/${parentId}/move`)
      .set(auth())
      .send({ parentId: subId })
      .expect(400);
  });

  it('cascades child folders on delete', async () => {
    const parent = await request(app.getHttpServer())
      .post('/folders')
      .set(auth())
      .send({ name: 'doomed' })
      .expect(201);
    const parentId = (parent.body as FolderDto).id;

    const child = await request(app.getHttpServer())
      .post('/folders')
      .set(auth())
      .send({ name: 'doomed-child', parentId })
      .expect(201);
    const childId = (child.body as FolderDto).id;

    await request(app.getHttpServer()).delete(`/folders/${parentId}`).set(auth()).expect(204);

    await request(app.getHttpServer()).get(`/folders/${childId}`).set(auth()).expect(404);
  });
});
