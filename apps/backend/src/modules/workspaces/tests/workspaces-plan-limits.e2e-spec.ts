import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';

import type { AuthResponse, WorkspaceDto } from '@mellon/shared';

import { AppModule } from '../../../app.module';
import { PrismaService } from '../../../prisma/prisma.service';

describe('Workspaces plan limits (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let token: string;
  let userId: string;
  const email = `e2e-plan-${Date.now()}@test.com`;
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
    const body = res.body as AuthResponse;
    token = body.accessToken;
    userId = body.user.id;
  });

  afterAll(async () => {
    await prisma.workspace.deleteMany({ where: { ownerId: userId } });
    await prisma.user.deleteMany({ where: { email } });
    await app.close();
  });

  it('rejects a fourth owned workspace for a FREE user with PLAN_LIMIT_REACHED', async () => {
    for (let i = 0; i < 3; i++) {
      await request(app.getHttpServer())
        .post('/workspaces')
        .set(auth())
        .send({ name: `Workspace ${i + 1}` })
        .expect(201);
    }

    const res = await request(app.getHttpServer())
      .post('/workspaces')
      .set(auth())
      .send({ name: 'Workspace 4' })
      .expect(403);

    expect(res.body).toMatchObject({
      code: 'PLAN_LIMIT_REACHED',
      entitlement: 'maxOwnedWorkspaces',
    });
  });

  it('allows a PAID user to create a fourth owned workspace', async () => {
    await prisma.user.update({ where: { id: userId }, data: { plan: 'PAID' } });

    const res = await request(app.getHttpServer())
      .post('/workspaces')
      .set(auth())
      .send({ name: 'Workspace 4' })
      .expect(201);

    const body = res.body as WorkspaceDto;
    expect(body.name).toBe('Workspace 4');
    expect(body.entitlements.maxOwnedWorkspaces).toBe(10);
  });
});
