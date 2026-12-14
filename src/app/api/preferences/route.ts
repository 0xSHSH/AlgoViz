import { preferencesSchema } from "@/lib/schemas";
import { guardWrite, handle, json, readJson, requireUser } from "@/server/api";
import { getDb } from "@/server/db";
import { getPreferences, savePreferences } from "@/server/services/learning";

export function GET(request: Request) {
  return handle(async () => {
    const user = await requireUser(request);
    return json(await getPreferences(getDb(), user.userId));
  });
}

export function PUT(request: Request) {
  return handle(async () => {
    const user = await guardWrite(request, "preferences");
    const body = await readJson(request, preferencesSchema);
    return json(await savePreferences(getDb(), user.userId, body));
  });
}
