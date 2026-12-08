import { expect, test, type Locator, type Page } from "@playwright/test";

const article = "/article/joining-inconel-718-grcop42/";
const pdfUrl = "https://www.sciencedirect.com/science/article/pii/S0264127525001534/pdfft?md5=0ec6a98dc4edde7b699db0a2511e24e0&pid=1-s2.0-S0264127525001534-main.pdf";

async function publisherLinks(scope: Locator) {
  const links = scope.locator('a[href*="/pdfft"]');
  expect(await links.count()).toBeGreaterThan(0);
  for (const link of await links.all()) {
    await expect(link).toHaveAttribute("href", pdfUrl);
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", "noopener noreferrer");
    await expect(link).toHaveAttribute("aria-label", /opens in a new tab/);
    if (await link.isVisible()) await expect(link).toHaveAccessibleName(/opens in a new tab/);
  }
}

test("publisher PDF access remains researcher-only in the toolbar and all figure viewers", async ({ page, request }) => {
  await page.goto(article + "?view=public");
  await expect(page.getByRole("radio", { name: /public/i })).toHaveAttribute("aria-checked", "true");
  await expect(page.locator('a[href*="/pdfft"]')).toHaveCount(0);
  await page.locator("#figure-2").getByRole("button", { name: "Explore figure 2", exact: true }).click();
  await expect(page.getByRole("dialog").locator('a[href*="/pdfft"]')).toHaveCount(0);
  await page.getByRole("dialog").getByRole("button", { name: "Close", exact: true }).click();
  await page.getByRole("radio", { name: /researcher/i }).click();
  await publisherLinks(page.locator("body"));
  await page.locator("#figure-5").getByRole("button", { name: "Explore figure 5", exact: true }).click();
  await publisherLinks(page.getByRole("dialog"));
  await page.getByRole("dialog").getByRole("button", { name: "Close", exact: true }).click();
  await page.getByRole("button", { name: /^Inspect Fig\. 5(?:\D|$)/ }).first().click();
  const inspector = page.getByRole("complementary", { name: "Research figure and citation inspector" });
  await publisherLinks(inspector);
  expect((await request.get("/original-paper.pdf")).status()).toBe(404);
  await page.goto("/features/interactive-figures/");
  await expect(page.locator('a[href*="/pdfft"]')).toHaveCount(0);
});

type Context = "article" | "inspector" | "full viewer" | "feature" | "feature full viewer";
async function openFigure5(page: Page, context: Context) {
  const feature = context.startsWith("feature");
  await page.goto(feature ? "/features/interactive-figures/" : article + "?view=researcher");
  const example = page.locator('[data-example="linked"]');
  const source = feature ? example.locator('[data-interactive-figure="5"]') : page.locator("#figure-5");
  const target = feature ? example.locator('[data-interactive-figure="6"]') : page.locator("#figure-6");
  if (context === "inspector") {
    await page.getByRole("button", { name: /^Inspect Fig\. 5(?:\D|$)/ }).first().click();
    return { source: page.getByRole("complementary", { name: "Research figure and citation inspector" }), target };
  }
  if (context.includes("full viewer")) {
    await source.getByRole("button", { name: "Explore figure 5", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Figure 5 viewer", exact: true });
    await dialog.getByRole("button", { name: "Zoom in", exact: true }).click();
    return { source: dialog, target };
  }
  return { source, target };
}

for (const context of ["article", "inspector", "full viewer", "feature", "feature full viewer"] as Context[]) {
  test(`Figure 5 tooltip references are plain text and still select Figure 6 in the ${context}`, async ({ page, isMobile }, testInfo) => {
    test.setTimeout(60_000);
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const [panel, composition] of [["a", 1], ["b", 2], ["c", 3]] as const) {
      const { source, target } = await openFigure5(page, context);
      const marker = source.locator(`[data-tip-panel="${panel}"]`).first();
      await marker.scrollIntoViewIfNeeded();
      if (composition === 1 || isMobile) {
        await page.keyboard.press("Tab");
        await marker.focus();
      } else await marker.hover();
      const reference = source.getByRole("button", { name: `Figure 6, comp. ${composition}`, exact: true });
      await expect(reference).toBeVisible();
      const style = await reference.evaluate((element) => {
        const css = getComputedStyle(element);
        return { borders: [css.borderTopWidth, css.borderRightWidth, css.borderBottomWidth, css.borderLeftWidth],
          padding: [css.paddingTop, css.paddingRight, css.paddingBottom, css.paddingLeft],
          radius: css.borderRadius, background: css.backgroundColor, shadow: css.boxShadow,
          weight: css.fontWeight, display: css.display, outline: css.outlineStyle };
      });
      expect(style).toMatchObject({ borders: ["0px", "0px", "0px", "0px"], padding: ["0px", "0px", "0px", "0px"],
        radius: "0px", background: "rgba(0, 0, 0, 0)", shadow: "none", weight: "800", display: "block" });
      if (composition === 1) {
        await reference.focus();
        await expect(reference).toBeFocused();
        await expect(reference).toHaveCSS("outline-style", "solid");
        await expect(reference).toHaveCSS("outline-width", "2px");
        await page.screenshot({ path: testInfo.outputPath("tooltip.png") });
        await page.keyboard.press("Enter");
      } else {
        expect(style.outline).toBe("none");
        if (isMobile) await reference.tap(); else await reference.click();
      }
      await expect(target.locator(`[data-figure6-panel="${panel}"]`)).toHaveClass(/highlighted/);
      await expect(target.locator(".highlighted")).toHaveCount(1);
      if (context.includes("full viewer")) await expect(page.getByRole("dialog")).toHaveCount(0);
    }
  });
}
