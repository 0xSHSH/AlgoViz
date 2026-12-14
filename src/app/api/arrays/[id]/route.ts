import { guardWrite, handle } from "@/server/api";
import { getDb } from "@/server/db";
import { deleteArray } from "@/server/services/arrays";

export function DELETE(request: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const user = await guardWrite(request, "arrays");
    const { id } = await ctx.params;
    await deleteArray(getDb(), user.userId, id);
    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  });
}
