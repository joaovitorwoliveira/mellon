import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';

import type {
  AuthResponse,
  FileBacklinkDto,
  FileSearchResult,
  FileWithContentDto,
  FolderDto,
  JsonValue,
  WorkspaceDto,
} from '@mellon/shared';
import { MELLON_FILE_LINK_SCHEME } from '@mellon/shared';

import { AppModule } from '../../../app.module';
import { PrismaService } from '../../../prisma/prisma.service';

describe('Files (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let token: string;
  let workspaceId: string;
  const email = `e2e-files-${Date.now()}@test.com`;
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
    await request(app.getHttpServer()).get('/files').expect(401);
  });

  it('creates one file of each type with default content', async () => {
    const cases = [
      { name: 'note.md', type: 'MARKDOWN' },
      { name: 'board.canvas', type: 'CANVAS' },
      { name: 'doc.note', type: 'NOTE' },
    ] as const;

    for (const { name, type } of cases) {
      const res = await request(app.getHttpServer())
        .post('/files')
        .set(auth())
        .send({ name, type })
        .expect(201);
      const body = res.body as FileWithContentDto;
      expect(body.type).toBe(type);
      expect(body.content).toBeDefined();
    }
  });

  it('rejects creating a .txt file', async () => {
    await request(app.getHttpServer())
      .post('/files')
      .set(auth())
      .send({ name: 'note.txt', type: 'MARKDOWN' })
      .expect(400);
  });

  it('persists and reloads updated content', async () => {
    const created = await request(app.getHttpServer())
      .post('/files')
      .set(auth())
      .send({ name: 'reload.md', type: 'MARKDOWN' })
      .expect(201);
    const id = (created.body as FileWithContentDto).id;

    await request(app.getHttpServer())
      .patch(`/files/${id}/content`)
      .set(auth())
      .send({ content: { markdown: 'persisted' }, expectedContentVersion: 1 })
      .expect(200);

    const reloaded = await request(app.getHttpServer()).get(`/files/${id}`).set(auth()).expect(200);
    expect((reloaded.body as FileWithContentDto).content).toEqual({
      markdown: 'persisted',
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
      .send({ name: 'movable.md', type: 'MARKDOWN' })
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
        name: 'orphan.md',
        type: 'MARKDOWN',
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
      .send({ name: 'doomed.md', type: 'MARKDOWN' })
      .expect(201);
    const id = (created.body as FileWithContentDto).id;

    await request(app.getHttpServer()).delete(`/files/${id}`).set(auth()).expect(204);

    await request(app.getHttpServer()).get(`/files/${id}`).set(auth()).expect(404);
  });

  function markdownLink(targetId: string, label = 'Target'): string {
    return `[${label}](${MELLON_FILE_LINK_SCHEME}${targetId})`;
  }

  it('indexes links on content save and returns them from the backlinks endpoint', async () => {
    const target = await request(app.getHttpServer())
      .post('/files')
      .set(auth())
      .send({ name: 'target.md', type: 'MARKDOWN' })
      .expect(201);
    const targetId = (target.body as FileWithContentDto).id;

    const source = await request(app.getHttpServer())
      .post('/files')
      .set(auth())
      .send({ name: 'source.md', type: 'MARKDOWN' })
      .expect(201);
    const sourceId = (source.body as FileWithContentDto).id;

    await request(app.getHttpServer())
      .patch(`/files/${sourceId}/content`)
      .set(auth())
      .send({
        content: { markdown: markdownLink(targetId) },
        expectedContentVersion: 1,
      })
      .expect(200);

    const backlinks = await request(app.getHttpServer())
      .get(`/files/${targetId}/backlinks`)
      .set(auth())
      .expect(200);

    expect(backlinks.body as FileBacklinkDto[]).toEqual([
      {
        id: sourceId,
        name: 'source.md',
        type: 'MARKDOWN',
        folderId: null,
      },
    ]);
  });

  it('removes index rows when a link is deleted from content', async () => {
    const target = await request(app.getHttpServer())
      .post('/files')
      .set(auth())
      .send({ name: 'unlink-target.md', type: 'MARKDOWN' })
      .expect(201);
    const targetId = (target.body as FileWithContentDto).id;

    const source = await request(app.getHttpServer())
      .post('/files')
      .set(auth())
      .send({ name: 'unlink-source.md', type: 'MARKDOWN' })
      .expect(201);
    const sourceId = (source.body as FileWithContentDto).id;

    await request(app.getHttpServer())
      .patch(`/files/${sourceId}/content`)
      .set(auth())
      .send({
        content: { markdown: markdownLink(targetId) },
        expectedContentVersion: 1,
      })
      .expect(200);

    await request(app.getHttpServer())
      .patch(`/files/${sourceId}/content`)
      .set(auth())
      .send({
        content: { markdown: 'no links here' },
        expectedContentVersion: 2,
      })
      .expect(200);

    const backlinks = await request(app.getHttpServer())
      .get(`/files/${targetId}/backlinks`)
      .set(auth())
      .expect(200);

    expect(backlinks.body).toEqual([]);
  });

  it('does not store links to files in another workspace', async () => {
    const foreignEmail = `e2e-files-foreign-${Date.now()}@test.com`;
    const foreignRegister = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: foreignEmail, password })
      .expect(201);
    const foreignToken = (foreignRegister.body as AuthResponse).accessToken;

    const foreignWorkspace = await request(app.getHttpServer())
      .post('/workspaces')
      .set({ Authorization: `Bearer ${foreignToken}` })
      .send({ name: 'Foreign workspace' })
      .expect(201);
    const foreignWorkspaceId = (foreignWorkspace.body as WorkspaceDto).id;
    const foreignAuth = () => ({
      Authorization: `Bearer ${foreignToken}`,
      'x-workspace-id': foreignWorkspaceId,
    });

    const foreignTarget = await request(app.getHttpServer())
      .post('/files')
      .set(foreignAuth())
      .send({ name: 'foreign-target.md', type: 'MARKDOWN' })
      .expect(201);
    const foreignTargetId = (foreignTarget.body as FileWithContentDto).id;

    const localSource = await request(app.getHttpServer())
      .post('/files')
      .set(auth())
      .send({ name: 'local-source.md', type: 'MARKDOWN' })
      .expect(201);
    const localSourceId = (localSource.body as FileWithContentDto).id;

    await request(app.getHttpServer())
      .patch(`/files/${localSourceId}/content`)
      .set(auth())
      .send({
        content: { markdown: markdownLink(foreignTargetId, 'Foreign') },
        expectedContentVersion: 1,
      })
      .expect(200);

    const leaked = await prisma.fileLink.findFirst({
      where: { sourceFileId: localSourceId, targetFileId: foreignTargetId },
    });
    expect(leaked).toBeNull();

    await request(app.getHttpServer())
      .get(`/files/${foreignTargetId}/backlinks`)
      .set(foreignAuth())
      .expect(200)
      .expect([]);

    const foreignUser = await prisma.user.findUnique({ where: { email: foreignEmail } });
    if (foreignUser) {
      await prisma.workspace.deleteMany({ where: { ownerId: foreignUser.id } });
      await prisma.user.delete({ where: { id: foreignUser.id } });
    }
  });

  it('does not index self-links and excludes them from backlinks', async () => {
    const file = await request(app.getHttpServer())
      .post('/files')
      .set(auth())
      .send({ name: 'self-link.md', type: 'MARKDOWN' })
      .expect(201);
    const fileId = (file.body as FileWithContentDto).id;

    await request(app.getHttpServer())
      .patch(`/files/${fileId}/content`)
      .set(auth())
      .send({
        content: { markdown: markdownLink(fileId, 'Self') },
        expectedContentVersion: 1,
      })
      .expect(200);

    const stored = await prisma.fileLink.findFirst({
      where: { sourceFileId: fileId, targetFileId: fileId },
    });
    expect(stored).toBeNull();

    const backlinks = await request(app.getHttpServer())
      .get(`/files/${fileId}/backlinks`)
      .set(auth())
      .expect(200);

    expect(backlinks.body).toEqual([]);
  });

  it('returns 404 for backlinks on a file outside the workspace', async () => {
    const foreignEmail = `e2e-files-backlinks-404-${Date.now()}@test.com`;
    const foreignRegister = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: foreignEmail, password })
      .expect(201);
    const foreignToken = (foreignRegister.body as AuthResponse).accessToken;

    const foreignWorkspace = await request(app.getHttpServer())
      .post('/workspaces')
      .set({ Authorization: `Bearer ${foreignToken}` })
      .send({ name: 'Other workspace' })
      .expect(201);
    const foreignWorkspaceId = (foreignWorkspace.body as WorkspaceDto).id;

    const foreignTarget = await request(app.getHttpServer())
      .post('/files')
      .set({
        Authorization: `Bearer ${foreignToken}`,
        'x-workspace-id': foreignWorkspaceId,
      })
      .send({ name: 'hidden.md', type: 'MARKDOWN' })
      .expect(201);
    const foreignTargetId = (foreignTarget.body as FileWithContentDto).id;

    await request(app.getHttpServer())
      .get(`/files/${foreignTargetId}/backlinks`)
      .set(auth())
      .expect(404);

    const foreignUser = await prisma.user.findUnique({ where: { email: foreignEmail } });
    if (foreignUser) {
      await prisma.workspace.deleteMany({ where: { ownerId: foreignUser.id } });
      await prisma.user.delete({ where: { id: foreignUser.id } });
    }
  });

  it('rejects unauthenticated backlinks access', async () => {
    await request(app.getHttpServer())
      .get(`/files/00000000-0000-4000-8000-000000000001/backlinks`)
      .expect(401);
  });

  it('allows guests to read backlinks', async () => {
    const target = await request(app.getHttpServer())
      .post('/files')
      .set(auth())
      .send({ name: 'guest-target.md', type: 'MARKDOWN' })
      .expect(201);
    const targetId = (target.body as FileWithContentDto).id;

    const source = await request(app.getHttpServer())
      .post('/files')
      .set(auth())
      .send({ name: 'guest-source.md', type: 'MARKDOWN' })
      .expect(201);
    const sourceId = (source.body as FileWithContentDto).id;

    await request(app.getHttpServer())
      .patch(`/files/${sourceId}/content`)
      .set(auth())
      .send({
        content: { markdown: markdownLink(targetId) },
        expectedContentVersion: 1,
      })
      .expect(200);

    const guestEmail = `e2e-files-guest-${Date.now()}@test.com`;
    const guestRegister = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: guestEmail, password })
      .expect(201);
    const guestUserId = await prisma.user
      .findUnique({ where: { email: guestEmail } })
      .then((user) => user?.id);
    const guestToken = (guestRegister.body as AuthResponse).accessToken;

    if (guestUserId) {
      await prisma.workspaceMember.create({
        data: {
          workspaceId,
          userId: guestUserId,
          role: 'GUEST',
        },
      });
    }

    const backlinks = await request(app.getHttpServer())
      .get(`/files/${targetId}/backlinks`)
      .set({
        Authorization: `Bearer ${guestToken}`,
        'x-workspace-id': workspaceId,
      })
      .expect(200);

    expect(backlinks.body as FileBacklinkDto[]).toEqual([
      {
        id: sourceId,
        name: 'guest-source.md',
        type: 'MARKDOWN',
        folderId: null,
      },
    ]);

    if (guestUserId) {
      await prisma.workspaceMember.deleteMany({
        where: { workspaceId, userId: guestUserId },
      });
      await prisma.user.delete({ where: { id: guestUserId } });
    }
  });

  it('cascades link rows when the target or source file is deleted', async () => {
    const target = await request(app.getHttpServer())
      .post('/files')
      .set(auth())
      .send({ name: 'cascade-target.md', type: 'MARKDOWN' })
      .expect(201);
    const targetId = (target.body as FileWithContentDto).id;

    const source = await request(app.getHttpServer())
      .post('/files')
      .set(auth())
      .send({ name: 'cascade-source.md', type: 'MARKDOWN' })
      .expect(201);
    const sourceId = (source.body as FileWithContentDto).id;

    await request(app.getHttpServer())
      .patch(`/files/${sourceId}/content`)
      .set(auth())
      .send({
        content: { markdown: markdownLink(targetId) },
        expectedContentVersion: 1,
      })
      .expect(200);

    await request(app.getHttpServer()).delete(`/files/${targetId}`).set(auth()).expect(204);

    const afterTargetDelete = await prisma.fileLink.count({
      where: { sourceFileId: sourceId, targetFileId: targetId },
    });
    expect(afterTargetDelete).toBe(0);

    const sourceOnly = await request(app.getHttpServer())
      .post('/files')
      .set(auth())
      .send({ name: 'cascade-source-only.md', type: 'MARKDOWN' })
      .expect(201);
    const sourceOnlyId = (sourceOnly.body as FileWithContentDto).id;

    const targetOnly = await request(app.getHttpServer())
      .post('/files')
      .set(auth())
      .send({ name: 'cascade-target-only.md', type: 'MARKDOWN' })
      .expect(201);
    const targetOnlyId = (targetOnly.body as FileWithContentDto).id;

    await request(app.getHttpServer())
      .patch(`/files/${sourceOnlyId}/content`)
      .set(auth())
      .send({
        content: { markdown: markdownLink(targetOnlyId) },
        expectedContentVersion: 1,
      })
      .expect(200);

    await request(app.getHttpServer()).delete(`/files/${sourceOnlyId}`).set(auth()).expect(204);

    const afterSourceDelete = await prisma.fileLink.count({
      where: { sourceFileId: sourceOnlyId, targetFileId: targetOnlyId },
    });
    expect(afterSourceDelete).toBe(0);
  });

  function noteFileLink(targetId: string, label: string): JsonValue {
    return {
      schemaVersion: 1,
      blocks: [
        {
          type: 'paragraph',
          content: [{ type: 'fileLink', props: { fileId: targetId, text: label } }],
        },
      ],
      assets: {},
    };
  }

  async function fileInFolder(folderId: string, name: string) {
    const listed = await request(app.getHttpServer())
      .get(`/files?folderId=${folderId}`)
      .set(auth())
      .expect(200);
    return (listed.body as FileWithContentDto[]).find((file) => file.name === name);
  }

  it('remaps in-subtree links when duplicating a folder and keeps the link index consistent', async () => {
    const external = await request(app.getHttpServer())
      .post('/files')
      .set(auth())
      .send({ name: 'dup-external.md', type: 'MARKDOWN' })
      .expect(201);
    const externalId = (external.body as FileWithContentDto).id;

    const rootFolder = await request(app.getHttpServer())
      .post('/folders')
      .set(auth())
      .send({ name: 'dup-root' })
      .expect(201);
    const rootFolderId = (rootFolder.body as FolderDto).id;

    const nestedFolder = await request(app.getHttpServer())
      .post('/folders')
      .set(auth())
      .send({ name: 'dup-nested', parentId: rootFolderId })
      .expect(201);
    const nestedFolderId = (nestedFolder.body as FolderDto).id;

    const docB = await request(app.getHttpServer())
      .post('/files')
      .set(auth())
      .send({ name: 'dup-doc-b.md', type: 'MARKDOWN', folderId: nestedFolderId })
      .expect(201);
    const docBId = (docB.body as FileWithContentDto).id;

    const docA = await request(app.getHttpServer())
      .post('/files')
      .set(auth())
      .send({ name: 'dup-doc-a.md', type: 'MARKDOWN', folderId: rootFolderId })
      .expect(201);
    const docAId = (docA.body as FileWithContentDto).id;

    const docNote = await request(app.getHttpServer())
      .post('/files')
      .set(auth())
      .send({ name: 'dup-doc.note', type: 'NOTE', folderId: rootFolderId })
      .expect(201);
    const docNoteId = (docNote.body as FileWithContentDto).id;

    const brokenTargetId = '00000000-0000-4000-8000-000000009999';

    await request(app.getHttpServer())
      .patch(`/files/${docAId}/content`)
      .set(auth())
      .send({
        content: {
          markdown: `${markdownLink(docBId, 'Doc B')} ${markdownLink(externalId, 'External')}`,
        },
        expectedContentVersion: 1,
      })
      .expect(200);

    await request(app.getHttpServer())
      .patch(`/files/${docBId}/content`)
      .set(auth())
      .send({
        content: { markdown: markdownLink(docAId, 'Doc A') },
        expectedContentVersion: 1,
      })
      .expect(200);

    await request(app.getHttpServer())
      .patch(`/files/${docNoteId}/content`)
      .set(auth())
      .send({
        content: noteFileLink(docAId, 'Doc A note'),
        expectedContentVersion: 1,
      })
      .expect(200);

    await request(app.getHttpServer())
      .post('/files')
      .set(auth())
      .send({
        name: 'dup-broken.md',
        type: 'MARKDOWN',
        folderId: rootFolderId,
        content: { markdown: markdownLink(brokenTargetId, 'Missing') },
      })
      .expect(201);

    const duplicated = await request(app.getHttpServer())
      .post(`/files/duplicate-folder/${rootFolderId}`)
      .set(auth())
      .expect(201);
    const copyRootId = (duplicated.body as FolderDto).id;

    const folders = await request(app.getHttpServer()).get('/folders').set(auth()).expect(200);
    const copyNestedId = (folders.body as FolderDto[]).find(
      (folder) => folder.parentId === copyRootId && folder.name === 'dup-nested',
    )?.id;
    expect(copyNestedId).toBeDefined();

    const copyDocA = await fileInFolder(copyRootId, 'dup-doc-a.md');
    const copyDocB = await fileInFolder(copyNestedId!, 'dup-doc-b.md');
    const copyDocNote = await fileInFolder(copyRootId, 'dup-doc.note');
    const copyBroken = await fileInFolder(copyRootId, 'dup-broken.md');
    expect(copyDocA).toBeDefined();
    expect(copyDocB).toBeDefined();
    expect(copyDocNote).toBeDefined();
    expect(copyBroken).toBeDefined();

    const copyDocAFull = await request(app.getHttpServer())
      .get(`/files/${copyDocA!.id}`)
      .set(auth())
      .expect(200);
    const copyDocBFull = await request(app.getHttpServer())
      .get(`/files/${copyDocB!.id}`)
      .set(auth())
      .expect(200);
    const copyDocNoteFull = await request(app.getHttpServer())
      .get(`/files/${copyDocNote!.id}`)
      .set(auth())
      .expect(200);
    const copyBrokenFull = await request(app.getHttpServer())
      .get(`/files/${copyBroken!.id}`)
      .set(auth())
      .expect(200);

    const copyDocAContent = (copyDocAFull.body as FileWithContentDto).content as {
      markdown: string;
    };
    const copyDocBContent = (copyDocBFull.body as FileWithContentDto).content as {
      markdown: string;
    };
    const copyDocNoteContent = (copyDocNoteFull.body as FileWithContentDto).content as {
      blocks: { content: { props: { fileId: string; text: string } }[] }[];
    };
    const copyBrokenContent = (copyBrokenFull.body as FileWithContentDto).content as {
      markdown: string;
    };

    expect(copyDocAContent.markdown).toContain(markdownLink(copyDocB!.id, 'Doc B'));
    expect(copyDocAContent.markdown).toContain(markdownLink(externalId, 'External'));
    expect(copyDocAContent.markdown).not.toContain(docBId);
    expect(copyDocBContent.markdown).toBe(markdownLink(copyDocA!.id, 'Doc A'));
    expect(copyDocBContent.markdown).not.toContain(docAId);
    expect(copyDocNoteContent.blocks[0].content[0].props).toEqual({
      fileId: copyDocA!.id,
      text: 'Doc A note',
    });
    expect(copyBrokenContent.markdown).toBe(markdownLink(brokenTargetId, 'Missing'));

    const copyToOriginal = await prisma.fileLink.count({
      where: {
        sourceFileId: { in: [copyDocA!.id, copyDocB!.id, copyDocNote!.id] },
        targetFileId: { in: [docAId, docBId, docNoteId] },
      },
    });
    expect(copyToOriginal).toBe(0);

    const copyInternalLinks = await prisma.fileLink.findMany({
      where: {
        sourceFileId: { in: [copyDocA!.id, copyDocB!.id, copyDocNote!.id] },
        targetFileId: { in: [copyDocA!.id, copyDocB!.id, copyDocNote!.id] },
      },
      orderBy: [{ sourceFileId: 'asc' }, { targetFileId: 'asc' }],
    });
    expect(copyInternalLinks).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ sourceFileId: copyDocA!.id, targetFileId: copyDocB!.id }),
        expect.objectContaining({ sourceFileId: copyDocB!.id, targetFileId: copyDocA!.id }),
        expect.objectContaining({ sourceFileId: copyDocNote!.id, targetFileId: copyDocA!.id }),
      ]),
    );
    expect(copyInternalLinks).toHaveLength(3);

    const externalLink = await prisma.fileLink.findFirst({
      where: { sourceFileId: copyDocA!.id, targetFileId: externalId },
    });
    expect(externalLink).not.toBeNull();

    const brokenLink = await prisma.fileLink.findFirst({
      where: { sourceFileId: copyBroken!.id, targetFileId: brokenTargetId },
    });
    expect(brokenLink).toBeNull();

    const originalDocABacklinks = await request(app.getHttpServer())
      .get(`/files/${docAId}/backlinks`)
      .set(auth())
      .expect(200);
    expect(originalDocABacklinks.body as FileBacklinkDto[]).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: docBId }),
        expect.objectContaining({ id: docNoteId }),
      ]),
    );
    expect(
      (originalDocABacklinks.body as FileBacklinkDto[]).some(
        (entry) => entry.id === copyDocB!.id || entry.id === copyDocNote!.id,
      ),
    ).toBe(false);

    const copyDocABacklinks = await request(app.getHttpServer())
      .get(`/files/${copyDocA!.id}/backlinks`)
      .set(auth())
      .expect(200);
    expect(copyDocABacklinks.body as FileBacklinkDto[]).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: copyDocB!.id }),
        expect.objectContaining({ id: copyDocNote!.id }),
      ]),
    );
  });
});
