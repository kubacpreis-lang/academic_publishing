import { expect, test } from "@playwright/test";

const features = [
  ["adaptive-articles", "Adaptive articles"],
  ["interactive-figures", "Interactive figures"],
  ["open-review", "Open review and academic discussion"],
] as const;
const paper = "/article/joining-inconel-718-grcop42";

test("feature cards open explanation pages with active navigation and working article examples", async ({ page }) => {
  for (const [slug, title] of features) {
    await page.goto("/");
    await expect(page.locator(".hero > p")).toHaveCount(2);
    await expect(page.locator(".hero > p").first()).toContainText("Most researchers still use a static PDF");
    const card = page.locator(".features-grid").getByRole("link", { name: title, exact: true });
    await card.click();
    await expect(page).toHaveURL(`/features/${slug}`);
    await expect(page.getByRole("heading", { name: slug === "interactive-figures" ? "Interactive Figures" : title, exact: true })).toBeVisible();
    const navigation = page.getByRole("navigation", { name: "Main navigation" });
    const featureMenu = navigation.getByRole("button", { name: "Key features", exact: true });
    await expect(featureMenu).toHaveAttribute("data-active", "true");
    await featureMenu.click();
    await expect(navigation.getByRole("link", { name: title, exact: true })).toHaveAttribute("aria-current", "page");
    await page.keyboard.press("Escape");
    await expect(page.locator(".feature-page-sections > section")).toHaveCount(slug === "interactive-figures" ? 5 : 2);
    await expect(page.locator(".feature-try a")).toHaveCount(2);
    for (const example of await page.locator(".feature-try a").all()) {
      const href = await example.getAttribute("href");
      await example.click();
      await expect(page).toHaveURL(href!);
      await expect(page.getByRole("radiogroup", { name: "Reading level" })).toBeVisible();
      const target = new URL(href!, "http://localhost").hash;
      if (target) await expect(page.locator(target)).toHaveCount(1);
      await expect(page.getByRole("navigation").getByRole("link", { name: "Papers", exact: true })).toHaveAttribute("aria-current", "page");
      await page.goBack();
    }
    await page.reload();
    await expect(page.getByRole("heading", { name: slug === "interactive-figures" ? "Interactive Figures" : title, exact: true })).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.getByRole("link", { name: /NPI.*home/ }).click();
    await expect(page).toHaveURL("/");
  }
});

test("top navigation supports direct URLs, keyboard, and browser history", async ({ page }) => {
  await page.goto("/features/adaptive-articles");
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  for (const link of await nav.getByRole("link").all()) {
    await expect(link).toBeVisible();
    const box = await link.boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  }
  const trigger = nav.getByRole("button", { name: "Key features", exact: true });
  await trigger.focus();
  await page.keyboard.press("ArrowDown");
  await expect(nav.getByRole("link", { name: "Adaptive articles", exact: true })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  const interactive = nav.getByRole("link", { name: "Interactive figures", exact: true });
  await expect(interactive).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/features/interactive-figures");
  await page.goBack();
  await expect(page).toHaveURL("/features/adaptive-articles");
  await expect(trigger).toHaveAttribute("data-active", "true");
  await trigger.click();
  await expect(nav.getByRole("link", { name: "Adaptive articles", exact: true })).toHaveAttribute("aria-current", "page");
  await page.keyboard.press("Escape");
  await page.goForward();
  await trigger.click();
  await expect(interactive).toHaveAttribute("aria-current", "page");
  await nav.getByRole("link", { name: "Open review and academic discussion", exact: true }).click();
  await expect(page.locator(".feature-page")).toContainText("Fictional demonstration");
  await nav.getByRole("link", { name: "Papers", exact: true }).click();
  await expect(page).toHaveURL("/papers");
  await page.getByRole("link", { name: "Read the paper", exact: true }).click();
  await expect(page).toHaveURL(paper);
});

test("feature cards expose keyboard focus and honor reduced motion", async ({ page, isMobile }) => {
  await page.goto("/");
  const card = page.locator(".feature-card").first();
  await card.focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(card).toBeFocused();
  await expect(card).toHaveCSS("outline-style", "solid");
  if (!isMobile) {
    await card.hover();
    await expect.poll(() => card.evaluate((el) => getComputedStyle(el).transform)).not.toBe("none");
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await card.hover();
  await expect(card).toHaveCSS("transform", "none");
  await expect(card).toHaveCSS("transition-duration", "0s");
  await card.press("Enter");
  await expect(page).toHaveURL("/features/adaptive-articles");
});
