import app from './app.js';
import { assertRequiredEnv, env } from './config/env.js';
import { prisma } from './config/prisma.js';

async function startServer() {
  assertRequiredEnv();

  await prisma.$connect();

  const server = app.listen(env.port, () => {
    console.log(`MediCare API listening on http://localhost:${env.port}`);
  });

  const shutdown = async (signal) => {
    console.log(`${signal} received, shutting down MediCare API...`);
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch(async (err) => {
  console.error('Failed to start MediCare API:', err.message);
  await prisma.$disconnect().catch(() => {});
  process.exit(1);
});
