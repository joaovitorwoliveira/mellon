import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import bcrypt from 'bcrypt';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';

const MOC_MARKDOWN = readFileSync(join(__dirname, 'seeds', 'moc.md'), 'utf8');

const ADMIN_EMAIL = 'admin@mellon.dev';
const ADMIN_PASSWORD = 'admin1234';
const DEMO_EMAIL = 'demo@mellon.dev';
const DEMO_PASSWORD = 'demo1234';
const INVITED_EMAIL = 'invited@mellon.dev';
const WORKSPACE_NAME = 'Dev Workspace';
const BCRYPT_ROUNDS = 12;

const IDS = {
  folderNotes: '00000000-0000-4000-8000-000000000001',
  folderProjects: '00000000-0000-4000-8000-000000000002',
  folderMellon: '00000000-0000-4000-8000-000000000003',
  folderReference: '00000000-0000-4000-8000-000000000004',
  folderMoCs: '00000000-0000-4000-8000-000000000005',
  fileWelcome: '00000000-0000-4000-8000-000000000010',
  fileTodo: '00000000-0000-4000-8000-000000000011',
  fileIdeas: '00000000-0000-4000-8000-000000000012',
  fileRoadmap: '00000000-0000-4000-8000-000000000013',
  fileSprintNotes: '00000000-0000-4000-8000-000000000014',
  fileSideProjects: '00000000-0000-4000-8000-000000000015',
  fileCheatsheet: '00000000-0000-4000-8000-000000000016',
  fileLinks: '00000000-0000-4000-8000-000000000017',
  fileInbox: '00000000-0000-4000-8000-000000000018',
  fileArchitecture: '00000000-0000-4000-8000-000000000019',
  fileMoc: '00000000-0000-4000-8000-00000000001a',
} as const;

function canvasText(id: string, x: number, y: number, text: string, fontSize = 20) {
  return {
    type: 'text',
    version: 1,
    versionNonce: 1,
    isDeleted: false,
    id,
    fillStyle: 'solid',
    strokeWidth: 1,
    strokeStyle: 'solid',
    roughness: 1,
    opacity: 100,
    angle: 0,
    x,
    y,
    strokeColor: '#1e1e1e',
    backgroundColor: 'transparent',
    width: 220,
    height: fontSize + 8,
    seed: 1,
    groupIds: [] as string[],
    frameId: null,
    roundness: null,
    boundElements: null,
    updated: 1,
    link: null,
    locked: false,
    fontSize,
    fontFamily: 1,
    text,
    textAlign: 'left',
    verticalAlign: 'top',
    containerId: null,
    originalText: text,
    lineHeight: 1.25,
  };
}

function canvasRect(id: string, x: number, y: number, width: number, height: number) {
  return {
    type: 'rectangle',
    version: 1,
    versionNonce: 1,
    isDeleted: false,
    id,
    fillStyle: 'solid',
    strokeWidth: 2,
    strokeStyle: 'solid',
    roughness: 1,
    opacity: 100,
    angle: 0,
    x,
    y,
    strokeColor: '#1971c2',
    backgroundColor: '#d0ebff',
    width,
    height,
    seed: 1,
    groupIds: [] as string[],
    frameId: null,
    roundness: { type: 3 },
    boundElements: null,
    updated: 1,
    link: null,
    locked: false,
  };
}

const ARCHITECTURE_CANVAS = {
  elements: [
    canvasRect('canvas-rect-frontend', 80, 120, 180, 90),
    canvasText('canvas-text-frontend', 110, 150, 'Frontend (React)'),
    canvasRect('canvas-rect-backend', 360, 120, 180, 90),
    canvasText('canvas-text-backend', 400, 150, 'Backend (NestJS)'),
    canvasRect('canvas-rect-db', 220, 300, 180, 90),
    canvasText('canvas-text-db', 270, 330, 'Postgres'),
    canvasText('canvas-text-title', 220, 40, 'Mellon stack', 28),
  ],
  appState: { viewBackgroundColor: '#ffffff' },
  files: {},
};

type SeedFile = {
  id: string;
  name: string;
  type: 'TEXT' | 'MARKDOWN' | 'CANVAS';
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
    where: { id: IDS.folderNotes },
    update: { name: 'Notes', sortOrder: 0 },
    create: {
      id: IDS.folderNotes,
      name: 'Notes',
      workspaceId: workspace.id,
      createdById: admin.id,
      parentId: null,
      sortOrder: 0,
    },
  });

  const projectsFolder = await prisma.folder.upsert({
    where: { id: IDS.folderProjects },
    update: { name: 'Projects', sortOrder: 1 },
    create: {
      id: IDS.folderProjects,
      name: 'Projects',
      workspaceId: workspace.id,
      createdById: admin.id,
      parentId: null,
      sortOrder: 1,
    },
  });

  const mellonFolder = await prisma.folder.upsert({
    where: { id: IDS.folderMellon },
    update: { name: 'Mellon', parentId: projectsFolder.id, sortOrder: 0 },
    create: {
      id: IDS.folderMellon,
      name: 'Mellon',
      workspaceId: workspace.id,
      createdById: admin.id,
      parentId: projectsFolder.id,
      sortOrder: 0,
    },
  });

  const referenceFolder = await prisma.folder.upsert({
    where: { id: IDS.folderReference },
    update: { name: 'Reference', sortOrder: 2 },
    create: {
      id: IDS.folderReference,
      name: 'Reference',
      workspaceId: workspace.id,
      createdById: admin.id,
      parentId: null,
      sortOrder: 2,
    },
  });

  const mocsFolder = await prisma.folder.upsert({
    where: { id: IDS.folderMoCs },
    update: { name: 'MoCs', sortOrder: 3 },
    create: {
      id: IDS.folderMoCs,
      name: 'MoCs',
      workspaceId: workspace.id,
      createdById: admin.id,
      parentId: null,
      sortOrder: 3,
    },
  });

  const welcomeContent = {
    markdown:
      '# Welcome to Mellon\n\nA personal knowledge workspace for notes, docs, and canvases.\n\n## Quick start\n\n- Browse the folder tree on the left\n- Open **Architecture** canvas at the workspace root\n- Try markdown, plain text, and canvas file types',
  };

  const todoContent = {
    text: 'Today\n- [ ] Review roadmap\n- [ ] Sketch canvas layout\n- [ ] Ship Docker workflow\n\nLater\n- [ ] Invite a teammate\n- [ ] Try command palette (Cmd+K)',
  };

  const ideasContent = {
    markdown:
      '# Ideas\n\n- Workspace templates for new users\n- Backlinks between markdown files\n- Shared canvas comments\n- Mobile-friendly tree navigation',
  };

  const roadmapContent = {
    markdown:
      '# Mellon roadmap\n\n## Done\n- Auth and workspaces\n- Folder tree and file CRUD\n- Markdown, text, and canvas editors\n\n## Next\n- Search across files\n- Workspace settings polish\n- Docker-first local setup',
  };

  const sprintContent = {
    text: 'Sprint focus\n\n1. Docker up/down scripts\n2. Seed data refresh\n3. Login via nginx /api proxy\n\nDemo logins:\nadmin@mellon.dev / admin1234\ndemo@mellon.dev / demo1234',
  };

  const sideProjectsContent = {
    markdown:
      '# Side projects\n\n| Project | Status |\n| --- | --- |\n| Mellon | active |\n| Portfolio site | paused |\n| CLI tooling | idea |',
  };

  const cheatsheetContent = {
    markdown:
      '# Cheatsheet\n\n```bash\npnpm docker:dev   # start full stack\npnpm docker:down  # stop everything\npnpm dev          # host dev (db in Docker)\n```\n\n**Ports (Docker):** frontend `:8080`, backend `:3000`, Postgres `:5432`',
  };

  const linksContent = {
    text: 'Useful links\n\nDocs: ./Cheatsheet.md\nCanvas: ./Architecture.canvas (workspace root)\nRepo README: see mellon monorepo',
  };

  const inboxContent = {
    text: 'Inbox — quick captures land here before sorting into Notes or Projects.',
  };

  const mocContent = { markdown: MOC_MARKDOWN };

  const demoFiles: SeedFile[] = [
    {
      id: IDS.fileWelcome,
      name: 'Welcome.md',
      type: 'MARKDOWN',
      folderId: notesFolder.id,
      content: welcomeContent,
      sortOrder: 0,
    },
    {
      id: IDS.fileTodo,
      name: 'Todo.txt',
      type: 'TEXT',
      folderId: notesFolder.id,
      content: todoContent,
      sortOrder: 1,
    },
    {
      id: IDS.fileIdeas,
      name: 'Ideas.md',
      type: 'MARKDOWN',
      folderId: notesFolder.id,
      content: ideasContent,
      sortOrder: 2,
    },
    {
      id: IDS.fileRoadmap,
      name: 'Roadmap.md',
      type: 'MARKDOWN',
      folderId: mellonFolder.id,
      content: roadmapContent,
      sortOrder: 0,
    },
    {
      id: IDS.fileSprintNotes,
      name: 'Sprint notes.txt',
      type: 'TEXT',
      folderId: mellonFolder.id,
      content: sprintContent,
      sortOrder: 1,
    },
    {
      id: IDS.fileSideProjects,
      name: 'Side projects.md',
      type: 'MARKDOWN',
      folderId: projectsFolder.id,
      content: sideProjectsContent,
      sortOrder: 1,
    },
    {
      id: IDS.fileCheatsheet,
      name: 'Cheatsheet.md',
      type: 'MARKDOWN',
      folderId: referenceFolder.id,
      content: cheatsheetContent,
      sortOrder: 0,
    },
    {
      id: IDS.fileLinks,
      name: 'Links.txt',
      type: 'TEXT',
      folderId: referenceFolder.id,
      content: linksContent,
      sortOrder: 1,
    },
    {
      id: IDS.fileInbox,
      name: 'Inbox.txt',
      type: 'TEXT',
      folderId: null,
      content: inboxContent,
      sortOrder: 0,
    },
    {
      id: IDS.fileArchitecture,
      name: 'Architecture.canvas',
      type: 'CANVAS',
      folderId: null,
      content: ARCHITECTURE_CANVAS,
      sortOrder: 1,
    },
    {
      id: IDS.fileMoc,
      name: 'moc.md',
      type: 'MARKDOWN',
      folderId: mocsFolder.id,
      content: mocContent,
      sortOrder: 0,
    },
  ];

  for (const file of demoFiles) {
    await seedFile(prisma, workspace.id, admin.id, file);
  }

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
