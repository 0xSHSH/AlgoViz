import { json } from "@/server/api";
import { getDb } from "@/server/db";
import { readServerEnv } from "@/server/env";

/** Reports whether accounts are usable. Reveals no configuration values or error details. */
export async function GET(): Promise<Response> {
  const env = readServerEnv();
  if (!env.databaseUrl) return json({ status: "ok", accounts: "disabled", database: "not_configured" });
  try {
    await getDb().$queryRaw`SELECT 1`;
    return json({ status: "ok", accounts: env.accountsConfigured ? "enabled" : "disabled", database: "up" });
  } catch {
    return json({ status: "degraded", accounts: "unavailable", database: "down" }, 503);
  }
}
