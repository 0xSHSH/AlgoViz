import { expect, it } from "vitest";
import { z } from "zod";
import { readJson } from "./api";
import { readServerEnv } from "./env";
function body(value: string) {
  return new Request("http://localhost/api/arrays", {
    method: "POST",
    body: value,
    headers: { "Content-Type": "application/json" },
  });
}
it("limits by encoded bytes without a declared content length", async () => {
  await expect(readJson(body('"é"'), z.string(), 3)).rejects.toMatchObject({
    status: 413,
  });
  await expect(readJson(body('"é"'), z.string(), 4)).resolves.toBe("é");
  await expect(readJson(body("{"), z.object({}))).rejects.toMatchObject({
    status: 400,
  });
});
it("keeps guests available while refusing insecure production accounts", () => {
  const vars = {
    NODE_ENV: "production",
    DATABASE_URL: "postgresql://localhost/db",
    BETTER_AUTH_SECRET: "x".repeat(35),
  };
  expect(readServerEnv({}).accountsConfigured).toBe(false);
  expect(
    readServerEnv({ ...vars, BETTER_AUTH_URL: "http://example.com" })
      .accountsConfigured,
  ).toBe(false);
  expect(
    readServerEnv({ ...vars, BETTER_AUTH_URL: "https://example.com" })
      .secureCookies,
  ).toBe(true);
});
