import { bookmarkBodySchema } from "@/lib/schemas";
import { guardWrite, handle, json, readJson, requireUser } from "@/server/api";
import { getDb } from "@/server/db";
import { addBookmark, listBookmarks } from "@/server/services/learning";

export function GET(request: Request) {
  return handle(async () => {
    const user = await requireUser(request);
    return json({ items: await listBookmarks(getDb(), user.userId) });
  });
}

export function POST(request: Request) {
  return handle(async () => {
    const user = await guardWrite(request, "bookmarks");
    const { slug } = await readJson(request, bookmarkBodySchema);
    await addBookmark(getDb(), user.userId, slug);
    return json({ slug }, 201);
  });
}
