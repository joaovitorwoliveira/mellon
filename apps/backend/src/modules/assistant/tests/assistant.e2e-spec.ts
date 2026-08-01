import * as http from 'node:http';
import type { AddressInfo } from 'node:net';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import { ThrottlerStorage, type ThrottlerStorageService } from '@nestjs/throttler';
import request from 'supertest';
import type { App } from 'supertest/types';

import {
  ASSISTANT_STREAM_EVENT_COMPLETION,
  ASSISTANT_STREAM_EVENT_ERROR,
  ASSISTANT_STREAM_EVENT_TEXT_DELTA,
  DEFAULT_SKILL_ID,
  type AssistantSessionDto,
  type AssistantStreamEvent,
  type AssistantUsageDto,
  type AuthResponse,
  type WorkspaceDto,
} from '@mellon/shared';

import { AppModule } from '../../../app.module';
import { LLM_PROVIDER } from '../../../llm/llm.tokens';
import type { LlmChunk, LlmProvider, LlmRequest } from '../../../llm/types';
import { PrismaService } from '../../../prisma/prisma.service';
import { getUtcMonthStart } from '../core/helpers/usage-period.helper';
import { GENERATION_LOCK_TIMEOUT_MS } from '../core/use-cases/write/send-message.use-case';

type FakeLlmScript = {
  mode: 'success' | 'fail-before-chunk' | 'fail-mid-stream';
  chunks: string[];
  usage: { inputTokens: number; outputTokens: number };
  delayBeforeFirstChunkMs: number;
  delayBetweenChunksMs: number;
};

const DEFAULT_SCRIPT: FakeLlmScript = {
  mode: 'success',
  chunks: ['Hello there!'],
  usage: { inputTokens: 50, outputTokens: 10 },
  delayBeforeFirstChunkMs: 0,
  delayBetweenChunksMs: 0,
};

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function abortableDelay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    if (!signal) return;
    if (signal.aborted) {
      clearTimeout(timer);
      resolve();
      return;
    }
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true },
    );
  });
}

class FakeLlmProvider implements LlmProvider {
  script: FakeLlmScript = DEFAULT_SCRIPT;
  lastRequest: LlmRequest | null = null;

  configure(overrides: Partial<FakeLlmScript>): void {
    this.script = { ...DEFAULT_SCRIPT, ...overrides };
  }

  reset(): void {
    this.script = DEFAULT_SCRIPT;
    this.lastRequest = null;
  }

  async *stream(input: LlmRequest): AsyncGenerator<LlmChunk> {
    this.lastRequest = input;
    const { mode, chunks, usage, delayBeforeFirstChunkMs, delayBetweenChunksMs } = this.script;

    if (mode === 'fail-before-chunk') {
      throw new Error('fake provider: simulated failure before any chunk');
    }

    for (const [index, text] of chunks.entries()) {
      const wait = index === 0 ? delayBeforeFirstChunkMs : delayBetweenChunksMs;
      if (wait > 0) await abortableDelay(wait, input.signal);
      if (input.signal?.aborted) {
        yield {
          type: 'usage',
          usage: { inputTokens: usage.inputTokens, outputTokens: 1, source: 'estimated' },
        };
        return;
      }
      yield { type: 'delta', text };
    }

    if (mode === 'fail-mid-stream') {
      throw new Error('fake provider: simulated failure mid-stream');
    }

    yield { type: 'usage', usage: { ...usage, source: 'reported' } };
  }
}

function parseSseEvents(text: string): AssistantStreamEvent[] {
  return text
    .split('\n\n')
    .map((frame) => frame.trim())
    .filter((frame) => frame.startsWith('data: '))
    .map((frame) => JSON.parse(frame.slice('data: '.length)) as AssistantStreamEvent);
}

async function waitUntil(condition: () => Promise<boolean>, timeoutMs = 5000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await condition()) return;
    await delay(50);
  }
  throw new Error('Timed out waiting for condition');
}

function postSse(
  port: number,
  path: string,
  headers: Record<string, string>,
  body: unknown,
): { request: http.ClientRequest; firstByte: Promise<void> } {
  const payload = Buffer.from(JSON.stringify(body));
  let resolveFirstByte: () => void = () => undefined;
  const firstByte = new Promise<void>((resolve) => {
    resolveFirstByte = resolve;
  });

  const req = http.request(
    {
      host: '127.0.0.1',
      port,
      path,
      method: 'POST',
      headers: {
        ...headers,
        'Content-Type': 'application/json',
        'Content-Length': payload.byteLength,
        Connection: 'close',
      },
    },
    (res) => {
      res.once('data', () => resolveFirstByte());
      res.resume();
    },
  );
  req.on('error', () => undefined);
  req.write(payload);
  req.end();

  return { request: req, firstByte };
}

describe('Assistant (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let fakeProvider: FakeLlmProvider;
  let port: number;
  const emailPrefix = `e2e-assistant-${Date.now()}`;
  const password = 'plaintext1';

  let ownerToken: string;
  let ownerUserId: string;
  let memberToken: string;
  let memberUserId: string;
  let guestToken: string;
  let workspaceId: string;

  const ownerAuth = () => ({
    Authorization: `Bearer ${ownerToken}`,
    'x-workspace-id': workspaceId,
  });
  const memberAuth = () => ({
    Authorization: `Bearer ${memberToken}`,
    'x-workspace-id': workspaceId,
  });
  const guestAuth = () => ({
    Authorization: `Bearer ${guestToken}`,
    'x-workspace-id': workspaceId,
  });

  async function resetSession(userId: string): Promise<void> {
    await prisma.assistantSession.deleteMany({ where: { workspaceId, userId } });
  }

  async function resetUsage(): Promise<void> {
    await prisma.assistantUsage.deleteMany({ where: { workspaceId } });
  }

  beforeAll(async () => {
    fakeProvider = new FakeLlmProvider();
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(LLM_PROVIDER)
      .useValue(fakeProvider)
      .compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
    await app.listen(0);
    port = ((app.getHttpServer() as http.Server).address() as AddressInfo).port;
    prisma = app.get(PrismaService);

    const ownerRes = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: `${emailPrefix}-owner@test.com`, password })
      .expect(201);
    const ownerBody = ownerRes.body as AuthResponse;
    ownerToken = ownerBody.accessToken;
    ownerUserId = ownerBody.user.id;

    const workspaceRes = await request(app.getHttpServer())
      .post('/workspaces')
      .set({ Authorization: `Bearer ${ownerToken}` })
      .send({ name: 'Assistant E2E workspace' })
      .expect(201);
    workspaceId = (workspaceRes.body as WorkspaceDto).id;

    const memberRes = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: `${emailPrefix}-member@test.com`, password })
      .expect(201);
    const memberBody = memberRes.body as AuthResponse;
    memberToken = memberBody.accessToken;
    memberUserId = memberBody.user.id;
    await prisma.workspaceMember.create({
      data: { workspaceId, userId: memberUserId, role: 'MEMBER' },
    });

    const guestRes = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: `${emailPrefix}-guest@test.com`, password })
      .expect(201);
    const guestBody = guestRes.body as AuthResponse;
    guestToken = guestBody.accessToken;
    await prisma.workspaceMember.create({
      data: { workspaceId, userId: guestBody.user.id, role: 'GUEST' },
    });
  });

  afterAll(async () => {
    if (workspaceId) {
      await prisma.workspace.deleteMany({ where: { id: workspaceId } });
    }
    await prisma.user.deleteMany({ where: { email: { startsWith: emailPrefix } } });
    (app.getHttpServer() as http.Server).closeAllConnections();
    await app.close();
  });

  beforeEach(async () => {
    fakeProvider.reset();
    await resetUsage();
    app.get<ThrottlerStorageService>(ThrottlerStorage).storage.clear();
  });

  it('rejects unauthenticated access', async () => {
    await request(app.getHttpServer()).get('/assistant/session').expect(401);
  });

  it('lazily creates an empty session on first read', async () => {
    await resetSession(ownerUserId);

    const res = await request(app.getHttpServer())
      .get('/assistant/session')
      .set(ownerAuth())
      .expect(200);

    const body = res.body as AssistantSessionDto;
    expect(body.skillId).toBe(DEFAULT_SKILL_ID);
    expect(body.messages).toEqual([]);
  });

  it('persists a full turn and debits real token counts', async () => {
    await resetSession(ownerUserId);
    await resetUsage();
    fakeProvider.configure({
      chunks: ['Hello', ', world!'],
      usage: { inputTokens: 123, outputTokens: 45 },
    });

    const res = await request(app.getHttpServer())
      .post('/assistant/messages')
      .set(ownerAuth())
      .send({ content: 'hi assistant', skillId: DEFAULT_SKILL_ID })
      .expect(200);

    const events = parseSseEvents(res.text);
    const deltas = events.filter((event) => event.type === ASSISTANT_STREAM_EVENT_TEXT_DELTA);
    expect(deltas.map((event) => (event as { delta: string }).delta).join('')).toBe(
      'Hello, world!',
    );
    const completion = events.find((event) => event.type === ASSISTANT_STREAM_EVENT_COMPLETION);
    expect(completion?.usage.inputTokens).toBe(123);
    expect(completion?.usage.outputTokens).toBe(45);

    const session = await prisma.assistantSession.findUnique({
      where: { workspaceId_userId: { workspaceId, userId: ownerUserId } },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
    });
    expect(session?.messages).toHaveLength(2);
    expect(session?.messages[0]).toMatchObject({
      role: 'USER',
      content: 'hi assistant',
      status: 'COMPLETE',
    });
    expect(session?.messages[1]).toMatchObject({
      role: 'ASSISTANT',
      content: 'Hello, world!',
      status: 'COMPLETE',
    });

    const usage = await prisma.assistantUsage.findFirst({ where: { workspaceId } });
    expect(usage?.inputTokens).toBe(123);
    expect(usage?.outputTokens).toBe(45);
  });

  it('refuses a turn when the workspace has exhausted its monthly quota', async () => {
    await resetSession(ownerUserId);
    await resetUsage();
    const periodStart = getUtcMonthStart(new Date());
    await prisma.assistantUsage.create({
      data: { workspaceId, periodStart, inputTokens: 300_000, outputTokens: 0 },
    });

    const res = await request(app.getHttpServer())
      .post('/assistant/messages')
      .set(ownerAuth())
      .send({ content: 'hi', skillId: DEFAULT_SKILL_ID })
      .expect(403);

    expect(res.body).toMatchObject({
      code: 'PLAN_LIMIT_REACHED',
      entitlement: 'maxLlmTokensPerMonth',
    });

    const messageCount = await prisma.assistantMessage.count({
      where: { session: { workspaceId, userId: ownerUserId } },
    });
    expect(messageCount).toBe(0);
  });

  it('surfaces a readable message for invalid diagram IR and allows retrying without a new conversation', async () => {
    await resetSession(ownerUserId);
    await resetUsage();
    fakeProvider.configure({ chunks: ['Let us sketch an API talking to a database.'] });
    await request(app.getHttpServer())
      .post('/assistant/messages')
      .set(ownerAuth())
      .send({ content: 'Design a simple API and database', skillId: 'diagram' })
      .expect(200);

    fakeProvider.configure({ chunks: ['this is not diagram IR, just prose'] });
    const failure = await request(app.getHttpServer())
      .post('/assistant/generate-diagram')
      .set(ownerAuth())
      .send({})
      .expect(400);
    const failureBody = failure.body as { message?: string; code?: string };
    expect(failureBody).toMatchObject({
      message:
        'Mellon could not turn this conversation into a diagram this time. You can try generating it again.',
      code: 'DIAGRAM_GENERATION_INVALID',
    });
    expect(failureBody.message).not.toMatch(
      /diagram ir|json object|components\[|connections\[|layout\[|library component/i,
    );

    fakeProvider.configure({
      chunks: [
        JSON.stringify({
          type: 'system-design',
          title: 'API and database',
          components: [
            { id: 'api', component: 'service', label: 'API' },
            { id: 'db', component: 'database', label: 'Database' },
          ],
          connections: [{ from: 'api', to: 'db' }],
          layout: [
            { id: 'api', column: 0, row: 0 },
            { id: 'db', column: 1, row: 0 },
          ],
        }),
      ],
    });
    await request(app.getHttpServer())
      .post('/assistant/generate-diagram')
      .set(ownerAuth())
      .send({})
      .expect(201);
  });

  it('refuses a read-only guest', async () => {
    await request(app.getHttpServer())
      .post('/assistant/messages')
      .set(guestAuth())
      .send({ content: 'hi', skillId: DEFAULT_SKILL_ID })
      .expect(403);
  });

  it('rejects a second concurrent turn on the same session with 409', async () => {
    await resetSession(memberUserId);
    fakeProvider.configure({ chunks: ['slow'], delayBeforeFirstChunkMs: 2000 });

    const firstTurnPromise = request(app.getHttpServer())
      .post('/assistant/messages')
      .set(memberAuth())
      .send({ content: 'first', skillId: DEFAULT_SKILL_ID });
    void Promise.resolve(firstTurnPromise);

    await waitUntil(async () => {
      const session = await prisma.assistantSession.findUnique({
        where: { workspaceId_userId: { workspaceId, userId: memberUserId } },
      });
      return session?.generationStartedAt != null;
    });

    await request(app.getHttpServer())
      .post('/assistant/messages')
      .set(memberAuth())
      .send({ content: 'second', skillId: DEFAULT_SKILL_ID })
      .expect(409);

    const firstRes = await firstTurnPromise;
    expect(firstRes.status).toBe(200);
  }, 10_000);

  it('reclaims a stale generation lock', async () => {
    await resetSession(memberUserId);
    await request(app.getHttpServer()).get('/assistant/session').set(memberAuth()).expect(200);
    const staleTimestamp = new Date(Date.now() - GENERATION_LOCK_TIMEOUT_MS - 10_000);
    await prisma.assistantSession.update({
      where: { workspaceId_userId: { workspaceId, userId: memberUserId } },
      data: { generationStartedAt: staleTimestamp },
    });

    await request(app.getHttpServer())
      .post('/assistant/messages')
      .set(memberAuth())
      .send({ content: 'hi', skillId: DEFAULT_SKILL_ID })
      .expect(200);
  });

  it('leaves no assistant message when the provider fails before any chunk', async () => {
    await resetSession(ownerUserId);
    fakeProvider.configure({ mode: 'fail-before-chunk' });

    await request(app.getHttpServer())
      .post('/assistant/messages')
      .set(ownerAuth())
      .send({ content: 'hi', skillId: DEFAULT_SKILL_ID })
      .expect(503);

    const messages = await prisma.assistantMessage.findMany({
      where: { session: { workspaceId, userId: ownerUserId } },
    });
    expect(messages).toHaveLength(1);
    expect(messages[0]).toMatchObject({ role: 'USER', status: 'COMPLETE' });
  });

  it('leaves an incomplete assistant message and still debits usage on a mid-stream failure', async () => {
    await resetSession(ownerUserId);
    await resetUsage();
    fakeProvider.configure({ mode: 'fail-mid-stream', chunks: ['partial out'] });

    const res = await request(app.getHttpServer())
      .post('/assistant/messages')
      .set(ownerAuth())
      .send({ content: 'hi', skillId: DEFAULT_SKILL_ID })
      .expect(200);

    const events = parseSseEvents(res.text);
    expect(events.some((event) => event.type === ASSISTANT_STREAM_EVENT_ERROR)).toBe(true);

    const assistantMessage = await prisma.assistantMessage.findFirst({
      where: { session: { workspaceId, userId: ownerUserId }, role: 'ASSISTANT' },
    });
    expect(assistantMessage).toMatchObject({ status: 'INCOMPLETE', content: 'partial out' });

    const usage = await prisma.assistantUsage.findFirst({ where: { workspaceId } });
    expect((usage?.inputTokens ?? 0) + (usage?.outputTokens ?? 0)).toBeGreaterThan(0);
  });

  it('debits partial usage when the client aborts mid-stream', async () => {
    await resetSession(ownerUserId);
    await resetUsage();
    fakeProvider.configure({ chunks: ['first chunk', 'second chunk'], delayBetweenChunksMs: 2000 });

    const { request: rawReq, firstByte } = postSse(port, '/assistant/messages', ownerAuth(), {
      content: 'hi',
      skillId: DEFAULT_SKILL_ID,
    });
    await firstByte;
    rawReq.destroy();

    await waitUntil(async () => {
      const message = await prisma.assistantMessage.findFirst({
        where: { session: { workspaceId, userId: ownerUserId }, role: 'ASSISTANT' },
      });
      return message?.status === 'INCOMPLETE';
    });

    const usage = await prisma.assistantUsage.findFirst({ where: { workspaceId } });
    expect((usage?.inputTokens ?? 0) + (usage?.outputTokens ?? 0)).toBeGreaterThan(0);
  }, 10_000);

  it('threads the request locale into the system prompt as an output-language instruction', async () => {
    await resetSession(ownerUserId);

    await request(app.getHttpServer())
      .post('/assistant/messages')
      .set({ ...ownerAuth(), 'Accept-Language': 'pt-BR' })
      .send({ content: 'oi', skillId: DEFAULT_SKILL_ID })
      .expect(200);

    expect(fakeProvider.lastRequest?.systemPrompt).toContain('pt-BR');
  });

  it('uses the requested skill as the system prompt for that turn', async () => {
    await resetSession(ownerUserId);

    await request(app.getHttpServer())
      .post('/assistant/messages')
      .set(ownerAuth())
      .send({ content: 'lets grill this', skillId: 'grill' })
      .expect(200);

    expect(fakeProvider.lastRequest?.systemPrompt).toContain('Mellon **Grill** assistant');
    expect(fakeProvider.lastRequest?.systemPrompt).not.toContain('Mellon **Brainstorm** assistant');
  });

  it('clears the conversation on delete', async () => {
    await resetSession(ownerUserId);
    await request(app.getHttpServer())
      .post('/assistant/messages')
      .set(ownerAuth())
      .send({ content: 'hi', skillId: DEFAULT_SKILL_ID })
      .expect(200);

    await request(app.getHttpServer()).delete('/assistant/session').set(ownerAuth()).expect(204);

    const res = await request(app.getHttpServer())
      .get('/assistant/session')
      .set(ownerAuth())
      .expect(200);
    expect((res.body as AssistantSessionDto).messages).toEqual([]);
  });

  it('reports usage totals after a turn', async () => {
    await resetSession(ownerUserId);
    await resetUsage();
    fakeProvider.configure({ usage: { inputTokens: 200, outputTokens: 80 } });
    await request(app.getHttpServer())
      .post('/assistant/messages')
      .set(ownerAuth())
      .send({ content: 'hi', skillId: DEFAULT_SKILL_ID })
      .expect(200);

    const res = await request(app.getHttpServer())
      .get('/assistant/usage')
      .set(ownerAuth())
      .expect(200);
    const body = res.body as AssistantUsageDto;
    expect(body.inputTokens).toBe(200);
    expect(body.outputTokens).toBe(80);
    expect(body.totalTokens).toBe(280);
    expect(body.limit).toBe(300_000);
    expect(body.remaining).toBe(300_000 - 280);
    expect(body.unlimited).toBe(false);
  });
});
