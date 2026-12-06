import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis;

// Reuse a single PrismaClient instance across --watch restarts in development.
export const prisma =
  globalForPrisma.__medicarePrisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.__medicarePrisma = prisma;
}
