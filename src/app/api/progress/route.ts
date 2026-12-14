import { handle, json, requireUser } from "@/server/api";
import { getDb } from "@/server/db";
import { getProgress } from "@/server/services/learning";

export function GET(request: Request) {
  return handle(async () => {
    const user = await requireUser(request);
    return json(await getProgress(getDb(), user.userId));
  });
}
