import { expect, test } from "@playwright/test";
import { paper } from "../../src/content/paper";

const features = ["Adaptive articles", "Interactive figures", "Open review and academic discussion"];
const article = `/article/${paper.slug}`;

test("header has three top-level destinations and its disclosure supports mouse, touch and outside dismissal", async ({ page, isMobile }) => {
  await page.goto("/about");
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  const trigger = nav.getByRole("button", { name: "Key features", exact: true });
  await expect(page.locator(".prototype-badge")).toHaveCount(0);
  if ((page.viewportSize()?.width ?? 0) > 1000) {
    const header = await page.locator(".site-header").evaluate((element) => ({ right: element.getBoundingClientRect().right, padding: Number.parseFloat(getComputedStyle(element).paddingRight) }));
    const bounds = (await nav.boundingBox())!;
    expect(bounds.x + bounds.width).toBeCloseTo(header.right - header.padding, 0);
    expect(bounds.x).toBeGreaterThan((await page.locator(".brand").boundingBox())!.x + (await page.locator(".brand").boundingBox())!.width);
  }
  await expect(nav.locator(":scope > a")).toHaveText(["Papers", "About"]);
  await expect(nav.getByRole("button")).toHaveCount(1);
  await expect(nav.getByRole("link")).toHaveCount(2);
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(nav.getByRole("link", { name: "About", exact: true })).toHaveAttribute("aria-current", "page");
  if (!isMobile) { await trigger.hover(); await expect(trigger).toHaveAttribute("aria-expanded", "false"); }
  if (isMobile) await trigger.tap(); else await trigger.click();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  const panel = page.locator(`#${await trigger.getAttribute("aria-controls")}`.replaceAll(":", "\\:"));
  await expect(panel.getByRole("link")).toHaveText(features);
  if (isMobile) {
    const header = (await page.locator(".site-header").boundingBox())!;
    const bounds = (await panel.boundingBox())!;
    expect(bounds.y + bounds.height).toBeLessThanOrEqual(header.y + header.height);
    expect((await page.getByRole("main").boundingBox())!.y).toBeGreaterThanOrEqual(header.y + header.height);
  }
  const outside = page.getByRole("heading", { name: "About", exact: true });
  if (isMobile) await outside.tap(); else await outside.click();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await trigger.click();
  const interactive = panel.getByRole("link", { name: "Interactive figures", exact: true });
  if (isMobile) await interactive.tap(); else await interactive.click();
  await expect(page).toHaveURL("/features/interactive-figures");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(trigger).toHaveAttribute("data-active", "true");
});

test("dropdown supports keyboard focus, arrows, Escape, Tab and active feature links", async ({ page }) => {
  await page.goto("/features/adaptive-articles");
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  const trigger = nav.getByRole("button", { name: "Key features", exact: true });
  await trigger.focus();
  await page.keyboard.press("Tab"); await page.keyboard.press("Shift+Tab");
  await expect(trigger).toHaveCSS("outline-style", "solid");
  await page.keyboard.press("ArrowUp");
  await expect(nav.getByRole("link", { name: features[2], exact: true })).toBeFocused();
  await page.keyboard.press("Home");
  await expect(nav.getByRole("link", { name: features[0], exact: true })).toBeFocused();
  await expect(nav.getByRole("link", { name: features[0], exact: true })).toHaveAttribute("aria-current", "page");
  await page.keyboard.press("End");
  await expect(nav.getByRole("link", { name: features[2], exact: true })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(trigger).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expect(nav.getByRole("link", { name: features[0], exact: true })).toBeFocused();
  await page.keyboard.press("End"); await page.keyboard.press("Tab");
  await expect(nav.getByRole("link", { name: "Papers", exact: true })).toBeFocused();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
});

test("Papers reuses the featured study and opens its default Public edition", async ({ page }) => {
  await page.goto("/papers");
  await expect(page).toHaveTitle("Papers | NPI");
  await expect(page.getByRole("heading", { name: "Papers", exact: true })).toBeVisible();
  const listing = page.locator(".papers-page article");
  await expect(listing).toHaveCount(1);
  await expect(listing.getByRole("heading", { level: 2 })).toHaveText(paper.title);
  await expect(listing.locator(".paper-card-authors")).toHaveText(paper.authors.join(" · "));
  await expect(listing).toContainText(paper.journal);
  await expect(listing).toContainText(paper.published);
  await expect(listing).toContainText(paper.doi);
  for (const link of await listing.getByRole("link").all()) await expect(link).toHaveAttribute("href", article);
  const comingSoon = page.getByText("More papers coming soon.", { exact: true });
  await expect(comingSoon).toBeVisible();
  expect(await comingSoon.evaluate((element) => element.previousElementSibling?.tagName)).toBe("SECTION");
  await listing.getByRole("link", { name: paper.title, exact: true }).click();
  await expect(page).toHaveURL(article);
  await expect(page.getByRole("radio", { name: /public/i })).toHaveAttribute("aria-checked", "true");
  await expect(page.getByRole("navigation").getByRole("link", { name: "Papers", exact: true })).toHaveAttribute("aria-current", "page");
  await page.getByRole("radio", { name: /researcher/i }).click();
  await expect(page.getByRole("navigation").getByRole("link", { name: "Papers", exact: true })).toHaveAttribute("aria-current", "page");
});

test("About contains the supplied biography, local proportional portrait, launch update and email", async ({ page }) => {
  await page.goto("/about");
  await expect(page).toHaveTitle("About | NPI");
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText("About");
  await expect(main.getByRole("heading", { level: 2 })).toHaveText(["Team", "Updates", "Contact us"]);
  await expect(main).toContainText("founded in 2026 in response to current challenges in scientific communication");
  await expect(main).toContainText("artificial intelligence benchmarking for computer numerically controlled (CNC) manufacturing tasks");
  const image = main.getByRole("img", { name: "Jakub (Kuba) Preis, founder of the New Publishing Initiative" });
  await image.scrollIntoViewIfNeeded();
  await expect(image).toHaveAttribute("src", "/team/jakub-preis.jpg");
  await image.evaluate((element: HTMLImageElement) => element.decode());
  expect(await image.evaluate((element: HTMLImageElement) => [element.naturalWidth, element.naturalHeight])).toEqual([800, 1067]);
  const bounds = (await image.boundingBox())!;
  expect(bounds.width).toBeLessThanOrEqual(240);
  expect(Math.abs((bounds.width - 2) / (bounds.height - 2) - 800 / 1067)).toBeLessThan(.005);
  const caption = main.locator(".founder-profile figcaption");
  await expect(caption.locator(":scope > span")).toHaveText("Founder: Jakub (Kuba) Preis");
  const website = caption.getByRole("link", { name: /jakubpreis\.com/ });
  await expect(website).toHaveAttribute("href", "https://jakubpreis.com");
  await expect(website).toHaveAttribute("target", "_blank");
  await expect(website).toHaveAttribute("rel", "noopener noreferrer");
  expect((await website.boundingBox())!.y).toBeGreaterThanOrEqual((await caption.locator(":scope > span").boundingBox())!.y + (await caption.locator(":scope > span").boundingBox())!.height);
  await expect(main.locator("time")).toHaveAttribute("datetime", "2026-12");
  await expect(main.getByRole("listitem")).toHaveText("December 2026 — NPI is officially launched!");
  const email = main.getByRole("link", { name: "newpublishinginitiative@gmail.com", exact: true });
  await expect(email).toHaveAttribute("href", "mailto:newpublishinginitiative@gmail.com");
  await expect(email).toHaveCSS("color", "rgb(29, 78, 216)");
  await expect(email).toHaveCSS("text-decoration-line", "underline");
  await page.reload();
  await expect(page.getByRole("heading", { name: "About", exact: true })).toBeVisible();
});

test("new pages retain active navigation, browser history and narrow-screen layout", async ({ page }) => {
  await page.goto("/papers");
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  await nav.getByRole("link", { name: "About", exact: true }).click();
  await expect(page).toHaveURL("/about");
  await page.goBack();
  await expect(page).toHaveURL("/papers");
  await expect(nav.getByRole("link", { name: "Papers", exact: true })).toHaveAttribute("aria-current", "page");
  await page.goForward();
  await expect(nav.getByRole("link", { name: "About", exact: true })).toHaveAttribute("aria-current", "page");
  for (const width of [320, 390, 1024, 1100, 1440, 2560]) {
    await page.setViewportSize({ width, height: 1000 });
    const trigger = nav.getByRole("button", { name: "Key features", exact: true });
    await trigger.click();
    for (const control of await nav.locator("a:visible, button:visible").all()) {
      const bounds = (await control.boundingBox())!;
      expect(bounds.x).toBeGreaterThanOrEqual(0);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(width + 1);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.keyboard.press("Escape");
  }
  await page.getByRole("link", { name: /NPI.*home/ }).click();
  await expect(page).toHaveURL("/");
});
