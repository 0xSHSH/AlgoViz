import { expect, test, type Page } from "@playwright/test";
import { enterCustomArray, isAscending } from "./helpers";

const laneValues = (page: Page, id: string) =>
  page.getByTestId(`lane-${id}`).getByTestId("bar").evaluateAll((els) => els.map((e) => Number(e.getAttribute("data-value"))));
const sharedStep = async (page: Page) => Number(await page.getByTestId("shared-step").textContent());

test.describe("comparison workspace", () => {
  test("open from the nav, run two algorithms on the same array, inspect results", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Compare" }).click();
    await expect(page).toHaveURL(/\/compare$/);
    await expect(page.getByRole("heading", { level: 1, name: "Compare algorithms" })).toBeVisible();

    const initialA = await laneValues(page, "bubble");
    expect(await laneValues(page, "merge")).toEqual(initialA);
    expect(isAscending(initialA)).toBe(false);

    await page.getByLabel("Speed", { exact: true }).selectOption("128");
    await page.getByRole("button", { name: "Play all" }).click();
    await expect(page.getByRole("button", { name: "Replay all" })).toBeVisible({ timeout: 30_000 });
    const expected = [...initialA].sort((a, b) => a - b);
    expect(await laneValues(page, "bubble")).toEqual(expected);
    expect(await laneValues(page, "merge")).toEqual(expected);
    await expect(page.getByTestId("lane-bubble-state")).toHaveText("Finished");
    await expect(page.getByTestId("lane-merge-state")).toHaveText("Finished");

    for (const k of ["comparisons", "swaps", "writes", "reads"]) {
      expect(await page.getByTestId(`lane-bubble-${k}`).textContent()).toBe(await page.getByTestId(`result-bubble-${k}`).textContent());
    }
    await expect(page.getByTestId("result-bubble-time")).toHaveText(/^\d+(\.\d+)? ms$/);
    await expect(page.getByTestId("notes")).toContainText("Animation time is not algorithm time");

    await page.getByRole("button", { name: "Restart all" }).click();
    expect(await sharedStep(page)).toBe(0);
    expect(await laneValues(page, "bubble")).toEqual(initialA);
  });

  test("algorithms with different step counts stay synchronized", async ({ page }) => {
    await page.goto("/compare");
    await enterCustomArray(page, "1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20");
    const maxSteps = Number(await page.getByLabel(/^Step \d+ of/).evaluate((el) => (el as HTMLInputElement).max));
    await page.getByLabel(/^Step \d+ of/).fill(String(Math.floor(maxSteps * 0.6)));
    expect(await sharedStep(page)).toBe(Math.floor(maxSteps * 0.6));
    const states = [await page.getByTestId("lane-bubble-state").textContent(), await page.getByTestId("lane-merge-state").textContent()];
    expect(states.sort()).toEqual(["Finished", "Running"]);
    await expect(page.getByTestId("shared-status")).toContainText("1 of 2 algorithms finished");
    await page.getByRole("button", { name: "Step all backward" }).click();
    expect(await sharedStep(page)).toBe(Math.floor(maxSteps * 0.6) - 1);
    await page.getByRole("button", { name: "Skip all to end" }).click();
    await expect(page.getByTestId("shared-status")).toContainText("2 of 2 algorithms finished");
  });

  test("pause and resume keep lanes together; changing selection cancels the run", async ({ page }) => {
    await page.goto("/compare");
    await page.getByLabel("Speed", { exact: true }).selectOption("16");
    await page.getByRole("button", { name: "Play all" }).click();
    await expect.poll(() => sharedStep(page)).toBeGreaterThan(5);
    await page.getByRole("button", { name: "Pause all" }).click();
    const paused = await sharedStep(page);
    await page.waitForTimeout(700);
    expect(await sharedStep(page)).toBe(paused);
    await page.getByRole("button", { name: "Resume all" }).click();
    await expect.poll(() => sharedStep(page)).toBeGreaterThan(paused);
    await page.getByRole("checkbox", { name: "Quick Sort" }).check();
    expect(await sharedStep(page)).toBe(0);
    await page.waitForTimeout(700);
    expect(await sharedStep(page)).toBe(0);
    await expect(page.getByTestId("lane-quick")).toBeVisible();
  });

  test("selection limits: minimum two and maximum four", async ({ page }) => {
    await page.goto("/compare");
    await expect(page.getByRole("checkbox", { name: "Bubble Sort" })).toBeDisabled();
    await page.getByRole("checkbox", { name: "Quick Sort" }).check();
    await page.getByRole("checkbox", { name: "Heap Sort" }).check();
    await expect(page.getByTestId("pick-hint")).toContainText("Selected 4 of 4");
    await expect(page.getByRole("checkbox", { name: "Shell Sort" })).toBeDisabled();
    await expect(page.getByTestId(/^lane-[a-z]+$/)).toHaveCount(4);
  });

  test("custom input is applied to every lane; invalid input is rejected accessibly", async ({ page }) => {
    await page.goto("/compare");
    await enterCustomArray(page, "5, -3, 8, 5");
    expect(await laneValues(page, "bubble")).toEqual([5, -3, 8, 5]);
    expect(await laneValues(page, "merge")).toEqual([5, -3, 8, 5]);
    await page.getByLabel("Custom array").fill("1, x");
    await page.getByRole("button", { name: "Use these values" }).click();
    await expect(page.getByRole("alert").filter({ hasText: /entry 2/i })).toBeVisible();
    expect(await laneValues(page, "bubble")).toEqual([5, -3, 8, 5]);
  });
});
