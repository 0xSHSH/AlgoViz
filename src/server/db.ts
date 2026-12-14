import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { readServerEnv } from "./env";

type Holder = { client?: PrismaClient; url?: string };
const globalForDb = globalThis as unknown as { __algovizDb?: Holder };

/**
 * Lazily creates one PrismaClient per process (and per URL). Short timeouts mean a missing database
 * fails fast, so pages can fall back to guest mode instead of hanging.
 */
export function getDb(): PrismaClient {
  const env = readServerEnv();
  if (!env.databaseUrl) throw new DatabaseUnavailableError("DATABASE_URL is not set");
  const holder = (globalForDb.__algovizDb ??= {});
  if (!holder.client || holder.url !== env.databaseUrl) {
    const adapter = new PrismaPg({ connectionString: env.databaseUrl, max: 5, connectionTimeoutMillis: 3000, idleTimeoutMillis: 30_000 });
    holder.client = new PrismaClient({ adapter });
    holder.url = env.databaseUrl;
  }
  return holder.client;
}

export class DatabaseUnavailableError extends Error {
  constructor(message = "The database is unavailable") {
    super(message);
    this.name = "DatabaseUnavailableError";
  }
}

export async function disconnectDb(): Promise<void> {
  const holder = globalForDb.__algovizDb;
  if (holder?.client) await holder.client.$disconnect();
  if (holder) {
    holder.client = undefined;
    holder.url = undefined;
  }
}
