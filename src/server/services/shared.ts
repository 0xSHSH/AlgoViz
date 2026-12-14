import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { ApiError } from "../api";

export type Tx = Prisma.TransactionClient;

/**
 * Runs `fn` in a transaction holding a per-user advisory lock. Cap checks ("at most 50 saved
 * arrays") are then race-free: two concurrent creates for the same user are serialised.
 */
export async function withUserLock<T>(db: PrismaClient, userId: string, fn: (tx: Tx) => Promise<T>): Promise<T> {
  return db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}))`;
    return fn(tx);
  });
}

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

export function toPage<T extends { id: string }>(rows: T[], limit: number): Page<T> {
  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : rows;
  return { items, nextCursor: hasMore ? (items[items.length - 1] as T).id : null };
}

export function badCursor(): ApiError {
  return new ApiError(400, "invalid_cursor", "The cursor is not valid.");
}
