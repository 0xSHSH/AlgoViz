import { expect, type Page } from "@playwright/test";

export const barValues = (page: Page) =>
  page.getByTestId("bar").evaluateAll((els) => els.map((e) => Number(e.getAttribute("data-value"))));

export const stepCounter = async (page: Page) => Number(await page.getByTestId("step-counter").textContent());

export async function enterCustomArray(page: Page, text: string) {
  await page.getByLabel("Custom array").fill(text);
  await page.getByRole("button", { name: "Use these values" }).click();
}

export async function playToCompletion(page: Page) {
  await page.getByLabel("Speed").selectOption("128");
  await page.getByRole("button", { name: "Play" }).click();
  await expect(page.getByRole("button", { name: "Replay" })).toBeVisible({ timeout: 30_000 });
}

export const isAscending = (a: number[]) => a.every((v, i) => i === 0 || (a[i - 1] as number) <= v);
