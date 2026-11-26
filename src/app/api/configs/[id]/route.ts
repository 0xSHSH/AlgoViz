import { guardWrite, handle } from "@/server/api";
import { getDb } from "@/server/db";
import { deleteConfig } from "@/server/services/configs";

export function DELETE(request: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const user = await guardWrite(request, "configs");
    const { id } = await ctx.params;
    await deleteConfig(getDb(), user.userId, id);
    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  });
}
