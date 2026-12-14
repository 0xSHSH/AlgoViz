import { test, expect } from "@playwright/test";
test("lab navigation, keyboard stepping, reduced motion and mobile layout", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 375, height: 780 });
  await page.goto("/learn?lesson=dijkstra");
  await page.getByRole("button", { name: "Next" }).press("Enter");
  await expect(page.getByRole("status")).toContainText("Settle 0");
  await page.getByText("Finish").click();
  await expect(page.getByRole("status")).toHaveText("Shortest distance: 7");
  await page.getByLabel("Lesson").selectOption("Min heap");
  await page.getByText("Extract minimum").click();
  await expect(page.getByRole("status")).toContainText("3 items");
  await page.getByText("Undo").click();
  await expect(page.getByRole("status")).toContainText("4 items");
  await page.getByLabel("Lesson").selectOption("Longest common subsequence");
  await page.getByText("Finish").click();
  await expect(page.getByRole("status")).toContainText("LCS length: 3");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(375);
});
