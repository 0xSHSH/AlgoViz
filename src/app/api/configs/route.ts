import { z } from "zod";
import { createConfigSchema, listQuerySchema, MODULES } from "@/lib/schemas";
import { guardWrite, handle, json, readJson, requireUser } from "@/server/api";
import { getDb } from "@/server/db";
import { createConfig, listConfigs } from "@/server/services/configs";

const query = listQuerySchema.extend({ module: z.enum(MODULES).optional() });

export function GET(request: Request) {
  return handle(async () => {
    const user = await requireUser(request);
    const q = query.parse(Object.fromEntries(new URL(request.url).searchParams));
    return json(await listConfigs(getDb(), user.userId, q));
  });
}

export function POST(request: Request) {
  return handle(async () => {
    const user = await guardWrite(request, "configs");
    const body = await readJson(request, createConfigSchema);
    return json(await createConfig(getDb(), user.userId, body), 201);
  });
}
