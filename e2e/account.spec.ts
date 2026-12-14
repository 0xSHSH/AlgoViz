import { test, expect } from "@playwright/test";
test("cookie sessions isolate saved work and enforce origin checks", async ({
  browser,
  baseURL,
}) => {
  test.skip(
    !process.env.TEST_ACCOUNTS,
    "Requires migrated disposable PostgreSQL",
  );
  const client = () =>
    browser.newContext({ baseURL, extraHTTPHeaders: { Origin: baseURL! } });
  const a = await client(),
    b = await client();
  const identity = () => ({
    name: "Reader",
    email: crypto.randomUUID() + "@example.org",
    password: crypto.randomUUID(),
  });
  const user = identity();
  const x = a.request,
    y = b.request;
  expect((await x.get("/api/arrays")).status()).toBe(401);
  for (const [api, data] of [
    [x, user],
    [y, identity()],
  ] as const) {
    const res = await api.post("/api/auth/sign-up/email", { data });
    expect(res.ok(), await res.text()).toBeTruthy();
  }
  const values = [3, 2, 1],
    name = "demo",
    slug = "sort:bubble";
  expect(
    (
      await x.post("/api/arrays", {
        data: { name, values },
        headers: { Origin: "https://invalid.example" },
      })
    ).status(),
  ).toBe(403);
  expect(
    (await x.post("/api/arrays", { data: { name, values: [] } })).status(),
  ).toBe(400);
  for (const [path, data] of [
    ["arrays", { name, values }],
    [
      "configs",
      {
        name,
        module: "SORT",
        config: { algorithm: "bubble", speed: 1, arrayKind: "random", values },
      },
    ],
  ] as const) {
    const url = "/api/" + path;
    const r = await x.post(url, { data });
    expect(r.status(), await r.text()).toBe(201);
    const { id } = await r.json();
    expect((await (await y.get(url)).json()).items).toEqual([]);
    expect((await y.delete(url + "/" + id)).status()).toBe(404);
    expect((await (await x.get(url)).json()).items[0].id).toBe(id);
  }
  expect(
    (await x.post("/api/bookmarks", { data: { slug } })).ok(),
  ).toBeTruthy();
  expect((await x.put("/api/progress/" + slug)).ok()).toBeTruthy();
  expect(
    (
      await x.put("/api/preferences", {
        data: { theme: "LIGHT", defaultSpeed: 4 },
      })
    ).ok(),
  ).toBeTruthy();
  expect((await (await y.get("/api/progress")).json()).completedCount).toBe(0);
  expect((await (await y.get("/api/bookmarks")).json()).items).toEqual([]);
  expect((await x.post("/api/auth/sign-out", { data: {} })).ok()).toBeTruthy();
  expect((await x.get("/api/arrays")).status()).toBe(401);
  expect(
    (
      await x.post("/api/auth/sign-in/email", {
        data: { email: user.email, password: user.password },
      })
    ).ok(),
  ).toBeTruthy();
  expect((await (await x.get("/api/preferences")).json()).defaultSpeed).toBe(4);
  expect((await (await x.get("/api/progress")).json()).completedCount).toBe(1);
  for (const ctx of [a, b]) {
    expect((await ctx.request.delete("/api/account")).status()).toBe(204);
    await ctx.close();
  }
});
test("register, save a sort setup, restore it and log out", async ({
  page,
}) => {
  test.skip(
    !process.env.TEST_ACCOUNTS,
    "Requires migrated disposable PostgreSQL",
  );
  await page.goto("/account");
  await page.getByText("Create account").click();
  await page.getByLabel("Name", { exact: true }).fill("Learner");
  await page.getByLabel("Email").fill(crypto.randomUUID() + "@example.org");
  await page.getByLabel("Password").fill(crypto.randomUUID());
  await page.getByText("Register", { exact: true }).click();
  await expect(page.getByText("Sign out")).toBeVisible();
  await page.goto("/sort?algo=heap");
  await page.locator("summary").filter({ hasText: "Saved arrays" }).click();
  await page.getByLabel("Save as").fill("trial");
  await page.getByText("Save setup", { exact: true }).click();
  await expect(page.getByText("Setup · trial")).toBeVisible();
  await page.goto("/sort");
  await page.locator("summary").filter({ hasText: "Saved arrays" }).click();
  await page.getByText("Load", { exact: true }).click();
  await expect(page.getByLabel("Algorithm", { exact: true })).toHaveValue(
    "heap",
  );
  await page.goto("/account");
  await page.getByText("Sign out").click();
  await expect(page.getByText("Sign in", { exact: true })).toBeVisible();
});
