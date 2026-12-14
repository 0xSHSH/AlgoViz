import { ZodError, type ZodType } from "zod";
import { getAuth } from "./auth";
import { DatabaseUnavailableError, getDb } from "./db";
import { readServerEnv } from "./env";

/** Every error response has the same shape: { error: { code, message, details? } }. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const NO_STORE = { "Cache-Control": "no-store" };

export function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return Response.json(data, { status, headers: { ...NO_STORE, ...headers } });
}

function errorBody(code: string, message: string, details?: unknown) {
  return { error: { code, message, ...(details !== undefined ? { details } : {}) } };
}

function looksLikeConnectionFailure(e: unknown): boolean {
  const seen = new Set<unknown>();
  let cur: unknown = e;
  while (cur && typeof cur === "object" && !seen.has(cur)) {
    seen.add(cur);
    const err = cur as { code?: unknown; message?: unknown; name?: unknown; cause?: unknown };
    const code = typeof err.code === "string" ? err.code : "";
    const msg = typeof err.message === "string" ? err.message : "";
    if (["ECONNREFUSED", "ETIMEDOUT", "ENOTFOUND", "ECONNRESET", "P1001", "P1002", "P1008", "P1017", "57P01"].includes(code)) return true;
    if (/ECONNREFUSED|timeout exceeded when trying to connect|Connection terminated|getaddrinfo|server closed the connection|Can't reach database server|connection.*(refused|timed out)/i.test(msg)) return true;
    cur = err.cause;
  }
  return false;
}

export function toErrorResponse(e: unknown): Response {
  if (e instanceof ApiError) return json(errorBody(e.code, e.message, e.details), e.status, e.status === 429 ? retryHeader(e.details) : {});
  if (e instanceof ZodError) {
    const details = e.issues.map((i) => ({ path: i.path.join("."), message: i.message }));
    return json(errorBody("validation_error", "The request is not valid", details), 400);
  }
  if (e instanceof DatabaseUnavailableError || looksLikeConnectionFailure(e)) {
    return json(errorBody("database_unavailable", "The database is temporarily unavailable. Please try again later."), 503);
  }
  const code = (e as { code?: unknown } | null)?.code;
  if (code === "P2002") return json(errorBody("conflict", "That already exists"), 409);
  if (code === "P2025") return json(errorBody("not_found", "Not found"), 404);
  // Log the failure server-side without echoing internals to the client.
  console.error("[api] unexpected error:", e instanceof Error ? `${e.name}: ${e.message}` : String(e));
  return json(errorBody("internal_error", "Something went wrong on our side."), 500);
}

function retryHeader(details: unknown): Record<string, string> {
  const retry = (details as { retryAfterSeconds?: number } | undefined)?.retryAfterSeconds;
  return retry ? { "Retry-After": String(retry) } : {};
}

/** Wrap a route body so thrown errors become consistent JSON responses. */
export async function handle(fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (e) {
    return toErrorResponse(e);
  }
}

export interface SessionUser {
  userId: string;
  email: string;
  name: string;
}

/** Resolves the signed-in user or throws 401 (or 503 when accounts are not configured). */
export async function requireUser(request: Request): Promise<SessionUser> {
  const auth = getAuth();
  if (!auth) throw new ApiError(503, "accounts_unavailable", "Accounts are not available on this server.");
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) {
    // Better Auth reports a database failure as "no session". If a session cookie was sent, check
    // whether the database is actually reachable so an outage is a 503, not "please sign in again".
    if (/session_token=/.test(request.headers.get("cookie") ?? "")) {
      try {
        await getDb().$queryRaw`SELECT 1`;
      } catch {
        throw new DatabaseUnavailableError();
      }
    }
    throw new ApiError(401, "unauthorized", "Sign in to use this.");
  }
  return { userId: session.user.id, email: session.user.email, name: session.user.name };
}

/**
 * CSRF defence for cookie-authenticated writes: browsers always send Origin on cross-site POSTs,
 * so a missing or foreign Origin is rejected. SameSite=Lax cookies are a second layer.
 */
export function assertSameOrigin(request: Request): void {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return;
  const origin = request.headers.get("origin");
  const allowed = new Set<string>([new URL(readServerEnv().authUrl).origin]);
  if (!origin || !allowed.has(origin)) throw new ApiError(403, "csrf_blocked", "Cross-origin request blocked.");
}

export const MAX_BODY_BYTES = 32_768;

export async function readJson<T>(request: Request, schema: ZodType<T>, maxBytes = MAX_BODY_BYTES): Promise<T> {
  const type = request.headers.get("content-type") ?? "";
  if (!type.toLowerCase().includes("application/json")) throw new ApiError(415, "unsupported_media_type", "Send the body as application/json.");
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declared) && declared > maxBytes) throw new ApiError(413, "payload_too_large", `The body must be at most ${maxBytes} bytes.`);
  // Enforce the cap while reading, including requests with no Content-Length.
  const reader = request.body?.getReader();
  const decoder = new TextDecoder();
  let size = 0, text = "";
  if (reader) {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        throw new ApiError(413, "payload_too_large", `The body must be at most ${maxBytes} bytes.`);
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
  }
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new ApiError(400, "invalid_json", "The body is not valid JSON.");
  }
  return schema.parse(data);
}

/**
 * Fixed-window rate limit stored in PostgreSQL, so it is shared by every server instance and
 * the check-and-increment is a single atomic statement.
 */
export async function consumeRateLimit(key: string, max: number, windowSeconds: number): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  const db = getDb();
  const now = Date.now();
  const windowStartCutoff = now - windowSeconds * 1000;
  const rows = await db.$queryRaw<Array<{ count: number; lastRequest: bigint }>>`
    INSERT INTO "rateLimit" ("id", "key", "count", "lastRequest")
    VALUES (${key}, ${key}, 1, ${BigInt(now)})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "rateLimit"."lastRequest" < ${BigInt(windowStartCutoff)} THEN 1 ELSE "rateLimit"."count" + 1 END,
      "lastRequest" = CASE WHEN "rateLimit"."lastRequest" < ${BigInt(windowStartCutoff)} THEN ${BigInt(now)} ELSE "rateLimit"."lastRequest" END
    RETURNING "count", "lastRequest"`;
  const row = rows[0];
  if (!row) return { allowed: true, retryAfterSeconds: 0 };
  const allowed = Number(row.count) <= max;
  const retryAfterSeconds = allowed ? 0 : Math.max(1, Math.ceil((Number(row.lastRequest) + windowSeconds * 1000 - now) / 1000));
  return { allowed, retryAfterSeconds };
}

export const WRITE_LIMIT = { max: 60, windowSeconds: 60 } as const;

/**
 * Common guard for mutating endpoints: same-origin check, authentication, then per-user rate limit.
 * Returns the user so handlers never touch a userId from the request.
 */
export async function guardWrite(request: Request, bucket: string): Promise<SessionUser> {
  assertSameOrigin(request);
  const user = await requireUser(request);
  const rl = await consumeRateLimit(`api:${bucket}:${user.userId}`, WRITE_LIMIT.max, WRITE_LIMIT.windowSeconds);
  if (!rl.allowed) throw new ApiError(429, "rate_limited", "Too many requests. Slow down and try again shortly.", { retryAfterSeconds: rl.retryAfterSeconds });
  return user;
}
