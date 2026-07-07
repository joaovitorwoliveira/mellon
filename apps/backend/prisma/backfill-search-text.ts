import 'dotenv/config';

import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';

import { computeSearchText, type JsonValue } from '@mellon/shared';

async function main(): Promise<void> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is not set');
  }
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

  const files = await prisma.file.findMany({
    where: { searchText: null },
    select: { id: true, type: true, content: true },
  });

  for (const file of files) {
    const searchText = computeSearchText(file.type, file.content as JsonValue);
    await prisma.$executeRaw`UPDATE "File" SET "searchText" = ${searchText} WHERE id = ${file.id}::uuid`;
  }

  console.log(`Backfilled searchText for ${files.length} file(s).`);
  await prisma.$disconnect();
}

void main();
