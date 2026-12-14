import { toErrorResponse } from "@/server/api";
import { getAuth } from "@/server/auth";

// Better Auth serves sign-up, sign-in, sign-out and session endpoints under /api/auth/*.
async function handler(request: Request): Promise<Response> {
  try {
    const auth = getAuth();
    if (!auth) {
      return Response.json(
        { error: { code: "accounts_unavailable", message: "Accounts are not available on this server." } },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      );
    }
    return await auth.handler(request);
  } catch (e) {
    return toErrorResponse(e);
  }
}

export { handler as GET, handler as POST };
