import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Automated checks catch only a subset of accessibility problems. A pass here is not a
// compliance claim; keyboard and screen-reader behavior still needs manual review.
for (const theme of ["light", "dark"] as const) {
  for (const path of ["/", "/sort", "/compare", "/search", "/algorithms","/learn","/account"]) {
    test(`axe finds no violations on ${path} (${theme})`, async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem("algoviz-theme", t), theme);
      await page.goto(path);
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
      const summary = results.violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`);
      expect(summary).toEqual([]);
    });
  }
}
