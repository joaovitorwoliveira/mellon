import 'dotenv/config';

import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const BCRYPT_ROUNDS = 12;
const DEFAULT_ADMIN_EMAIL = 'admin@mellon.dev';

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error('DATABASE_URL is not set');

  const email = process.env.SEED_ADMIN_EMAIL ?? DEFAULT_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!password) {
    throw new Error(
      'SEED_ADMIN_PASSWORD is not set — refusing to seed an admin with a default password',
    );
  }

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  const admin = await prisma.user.upsert({
    where: { email },
    update: { passwordHash, role: 'ADMIN', plan: 'PAID', emailVerifiedAt: new Date() },
    create: { email, passwordHash, role: 'ADMIN', plan: 'PAID', emailVerifiedAt: new Date() },
  });

  await prisma.$disconnect();

  console.log(`Admin ready: ${admin.email} (role=${admin.role}, plan=${admin.plan})`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
