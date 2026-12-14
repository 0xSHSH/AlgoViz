import { z } from "zod";

/**
 * Server-only configuration. Nothing here is ever sent to the browser.
 * Accounts are optional: without a database URL and an auth secret the app runs in guest mode.
 */
const schema = z.object({
  DATABASE_URL: z.string().min(1).optional(),
  BETTER_AUTH_SECRET: z.string().min(32, "BETTER_AUTH_SECRET must be at least 32 characters").optional(),
  BETTER_AUTH_URL: z.string().url().optional(),
  NODE_ENV: z.string().optional(),
});

export interface ServerEnv {
  databaseUrl: string | null;
  authSecret: string | null;
  authUrl: string;
  production: boolean;
  /** Cookies get the Secure attribute only when the site is served over HTTPS (browsers refuse them otherwise). */
  secureCookies: boolean;
  /** True when both the database and the auth secret are configured. */
  accountsConfigured: boolean;
  /** Human-readable reason accounts are off, if they are. */
  problem: string | null;
}

export function readServerEnv(raw: Record<string, string | undefined> = process.env): ServerEnv {
  // An empty value (VAR=) means "not set", which is how a deployment turns a feature off.
  const source: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(raw)) if (v !== "") source[k] = v;
  const parsed = schema.safeParse(source);
  const production = source.NODE_ENV === "production";
  if (!parsed.success) {
    return {
      databaseUrl: null,
      authSecret: null,
      authUrl: "http://localhost:3000",
      production,
      secureCookies: false,
      accountsConfigured: false,
      problem: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "),
    };
  }
  const e = parsed.data;
  const databaseUrl = e.DATABASE_URL ?? null;
  const authSecret = e.BETTER_AUTH_SECRET ?? null;
  const authUrl = e.BETTER_AUTH_URL ?? "http://localhost:3000";
  let problem: string | null = null;
  if (!databaseUrl) problem = "DATABASE_URL is not set";
  else if (!authSecret) problem = "BETTER_AUTH_SECRET is not set";
  else if (production && !e.BETTER_AUTH_URL) problem = "BETTER_AUTH_URL must be set in production";
  const url = new URL(authUrl);
  const secureCookies = url.protocol === "https:";
  const local = url.hostname === "localhost" || url.hostname === "127.0.0.1" || url.hostname === "[::1]";
  // Sessions over plain HTTP on a public host would travel unencrypted, so refuse that outright.
  if (!problem && production && !secureCookies && !local) problem = "BETTER_AUTH_URL must use https in production";
  return { databaseUrl, authSecret, authUrl, production, secureCookies, accountsConfigured: problem === null, problem };
}
