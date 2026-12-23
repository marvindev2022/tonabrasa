import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { hash } from '@node-rs/argon2';
import { PrismaPg } from '@prisma/adapter-pg';
import { z } from 'zod';
import { PrismaClient } from '../generated/prisma/client.js';

const [storeId, email, name] = z
  .tuple([z.uuid(), z.string().toLowerCase().pipe(z.email()), z.string().trim().min(2).max(80)])
  .parse(process.argv.slice(2));

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

await prisma.storeClient.findUniqueOrThrow({ where: { id: storeId } });
const password = randomBytes(18).toString('base64url');
await prisma.user.create({
  data: { storeId, email, name, role: 'store_admin', passwordHash: await hash(password) },
});
await prisma.$disconnect();

process.stdout.write(`Admin created. Password (shown only once): ${password}\n`);
