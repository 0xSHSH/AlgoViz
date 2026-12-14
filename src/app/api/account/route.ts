import { guardWrite, handle } from "@/server/api";
import { getDb } from "@/server/db";
import { deleteAccount } from "@/server/services/learning";

/** Permanently deletes the signed-in account and all of its data (cascade). */
export function DELETE(request: Request) {
  return handle(async () => {
    const user = await guardWrite(request, "account");
    await deleteAccount(getDb(), user.userId);
    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  });
}
