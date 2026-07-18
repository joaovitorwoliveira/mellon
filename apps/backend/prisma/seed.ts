import 'dotenv/config';

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, WorkspaceRole } from '@prisma/client';
import bcrypt from 'bcrypt';

import { applyWorkspaceStarterKit } from '../src/modules/workspaces/core/starter-kit/apply-workspace-starter-kit';
import {
  buildArchitectureCanvasContent,
  DEV_HQ_WELCOME_MARKDOWN,
  DEV_INBOX_MARKDOWN,
} from './seeds/demo-content';

const PREVIEW_MARKDOWN = readFileSync(join(__dirname, 'seeds', 'preview.md'), 'utf8');

const ADMIN_EMAIL = 'admin@mellon.dev';
const ADMIN_PASSWORD = 'admin1234';
const DEMO_EMAIL = 'demo@mellon.dev';
const DEMO_PASSWORD = 'demo1234';
const ALEX_EMAIL = 'alex@mellon.dev';
const ALEX_PASSWORD = 'alex1234';
const INVITED_EMAIL = 'invited@mellon.dev';
const PAID_EMAIL = 'paid@mellon.dev';
const PAID_PASSWORD = 'paid1234';
const BCRYPT_ROUNDS = 12;

const WORKSPACES = {
  hq: { name: 'Mellon HQ', id: '00000000-0000-4000-8000-000000000100' },
  acme: { name: 'Acme Corp', id: '00000000-0000-4000-8000-000000000101' },
  sideLab: { name: 'Side Lab', id: '00000000-0000-4000-8000-000000000102' },
} as const;

const IDS = {
  folderNotes: '00000000-0000-4000-8000-000000000001',
  fileWelcome: '00000000-0000-4000-8000-000000000010',
  filePreview: '00000000-0000-4000-8000-000000000011',
  fileInbox: '00000000-0000-4000-8000-000000000012',
  fileArchitecture: '00000000-0000-4000-8000-000000000013',
} as const;

type SeedFile = {
  id: string;
  name: string;
  type: 'MARKDOWN' | 'CANVAS';
  folderId: string | null;
  content: object;
  sortOrder: number;
};

async function seedFile(
  prisma: PrismaClient,
  workspaceId: string,
  createdById: string,
  file: SeedFile,
) {
  await prisma.file.upsert({
    where: { id: file.id },
    update: {
      name: file.name,
      type: file.type,
      folderId: file.folderId,
      content: file.content,
      sortOrder: file.sortOrder,
    },
    create: {
      id: file.id,
      name: file.name,
      type: file.type,
      workspaceId,
      createdById,
      folderId: file.folderId,
      content: file.content,
      sortOrder: file.sortOrder,
    },
  });
}

async function upsertWorkspace(prisma: PrismaClient, id: string, name: string, ownerId: string) {
  return prisma.workspace.upsert({
    where: { id },
    update: { name, ownerId },
    create: { id, name, ownerId },
  });
}

async function upsertMember(
  prisma: PrismaClient,
  workspaceId: string,
  userId: string,
  role: WorkspaceRole = 'MEMBER',
) {
  await prisma.workspaceMember.upsert({
    where: { workspaceId_userId: { workspaceId, userId } },
    update: { role },
    create: { workspaceId, userId, role },
  });
}

async function seedHqWorkspace(
  prisma: PrismaClient,
  workspaceId: string,
  adminId: string,
  demoId: string,
  alexId: string,
) {
  const notesFolder = await prisma.folder.upsert({
    where: { id: IDS.folderNotes },
    update: { name: 'Notes', sortOrder: 0 },
    create: {
      id: IDS.folderNotes,
      name: 'Notes',
      workspaceId,
      createdById: adminId,
      parentId: null,
      sortOrder: 0,
    },
  });

  await applyWorkspaceStarterKit(prisma, {
    workspaceId,
    createdById: adminId,
    sortOrder: 1,
  });

  const hqFiles: SeedFile[] = [
    {
      id: IDS.fileWelcome,
      name: 'Welcome.md',
      type: 'MARKDOWN',
      folderId: notesFolder.id,
      content: { markdown: DEV_HQ_WELCOME_MARKDOWN },
      sortOrder: 0,
    },
    {
      id: IDS.filePreview,
      name: 'preview.md',
      type: 'MARKDOWN',
      folderId: notesFolder.id,
      content: { markdown: PREVIEW_MARKDOWN },
      sortOrder: 1,
    },
    {
      id: IDS.fileInbox,
      name: 'Inbox.md',
      type: 'MARKDOWN',
      folderId: null,
      content: { markdown: DEV_INBOX_MARKDOWN },
      sortOrder: 0,
    },
    {
      id: IDS.fileArchitecture,
      name: 'Architecture.canvas',
      type: 'CANVAS',
      folderId: null,
      content: buildArchitectureCanvasContent(),
      sortOrder: 1,
    },
  ];

  for (const file of hqFiles) {
    await seedFile(prisma, workspaceId, adminId, file);
  }

  await upsertMember(prisma, workspaceId, adminId, 'OWNER');
  await upsertMember(prisma, workspaceId, demoId, 'MEMBER');
  await upsertMember(prisma, workspaceId, alexId, 'GUEST');

  const existingInvite = await prisma.invitation.findFirst({
    where: { workspaceId, email: INVITED_EMAIL, status: 'PENDING' },
  });

  if (!existingInvite) {
    await prisma.invitation.create({
      data: {
        workspaceId,
        email: INVITED_EMAIL,
        invitedById: adminId,
        status: 'PENDING',
      },
    });
  }
}

async function seedStarterWorkspace(
  prisma: PrismaClient,
  workspaceId: string,
  ownerId: string,
  adminId: string,
  extraMember?: { userId: string; role: WorkspaceRole },
) {
  await applyWorkspaceStarterKit(prisma, {
    workspaceId,
    createdById: ownerId,
  });

  await upsertMember(prisma, workspaceId, ownerId, 'OWNER');
  await upsertMember(prisma, workspaceId, adminId, 'MEMBER');

  if (extraMember) {
    await upsertMember(prisma, workspaceId, extraMember.userId, extraMember.role);
  }
}

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error('DATABASE_URL is not set');
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });

  const [adminHash, demoHash, alexHash, paidHash] = await Promise.all([
    bcrypt.hash(ADMIN_PASSWORD, BCRYPT_ROUNDS),
    bcrypt.hash(DEMO_PASSWORD, BCRYPT_ROUNDS),
    bcrypt.hash(ALEX_PASSWORD, BCRYPT_ROUNDS),
    bcrypt.hash(PAID_PASSWORD, BCRYPT_ROUNDS),
  ]);

  const admin = await prisma.user.upsert({
    where: { email: ADMIN_EMAIL },
    update: { emailVerifiedAt: new Date() },
    create: {
      email: ADMIN_EMAIL,
      passwordHash: adminHash,
      role: 'ADMIN',
      plan: 'PAID',
      emailVerifiedAt: new Date(),
    },
  });

  const demo = await prisma.user.upsert({
    where: { email: DEMO_EMAIL },
    update: { emailVerifiedAt: new Date() },
    create: {
      email: DEMO_EMAIL,
      passwordHash: demoHash,
      role: 'USER',
      plan: 'FREE',
      emailVerifiedAt: new Date(),
    },
  });

  const alex = await prisma.user.upsert({
    where: { email: ALEX_EMAIL },
    update: { emailVerifiedAt: new Date() },
    create: {
      email: ALEX_EMAIL,
      passwordHash: alexHash,
      role: 'USER',
      plan: 'FREE',
      emailVerifiedAt: new Date(),
    },
  });

  await prisma.user.upsert({
    where: { email: PAID_EMAIL },
    update: { plan: 'PAID', emailVerifiedAt: new Date() },
    create: {
      email: PAID_EMAIL,
      passwordHash: paidHash,
      role: 'USER',
      plan: 'PAID',
      emailVerifiedAt: new Date(),
    },
  });

  const hq = await upsertWorkspace(prisma, WORKSPACES.hq.id, WORKSPACES.hq.name, admin.id);
  await seedHqWorkspace(prisma, hq.id, admin.id, demo.id, alex.id);

  const acme = await upsertWorkspace(prisma, WORKSPACES.acme.id, WORKSPACES.acme.name, demo.id);
  await seedStarterWorkspace(prisma, acme.id, demo.id, admin.id);

  const sideLab = await upsertWorkspace(
    prisma,
    WORKSPACES.sideLab.id,
    WORKSPACES.sideLab.name,
    alex.id,
  );
  await seedStarterWorkspace(prisma, sideLab.id, alex.id, admin.id, {
    userId: demo.id,
    role: 'GUEST',
  });

  await prisma.$disconnect();

  console.log('\n🌱 Seed complete\n');
  console.log('┌─────────────────────────────────────────┐');
  console.log('│ Workspaces                              │');
  console.log('├─────────────────────────────────────────┤');
  console.log('│ ' + WORKSPACES.hq.name.padEnd(39) + '│');
  console.log('│ ' + WORKSPACES.acme.name.padEnd(39) + '│');
  console.log('│ ' + WORKSPACES.sideLab.name.padEnd(39) + '│');
  console.log('├─────────────────────────────────────────┤');
  console.log('│ Admin  ' + ADMIN_EMAIL.padEnd(33) + '│');
  console.log('│        password: ' + ADMIN_PASSWORD.padEnd(23) + '│');
  console.log('├─────────────────────────────────────────┤');
  console.log('│ Demo   ' + DEMO_EMAIL.padEnd(33) + '│');
  console.log('│        password: ' + DEMO_PASSWORD.padEnd(23) + '│');
  console.log('├─────────────────────────────────────────┤');
  console.log('│ Alex   ' + ALEX_EMAIL.padEnd(33) + '│');
  console.log('│        password: ' + ALEX_PASSWORD.padEnd(23) + '│');
  console.log('├─────────────────────────────────────────┤');
  console.log('│ Paid   ' + PAID_EMAIL.padEnd(33) + '│');
  console.log('│        password: ' + PAID_PASSWORD.padEnd(23) + '│');
  console.log('├─────────────────────────────────────────┤');
  console.log('│ Pending invite → ' + INVITED_EMAIL.padEnd(22) + '│');
  console.log('└─────────────────────────────────────────┘\n');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
