// npm run start must already be running. Usage: node scripts/capture_design_comparison.mjs before|after
import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";
const phase = process.argv[2];
if (!["before", "after"].includes(phase)) throw new Error("Expected before or after");
const directory = `.artifacts/shadcn-comparison/${phase}`;
await mkdir(directory, { recursive: true });
const browser = await chromium.launch();
try {
  for (const [device, width, height] of [["desktop", 1440, 1000], ["mobile", 390, 844], ["wide", 2560, 1440]]) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: "reduce" });
    await page.goto("http://localhost:3000"); await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${directory}/${device}-home.png`, fullPage: true });
    await page.goto("http://localhost:3000/features/adaptive-articles");
    await page.screenshot({ path: `${directory}/${device}-feature.png`, fullPage: true });
    await page.goto("http://localhost:3000/article/joining-inconel-718-grcop42?view=researcher");
    await page.locator("#abstract").scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${directory}/${device}-reader.png` });
    for (const number of [3, 4, 5, 7, 12, 13]) {
      const figure = page.locator(`#figure-${number}`);
      await figure.scrollIntoViewIfNeeded();
      await figure.screenshot({ path: `${directory}/${device}-figure-${number}.png`, animations: "disabled" });
    }
    await page.close();
  }
} finally { await browser.close(); }
