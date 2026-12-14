import { expect, test } from "@playwright/test";
import { barValues, enterCustomArray } from "./helpers";

test.describe("mobile viewport", () => {
  for (const path of ["/", "/sort", "/compare", "/search", "/algorithms"]) {
    test(`${path} has no horizontal page overflow`, async ({ page }) => {
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }

  test("the visualizer is usable: controls are reachable and a sort completes", async ({ page }) => {
    await page.goto("/sort");
    await enterCustomArray(page, "5 1 4 2 3");
    for (const name of ["Step forward", "Step backward", "Play", "Skip to end", "Restart"]) {
      await expect(page.getByRole("button", { name })).toBeVisible();
    }
    await page.getByRole("button", { name: "Skip to end" }).click();
    expect(await barValues(page)).toEqual([1, 2, 3, 4, 5]);
    const bar = await page.getByTestId("viz").boundingBox();
    expect(bar!.width).toBeGreaterThan(200);
  });

  test("the comparison workspace is usable: lanes stack, controls reachable, a run completes", async ({ page }) => {
    await page.goto("/compare");
    await enterCustomArray(page, "5 1 4 2 3");
    for (const name of ["Step all forward", "Step all backward", "Play all", "Skip all to end", "Restart all"]) {
      await expect(page.getByRole("button", { name })).toBeVisible();
    }
    const a = await page.getByTestId("lane-bubble").boundingBox();
    const b = await page.getByTestId("lane-merge").boundingBox();
    expect(b!.y).toBeGreaterThan(a!.y + a!.height - 1); // stacked vertically on a phone
    await page.getByRole("button", { name: "Skip all to end" }).click();
    await expect(page.getByTestId("shared-status")).toContainText("2 of 2 algorithms finished");
  });

  test("the search visualizer is usable: wraps cells, controls reachable, search completes", async ({ page }) => {
    await page.goto("/search");
    await page.getByLabel("Custom array").fill("3 6 9 12 15 18 21 24 27 30 33 36");
    await page.getByRole("button", { name: "Use these values" }).click();
    await page.getByLabel("Target value").fill("33");
    for (const name of ["Step forward", "Step backward", "Play", "Skip to end", "Restart"]) {
      await expect(page.getByRole("button", { name })).toBeVisible();
    }
    await page.getByRole("button", { name: "Skip to end" }).click();
    await expect(page.getByTestId("result")).toContainText("Found 33 at index 10");
  });
});
