import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { getDb } from "./db";
import { readServerEnv } from "./env";

/**
 * Better Auth configuration (email + password, cookie sessions stored in PostgreSQL).
 * Passwords are hashed by Better Auth (scrypt); this app never handles password hashing itself.
 * Rate limits are stored in the database so they hold across multiple server instances.
 */
function build() {
  const env = readServerEnv();
  if (!env.accountsConfigured || !env.authSecret) throw new Error(`Accounts are not configured: ${env.problem}`);
  return betterAuth({
    appName: "AlgoViz",
    baseURL: env.authUrl,
    secret: env.authSecret,
    database: prismaAdapter(getDb(), { provider: "postgresql" }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 10,
      maxPasswordLength: 128,
      autoSignIn: true,
      // No email provider is configured, so verification is off. See docs/SECURITY.md.
      requireEmailVerification: false,
    },
    session: { expiresIn: 60 * 60 * 24 * 14, updateAge: 60 * 60 * 24 },
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 100,
      customRules: {
        "/sign-in/email": { window: 60, max: 5 },
        "/sign-up/email": { window: 60, max: 5 },
      },
    },
    advanced: {
      useSecureCookies: env.secureCookies,
      defaultCookieAttributes: { httpOnly: true, sameSite: "lax", secure: env.secureCookies },
    },
    trustedOrigins: [env.authUrl],
  });
}

type Auth = ReturnType<typeof build>;
const g = globalThis as unknown as { __algovizAuth?: { auth: Auth; key: string } };

/** Returns the auth instance, or null when accounts are not configured (guest mode). */
export function getAuth(): Auth | null {
  const env = readServerEnv();
  if (!env.accountsConfigured) return null;
  const key = `${env.databaseUrl}|${env.authSecret}|${env.authUrl}`;
  if (!g.__algovizAuth || g.__algovizAuth.key !== key) g.__algovizAuth = { auth: build(), key };
  return g.__algovizAuth.auth;
}
