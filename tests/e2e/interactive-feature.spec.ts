import { expect, test, type Locator, type Page } from "@playwright/test";

const url = "/features/interactive-figures";
const open = async (page: Page) => { await page.emulateMedia({ reducedMotion: "reduce" }); await page.goto(url); await page.evaluate(() => document.fonts.ready); };
const uniqueIds = async (page: Page) => expect(await page.locator("[id]").evaluateAll((elements) => elements.map((element) => element.id).filter((id, index, ids) => ids.indexOf(id) !== index))).toEqual([]);
async function contained(inner: Locator, outer: Locator) {
  const a = (await inner.boundingBox())!, b = (await outer.boundingBox())!;
  expect(a.x).toBeGreaterThanOrEqual(b.x - 1); expect(a.y).toBeGreaterThanOrEqual(b.y - 1);
  expect(a.x + a.width).toBeLessThanOrEqual(b.x + b.width + 1); expect(a.y + a.height).toBeLessThanOrEqual(b.y + b.height + 1);
}

test("interactive feature has five sourced examples with responsive comparisons and no PDF access", async ({ page, isMobile }) => {
  await open(page);
  await expect(page.getByRole("heading", { name: "Interactive Figures", exact: true })).toBeVisible();
  await expect(page.locator(".feature-page-heading > p")).toHaveCount(2);
  await expect(page.locator(".figure-feature-sections > section")).toHaveCount(5);
  await expect(page.getByText("Annotated video example coming soon.", { exact: true })).toHaveCount(0);
  await expect(page.locator('[data-example="video"] .shear-band-stage > img')).toBeVisible();
  await expect(page.locator(".figure-feature-sections video")).toHaveCount(0);
  await expect(page.locator('a[href*="original-paper.pdf"]')).toHaveCount(0);
  await expect(page.getByRole("navigation").getByRole("button", { name: "Key features", exact: true })).toHaveAttribute("data-active", "true");
  const comparison = page.locator('[data-example="multipart"] .figure-comparison');
  const boxes = await comparison.locator(":scope > .figure-example").evaluateAll((elements) => elements.map((element) => { const r = element.getBoundingClientRect(); return { x: r.x, y: r.y }; }));
  expect(isMobile ? boxes[1].y > boxes[0].y : boxes[1].x > boxes[0].x).toBe(true);
  await expect(page.locator('[data-example="multipart"] .figure-example-original img')).toHaveAttribute("src", "/figures/figure-1.png");
  await expect(page.locator('[data-example="numerical"] .figure-example-original img')).toHaveAttribute("src", "/figures/figure-3.png");
  await uniqueIds(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.setViewportSize({ width: 2560, height: 1440 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const cell = page.locator('[data-example="numerical"] .figure-example').last();
  expect(await cell.locator(".ternary-diagram-grid").evaluate((element) => getComputedStyle(element).gridTemplateColumns.split(" ").length)).toBe(2);
  await expect(page.locator(".feature-try a")).toHaveCount(2);
  await expect(page.locator(".figure-mode-control")).toHaveCount(0);
  await expect(page.locator(".figure-example .figure-links")).toHaveCount(0);
  expect(await page.locator(".figure-example > h3").allTextContents()).toEqual(["Original figure", "Interactive figure", "Original figure", "Interactive figure", "Original figure", "Interactive figure", "Original figure", "Interactive figure", "Interactive figure", "Interactive figure"]);
});

test("panel references, bounded arrows, zoom and the isolated full viewer retain Figure 1 selection", async ({ page }) => {
  await open(page);
  const example = page.locator('[data-example="multipart"]');
  const viewer = example.locator(".science-figure");
  await expect(viewer.locator(".figure-image img")).toHaveAttribute("src", "/figures/panels/figure-1a.png");
  await expect(viewer.getByRole("button", { name: "Previous panel of Figure 1" })).toHaveCount(0);
  await viewer.getByRole("button", { name: "Next panel of Figure 1" }).click();
  await expect(viewer.locator(".figure-image img")).toHaveAttribute("src", "/figures/panels/figure-1b.png");
  for (const panel of ["a", "b", "c"] as const) {
    await example.getByRole("button", { name: `Figure 1(${panel})`, exact: true }).focus();
    await page.keyboard.press("Enter");
    await expect(viewer.locator(".figure-image img")).toHaveAttribute("src", `/figures/panels/figure-1${panel}.png`);
  }
  await expect(viewer.getByRole("button", { name: "Next panel of Figure 1" })).toHaveCount(0);
  await viewer.getByRole("button", { name: "Explore figure 1", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Figure 1 viewer", exact: true });
  await expect(dialog.locator(".lightbox-stage")).toHaveAttribute("data-figure-panel", "c");
  await expect(dialog.locator(".lightbox-stage > img")).toHaveCount(1);
  await dialog.getByRole("button", { name: "Zoom in", exact: true }).click();
  await expect(dialog.locator(".lightbox-tools")).toContainText("125%");
  await expect(dialog.locator(".figure-mode-control")).toHaveCount(0);
  await expect(dialog.getByRole("link", { name: "Open displayed image at original resolution" })).toHaveCount(0);
  await dialog.getByRole("button", { name: "Reset view", exact: true }).click();
  await expect(dialog.locator(".lightbox-tools")).toContainText("100%");
  await expect(dialog.locator(".lightbox-stage > img")).toHaveAttribute("src", "/figures/panels/figure-1c.png");
  await uniqueIds(page);
  await dialog.getByRole("button", { name: "Close", exact: true }).click();
  await example.getByRole("button", { name: "Figure 1(a)", exact: true }).click();
  await expect(viewer.locator(".figure-image img")).toHaveAttribute("src", "/figures/panels/figure-1a.png");
});

test("centered prose, matched desktop frames and aligned micrographs respond to actual image sizes", async ({ page }) => {
  await open(page);
  for (const width of [1024, 1440, 2560, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
    await page.locator(".figure-example img").evaluateAll((images) => Promise.all(images.map((image) => (image as HTMLImageElement).decode())));
    const heading = (await page.locator(".feature-page-heading").boundingBox())!;
    const sectionHeading = (await page.locator(".figure-feature-section > h2").first().boundingBox())!;
    const paragraph = (await page.locator(".figure-feature-section > p").first().boundingBox())!;
    expect(Math.abs(heading.x - sectionHeading.x)).toBeLessThan(1);
    expect(Math.abs(heading.x - paragraph.x)).toBeLessThan(1);
    expect(Math.abs(heading.x + heading.width / 2 - width / 2)).toBeLessThan(1);
    const multipart = page.locator('[data-example="multipart"]');
    const original = multipart.locator(".figure-original-frame");
    const interactive = multipart.locator(".figure-example-frame");
    const linked = page.locator('[data-example="linked"]');
    const source = linked.locator('[data-interactive-figure="5"] .figure-example-frame');
    const target = linked.locator('[data-interactive-figure="6"] .figure-example-frame');
    if (width > 900) {
      const videoExample = page.locator('[data-example="video"]');
      await expect.poll(async () => Math.abs((await videoExample.locator(".shear-band-frame").boundingBox())!.height - (await videoExample.locator(".figure-original-frame").boundingBox())!.height)).toBeLessThan(1);
      await contained(videoExample.locator(".shear-band-stage"), videoExample.locator(".shear-band-frame"));
      expect(await page.locator('[data-example="numerical"] .ternary-diagram-grid').evaluate((element) => getComputedStyle(element).gridTemplateColumns.split(" ").length)).toBe(2);
      const referenceHeight = (await original.boundingBox())!.height;
      for (const panel of ["a", "b", "c"] as const) {
        await multipart.getByRole("button", { name: `Figure 1(${panel})`, exact: true }).click();
        await expect.poll(async () => (await interactive.boundingBox())!.height).toBeCloseTo(referenceHeight, 0);
        await contained(multipart.locator(".figure-image"), interactive);
        await contained(multipart.locator(".figure-panel-navigation"), interactive);
      }
      await expect.poll(async () => Math.abs((await source.boundingBox())!.height - (await target.boundingBox())!.height)).toBeLessThan(1);
      await contained(source.locator(".figure5-layout"), source);
      await contained(source.locator(".figure5-description"), source);
      expect(await source.evaluate((element) => element.scrollHeight <= element.clientHeight + 1)).toBe(true);
      const micrograph = page.locator('[data-example="micrograph"]');
      expect(Math.abs((await micrograph.locator(".figure-original-frame img").boundingBox())!.y - (await micrograph.locator(".figure4-micrograph img").boundingBox())!.y)).toBeLessThan(1);
    } else {
      expect(await multipart.evaluate((element) => element.style.getPropertyValue("--example-frame-height"))).toBe("");
      expect(await linked.evaluate((element) => element.style.getPropertyValue("--example-frame-height"))).toBe("");
    }
    await expect(page.locator(".figure4-panel-label, .figure4-interaction-cue")).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test("instructions sit below the correct heading and shared rows align figures as text grows", async ({ page }) => {
  await open(page);
  for (const width of [390, 1024, 1440, 2560]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
    for (const textSize of [16, 32]) {
      await page.evaluate((size) => { document.documentElement.style.fontSize = `${size}px`; }, textSize);
      await page.locator(".figure-example img").evaluateAll((images) => Promise.all(images.map((image) => (image as HTMLImageElement).decode())));
      for (const name of ["video", "multipart", "numerical", "micrograph", "linked"]) {
        const example = page.locator(`[data-example="${name}"]`);
        const columns = example.locator(".figure-example");
        const instructionColumn = columns.nth(name === "linked" ? 0 : 1);
        const instruction = instructionColumn.locator(":scope > .figure-example-instruction");
        await expect(instruction).toHaveCount(1);
        await expect(example.locator(".figure-example-instruction")).toHaveCount(1);
        expect(await instruction.evaluate((element) => element.previousElementSibling?.tagName)).toBe("H3");
        const heading = (await instructionColumn.locator(":scope > h3").boundingBox())!;
        const hint = (await instruction.boundingBox())!;
        const body = (await instructionColumn.locator(".figure-example-content").boundingBox())!;
        expect(hint.y).toBeGreaterThanOrEqual(heading.y + heading.height);
        expect(body.y).toBeGreaterThanOrEqual(hint.y + hint.height);
        expect(Math.abs(hint.x - heading.x)).toBeLessThan(1);
        if (textSize === 32) expect(hint.height).toBeGreaterThan(40);
        const leftHeading = (await columns.first().locator(":scope > h3").boundingBox())!;
        const rightHeading = (await columns.last().locator(":scope > h3").boundingBox())!;
        const leftBody = (await columns.first().locator(".figure-example-content").boundingBox())!;
        const rightBody = (await columns.last().locator(".figure-example-content").boundingBox())!;
        if (width > 900) {
          expect(Math.abs(leftHeading.y - rightHeading.y)).toBeLessThan(1);
          expect(Math.abs(leftBody.y - rightBody.y)).toBeLessThan(1);
        } else {
          const plainColumn = columns.nth(name === "linked" ? 1 : 0);
          const plainHeading = (await plainColumn.locator(":scope > h3").boundingBox())!;
          const plainBody = (await plainColumn.locator(".figure-example-content").boundingBox())!;
          expect(plainBody.y - plainHeading.y - plainHeading.height).toBeCloseTo(12, 0);
          expect(body.y - hint.y - hint.height).toBeCloseTo(12, 0);
        }
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
  }
});

test("Figure 3 overlays, tooltips, unique SVG definitions and Figure 4 article links work", async ({ page }) => {
  await open(page);
  const example = page.locator('[data-example="numerical"]');
  await example.getByRole("button", { name: "Experimental results", exact: true }).click();
  await expect(example.locator(".experimental-marker")).toHaveCount(0);
  await example.getByRole("button", { name: "Experimental results", exact: true }).click();
  await example.getByRole("radio", { name: "CALPHAD solidification paths", exact: true }).click();
  await expect(example.getByRole("radio", { name: "CALPHAD solidification paths", exact: true })).toHaveAttribute("aria-checked", "true");
  const marker = example.locator(".experimental-marker").first();
  await marker.focus();
  await expect(example.locator(".ternary-tooltip")).toBeVisible();
  await contained(example.locator(".ternary-tooltip"), marker.locator("xpath=ancestor::div[contains(@class,'ternary-plot')]"));
  await example.getByRole("button", { name: /^Select solidification path A\./ }).click();
  await expect(example.getByRole("link", { name: /Open Figure 4, path A/ })).toHaveAttribute("href", "/article/joining-inconel-718-grcop42?view=researcher#figure-4-path-a");
  await expect(page).toHaveURL(url);
  await example.getByRole("button", { name: "Explore figure 3", exact: true }).click();
  await uniqueIds(page);
  await page.getByRole("dialog").getByRole("button", { name: "Close", exact: true }).click();
});

test("Figure 4d reuses the saved classifications with pointer, touch and keyboard while the original stays static", async ({ page, isMobile }) => {
  await open(page);
  const example = page.locator('[data-example="micrograph"]');
  const original = example.locator(".figure-example").first();
  const image = example.getByRole("application", { name: /Panel \(d\) micrograph/ });
  await expect(page.locator(".figure4-interactive")).toHaveCount(0);
  await image.focus(); await page.keyboard.press("Home");
  await expect(example.getByRole("status")).toHaveText("Cu-deprived phase");
  await page.keyboard.press("End");
  await expect(example.getByRole("status")).toHaveText("Cu-rich phase");
  await image.scrollIntoViewIfNeeded();
  const box = (await image.boundingBox())!;
  const inspect = async (x: number, y: number) => { const point = { x: box.x + box.width * x, y: box.y + box.height * y }; if (isMobile) await page.touchscreen.tap(point.x, point.y); else await page.mouse.click(point.x, point.y); };
  await inspect(280 / 850, 150 / 638);
  await expect(example.getByRole("status")).toHaveText("Cu-deprived phase");
  await contained(example.getByRole("status"), image);
  await inspect(700 / 850, 550 / 638);
  await expect(example.getByRole("status")).toHaveCount(0);
  await expect(original.getByRole("application")).toHaveCount(0);
  await expect(original.getByRole("status")).toHaveCount(0);
});

test("all three composition markers connect to local Figure 6, persist and stay isolated from article events", async ({ page, isMobile }) => {
  await open(page);
  const example = page.locator('[data-example="linked"]');
  const source = example.locator('[data-interactive-figure="5"]');
  const target = example.locator('[data-interactive-figure="6"]');
  await expect(target.locator(".highlighted")).toHaveCount(0);
  for (const [panel, composition] of [["a",1],["b",2],["c",3]] as const) {
    const marker = source.locator(`[data-tip-panel="${panel}"]`).first();
    await marker.scrollIntoViewIfNeeded();
    if (isMobile) await marker.tap(); else { await marker.focus(); await page.keyboard.press("Enter"); }
    await expect(target.locator(`[data-figure6-panel="${panel}"]`)).toHaveClass(/highlighted/);
    await expect(target.locator(".highlighted")).toHaveCount(1);
    await expect(target.locator(".figure6-announcement")).toContainText(`composition ${composition}`);
    await expect(page).toHaveURL(url);
  }
  await source.locator(".figure5-controls").getByRole("button", { name: "Gradient path", exact: true }).click();
  await expect(target.locator('[data-figure6-panel="c"]')).toHaveClass(/highlighted/);
  await source.locator(".figure5-controls").getByRole("button", { name: "Gradient path", exact: true }).click();
  await source.getByRole("button", { name: "Explore figure 5", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Figure 5 viewer", exact: true });
  await dialog.locator('[data-tip-panel="b"]').first().click();
  await expect(dialog).toHaveCount(0);
  await expect(target.locator('[data-figure6-panel="b"]')).toHaveClass(/highlighted/);
  await page.evaluate(() => window.dispatchEvent(new CustomEvent("npi:focus-figure6", { detail: { panel: "a" } })));
  await expect(target.locator('[data-figure6-panel="b"]')).toHaveClass(/highlighted/);
  await target.getByRole("button", { name: "Explore figure 6", exact: true }).click();
  await expect(page.getByRole("dialog").locator('[data-figure6-panel="b"]')).toHaveClass(/highlighted/);
  await uniqueIds(page);
  await page.getByRole("dialog").getByRole("button", { name: "Close", exact: true }).click();
});
