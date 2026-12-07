import { expect, test } from "@playwright/test";

const url = "/features/adaptive-articles";

test("adaptive copy, funding link, questions, and edition links are correct", async ({ page }) => {
  await page.goto(url);
  const main = page.getByRole("main");
  await expect(main.getByRole("link", { name: "cuts to scientific funding", exact: true })).toHaveAttribute("href", "https://www.nytimes.com/interactive/2026/11/09/science/trump-funding-cuts-young-scientists-phd-research.html");
  await expect(page.locator(".feature-page-heading p")).toHaveCount(3);
  await expect(main.getByRole("heading", { name: "The Public Edition", exact: true })).toBeVisible();
  await expect(main.getByRole("list").getByRole("listitem")).toHaveText([
    "What problem is being solved?", "Why is this problem relevant?", "What did the researchers do, and how?", "What were the results?", "What are the impacts and next steps?",
  ]);
  await expect(main).toContainText("brief narrated video");
  await expect(main).not.toContainText("60-minute");
  const demo = page.locator(".edition-demo");
  expect(await demo.evaluate((element) => Boolean(element.previousElementSibling?.classList.contains("feature-page-heading") && element.nextElementSibling?.classList.contains("feature-page-sections")))).toBe(true);
  for (const [label, edition] of [["Explore the Public edition", "public"], ["Read the Researcher edition", "researcher"]]) {
    await main.getByRole("link", { name: label, exact: true }).click();
    await expect(page.getByRole("radio", { name: new RegExp(edition, "i") })).toHaveAttribute("aria-checked", "true");
    await page.goBack();
  }
});

test("preview runs Public to Researcher to Public without changing the page", async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(url);
  const demo = page.locator(".edition-demo");
  await demo.scrollIntoViewIfNeeded();
  const scroll = await page.evaluate(() => window.scrollY);
  await expect(demo).toHaveAttribute("data-edition", "public");
  await expect(demo).toHaveAttribute("data-edition", "researcher", { timeout: 6000 });
  const size = isMobile ? "mobile" : "desktop";
  const research = demo.locator(`.edition-demo-${size} .edition-demo-researcher`);
  await expect(research).toHaveCSS("opacity", "1");
  await expect(demo).toHaveAttribute("data-edition", "public", { timeout: 8000 });
  await expect(research).toHaveCSS("opacity", "0");
  await expect(page).toHaveURL(url);
  expect(await page.evaluate(() => window.scrollY)).toBe(scroll);
  await expect(demo.locator("video, iframe, audio, a")).toHaveCount(0);
  const stage = await demo.locator(".edition-demo-stage").boundingBox();
  const heading = await page.locator(".feature-page-heading").boundingBox();
  expect(Math.abs(stage!.width - heading!.width)).toBeLessThanOrEqual(2);
  expect(stage!.height).toBeGreaterThanOrEqual(190);
  expect(stage!.height).toBeLessThanOrEqual(320);
  expect(await demo.locator(`.edition-demo-${size} img`).first().evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
  await expect(demo.getByRole("button", { name: /pause|play edition/i })).toHaveCount(0);
  await demo.locator(".edition-demo-stage").hover();
  await demo.locator(".edition-demo-stage").click({ position: { x: 25, y: 25 } });
  await expect(demo).toHaveAttribute("data-playing", "true");
  await demo.locator("summary").click();
  await demo.getByRole("button", { name: "Use static preview" }).click();
  await expect(demo).toHaveAttribute("data-edition", "comparison");
  await expect(demo).toHaveAttribute("data-playing", "false");
  await demo.getByRole("button", { name: "Animate preview" }).focus();
  await page.keyboard.press("Enter");
  await expect(demo).toHaveAttribute("data-playing", "true");
});

test("reduced motion starts with a static comparison and allows keyboard opt-in", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(url);
  const demo = page.locator(".edition-demo");
  await expect(demo).toHaveAttribute("data-edition", "comparison");
  await expect(demo).toHaveAttribute("data-playing", "false");
  await expect(demo.getByRole("img")).toHaveAccessibleName(/Static comparison/);
  await demo.locator("summary").click();
  await demo.getByRole("button", { name: "Animate preview" }).focus();
  await page.keyboard.press("Enter");
  await expect(demo).toHaveAttribute("data-playing", "true");
  await expect(demo).toHaveAttribute("data-edition", "researcher", { timeout: 6000 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(demo).toHaveAttribute("data-playing", "false");
  await expect(demo).toHaveAttribute("data-edition", "comparison");
});
