import { guardWrite, handle } from "@/server/api";
import { getDb } from "@/server/db";
import { removeBookmark } from "@/server/services/learning";

export function DELETE(request: Request, ctx: { params: Promise<{ slug: string }> }) {
  return handle(async () => {
    const user = await guardWrite(request, "bookmarks");
    const { slug } = await ctx.params;
    await removeBookmark(getDb(), user.userId, decodeURIComponent(slug));
    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  });
}
