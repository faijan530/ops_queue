
import { PrismaClient } from "@prisma/client";
import seed from "../seed.json";

const globalForPrisma = globalThis as {
  prisma?: PrismaClient;
};

const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

async function seedDatabase() {
  await prisma.$transaction([
    prisma.agent.createMany({
      data: seed.agents,
      skipDuplicates: true,
    }),

    prisma.request.createMany({
      data: seed.requests.map((request) => ({
        ...request,
        createdAt: new Date(request.createdAt),
      })),
      skipDuplicates: true,
    }),
  ]);
}

let seedPromise: Promise<void> | undefined;

export async function getDb() {
  if (!seedPromise) {
    seedPromise = seedDatabase().catch((error) => {
      seedPromise = undefined;
      throw error;
    });
  }

  await seedPromise;

  return prisma;
}
