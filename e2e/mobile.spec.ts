import { expect, test } from "@playwright/test";
import { barValues, enterCustomArray } from "./helpers";

test.describe("mobile viewport", () => {
  for (const path of ["/", "/sort", "/algorithms"]) {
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
});
