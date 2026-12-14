import { expect, test } from "@playwright/test";
import { barValues, enterCustomArray, isAscending, playToCompletion, stepCounter } from "./helpers";

test.describe("core sorting flow", () => {
  test("open the app, generate an array, run a sort, inspect the result, restart", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Open the visualizer" }).click();
    await expect(page).toHaveURL(/\/sort$/);
    await expect(page.getByRole("heading", { level: 1, name: "Sorting visualizer" })).toBeVisible();

    await page.getByRole("button", { name: /new array/i }).click();
    const initial = await barValues(page);
    expect(initial.length).toBe(24);
    expect(isAscending(initial)).toBe(false);

    await playToCompletion(page);
    const sorted = await barValues(page);
    expect(sorted).toEqual([...initial].sort((a, b) => a - b));
    await expect(page.getByTestId("status")).toContainText(/sorted/i);
    const comparisons = Number(await page.getByTestId("stat-comparisons").textContent());
    expect(comparisons).toBeGreaterThan(0);
    for (const state of await page.getByTestId("bar").evaluateAll((els) => els.map((e) => e.getAttribute("data-state")))) {
      expect(state).toBe("sorted");
    }

    await page.getByRole("button", { name: "Restart" }).click();
    expect(await stepCounter(page)).toBe(0);
    expect(await barValues(page)).toEqual(initial);
  });

  test("every algorithm sorts correctly in the browser", async ({ page }) => {
    const algos = ["bubble", "selection", "insertion", "merge", "quick", "heap", "shell", "counting", "radix", "bucket"];
    await page.goto("/sort");
    for (const id of algos) {
      await page.getByLabel("Algorithm").selectOption(id);
      await enterCustomArray(page, "42, -7, 15, 15, 0, 99, -7, 3, 28, 1");
      await page.getByRole("button", { name: "Skip to end" }).click();
      expect(await barValues(page), id).toEqual([-7, -7, 0, 1, 3, 15, 15, 28, 42, 99]);
    }
  });

  test("custom input uses the submitted values, and bad input shows an accessible error", async ({ page }) => {
    await page.goto("/sort");
    await enterCustomArray(page, "9, 3, -4, 3");
    expect(await barValues(page)).toEqual([9, 3, -4, 3]);

    const field = page.getByLabel("Custom array");
    await field.fill("3, abc, 7");
    await page.getByRole("button", { name: "Use these values" }).click();
    const alert = page.getByRole("alert").filter({ hasText: /entry 2/i });
    await expect(alert).toContainText(/entry 2/i);
    await expect(field).toHaveAttribute("aria-invalid", "true");
    expect(await barValues(page)).toEqual([9, 3, -4, 3]); // unchanged by the rejected input
  });

  test("pause, resume, step forward and step backward", async ({ page }) => {
    await page.goto("/sort");
    await page.getByRole("button", { name: "Play" }).click();
    await expect.poll(() => stepCounter(page)).toBeGreaterThan(2);
    await page.getByRole("button", { name: "Pause" }).click();
    const paused = await stepCounter(page);
    await page.waitForTimeout(800);
    expect(await stepCounter(page)).toBe(paused);

    await page.getByRole("button", { name: "Step forward" }).click();
    expect(await stepCounter(page)).toBe(paused + 1);
    await page.getByRole("button", { name: "Step backward" }).click();
    expect(await stepCounter(page)).toBe(paused);

    await page.getByRole("button", { name: "Resume" }).click();
    await expect.poll(() => stepCounter(page)).toBeGreaterThan(paused);
  });

  test("switching algorithm mid-run cancels the old run", async ({ page }) => {
    await page.goto("/sort");
    await page.getByLabel("Speed").selectOption("16");
    await page.getByRole("button", { name: "Play" }).click();
    await expect.poll(() => stepCounter(page)).toBeGreaterThan(5);
    await page.getByLabel("Algorithm").selectOption("merge");
    expect(await stepCounter(page)).toBe(0);
    await page.waitForTimeout(1000);
    expect(await stepCounter(page)).toBe(0);
    await expect(page.getByRole("button", { name: "Play" })).toBeVisible();
    for (const state of await page.getByTestId("bar").evaluateAll((els) => els.map((e) => e.getAttribute("data-state")))) {
      expect(state).toBe("idle");
    }
  });

  test("keyboard: Space plays/pauses and arrows step when the visualization is focused", async ({ page }) => {
    await page.goto("/sort");
    await page.getByTestId("viz").focus();
    await page.keyboard.press("ArrowRight");
    expect(await stepCounter(page)).toBe(1);
    await page.keyboard.press("ArrowLeft");
    expect(await stepCounter(page)).toBe(0);
    await page.keyboard.press("Space");
    await expect.poll(() => stepCounter(page)).toBeGreaterThan(0);
    await page.keyboard.press("Space");
    const at = await stepCounter(page);
    await page.waitForTimeout(600);
    expect(await stepCounter(page)).toBe(at);
  });

  test("deep links select the algorithm, survive a refresh, and fall back safely", async ({ page }) => {
    await page.goto("/sort?algo=heap");
    await expect(page.getByLabel("Algorithm")).toHaveValue("heap");
    await expect(page.getByRole("heading", { name: "Heap Sort" })).toBeVisible();
    await page.reload();
    await expect(page.getByLabel("Algorithm")).toHaveValue("heap");
    await page.goto("/sort?algo=not-a-real-algorithm");
    await expect(page.getByLabel("Algorithm")).toHaveValue("bubble");
  });

  test("the algorithm guide links into the visualizer", async ({ page }) => {
    await page.goto("/algorithms");
    await page.getByRole("link", { name: "Visualize Radix Sort (LSD)" }).click();
    await expect(page).toHaveURL(/\/sort\?algo=radix/);
    await expect(page.getByLabel("Algorithm")).toHaveValue("radix");
  });

  test("theme choice applies and persists across reload", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /switch to dark theme/i }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  });

  test("unknown routes show the not-found page", async ({ page }) => {
    const res = await page.goto("/does-not-exist");
    expect(res?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  });
});
