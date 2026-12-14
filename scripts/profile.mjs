import { chromium } from "@playwright/test";
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
});
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
  });
  await page.goto(
    (process.env.PROFILE_URL || "http://localhost:3000") + "/sort?algo=bubble",
  );
  await page.getByLabel("Array size").press("End");
  await page.waitForFunction(
    () => document.querySelectorAll('[data-testid="bar"]').length === 200,
  );
  await page.getByLabel("Speed").selectOption("128");
  await page.getByRole("button", { name: "Play", exact: true }).click();
  const samples = await page.evaluate(async () => {
    const timestamps = [];
    for (let i = 0; i < 61; i++)
      timestamps.push(
        await new Promise((resolve) => requestAnimationFrame(resolve)),
      );
    return timestamps
      .slice(1)
      .map((t, i) => t - timestamps[i])
      .sort((a, b) => a - b);
  });
  console.log({
    chromium: browser.version(),
    frames: samples.length,
    medianMs: (samples[29] + samples[30]) / 2,
    p95Ms: samples[56],
    maxMs: samples[59],
  });
} finally {
  await browser.close();
}
