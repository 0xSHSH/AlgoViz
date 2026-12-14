import { expect, test, type Page } from "@playwright/test";
import { enterCustomArray } from "./helpers";

const cellStates = (page: Page) => page.getByTestId("cell").evaluateAll((els) => els.map((e) => e.getAttribute("data-state")));
const step = async (page: Page) => Number(await page.getByTestId("step-counter").textContent());
const setTarget = async (page: Page, v: string) => page.getByLabel("Target value").fill(v);

test.describe("searching visualizer", () => {
  test("open from the nav, run a linear search, restart", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Searching" }).click();
    await expect(page).toHaveURL(/\/search$/);
    await expect(page.getByRole("heading", { level: 1, name: "Searching visualizer" })).toBeVisible();

    await enterCustomArray(page, "7 3 9 3 5 8");
    await setTarget(page, "3");
    await page.getByLabel("Speed").selectOption("128");
    await page.getByRole("button", { name: "Play" }).click();
    await expect(page.getByRole("button", { name: "Replay" })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId("result")).toHaveText("Found 3 at index 1 after 2 comparisons.");
    expect((await cellStates(page))[1]).toBe("found");

    await page.getByRole("button", { name: "Restart" }).click();
    expect(await step(page)).toBe(0);
    await expect(page.getByTestId("result")).toContainText("not finished");
  });

  test("binary search: window markers, result, and the bound on comparisons", async ({ page }) => {
    await page.goto("/search?algo=binary");
    await expect(page.getByLabel("Algorithm")).toHaveValue("binary");
    await enterCustomArray(page, "2 4 6 8 10 12 14 16");
    await setTarget(page, "16");
    await page.getByRole("button", { name: "Step forward" }).click();
    await expect(page.getByTestId("stat-window")).toHaveText("0–7");
    await expect(page.getByTestId("marker").first()).toHaveText("L");
    await page.getByRole("button", { name: "Skip to end" }).click();
    await expect(page.getByTestId("result")).toHaveText(/^Found 16 at index 7 after [1-4] comparisons\.$/);
  });

  test("binary search rejects an unsorted array and the fix button repairs it", async ({ page }) => {
    await page.goto("/search?algo=binary");
    await enterCustomArray(page, "5 1 9 3");
    await expect(page.getByTestId("unsorted-alert")).toContainText("Binary search needs a sorted array");
    await expect(page.getByRole("button", { name: "Play" })).toBeDisabled();
    await page.getByRole("button", { name: "Sort the array" }).click();
    await expect(page.getByTestId("unsorted-alert")).toHaveCount(0);
    await expect(page.getByTestId("cell").first()).toHaveAttribute("data-value", "1");
    await expect(page.getByRole("button", { name: "Play" })).toBeEnabled();
  });

  test("invalid targets are rejected accessibly; a missing target ends in not found", async ({ page }) => {
    await page.goto("/search");
    await setTarget(page, "abc");
    await expect(page.getByRole("alert").filter({ hasText: /not a whole number/ })).toBeVisible();
    await expect(page.getByLabel("Target value")).toHaveAttribute("aria-invalid", "true");
    await enterCustomArray(page, "10 20 30");
    await setTarget(page, "25");
    await page.getByRole("button", { name: "Skip to end" }).click();
    await expect(page.getByTestId("result")).toHaveText("25 was not found after 3 comparisons.");
  });

  test("pause/resume/step backward, and changing the algorithm cancels the run", async ({ page }) => {
    await page.goto("/search");
    await enterCustomArray(page, Array.from({ length: 120 }, (_, i) => i).join(" "));
    await setTarget(page, "119");
    await page.getByLabel("Speed").selectOption("4");
    await page.getByRole("button", { name: "Play" }).click();
    await expect.poll(() => step(page)).toBeGreaterThan(3);
    await page.getByRole("button", { name: "Pause" }).click();
    const paused = await step(page);
    await page.waitForTimeout(600);
    expect(await step(page)).toBe(paused);
    await page.getByRole("button", { name: "Step backward" }).click();
    expect(await step(page)).toBe(paused - 1);
    await page.getByRole("button", { name: "Resume" }).click();
    await expect.poll(() => step(page)).toBeGreaterThan(paused - 1);

    await page.getByLabel("Algorithm").selectOption("binary");
    expect(await step(page)).toBe(0);
    await page.waitForTimeout(600);
    expect(await step(page)).toBe(0);
    for (const s of await cellStates(page)) expect(s).toBe("idle");
  });

  test("deep links fall back safely", async ({ page }) => {
    await page.goto("/search?algo=nope");
    await expect(page.getByLabel("Algorithm")).toHaveValue("linear");
  });
});
