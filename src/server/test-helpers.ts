/**
 * Helpers for integration tests that run against a real PostgreSQL database
 * (TEST_DATABASE_URL). Nothing here mocks the database or the auth library.
 */
export const TEST_URL = process.env.TEST_DATABASE_URL;
export const ORIGIN = "http://localhost:3000";
export const PASSWORD = "correct-horse-battery";

/** Pass a URL to use it, nothing to use TEST_DATABASE_URL, or `null` to run with no database configured. */
export function configureTestEnv(databaseUrl: string | null = TEST_URL ?? null): void {
  if (databaseUrl === null) delete process.env.DATABASE_URL;
  else process.env.DATABASE_URL = databaseUrl;
  process.env.BETTER_AUTH_SECRET = "integration-test-secret-0123456789abcdef0123";
  process.env.BETTER_AUTH_URL = ORIGIN;
}

let ipCounter = 0;
/** Each helper-made request gets its own fake client IP so auth rate limits do not interfere. */
export const freshIp = () => `10.${Math.floor(++ipCounter / 65025) % 255}.${Math.floor(ipCounter / 255) % 255}.${(ipCounter % 254) + 1}`;

export interface TestUser {
  email: string;
  userId: string;
  cookie: string;
}

function cookiesFrom(res: Response): string {
  const raw = res.headers.getSetCookie();
  return raw
    .map((c) => c.split(";")[0] as string)
    .filter((c) => !/=\s*$/.test(c))
    .join("; ");
}

export async function signUp(authHandler: (r: Request) => Promise<Response>, email: string, name = "Test User"): Promise<TestUser> {
  const res = await authHandler(
    new Request(`${ORIGIN}/api/auth/sign-up/email`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: ORIGIN, "x-forwarded-for": freshIp() },
      body: JSON.stringify({ name, email, password: PASSWORD }),
    }),
  );
  if (!res.ok) throw new Error(`sign-up failed (${res.status}): ${await res.text()}`);
  const body = (await res.json()) as { user: { id: string } };
  return { email, userId: body.user.id, cookie: cookiesFrom(res) };
}

export interface CallOptions {
  cookie?: string;
  body?: unknown;
  rawBody?: string;
  origin?: string | null;
  contentType?: string | null;
  query?: string;
  headers?: Record<string, string>;
}

export function req(method: string, path: string, o: CallOptions = {}): Request {
  const headers: Record<string, string> = { ...(o.headers ?? {}) };
  if (o.cookie) headers.cookie = o.cookie;
  if (o.origin !== null) headers.origin = o.origin ?? ORIGIN;
  const hasBody = o.body !== undefined || o.rawBody !== undefined;
  if (hasBody && o.contentType !== null) headers["content-type"] = o.contentType ?? "application/json";
  return new Request(`${ORIGIN}${path}${o.query ?? ""}`, {
    method,
    headers,
    body: hasBody ? (o.rawBody ?? JSON.stringify(o.body)) : undefined,
  });
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- test helper: callers assert on arbitrary JSON
export async function readBody(res: Response): Promise<any> {
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

export async function resetDatabase(db: { $executeRawUnsafe: (q: string) => Promise<unknown> }): Promise<void> {
  await db.$executeRawUnsafe(
    `TRUNCATE "user","session","account","verification","rateLimit","saved_array","saved_config","bookmark","lesson_progress","user_preference" CASCADE`,
  );
}
