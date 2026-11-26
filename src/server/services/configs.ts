import type { PrismaClient } from "@/generated/prisma/client";
import { createConfigSchema, LIMITS, type ConfigModuleName, type CreateConfigInput } from "@/lib/schemas";
import { ApiError } from "../api";
import { badCursor, toPage, withUserLock } from "./shared";

export interface SavedConfigDto {
  id: string;
  name: string;
  module: ConfigModuleName;
  config: unknown;
  createdAt: string;
}

const dto = (r: { id: string; name: string; module: string; config: unknown; createdAt: Date }): SavedConfigDto => ({
  id: r.id,
  name: r.name,
  module: r.module as ConfigModuleName,
  config: r.config,
  createdAt: r.createdAt.toISOString(),
});

export async function listConfigs(db: PrismaClient, userId: string, opts: { limit: number; cursor?: string; module?: ConfigModuleName }) {
  if (opts.cursor && !(await db.savedConfig.findFirst({ where: { id: opts.cursor, userId }, select: { id: true } }))) throw badCursor();
  const rows = await db.savedConfig.findMany({
    where: { userId, ...(opts.module ? { module: opts.module } : {}) },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: opts.limit + 1,
    ...(opts.cursor ? { cursor: { id: opts.cursor }, skip: 1 } : {}),
  });
  const page = toPage(rows, opts.limit);
  return { items: page.items.map(dto), nextCursor: page.nextCursor };
}

export async function createConfig(db: PrismaClient, userId: string, input: CreateConfigInput): Promise<SavedConfigDto> {
  const valid = createConfigSchema.parse(input); // defence in depth: services never trust their caller
  return withUserLock(db, userId, async (tx) => {
    if ((await tx.savedConfig.count({ where: { userId } })) >= LIMITS.configs) {
      throw new ApiError(409, "limit_reached", `You can save at most ${LIMITS.configs} configurations. Delete one first.`);
    }
    if (await tx.savedConfig.findUnique({ where: { userId_module_name: { userId, module: valid.module, name: valid.name } }, select: { id: true } })) {
      throw new ApiError(409, "conflict", "You already have a configuration with that name for this tool.");
    }
    return dto(await tx.savedConfig.create({ data: { userId, name: valid.name, module: valid.module, config: valid.config } }));
  });
}

export async function deleteConfig(db: PrismaClient, userId: string, id: string): Promise<void> {
  const r = await db.savedConfig.deleteMany({ where: { id, userId } });
  if (r.count === 0) throw new ApiError(404, "not_found", "Not found");
}
