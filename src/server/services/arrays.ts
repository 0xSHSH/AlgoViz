import type { PrismaClient } from "@/generated/prisma/client";
import { LIMITS, type CreateArrayInput } from "@/lib/schemas";
import { ApiError } from "../api";
import { badCursor, toPage, withUserLock } from "./shared";

export interface SavedArrayDto {
  id: string;
  name: string;
  values: number[];
  createdAt: string;
}

const dto = (r: { id: string; name: string; values: number[]; createdAt: Date }): SavedArrayDto => ({
  id: r.id,
  name: r.name,
  values: r.values,
  createdAt: r.createdAt.toISOString(),
});

export async function listArrays(db: PrismaClient, userId: string, opts: { limit: number; cursor?: string }) {
  if (opts.cursor && !(await db.savedArray.findFirst({ where: { id: opts.cursor, userId }, select: { id: true } }))) throw badCursor();
  const rows = await db.savedArray.findMany({
    where: { userId },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: opts.limit + 1,
    ...(opts.cursor ? { cursor: { id: opts.cursor }, skip: 1 } : {}),
  });
  const page = toPage(rows, opts.limit);
  return { items: page.items.map(dto), nextCursor: page.nextCursor };
}

export async function createArray(db: PrismaClient, userId: string, input: CreateArrayInput): Promise<SavedArrayDto> {
  return withUserLock(db, userId, async (tx) => {
    if ((await tx.savedArray.count({ where: { userId } })) >= LIMITS.arrays) {
      throw new ApiError(409, "limit_reached", `You can save at most ${LIMITS.arrays} arrays. Delete one first.`);
    }
    if (await tx.savedArray.findUnique({ where: { userId_name: { userId, name: input.name } }, select: { id: true } })) {
      throw new ApiError(409, "conflict", "You already have a saved array with that name.");
    }
    return dto(await tx.savedArray.create({ data: { userId, name: input.name, values: input.values } }));
  });
}

/** Deleting someone else's row looks exactly like deleting a row that does not exist. */
export async function deleteArray(db: PrismaClient, userId: string, id: string): Promise<void> {
  const r = await db.savedArray.deleteMany({ where: { id, userId } });
  if (r.count === 0) throw new ApiError(404, "not_found", "Not found");
}
