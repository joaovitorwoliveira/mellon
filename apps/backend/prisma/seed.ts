import 'dotenv/config';
import bcrypt from 'bcrypt';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';

const ADMIN_EMAIL = 'admin@mellon.dev';
const ADMIN_PASSWORD = 'admin1234';
const DEMO_EMAIL = 'demo@mellon.dev';
const DEMO_PASSWORD = 'demo1234';
const INVITED_EMAIL = 'invited@mellon.dev';
const WORKSPACE_NAME = 'Dev Workspace';
const BCRYPT_ROUNDS = 12;

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error('DATABASE_URL is not set');
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });

  const adminHash = await bcrypt.hash(ADMIN_PASSWORD, BCRYPT_ROUNDS);
  const demoHash = await bcrypt.hash(DEMO_PASSWORD, BCRYPT_ROUNDS);

  const admin = await prisma.user.upsert({
    where: { email: ADMIN_EMAIL },
    update: {},
    create: {
      email: ADMIN_EMAIL,
      passwordHash: adminHash,
      role: 'ADMIN',
      plan: 'PAID',
    },
  });

  const demo = await prisma.user.upsert({
    where: { email: DEMO_EMAIL },
    update: {},
    create: {
      email: DEMO_EMAIL,
      passwordHash: demoHash,
      role: 'USER',
      plan: 'FREE',
    },
  });

  let workspace = await prisma.workspace.findFirst({
    where: { ownerId: admin.id, name: WORKSPACE_NAME },
  });

  if (!workspace) {
    workspace = await prisma.workspace.create({
      data: { name: WORKSPACE_NAME, ownerId: admin.id },
    });
  }

  await prisma.workspaceMember.upsert({
    where: { workspaceId_userId: { workspaceId: workspace.id, userId: admin.id } },
    update: {},
    create: { workspaceId: workspace.id, userId: admin.id },
  });

  await prisma.workspaceMember.upsert({
    where: { workspaceId_userId: { workspaceId: workspace.id, userId: demo.id } },
    update: {},
    create: { workspaceId: workspace.id, userId: demo.id },
  });

  const notesFolder = await prisma.folder.upsert({
    where: { id: '00000000-0000-0000-0000-000000000001' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000001',
      name: 'Notes',
      workspaceId: workspace.id,
      createdById: admin.id,
      parentId: null,
      sortOrder: 0,
    },
  });

  await prisma.folder.upsert({
    where: { id: '00000000-0000-0000-0000-000000000002' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000002',
      name: 'Projects',
      workspaceId: workspace.id,
      createdById: admin.id,
      parentId: null,
      sortOrder: 1,
    },
  });

  await prisma.file.upsert({
    where: { id: '00000000-0000-0000-0000-000000000010' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000010',
      name: 'Welcome',
      type: 'MARKDOWN',
      workspaceId: workspace.id,
      createdById: admin.id,
      folderId: notesFolder.id,
      content: { doc: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Welcome to Mellon!' }] }] } },
      sortOrder: 0,
    },
  });

  await prisma.file.upsert({
    where: { id: '00000000-0000-0000-0000-000000000011' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000011',
      name: 'Todo',
      type: 'TEXT',
      workspaceId: workspace.id,
      createdById: admin.id,
      folderId: notesFolder.id,
      content: { text: '- [ ] Build Mellon\n- [ ] Ship Slice 6' },
      sortOrder: 1,
    },
  });

  await prisma.file.upsert({
    where: { id: '00000000-0000-0000-0000-000000000012' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000012',
      name: 'Architecture',
      type: 'CANVAS',
      workspaceId: workspace.id,
      createdById: admin.id,
      folderId: null,
      content: { elements: [], appState: {}, files: {} },
      sortOrder: 0,
    },
  });

  const existingInvite = await prisma.invitation.findFirst({
    where: { workspaceId: workspace.id, email: INVITED_EMAIL, status: 'PENDING' },
  });

  if (!existingInvite) {
    await prisma.invitation.create({
      data: {
        workspaceId: workspace.id,
        email: INVITED_EMAIL,
        invitedById: admin.id,
        status: 'PENDING',
      },
    });
  }

  await prisma.$disconnect();

  console.log('\n🌱 Seed complete\n');
  console.log('┌─────────────────────────────────────────┐');
  console.log('│ Workspace: ' + WORKSPACE_NAME.padEnd(29) + '│');
  console.log('├─────────────────────────────────────────┤');
  console.log('│ Admin  ' + ADMIN_EMAIL.padEnd(33) + '│');
  console.log('│        password: ' + ADMIN_PASSWORD.padEnd(23) + '│');
  console.log('├─────────────────────────────────────────┤');
  console.log('│ Demo   ' + DEMO_EMAIL.padEnd(33) + '│');
  console.log('│        password: ' + DEMO_PASSWORD.padEnd(23) + '│');
  console.log('├─────────────────────────────────────────┤');
  console.log('│ Pending invite → ' + INVITED_EMAIL.padEnd(22) + '│');
  console.log('└─────────────────────────────────────────┘\n');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
