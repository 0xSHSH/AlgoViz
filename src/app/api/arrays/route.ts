import { createArraySchema, listQuerySchema } from "@/lib/schemas";
import { guardWrite, handle, json, readJson, requireUser } from "@/server/api";
import { getDb } from "@/server/db";
import { createArray, listArrays } from "@/server/services/arrays";

export function GET(request: Request) {
  return handle(async () => {
    const user = await requireUser(request);
    const q = listQuerySchema.parse(Object.fromEntries(new URL(request.url).searchParams));
    return json(await listArrays(getDb(), user.userId, q));
  });
}

export function POST(request: Request) {
  return handle(async () => {
    const user = await guardWrite(request, "arrays");
    const body = await readJson(request, createArraySchema);
    return json(await createArray(getDb(), user.userId, body), 201);
  });
}
