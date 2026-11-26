import { guardWrite, handle, json } from "@/server/api";
import { getDb } from "@/server/db";
import { completeLesson, getProgress, uncompleteLesson } from "@/server/services/learning";

type Ctx = { params: Promise<{ slug: string }> };

export function PUT(request: Request, ctx: Ctx) {
  return handle(async () => {
    const user = await guardWrite(request, "progress");
    const { slug } = await ctx.params;
    await completeLesson(getDb(), user.userId, decodeURIComponent(slug));
    return json(await getProgress(getDb(), user.userId));
  });
}

export function DELETE(request: Request, ctx: Ctx) {
  return handle(async () => {
    const user = await guardWrite(request, "progress");
    const { slug } = await ctx.params;
    await uncompleteLesson(getDb(), user.userId, decodeURIComponent(slug));
    return json(await getProgress(getDb(), user.userId));
  });
}
