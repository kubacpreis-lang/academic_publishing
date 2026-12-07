import { expect, test } from "@playwright/test";
import { DatabaseSync } from "node:sqlite";
import path from "node:path";

const article = "/article/joining-inconel-718-grcop42";
const createdMarkers: string[] = [];

test.afterEach(() => {
  if (!createdMarkers.length) return;
  const db = new DatabaseSync(path.join(process.cwd(), "data", "comments.db"));
  db.exec("PRAGMA busy_timeout = 5000");
  const remove = db.prepare("DELETE FROM comments WHERE body = ?");
  for (const marker of [...createdMarkers].reverse()) remove.run(marker);
  db.close();
  createdMarkers.length = 0;
});

function seedResearcherComment(body: string, contextId: string, parentId: number | null = null) {
  const db = new DatabaseSync(path.join(process.cwd(), "data", "comments.db"));
  db.exec("PRAGMA busy_timeout = 5000");
  const result = db.prepare(`INSERT INTO comments(parent_id, author, body, article_id, reading_mode, context_type, context_id)
    VALUES(?, 'Context tester', ?, 'joining-inconel-718-grcop42', 'researcher', 'paragraph', ?)`).run(parentId, body, contextId);
  db.close();
  createdMarkers.push(body);
  return Number(result.lastInsertRowid);
}

async function openResearcher(page: import("@playwright/test").Page) {
  await page.goto(`${article}?view=researcher`);
  await expect(page.getByRole("radio", { name: /researcher/i })).toHaveAttribute("aria-checked", "true");
}

test("homepage presents NPI branding and exactly three key features", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: /NPI.*New Publishing Initiative home/i })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Scientific publishing for the 21st century" })).toBeVisible();
  await expect(page.locator(".features-grid article")).toHaveCount(3);
  await expect(page.locator(".featured-interactive-figure .figure3-interactive")).toBeVisible();
  await expect(page.locator(".featured-interactive-figure .embedded-open-viewer")).toContainText("Full viewer");
});

test("Public is visual, Researcher keeps the paper structure, and only researchers can open the PDF", async ({ page }) => {
  await page.goto(article);
  await expect(page.getByRole("radiogroup", { name: "Reading level" }).getByRole("radio")).toHaveCount(2);
  await expect(page.getByRole("heading", { name: "The study in five questions" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Original PDF/ })).toHaveCount(0);
  await page.getByRole("radio", { name: /researcher/i }).click();
  for (const heading of ["Introduction", "Experimental methodology", "Results and discussion", "Conclusion"]) {
    await expect(page.getByRole("heading", { name: heading, exact: true })).toHaveCount(1);
  }
  await expect(page.getByRole("link", { name: /Original PDF/ })).toHaveCount(1);
});

test("Public edition is driven by the requested figures without a gallery", async ({ page }) => {
  await page.goto(article);
  await expect(page.locator("#question-problem #figure-2")).toBeVisible();
  await expect(page.locator("#question-methods .figure3-public")).toBeVisible();
  await expect(page.locator("#question-results #figure-8")).toBeVisible();
  await expect(page.locator("#question-results #figure-9")).toBeVisible();
  await expect(page.locator("#figures, .gallery")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "All figures" })).toHaveCount(0);
});

test("edition selector supports direct links, mouse, keyboard, and browser history", async ({ page }) => {
  await page.goto(`${article}?view=student`);
  await expect(page).toHaveURL(/\?view=public/);
  await expect(page.getByRole("radio", { name: /public/i })).toHaveAttribute("aria-checked", "true");
  await expect(page.getByRole("heading", { name: "The study in five questions" })).toBeVisible();

  await page.getByRole("radio", { name: /researcher/i }).click();
  await expect(page).toHaveURL(/\?view=researcher/);
  await expect(page.getByRole("radio", { name: /researcher/i })).toHaveAttribute("aria-checked", "true");
  await expect(page.getByRole("heading", { name: "Abstract", exact: true })).toBeVisible();

  await page.getByRole("radio", { name: /researcher/i }).press("Home");
  await expect(page).toHaveURL(/\?view=public/);
  await expect(page.getByRole("radio", { name: /public/i })).toHaveAttribute("aria-checked", "true");
  await expect(page.getByRole("heading", { name: "The study in five questions" })).toBeVisible();

  await page.goBack();
  await expect(page.getByRole("radio", { name: /researcher/i })).toHaveAttribute("aria-checked", "true");
  await page.goForward();
  await expect(page.getByRole("radio", { name: /public/i })).toHaveAttribute("aria-checked", "true");
});

test("peer review appears only in the researcher edition", async ({ page }) => {
  await page.goto(article);
  await expect(page.locator("#peer-review")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Peer review", exact: true })).toHaveCount(0);
  await page.getByRole("radio", { name: /researcher/i }).click();
  await expect(page.locator("#peer-review")).toBeVisible();
});

test("Public ends with discussion followed by research transparency", async ({ page }) => {
  await page.goto(article);
  const closingIds = await page.locator(".article-body > section").evaluateAll((sections) => sections.map((section) => section.id));
  expect(closingIds).toEqual(["discussion", "transparency"]);
  const closingLinks = await page.locator(".toc a").evaluateAll((links) => links.slice(-2).map((link) => link.getAttribute("href")));
  expect(closingLinks).toEqual(["#discussion", "#transparency"]);
});

test("researcher edition ends with peer review, transparency, and references", async ({ page }) => {
  await openResearcher(page);
  const closingIds = await page.locator(".researcher-copy > section").evaluateAll((sections) => sections.slice(-3).map((section) => section.id));
  expect(closingIds).toEqual(["peer-review", "transparency", "references"]);
  const closingLinks = await page.locator(".toc a").evaluateAll((links) => links.slice(-3).map((link) => link.getAttribute("href")));
  expect(closingLinks).toEqual(["#peer-review", "#transparency", "#references"]);
});

test("Public summary video is vertical, narrated, subtitle-free, seekable, and has a transcript", async ({ page }) => {
  await page.goto(article);
  const video = page.getByLabel("Brief study video overview", { exact: true }).and(page.locator("video"));
  await expect(video).toHaveAttribute("poster", "/media/npi-study-summary-poster.png");
  await expect(video.locator('source[type="video/mp4"]')).toHaveAttribute("src", "/media/npi-study-summary.mp4");
  await expect(video.locator("track")).toHaveCount(0);
  await expect(page.getByText("Read the video transcript")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Brief study video overview", exact: true })).toBeVisible();
  await expect.poll(() => video.evaluate((node: HTMLVideoElement) => node.duration)).toBeGreaterThanOrEqual(110);
  await expect.poll(() => video.evaluate((node: HTMLVideoElement) => node.duration)).toBeLessThanOrEqual(112);
  await page.getByText("Read the video transcript", { exact: true }).click();
  await expect(page.locator(".video-transcript")).toContainText("This work is on joining two alloys");
  await expect(page.locator(".video-transcript")).toContainText("parameter optimization");
  expect(await video.evaluate((node: HTMLVideoElement) => node.videoHeight > node.videoWidth)).toBe(true);
  await video.evaluate(async (node: HTMLVideoElement) => {
    node.muted = false;
    await node.play();
  });
  await expect.poll(() => video.evaluate((node: HTMLVideoElement) => node.currentTime)).toBeGreaterThan(0.3);
  await video.evaluate((node: HTMLVideoElement) => { node.currentTime = 47; });
  await expect.poll(() => video.evaluate((node: HTMLVideoElement) => node.currentTime)).toBeGreaterThanOrEqual(47);
  await video.evaluate((node: HTMLVideoElement) => node.pause());
});

test("Public author-recorded overview plays from beginning to natural end", async ({ page }) => {
  test.setTimeout(150_000);
  await page.goto(article);
  const video = page.getByLabel("Brief study video overview", { exact: true }).and(page.locator("video"));
  await video.scrollIntoViewIfNeeded();
  await video.evaluate(async (node: HTMLVideoElement) => {
    node.currentTime = 0;
    node.muted = false;
    await node.play();
  });
  await expect.poll(() => video.evaluate((node: HTMLVideoElement) => node.ended), { timeout: 135_000, intervals: [1000] }).toBe(true);
  const timing = await video.evaluate((node: HTMLVideoElement) => ({ time: node.currentTime, duration: node.duration, rate: node.playbackRate }));
  expect(timing.rate).toBe(1);
  expect(timing.time).toBeCloseTo(timing.duration, 1);
  expect(timing.duration).toBeGreaterThan(110);
});

test("Public Figure 3 locks the accessible solidification-path explanation", async ({ page }) => {
  await page.goto(`${article}#question-methods`);
  const figure = page.locator(".figure3-public");
  await expect(figure.getByRole("radio", { name: "CALPHAD phases" })).toHaveCount(0);
  await expect(figure.locator(".public-path-key")).toContainText("No miscibility gap");
  await expect(figure.locator(".public-path-key")).toContainText("Avoid: dendritic miscibility gap");
  const markerB = figure.locator('.figure4-composition-marker[aria-label^="Solidification path B"]');
  await markerB.focus();
  await expect(figure.locator(".ternary-tooltip")).toContainText("Avoid due to miscibility gap");
  await expect(figure.locator(".ternary-tooltip")).toContainText("Miscibility Gap, Dendritic");
});

test("Public result figures pair on wide screens and stack on narrow screens", async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await page.goto(`${article}#question-results`);
  const pair = page.locator(".public-result-pair");
  expect((await pair.evaluate((node) => getComputedStyle(node).gridTemplateColumns)).split(" ")).toHaveLength(2);
  await page.setViewportSize({ width: 600, height: 900 });
  expect((await pair.evaluate((node) => getComputedStyle(node).gridTemplateColumns)).split(" ")).toHaveLength(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("Reading Inspector keeps full-viewer actions visible while tall figures scroll", async ({ page }) => {
  await openResearcher(page);
  await page.getByRole("button", { name: /Inspect Fig\. 4/ }).first().click();
  const inspector = page.getByRole("complementary", { name: "Research figure and citation inspector" });
  const scroll = inspector.locator(".figure-inspector-scroll");
  const footer = inspector.locator(".figure-inspector-footer");
  await expect(footer.getByRole("button", { name: "Open full viewer" })).toBeVisible();
  const before = await footer.boundingBox();
  await scroll.evaluate((node) => { node.scrollTop = node.scrollHeight; });
  const after = await footer.boundingBox();
  expect(before?.y).toBe(after?.y);
  const inspectorBox = await inspector.boundingBox();
  expect(after!.y + after!.height).toBeLessThanOrEqual(inspectorBox!.y + inspectorBox!.height + 1);
});

test("table of contents transparency link targets the reordered section", async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 1000) <= 1080, "table of contents is intentionally hidden at this viewport");
  await page.goto(article);
  await page.getByRole("complementary", { name: "Article contents" }).getByRole("link", { name: "Transparency" }).click();
  await expect(page).toHaveURL(/#transparency$/);
  await expect(page.locator("#transparency")).toBeInViewport();
});

test("researcher article remains continuous and all figures remain embedded", async ({ page }) => {
  await openResearcher(page);
  await expect(page.locator(".source-pages, .inline-discussion")).toHaveCount(0);
  await expect(page.locator("#figures, .gallery, .gallery-grid")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "All figures" })).toHaveCount(0);
  for (const number of [2, 10]) {
    await expect(page.locator(`#figure-${number} .figure-image`)).toHaveCount(1);
  }
  await expect(page.locator("#figure-13 .figure13-interactive")).toHaveCount(1);
  const embeddedFigureOne = page.locator("#figure-1");
  await expect(embeddedFigureOne.locator(".figure-image img")).toHaveAttribute("src", "/figures/panels/figure-1a.png");
  await expect(embeddedFigureOne.getByRole("radio", { name: "Interactive figure" })).toHaveAttribute("aria-checked", "true");
  await expect(embeddedFigureOne.getByRole("button", { name: "Previous panel of Figure 1" })).toHaveCount(0);
  await embeddedFigureOne.getByRole("button", { name: "Next panel of Figure 1" }).click();
  await expect(embeddedFigureOne.locator(".figure-image img")).toHaveAttribute("src", "/figures/panels/figure-1b.png");
  await embeddedFigureOne.getByRole("radio", { name: "Original figure" }).click();
  await expect(embeddedFigureOne.locator(".figure-image img")).toHaveAttribute("src", "/figures/figure-1.png");
  await expect(embeddedFigureOne.getByRole("group", { name: "Figure 1 panel navigation" })).toHaveCount(0);
  await embeddedFigureOne.getByRole("radio", { name: "Interactive figure" }).click();
  await expect(embeddedFigureOne.locator(".figure-image img")).toHaveAttribute("src", "/figures/panels/figure-1b.png");
  const embeddedFigureTwo = page.locator("#figure-2");
  await expect(embeddedFigureTwo.locator(".figure-image img")).toHaveAttribute("src", "/figures/panels/figure-2a.png");
  await expect(embeddedFigureTwo.getByRole("radio", { name: "Interactive figure" })).toHaveAttribute("aria-checked", "true");
  await page.getByRole("button", { name: "Explore figure 1", exact: true }).click();
  const figureOneDialog = page.getByRole("dialog", { name: "Figure 1 viewer" });
  await expect(figureOneDialog).toBeVisible();
  await expect(figureOneDialog.locator(".lightbox-stage")).toHaveAttribute("data-figure-panel", "b");
  await expect(figureOneDialog.getByRole("button", { name: "Next figure" })).toHaveCount(0);
  await expect(figureOneDialog.getByRole("button", { name: "Previous figure" })).toHaveCount(0);
  await expect(figureOneDialog.locator(".lightbox-thumbs")).toHaveCount(0);
  await expect(figureOneDialog.getByRole("button", { name: /View figure/i })).toHaveCount(0);
  await page.getByRole("button", { name: "Close", exact: true }).click();
});

test("Figures 1 and 2 use bounded interactive panel navigation", async ({ page }) => {
  await openResearcher(page);
  await page.getByRole("button", { name: "Inspect Fig. 1a", exact: true }).first().click();
  const inspector = page.getByRole("complementary", { name: "Research figure and citation inspector" });
  const stage = inspector.locator(".inspector-figure-stage");
  const panelNavigation = inspector.getByRole("group", { name: "Figure 1 panel navigation" });

  await expect(inspector.getByRole("heading", { name: "Figure 1(a)" })).toBeVisible();
  await expect(inspector.getByRole("radio", { name: "Interactive figure" })).toHaveAttribute("aria-checked", "true");
  await expect(stage).toHaveAttribute("data-figure-panel", "a");
  await expect(panelNavigation.getByRole("button", { name: "Previous panel of Figure 1" })).toHaveCount(0);
  await panelNavigation.getByRole("button", { name: "Next panel of Figure 1" }).click();

  await expect(stage).toHaveAttribute("data-figure-panel", "b");
  await expect(panelNavigation.getByRole("button", { name: "Previous panel of Figure 1" })).toBeVisible();
  await panelNavigation.getByRole("button", { name: "Next panel of Figure 1" }).click();
  await expect(stage).toHaveAttribute("data-figure-panel", "c");
  await expect(panelNavigation.getByRole("button", { name: "Next panel of Figure 1" })).toHaveCount(0);

  await stage.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(stage).toHaveAttribute("data-figure-panel", "b");

  await inspector.getByRole("radio", { name: "Original figure" }).click();
  await expect(stage).toHaveAttribute("data-figure-mode", "original");
  await expect(stage.locator("img")).toHaveAttribute("src", "/figures/figure-1.png");
  await expect(inspector.getByRole("group", { name: "Figure 1 panel navigation" })).toHaveCount(0);
  await inspector.getByRole("radio", { name: "Interactive figure" }).click();
  await expect(stage).toHaveAttribute("data-figure-panel", "b");
});

test("all interactive panels and original figures fit completely in the inspector", async ({ page }) => {
  await openResearcher(page);
  const inspector = page.getByRole("complementary", { name: "Research figure and citation inspector" });
  const stage = inspector.locator(".inspector-figure-stage");
  const expectFitted = async () => {
    await expect.poll(() => stage.locator("img").evaluate((image) => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    const geometry = await stage.evaluate((element) => {
      const image = element.querySelector("img")!;
      const stageBox = element.getBoundingClientRect();
      const imageBox = image.getBoundingClientRect();
      const style = getComputedStyle(image);
      return {
        objectFit: style.objectFit,
        transform: style.transform,
        naturalWidth: image.naturalWidth,
        naturalHeight: image.naturalHeight,
        contained: imageBox.left >= stageBox.left && imageBox.top >= stageBox.top
          && imageBox.right <= stageBox.right && imageBox.bottom <= stageBox.bottom,
      };
    });
    expect(geometry.objectFit).toBe("contain");
    expect(geometry.transform).toBe("matrix(1, 0, 0, 1, 0, 0)");
    expect(geometry.naturalWidth).toBeGreaterThan(0);
    expect(geometry.naturalHeight).toBeGreaterThan(0);
    expect(geometry.contained).toBe(true);
  };

  await page.getByRole("button", { name: "Inspect Fig. 1a", exact: true }).first().click();
  await expectFitted();
  await inspector.getByRole("button", { name: "Zoom inspector figure in" }).click();
  await expect(inspector.getByText("125%")).toBeVisible();
  await inspector.getByRole("button", { name: "Reset inspector figure" }).click();
  await expectFitted();
  await inspector.getByRole("button", { name: "Zoom inspector figure in" }).click();
  await inspector.getByRole("button", { name: "Next panel of Figure 1" }).click();
  await expect(stage).toHaveAttribute("data-figure-panel", "b");
  await expectFitted();
  await inspector.getByRole("button", { name: "Next panel of Figure 1" }).click();
  await expect(stage).toHaveAttribute("data-figure-panel", "c");
  await expectFitted();
  await inspector.getByRole("radio", { name: "Original figure" }).click();
  await expect(stage.locator("img")).toHaveAttribute("src", "/figures/figure-1.png");
  await expectFitted();

  await page.getByRole("button", { name: "Inspect Fig. 2c", exact: true }).first().click();
  await expect(stage).toHaveAttribute("data-figure-panel", "c");
  await expectFitted();
  await inspector.getByRole("button", { name: "Previous panel of Figure 2" }).click();
  await expect(stage).toHaveAttribute("data-figure-panel", "b");
  await expectFitted();
  await inspector.getByRole("button", { name: "Previous panel of Figure 2" }).click();
  await expect(stage).toHaveAttribute("data-figure-panel", "a");
  await expectFitted();
  await inspector.getByRole("radio", { name: "Original figure" }).click();
  await expect(stage.locator("img")).toHaveAttribute("src", "/figures/figure-2.png");
  await expectFitted();
});

test("direct panel references and full viewer preserve interactive state", async ({ page }) => {
  await openResearcher(page);
  await page.getByRole("button", { name: "Inspect Fig. 2c", exact: true }).first().click();
  const inspector = page.getByRole("complementary", { name: "Research figure and citation inspector" });
  const inspectorStage = inspector.locator(".inspector-figure-stage");
  await expect(inspector.getByRole("heading", { name: "Figure 2(c)" })).toBeVisible();
  await expect(inspectorStage).toHaveAttribute("data-figure-panel", "c");

  await inspector.getByRole("button", { name: "Open full viewer" }).click();
  const dialog = page.getByRole("dialog", { name: "Figure 2 viewer" });
  const fullStage = dialog.locator(".lightbox-stage");
  await expect(fullStage).toHaveAttribute("data-figure-mode", "interactive");
  await expect(fullStage).toHaveAttribute("data-figure-panel", "c");
  await expect(dialog.locator(".lightbox-thumbs")).toHaveCount(0);
  await expect(dialog.getByRole("button", { name: /Next figure|Previous figure/ })).toHaveCount(0);
  await expect(dialog.getByRole("radio", { name: "Interactive figure" })).toHaveAttribute("aria-checked", "true");
  await dialog.getByRole("button", { name: "Previous panel of Figure 2" }).click();
  await expect(fullStage).toHaveAttribute("data-figure-panel", "b");
  await dialog.getByRole("radio", { name: "Original figure" }).click();
  await expect(fullStage.locator("img")).toHaveAttribute("src", "/figures/figure-2.png");
  await dialog.getByRole("radio", { name: "Interactive figure" }).click();
  await expect(fullStage).toHaveAttribute("data-figure-panel", "b");
  await dialog.getByRole("button", { name: "Close", exact: true }).click();
  await expect(inspectorStage).toHaveAttribute("data-figure-panel", "c");
});

test("Figure 3 renders CALPHAD maps and independent overlays", async ({ page }) => {
  await openResearcher(page);
  const figure = page.locator("#figure-3");
  await figure.scrollIntoViewIfNeeded();
  await expect(figure.getByRole("radio", { name: "Interactive figure" })).toHaveAttribute("aria-checked", "true");
  await expect(figure.locator(".ternary-diagram")).toHaveCount(2);
  await expect(figure.getByRole("radio", { name: "CALPHAD phases" })).toHaveAttribute("aria-checked", "true");
  await expect(figure.getByRole("radio", { name: "CALPHAD solidification paths" })).toHaveAttribute("aria-checked", "false");
  await figure.getByRole("radio", { name: "CALPHAD phases" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(figure.getByRole("radio", { name: "CALPHAD solidification paths" })).toHaveAttribute("aria-checked", "true");
  await page.keyboard.press("ArrowLeft");
  await expect(figure.getByRole("radio", { name: "CALPHAD phases" })).toHaveAttribute("aria-checked", "true");
  await expect(figure.getByRole("button", { name: "Experimental results" })).toHaveAttribute("aria-pressed", "true");
  await expect(figure.getByRole("button", { name: "Gradient path", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(figure.locator(".experimental-marker")).toHaveCount(44);
  await expect(figure.locator(".transition-star")).toHaveCount(3);
  await figure.getByRole("button", { name: "Experimental results" }).click();
  await figure.getByRole("button", { name: "Gradient path", exact: true }).click();
  await expect(figure.locator(".experimental-marker, .transition-star")).toHaveCount(0);
  await expect(figure.locator(".figure3-legends, .experimental-legend")).toHaveCount(0);
  await expect(figure.locator(".phase-group")).toHaveCount(0);
  await expect(figure.getByRole("heading", { name: "CALPHAD Modeling" })).toHaveCount(0);

  const visualMetrics = await figure.locator(".ternary-diagram").first().evaluate((diagram) => {
    const canvas = diagram.querySelector("canvas");
    const vertex = diagram.querySelector(".vertex-label");
    const tick = diagram.querySelector(".ternary-tick");
    return {
      clipPath: canvas ? getComputedStyle(canvas).clipPath : "none",
      vertexFontSize: vertex ? Number.parseFloat(getComputedStyle(vertex).fontSize) : 0,
      tickFontSize: tick ? Number.parseFloat(getComputedStyle(tick).fontSize) : 0,
    };
  });
  expect(visualMetrics.clipPath).not.toBe("none");
  expect(visualMetrics.vertexFontSize).toBeGreaterThanOrEqual(30);
  expect(visualMetrics.tickFontSize).toBeGreaterThanOrEqual(20);

  const horizontalAxes = await figure.locator(".ternary-diagram").evaluateAll((diagrams) => diagrams.map((diagram, index) => Array.from(diagram.querySelectorAll(`.ternary-tick[data-axis="${index === 0 ? 1 : 0}"]`)).map((tick) => Number(tick.getAttribute("y")))));
  for (const axis of horizontalAxes) expect(Math.max(...axis) - Math.min(...axis)).toBeLessThan(.01);

  const firstPlot = figure.locator(".ternary-plot").first();
  await expect.poll(() => firstPlot.locator("canvas").evaluate((canvas: HTMLCanvasElement) => {
    const context = canvas.getContext("2d")!;
    const samples = [[.5, .125], [.115, .84], [.885, .84]];
    return samples.map(([x, y]) => context.getImageData(Math.floor(canvas.width * x), Math.floor(canvas.height * y), 1, 1).data[3]);
  })).toEqual([0, 0, 0]);

  const plotBox = await firstPlot.boundingBox();
  if (!plotBox) throw new Error("Figure 3 plot did not render");
  await firstPlot.hover({ position: { x: plotBox.width * .52, y: plotBox.height * .58 } });
  await expect(firstPlot.locator(".ternary-tooltip")).toContainText("wt.%");
  await firstPlot.focus();
  await page.keyboard.press("ArrowRight");
  await expect(firstPlot.locator(".keyboard-probe")).toBeVisible();

  await figure.getByRole("radio", { name: "CALPHAD solidification paths" }).click();
  await expect(figure.getByRole("radio", { name: "CALPHAD solidification paths" })).toHaveAttribute("aria-checked", "true");
  await firstPlot.hover({ position: { x: plotBox.width * .52, y: plotBox.height * .58 } });
  await expect(firstPlot.locator(".ternary-tooltip")).toContainText("Solidification path");
  await expect(firstPlot.locator(".ternary-tooltip strong")).toHaveText("No Miscibility Gap");
  await firstPlot.hover({ position: { x: plotBox.width * .5, y: plotBox.height * .25 } });
  await expect(firstPlot.locator(".ternary-tooltip strong")).toHaveText("Miscibility Gap, Islands");
  const secondPlot = figure.locator(".ternary-plot").last();
  const secondBox = await secondPlot.boundingBox();
  if (!secondBox) throw new Error("Second Figure 3 plot did not render");
  await secondPlot.hover({ position: { x: secondBox.width * .5, y: secondBox.height * .24 } });
  await expect(secondPlot.locator(".ternary-tooltip strong")).toHaveText("Miscibility Gap, Dendritic");

  await figure.getByRole("button", { name: "Experimental results" }).click();
  await expect(figure.locator(".experimental-marker")).toHaveCount(44);
  const greenMarker = figure.getByRole("button", { name: /No cracking \/ brittle phases/ }).first();
  await expect(greenMarker).toBeVisible();
  await expect(figure.getByRole("button", { name: /Cracking/ }).first()).toBeVisible();
  await expect(figure.getByRole("button", { name: /Brittle phases \(islands\)/ }).first()).toBeVisible();
  const markerStroke = await figure.locator(".experimental-marker circle").first().evaluate((circle) => ({ color: getComputedStyle(circle).stroke, width: Number.parseFloat(getComputedStyle(circle).strokeWidth) }));
  expect(markerStroke.color).toBe("rgb(17, 17, 17)");
  expect(markerStroke.width).toBeLessThanOrEqual(1.5);
  await greenMarker.focus();
  await expect(figure.locator(".ternary-tooltip").first()).toContainText("No cracking / brittle phases");
  const tooltipBounds = await greenMarker.evaluate((marker) => {
    const plot = marker.closest(".ternary-plot")!.getBoundingClientRect();
    const tooltip = marker.closest(".ternary-plot")!.querySelector(".ternary-tooltip")!.getBoundingClientRect();
    return { left: tooltip.left - plot.left, top: tooltip.top - plot.top, right: plot.right - tooltip.right, bottom: plot.bottom - tooltip.bottom };
  });
  expect(Math.min(...Object.values(tooltipBounds))).toBeGreaterThanOrEqual(0);
  await figure.getByRole("button", { name: "Gradient path" }).click();
  await expect(figure.locator(".transition-star")).toHaveCount(3);
  await expect(figure.locator(".ternary-diagram").first().locator(".gradient-path")).toHaveCount(2);
  await expect(figure.locator(".ternary-diagram").last().locator(".gradient-path")).toHaveCount(1);
  const arrowClearances = await figure.locator(".gradient-path[data-end-star]").evaluateAll((paths) => paths.map((path) => {
    const x = Number(path.getAttribute("x2")); const y = Number(path.getAttribute("y2"));
    const targetX = Number(path.getAttribute("data-target-x")); const targetY = Number(path.getAttribute("data-target-y"));
    return Math.hypot(targetX - x, targetY - y);
  }));
  expect(arrowClearances).toHaveLength(2);
  for (const clearance of arrowClearances) expect(clearance).toBeGreaterThanOrEqual(38);
  await figure.getByRole("button", { name: /^Approximate gradient path/ }).focus();
  await expect(figure.locator(".ternary-tooltip").last()).toContainText("Approximate gradient path");
  await figure.getByRole("button", { name: /^Gradient path\./ }).first().focus();
  await expect(figure.locator(".ternary-tooltip").first()).toContainText("Gradient path");
  await figure.getByRole("button", { name: /Transition 1.*40 wt.% Cu, 20 wt.% GRCop42, 40 wt.% Ni/ }).focus();
  await expect(figure.locator(".ternary-tooltip").first()).toContainText("Transition 1");
  const starMetrics = await figure.locator(".transition-star").first().evaluate((star) => ({ width: (star as SVGGraphicsElement).getBBox().width, numberSize: Number.parseFloat(getComputedStyle(star.querySelector("text")!).fontSize) }));
  expect(starMetrics.width).toBeGreaterThanOrEqual(60);
  expect(starMetrics.numberSize).toBeGreaterThanOrEqual(24);
  await expect(figure.getByRole("radio", { name: "CALPHAD solidification paths" })).toHaveAttribute("aria-checked", "true");
  await expect(figure.getByRole("button", { name: "Gradient path", exact: true })).toHaveAttribute("aria-pressed", "true");
  await figure.getByRole("button", { name: "Experimental results" }).click();
  await expect(figure.locator(".experimental-marker")).toHaveCount(0);
  await expect(figure.locator(".transition-star")).toHaveCount(3);
});

test("Figure 3 inspector transfers overlay state to its isolated full viewer", async ({ page }) => {
  await openResearcher(page);
  await page.getByRole("button", { name: /Inspect Fig\. 3/i }).first().click();
  const inspector = page.getByRole("complementary", { name: "Research figure and citation inspector" });
  const inspectorStage = inspector.locator(".inspector-figure-stage");
  await expect(inspector.getByRole("heading", { name: "Figure 3" })).toBeVisible();
  await expect(inspectorStage).toHaveAttribute("data-figure-mode", "interactive");
  await expect(inspector.locator(".ternary-diagram")).toHaveCount(2);
  await inspector.getByRole("radio", { name: "CALPHAD solidification paths" }).click();
  await expect(inspector.getByRole("button", { name: "Experimental results" })).toHaveAttribute("aria-pressed", "true");
  await expect(inspector.getByRole("button", { name: "Gradient path", exact: true })).toHaveAttribute("aria-pressed", "true");
  await inspector.getByRole("button", { name: "Open full viewer" }).click();

  const dialog = page.getByRole("dialog", { name: "Figure 3 viewer" });
  await expect(dialog.getByRole("radio", { name: "CALPHAD solidification paths" })).toHaveAttribute("aria-checked", "true");
  await expect(dialog.getByRole("button", { name: "Experimental results" })).toHaveAttribute("aria-pressed", "true");
  await expect(dialog.getByRole("button", { name: "Gradient path", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(dialog.locator(".experimental-marker")).toHaveCount(44);
  await expect(dialog.locator(".transition-star")).toHaveCount(3);
  await expect(dialog.locator(".lightbox-thumbs")).toHaveCount(0);
  await expect(dialog.getByRole("button", { name: /Next figure|Previous figure/ })).toHaveCount(0);

  await dialog.getByRole("radio", { name: "Original figure" }).click();
  await expect(dialog.locator(".lightbox-stage img")).toHaveAttribute("src", "/figures/figure-3.png");
  await dialog.getByRole("radio", { name: "Interactive figure" }).click();
  await expect(dialog.getByRole("radio", { name: "CALPHAD solidification paths" })).toHaveAttribute("aria-checked", "true");
  await expect(dialog.locator(".experimental-marker")).toHaveCount(44);
  await expect(dialog.locator(".transition-star")).toHaveCount(3);
  await dialog.getByRole("button", { name: "Close", exact: true }).click();
  await expect(inspector.getByRole("radio", { name: "CALPHAD solidification paths" })).toHaveAttribute("aria-checked", "true");
  await expect(inspector.getByRole("button", { name: "Experimental results" })).toHaveAttribute("aria-pressed", "true");
  await expect(inspector.getByRole("button", { name: "Gradient path", exact: true })).toHaveAttribute("aria-pressed", "true");
});

test("Figure 4 phase plots show sourced values and keep the original figure available", async ({ page }, testInfo) => {
  await openResearcher(page);
  const figure = page.locator("#figure-4");
  await figure.scrollIntoViewIfNeeded();
  await expect(figure.locator(".figure4-path")).toHaveCount(3);
  await expect(figure.locator(".figure4-micrograph img")).toHaveCount(3);
  await expect(figure.locator(".figure4-legend")).toHaveCount(0);
  await expect(figure.locator(".figure4-readout")).toHaveCount(0);
  for (const [index, letter] of ["A", "B", "C"].entries()) {
    await expect(figure.locator(".figure4-micrograph img").nth(index)).toHaveAttribute("src", `/figures/figure4-micrographs/solidification_path_${letter}.png`);
  }
  await expect(figure.locator(".figure4-annotation-toggle, .figure4-annotation-overlay")).toHaveCount(0);
  await expect(figure.locator(".figure4-interaction-cue")).toHaveText(["Hover or tap a region to identify its phase", "Hover or tap a region to identify its phase"]);
  await expect(figure.locator(".figure4-path").first().locator('.figure4-micrograph[role="application"]')).toHaveCount(0);
  const plot = figure.locator(".figure4-chart svg").first();
  await plot.focus();
  const firstTooltip = figure.locator(".figure4-chart").first().locator(".figure4-tooltip");
  await expect(firstTooltip).toContainText("Cu-deprived liquid");
  await expect(firstTooltip.locator(".figure4-tooltip-list > div")).toHaveCount(1);
  await page.keyboard.press("ArrowRight");
  await expect(firstTooltip).toContainText("°C");
  const middlePlot = figure.locator(".figure4-chart svg").nth(1);
  await middlePlot.focus();
  const middleTooltip = figure.locator(".figure4-chart").nth(1).locator(".figure4-tooltip");
  await expect(middleTooltip.locator(".figure4-tooltip-list > div")).toHaveCount(1);
  await expect(middleTooltip.locator(".figure4-tooltip-list b")).toHaveCount(1);
  const bounds = await middlePlot.boundingBox();
  expect(bounds).toBeTruthy();
  await expect.poll(() => middlePlot.evaluate((svg) => {
    const chart = svg.getBoundingClientRect();
    const bubble = svg.parentElement?.querySelector(".figure4-tooltip")?.getBoundingClientRect();
    return Boolean(bubble && bubble.left >= chart.left - 1 && bubble.right <= chart.right + 1 && bubble.top >= chart.top - 1 && bubble.bottom <= chart.bottom + 1);
  })).toBe(true);
  // Panel (c) has a sharp phase transition near 1150 °C. Values between source samples remain defined.
  const transitionX = (58 + (1150 - 906.85) / (2096.85 - 906.85) * 452) / 530 * bounds!.width;
  const transitionY = (18 + 282 * .5) / 350 * bounds!.height;
  await middlePlot.hover({ position: { x: transitionX, y: transitionY } });
  const inspectedTemperature = Number.parseFloat((await middleTooltip.textContent()) ?? "");
  expect(inspectedTemperature).toBeCloseTo(1150, 0);
  await expect(middleTooltip.locator(".figure4-tooltip-list > div")).toHaveCount(1);
  if (testInfo.project.name === "mobile") {
    await middlePlot.tap({ position: { x: transitionX, y: transitionY } });
    await expect(middleTooltip).toContainText("1150.0 °C");
  }
  await expect(figure.locator(".figure4-chart").nth(1).locator(".figure4-phase-region")).toHaveCount(5);
  const micrographD = figure.locator(".figure4-path").nth(1).locator(".figure4-micrograph");
  const micrographF = figure.locator(".figure4-path").nth(2).locator(".figure4-micrograph");
  const pointOn = async (micrograph: typeof micrographD, sourceWidth: number, sourceHeight: number, x: number, y: number) => {
    const box = await micrograph.boundingBox();
    expect(box).toBeTruthy();
    return { x: box!.width * x / sourceWidth, y: box!.height * y / sourceHeight };
  };
  await micrographD.hover({ position: await pointOn(micrographD, 850, 638, 280, 150) });
  await expect(micrographD.locator(".figure4-region-tooltip")).toHaveText("Cu-deprived phase");
  await micrographD.hover({ position: await pointOn(micrographD, 850, 638, 470, 320) });
  await expect(micrographD.locator(".figure4-region-tooltip")).toHaveText("Cu-rich phase");
  await micrographD.hover({ position: await pointOn(micrographD, 850, 638, 700, 550) });
  await expect(micrographD.locator(".figure4-region-tooltip")).toHaveCount(0);
  await micrographF.hover({ position: await pointOn(micrographF, 852, 643, 150, 300) });
  await expect(micrographF.locator(".figure4-region-tooltip")).toHaveText("Cu-deprived island with brittle phases");
  await micrographF.hover({ position: await pointOn(micrographF, 852, 643, 400, 480) });
  await expect(micrographF.locator(".figure4-region-tooltip")).toHaveText("Cu-rich phase");
  await micrographF.hover({ position: await pointOn(micrographF, 852, 643, 650, 100) });
  await expect(micrographF.locator(".figure4-region-tooltip")).toHaveCount(0);
  await micrographF.hover({ position: await pointOn(micrographF, 852, 643, 400, 480) });
  await expect.poll(() => micrographF.evaluate((container) => {
    const image = container.getBoundingClientRect();
    const bubble = container.querySelector(".figure4-region-tooltip")?.getBoundingClientRect();
    return Boolean(bubble && bubble.left >= image.left - 1 && bubble.right <= image.right + 1 && bubble.top >= image.top - 1 && bubble.bottom <= image.bottom + 1);
  })).toBe(true);
  await micrographF.focus();
  await page.keyboard.press("Home");
  await expect(micrographF.locator(".figure4-region-tooltip")).toHaveText("Cu-deprived island with brittle phases");
  await page.keyboard.press("End");
  await expect(micrographF.locator(".figure4-region-tooltip")).toHaveText("Cu-rich phase");
  if (testInfo.project.name === "mobile") {
    await micrographD.tap({ position: await pointOn(micrographD, 850, 638, 470, 320) });
    await expect(micrographD.locator(".figure4-region-tooltip")).toHaveText("Cu-rich phase");
  }
  const labelSize = await figure.locator(".figure4-panel-label b").first().evaluate((element) => Number.parseFloat(getComputedStyle(element).fontSize));
  expect(labelSize).toBeGreaterThanOrEqual(16);
  await figure.getByRole("radio", { name: "Original figure" }).click();
  await expect(figure.locator(".figure-image img")).toHaveAttribute("src", "/figures/figure-4.png");
  await figure.getByRole("radio", { name: "Interactive figure" }).click();
  await figure.getByRole("button", { name: "Explore figure 4" }).click();
  const dialog = page.getByRole("dialog", { name: "Figure 4 viewer" });
  await expect(dialog.locator(".figure4-path")).toHaveCount(3);
  await expect(dialog.locator(".figure4-interaction-cue")).toHaveCount(2);
  expect(await dialog.locator(".figure4-full").evaluate((node) => getComputedStyle(node).overflowY)).toBe("visible");
  await dialog.locator(".figure4-chart svg").nth(1).focus();
  await expect(dialog.locator(".figure4-chart").nth(1).locator(".figure4-tooltip")).toContainText("°C");
  const fullD = dialog.locator(".figure4-path").nth(1).locator(".figure4-micrograph");
  await fullD.hover({ position: await pointOn(fullD, 850, 638, 280, 150) });
  await expect(fullD.locator(".figure4-region-tooltip")).toHaveText("Cu-deprived phase");
  await dialog.getByRole("button", { name: "Zoom in" }).click();
  await fullD.hover({ position: await pointOn(fullD, 850, 638, 470, 320) });
  await expect(fullD.locator(".figure4-region-tooltip")).toHaveText("Cu-rich phase");
  await dialog.getByRole("radio", { name: "Original figure" }).click();
  await expect(dialog.locator(".lightbox-stage img")).toHaveAttribute("src", "/figures/figure-4.png");
  await dialog.getByRole("button", { name: "Close", exact: true }).click();
  await page.getByRole("button", { name: /Inspect Fig\. 4/i }).first().click();
  const inspector = page.getByRole("complementary", { name: "Research figure and citation inspector" });
  await expect(inspector.locator(".figure4-path")).toHaveCount(3);
  await expect(inspector.locator(".figure4-interaction-cue")).toHaveCount(2);
  await inspector.locator(".figure4-chart svg").nth(2).focus();
  await expect(inspector.locator(".figure4-chart").nth(2).locator(".figure4-tooltip-list > div")).toHaveCount(1);
  const inspectorF = inspector.locator(".figure4-path").nth(2).locator(".figure4-micrograph");
  await inspectorF.hover({ position: await pointOn(inspectorF, 852, 643, 400, 480) });
  await expect(inspectorF.locator(".figure4-region-tooltip")).toHaveText("Cu-rich phase");
});

test("Figure 3 composition markers focus the matching Figure 4 path", async ({ page }) => {
  await openResearcher(page);
  const figure3 = page.locator("#figure-3");
  await figure3.scrollIntoViewIfNeeded();
  const markers = figure3.locator(".figure4-composition-marker");
  await expect(markers).toHaveCount(3);
  await expect(figure3.locator(".figure3-description")).toContainText("Select A, B, or C");
  await expect(markers.nth(0)).toHaveAttribute("aria-label", /60 wt\.% Ni.*20 wt\.% GRCop42.*20 wt\.% Inconel 718/);
  await expect(markers.nth(0)).toHaveAttribute("aria-label", /Opens and highlights Figure 4\(a–b\)/);
  await markers.nth(0).click();
  await expect(page).toHaveURL(/#figure-4-path-a$/);
  await expect(page.locator('#figure-4 [data-figure4-path="A"]')).toHaveClass(/highlighted/);
  await markers.nth(1).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator('#figure-4 [data-figure4-path="B"]')).toHaveClass(/highlighted/);
  await expect(page.locator('#figure-4 [data-figure4-path="A"]')).not.toHaveClass(/highlighted/);
  await expect(page.locator("#figure-4 .figure4-interaction-cue")).toHaveCount(2);
  await expect(page.locator("#figure-4 .figure4-interaction-cue")).toHaveText(["Hover or tap a region to identify its phase", "Hover or tap a region to identify its phase"]);
});

test("Figures 7, 12 and 13 expose source values and independent controls", async ({ page }, testInfo) => {
  await openResearcher(page);

  const figure7 = page.locator("#figure-7");
  await figure7.scrollIntoViewIfNeeded();
  await expect(figure7.locator(".figure7-interactive")).toBeVisible();
  await expect(figure7.locator(".figure7-distance-tick")).toHaveCount(7);
  await expect(figure7.locator(".build-direction-symbol")).toHaveCount(1);
  const feedstock = figure7.getByRole("button", { name: "Feedstock composition" });
  await expect(feedstock).toHaveAttribute("aria-pressed", "true");
  await expect(figure7.locator(".feedstock-line")).toHaveCount(8);
  await figure7.locator('svg[aria-label^="Nickel and copper"]').focus();
  await expect(figure7.locator(".scientific-tooltip")).toContainText("Measured EDS value");
  await feedstock.click();
  await expect(figure7.locator(".feedstock-line")).toHaveCount(0);
  await figure7.getByRole("radio", { name: "Original figure" }).click();
  await expect(figure7.locator(".figure-image img")).toHaveAttribute("src", "/figures/figure-9.png");

  const figure12 = page.locator("#figure-12");
  await figure12.scrollIntoViewIfNeeded();
  for (const label of ["Powder feedstock", "LDED joint", "Phase identification"]) {
    await expect(figure12.getByRole("button", { name: label, exact: true })).toHaveAttribute("aria-pressed", "true");
  }
  await expect(figure12.locator(".xrd-line.joint")).toHaveCount(4);
  await expect(figure12.locator(".xrd-line.powder")).toHaveCount(3);
  await expect(figure12.locator(".xrd-panel-label")).toHaveText(["GRCop42", "Transition 2", "Transition 1", "Inconel 718"]);
  await expect(figure12.locator(".phase-marker")).toHaveCount(25);
  const placement = await figure12.locator(".phase-marker").evaluateAll((markers) => markers.map((marker) => {
    const detected = Number(marker.getAttribute("data-detected-angle"));
    const markerX = Number(marker.getAttribute("data-marker-x"));
    const markerY = Number(marker.getAttribute("data-marker-y"));
    const peakY = Number(marker.getAttribute("data-peak-y"));
    return { horizontalError: Math.abs(markerX - (155 + (detected - 20) / 60 * 705)), clearsPeak: markerY + 7 < peakY - 1, source: marker.getAttribute("data-source-trace") };
  }));
  expect(placement.every((item) => item.horizontalError < .01)).toBe(true);
  expect(placement.every((item) => item.clearsPeak)).toBe(true);
  expect(placement.every((item) => item.source === "joint")).toBe(true);
  const fcc111 = figure12.getByRole("button", { name: /FCC \(111\).*44\.5 degrees.*GRCop42/i });
  await fcc111.focus();
  await expect(figure12.locator(".phase-identification-tooltip")).toContainText("FCC");
  await expect(figure12.locator(".phase-identification-tooltip")).toContainText("(111)");
  await expect(figure12.locator(".phase-identification-tooltip")).toContainText("44.5° 2θ");
  await expect(figure12.locator(".phase-identification-tooltip")).toContainText("Detected LDED joint peak: 43.34° 2θ");
  await expect(figure12.locator(".phase-identification-tooltip")).toContainText("GRCop42");
  if (testInfo.project.name === "mobile") {
    await fcc111.tap();
    await expect(figure12.locator(".phase-identification-tooltip")).toContainText("(111)");
  }
  const markerOverlap = await figure12.locator('[data-xrd-panel="GRCop42"] .phase-marker').evaluateAll((markers) => markers.some((marker, index) => {
    const first = marker.getBoundingClientRect();
    return markers.slice(index + 1).some((other) => { const second = other.getBoundingClientRect(); return first.left < second.right && first.right > second.left && first.top < second.bottom && first.bottom > second.top; });
  }));
  expect(markerOverlap).toBe(false);
  const labelPlacement = await figure12.locator('[data-xrd-panel="GRCop42"]').evaluate((panel) => {
    const label = panel.querySelector(".xrd-panel-label")!.getBoundingClientRect();
    const plot = panel.querySelector("rect")!.getBoundingClientRect();
    return label.right <= plot.left + 1;
  });
  expect(labelPlacement).toBe(true);
  const phaseToggle = figure12.getByRole("button", { name: "Phase identification" });
  await phaseToggle.click();
  await expect(figure12.locator(".phase-marker, .phase-identification-tooltip")).toHaveCount(0);
  await expect(figure12.locator(".xrd-line.joint, .xrd-line.powder")).toHaveCount(7);
  await phaseToggle.click();
  await figure12.getByRole("button", { name: "Powder feedstock" }).click();
  await expect(figure12.locator(".xrd-line.powder")).toHaveCount(0);
  await expect(figure12.locator(".xrd-line.joint")).toHaveCount(4);
  await figure12.locator('svg[aria-label^="XRD patterns"]').focus();
  await expect(figure12.locator(".scientific-tooltip")).toContainText("LDED joint");

  const figure13 = page.locator("#figure-13");
  await figure13.scrollIntoViewIfNeeded();
  await expect(figure13.locator(".figure13-panel")).toHaveCount(2);
  await expect(figure13.locator(".figure13-distance-tick")).toHaveCount(12);
  await expect(figure13.locator(".build-direction-symbol")).toHaveCount(2);
  await expect(figure13.locator(".hardness-reference-legend")).toHaveCount(1);
  await expect(figure13.locator(".hardness-reference-legend")).toContainText("Arc melted sample microhardness");
  const legendContained = await figure13.locator(".hardness-reference-legend").evaluate((legend) => {
    const box = legend.getBoundingClientRect();
    const label = legend.querySelector("text")!.getBoundingClientRect();
    return label.left >= box.left && label.right <= box.right && label.top >= box.top && label.bottom <= box.bottom;
  });
  expect(legendContained).toBe(true);
  const regionLabelSize = await figure13.locator(".figure13-region-label").first().evaluate((label) => Number.parseFloat(getComputedStyle(label).fontSize));
  expect(regionLabelSize).toBeGreaterThanOrEqual(18);
  await figure13.locator(".figure13-panel svg").first().focus();
  await expect(figure13.locator(".scientific-tooltip").first()).toContainText("250.0");
  await expect(figure13.locator(".scientific-tooltip").first()).toContainText("Measured average");
  await figure13.getByRole("button", { name: "Explore figure 13" }).click();
  const dialog = page.getByRole("dialog", { name: "Figure 13 viewer" });
  await expect(dialog.locator(".figure13-panel")).toHaveCount(2);
  await expect(dialog.locator(".figure13-distance-tick")).toHaveCount(12);
  await expect(dialog.locator(".build-direction-symbol")).toHaveCount(2);
  await expect(dialog.locator(".hardness-reference-legend")).toHaveCount(1);
  await dialog.getByRole("button", { name: "Close", exact: true }).click();

  await page.getByRole("button", { name: /Inspect Fig\. 12/i }).first().click();
  const inspector = page.getByRole("complementary", { name: "Research figure and citation inspector" });
  await expect(inspector.locator(".figure12-interactive")).toBeVisible();
  await inspector.locator(".phase-marker").first().focus();
  await expect(inspector.locator(".phase-identification-tooltip")).toBeVisible();
  await inspector.getByRole("button", { name: "Open full viewer" }).click();
  const figure12Dialog = page.getByRole("dialog", { name: "Figure 12 viewer" });
  await expect(figure12Dialog.locator(".xrd-panel-label")).toHaveCount(4);
  await figure12Dialog.locator(".phase-marker").first().focus();
  await expect(figure12Dialog.locator(".phase-identification-tooltip")).toBeVisible();
  await figure12Dialog.getByRole("button", { name: "Close", exact: true }).click();

  await page.getByRole("button", { name: /Inspect Fig\. 7/i }).first().click();
  await expect(inspector.locator(".figure7-distance-tick")).toHaveCount(7);
  await expect(inspector.locator(".build-direction-symbol")).toHaveCount(1);
  await inspector.getByRole("button", { name: "Open full viewer" }).click();
  const figure7Dialog = page.getByRole("dialog", { name: "Figure 7 viewer" });
  await expect(figure7Dialog.locator(".figure7-distance-tick")).toHaveCount(7);
  await figure7Dialog.getByRole("button", { name: "Close", exact: true }).click();

  await page.getByRole("button", { name: /Inspect Fig\. 13/i }).first().click();
  await expect(inspector.locator(".figure13-distance-tick")).toHaveCount(12);
  await expect(inspector.locator(".hardness-reference-legend")).toHaveCount(1);
});

test("Figure 5 hardness plots distinguish measurements and preserve gradient overlays", async ({ page }, testInfo) => {
  await openResearcher(page);
  const figure = page.locator("#figure-5");
  await figure.scrollIntoViewIfNeeded();
  await expect(figure.getByRole("radio", { name: "Interactive figure" })).toHaveAttribute("aria-checked", "true");
  await expect(figure.locator(".figure5-diagram")).toHaveCount(2);
  await expect(figure.locator(".figure5-gradient-path")).toHaveCount(3);
  await expect(figure.locator(".figure5-transition-star")).toHaveCount(3);
  await expect(figure.locator(".figure5-composition-marker")).toHaveCount(1);
  await expect(figure.locator(".figure5-key-ticks")).toContainText("215.0");
  await expect(figure.locator(".figure5-key-ticks")).toContainText("49.0");
  const keyIsRight = await figure.locator(".figure5-layout").evaluate((layout) => {
    const plots = layout.querySelector(".figure5-plots")!.getBoundingClientRect();
    const key = layout.querySelector(".figure5-key")!.getBoundingClientRect();
    return key.left >= plots.right - 1;
  });
  expect(keyIsRight).toBe(true);

  const toggle = figure.locator(".figure5-controls button");
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await toggle.click();
  await expect(figure.locator(".figure5-gradient-path, .figure5-transition-star, .figure5-composition-marker")).toHaveCount(0);

  const leftPlot = figure.locator(".figure5-plot").first();
  await leftPlot.locator('[data-sample-index="0"]').hover();
  await expect(leftPlot.locator(".figure5-tooltip")).toContainText("Measured microhardness");
  await expect(leftPlot.locator(".figure5-tooltip")).toContainText("110.65 HV0.5");
  const rightPlot = figure.locator(".figure5-plot").nth(1);
  await rightPlot.locator('[data-sample-index="13"]').hover();
  await expect(rightPlot.locator(".figure5-tooltip")).toContainText("Source row totals 100.25 wt.%");
  await rightPlot.locator('[data-sample-index="2"]').hover();
  await expect(rightPlot.locator(".figure5-tooltip")).toContainText("215.04 HV0.5");
  const pointerClearance = await rightPlot.locator('[data-sample-index="2"]').evaluate((sample) => {
    const point = sample.getBoundingClientRect();
    const tip = sample.closest(".figure5-plot")!.querySelector(".figure5-tooltip")!.getBoundingClientRect();
    const x = point.left + point.width / 2;
    const y = point.top + point.height / 2;
    return x < tip.left - 8 || x > tip.right + 8 || y < tip.top - 8 || y > tip.bottom + 8;
  });
  expect(pointerClearance).toBe(true);
  await expect.poll(() => rightPlot.evaluate((container) => {
    const chart = container.getBoundingClientRect();
    const bubble = container.querySelector(".figure5-tooltip")?.getBoundingClientRect();
    return Boolean(bubble && bubble.left >= chart.left - 1 && bubble.right <= chart.right + 1 && bubble.top >= chart.top - 1 && bubble.bottom <= chart.bottom + 1);
  })).toBe(true);
  const plotBounds = await leftPlot.boundingBox();
  expect(plotBounds).toBeTruthy();
  await leftPlot.hover({ position: { x: plotBounds!.width * .5, y: plotBounds!.height * 450 / 850 } });
  await expect(leftPlot.locator(".figure5-tooltip")).toContainText("Interpolated microhardness");
  await expect(leftPlot.locator(".figure5-tooltip")).toContainText("wt.%");
  await leftPlot.hover({ position: { x: plotBounds!.width * .03, y: plotBounds!.height * .59 } });
  await expect(leftPlot.locator(".figure5-tooltip")).toHaveCount(0);
  await leftPlot.locator("svg").focus();
  await page.keyboard.press("ArrowRight");
  await expect(leftPlot.locator(".figure5-tooltip")).toContainText("Interpolated microhardness");
  if (testInfo.project.name === "mobile") {
    await leftPlot.locator("svg").tap({ position: { x: plotBounds!.width * .5, y: plotBounds!.height * 450 / 850 } });
    await expect(leftPlot.locator(".figure5-tooltip")).toContainText("Interpolated microhardness");
  }

  await toggle.click();
  await expect(figure.locator(".figure5-gradient-path")).toHaveCount(3);
  await expect(figure.locator(".figure5-transition-star")).toHaveCount(3);
  await expect(figure.locator(".figure5-gradient-path").first()).toHaveAttribute("marker-end", /-arrow/);
  const tickFont = await leftPlot.locator(".figure5-ticks text").first().evaluate((tick) => Number.parseFloat(getComputedStyle(tick).fontSize));
  const figure3TickFont = await page.locator("#figure-3 .ternary-tick").first().evaluate((tick) => Number.parseFloat(getComputedStyle(tick).fontSize));
  expect(tickFont).toBeGreaterThanOrEqual(figure3TickFont);
  await leftPlot.locator(".figure5-gradient-path").first().focus();
  await expect(leftPlot.locator(".figure5-tooltip")).toContainText("Gradient path");
  await rightPlot.locator(".figure5-gradient-path").first().focus();
  await expect(rightPlot.locator(".figure5-tooltip")).toContainText("Approximate gradient path");
  await leftPlot.locator(".figure5-transition-star").first().focus();
  await expect(leftPlot.locator(".figure5-tooltip")).toContainText("Transition 1");
  await expect(leftPlot.locator(".figure5-tooltip")).toContainText("25 wt.% GRCop42, 40 wt.% Cu, 35 wt.% Ni");
  const compOneLink = leftPlot.getByRole("button", { name: "Figure 6, comp. 1", exact: true });
  await expect(compOneLink).toBeVisible();
  const compOneStyle = await compOneLink.evaluate((element) => {
    const style = getComputedStyle(element);
    return { fontWeight: style.fontWeight, fontSize: style.fontSize, color: style.color };
  });
  await leftPlot.locator(".figure5-composition-marker").focus();
  await expect(leftPlot.locator(".figure5-tooltip")).toContainText("Comp. 2");
  await expect(leftPlot.locator(".figure5-tooltip")).toContainText("40 wt.% GRCop42, 40 wt.% Cu, 20 wt.% Ni");
  if (testInfo.project.name === "mobile") await expect(leftPlot.locator(".figure5-composition-marker")).toBeVisible();
  await leftPlot.locator(".figure5-transition-star").nth(1).focus();
  await expect(leftPlot.locator(".figure5-tooltip")).toContainText("60 wt.% GRCop42, 40 wt.% Cu");
  const compThreeLink = leftPlot.getByRole("button", { name: "Figure 6, comp. 3", exact: true });
  await expect(compThreeLink).toBeVisible();
  const compThreeStyle = await compThreeLink.evaluate((element) => {
    const style = getComputedStyle(element);
    return { fontWeight: style.fontWeight, fontSize: style.fontSize, color: style.color };
  });
  expect(compThreeStyle).toEqual(compOneStyle);
  await rightPlot.locator(".figure5-transition-star").focus();
  await expect(rightPlot.locator(".figure5-tooltip")).toContainText("Approximately 60 wt.% GRCop42, 40 wt.% Ni");

  await figure.getByRole("button", { name: "Explore figure 5" }).click();
  const dialog = page.getByRole("dialog", { name: "Figure 5 viewer" });
  await expect(dialog.locator(".figure5-gradient-path")).toHaveCount(3);
  await dialog.getByRole("button", { name: "Zoom in" }).click();
  await dialog.locator(".figure5-transition-star").first().focus();
  await expect(dialog.locator(".figure5-tooltip").first()).toContainText("Transition 1");
  await dialog.getByRole("radio", { name: "Original figure" }).click();
  await expect(dialog.locator(".lightbox-stage img")).toHaveAttribute("src", "/figures/figure-5.png");
  await dialog.getByRole("button", { name: "Close", exact: true }).click();
  await figure.getByRole("radio", { name: "Original figure" }).click();
  await expect(figure.locator(".figure-image img")).toHaveAttribute("src", "/figures/figure-5.png");

  await page.getByRole("button", { name: /Inspect Fig\. 5/i }).first().click();
  const inspector = page.getByRole("complementary", { name: "Research figure and citation inspector" });
  await expect(inspector.locator(".figure5-diagram")).toHaveCount(2);
  await expect(inspector.locator(".figure5-controls button")).toHaveAttribute("aria-pressed", "true");
  await expect(inspector.locator(".figure5-gradient-path")).toHaveCount(3);
  await inspector.getByRole("button", { name: "Open full viewer" }).click();
  await expect(dialog.locator(".figure5-gradient-path")).toHaveCount(3);
  await dialog.getByRole("button", { name: "Close", exact: true }).click();
});

test("Figures 8 through 11 without chart data retain original-only viewer behavior", async ({ page }) => {
  await openResearcher(page);
  await page.getByRole("button", { name: /Inspect Fig\. 10a-c/i }).first().click();
  const inspector = page.getByRole("complementary", { name: "Research figure and citation inspector" });
  await expect(inspector.getByRole("heading", { name: "Figure 10" })).toBeVisible();
  await expect(inspector.getByRole("radio", { name: "Interactive figure" })).toHaveCount(0);
  await expect(inspector.locator(".inspector-figure-stage img")).toHaveAttribute("src", "/figures/figure-10.png");
  await inspector.getByRole("button", { name: "Open full viewer" }).click();
  const dialog = page.getByRole("dialog", { name: "Figure 10 viewer" });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator(".lightbox-stage")).toHaveAttribute("data-figure-number", "10");
  await expect(dialog.locator(".lightbox-thumbs")).toHaveCount(0);
  await expect(dialog.getByRole("button", { name: /Next figure|Previous figure/ })).toHaveCount(0);
  await page.keyboard.press("ArrowRight");
  await expect(dialog.locator(".lightbox-stage")).toHaveAttribute("data-figure-number", "10");
  await dialog.getByRole("button", { name: "Close", exact: true }).click();
});

test("Figure 5 composition links focus the matching Figure 6 panel", async ({ page }) => {
  await openResearcher(page);
  const figureFive = page.locator("#figure-5");
  const leftPlot = figureFive.locator(".figure5-plot").first();
  const figureSix = page.locator("#figure-6");

  await leftPlot.locator(".figure5-transition-star").first().focus();
  await leftPlot.getByRole("button", { name: "Figure 6, comp. 1", exact: true }).click();
  await expect(page).toHaveURL(/#figure-6$/);
  await expect(figureSix.getByRole("radio", { name: "Interactive figure" })).toHaveAttribute("aria-checked", "true");
  await expect(figureSix.locator(".figure6-panels > figure")).toHaveCount(3);
  await expect(figureSix.locator("#figure-6-panel-a")).toHaveClass(/highlighted/);
  await expect(figureSix.locator("#figure-6-panel-b")).not.toHaveClass(/highlighted/);
  await expect(figureSix.locator("#figure-6-panel-c")).not.toHaveClass(/highlighted/);

  await figureSix.getByRole("radio", { name: "Original figure" }).click();
  await expect(figureSix.locator(".figure-image img")).toHaveAttribute("src", "/figures/figure-6.png");
  await figureSix.getByRole("radio", { name: "Interactive figure" }).click();
  await expect(figureSix.locator(".figure6-panels img")).toHaveCount(3);

  await leftPlot.locator(".figure5-composition-marker").focus();
  await leftPlot.getByRole("button", { name: "Figure 6, comp. 2", exact: true }).click();
  await expect(figureSix.locator("#figure-6-panel-b")).toHaveClass(/highlighted/);

  await leftPlot.locator(".figure5-transition-star").nth(1).focus();
  await leftPlot.getByRole("button", { name: "Figure 6, comp. 3", exact: true }).click();
  await expect(figureSix.locator("#figure-6-panel-c")).toHaveClass(/highlighted/);
});

test("clicking Figure 5 composition markers directly highlights Figure 6", async ({ page }) => {
  await openResearcher(page);
  const leftPlot = page.locator("#figure-5 .figure5-plot").first();
  const figureSix = page.locator("#figure-6");

  // This also verifies that a selection survives Figure 6 changing from its original view.
  await figureSix.getByRole("radio", { name: "Original figure" }).click();
  await leftPlot.locator(".figure5-transition-star").first().click();
  await expect(figureSix.getByRole("radio", { name: "Interactive figure" })).toHaveAttribute("aria-checked", "true");
  await expect(figureSix.locator("#figure-6-panel-a")).toHaveClass(/highlighted/);

  await page.locator("#figure-5").scrollIntoViewIfNeeded();
  await leftPlot.locator(".figure5-composition-marker").click();
  await expect(figureSix.locator("#figure-6-panel-b")).toHaveClass(/highlighted/);

  await page.locator("#figure-5").scrollIntoViewIfNeeded();
  await leftPlot.locator(".figure5-transition-star").nth(1).focus();
  await page.keyboard.press("Enter");
  await expect(figureSix.locator("#figure-6-panel-c")).toHaveClass(/highlighted/);
});

test("Figure 6 panels remain available in the inspector and full viewer", async ({ page }) => {
  await openResearcher(page);
  await page.getByRole("button", { name: /Inspect Fig\. 6/i }).first().click();
  const inspector = page.getByRole("complementary", { name: "Research figure and citation inspector" });
  await expect(inspector.locator(".figure6-panels img")).toHaveCount(3);
  await inspector.getByRole("radio", { name: "Original figure" }).click();
  await expect(inspector.locator(".inspector-figure-stage img")).toHaveAttribute("src", "/figures/figure-6.png");
  await inspector.getByRole("radio", { name: "Interactive figure" }).click();
  await inspector.getByRole("button", { name: "Open full viewer" }).click();
  const dialog = page.getByRole("dialog", { name: "Figure 6 viewer" });
  await expect(dialog.locator(".figure6-panels img")).toHaveCount(3);
  await dialog.getByRole("radio", { name: "Original figure" }).click();
  await expect(dialog.locator(".lightbox-stage img")).toHaveAttribute("src", "/figures/figure-6.png");
});

test("Figure 5 uses Figure 3 gradient-arrow geometry and weight", async ({ page }) => {
  await openResearcher(page);
  const figureThreeArrow = page.locator("#figure-3 .gradient-path").first();
  const figureFiveArrow = page.locator("#figure-5 .figure5-gradient-path").first();
  const geometry = async (arrow: import("@playwright/test").Locator) => arrow.evaluate((line) => {
    const markerId = line.getAttribute("marker-end")!.match(/#(.+)\)/)![1];
    const marker = document.getElementById(markerId)!;
    const style = getComputedStyle(line);
    return {
      stroke: style.stroke,
      strokeWidth: style.strokeWidth,
      dash: style.strokeDasharray,
      markerWidth: marker.getAttribute("markerWidth"),
      markerHeight: marker.getAttribute("markerHeight"),
      viewBox: marker.getAttribute("viewBox"),
      refX: marker.getAttribute("refX"),
      refY: marker.getAttribute("refY"),
      markerUnits: marker.getAttribute("markerUnits"),
    };
  });
  expect(await geometry(figureFiveArrow)).toEqual(await geometry(figureThreeArrow));
});

test("restored Phase analysis and Microhardness profile retain figure, citation, and comment interactions", async ({ page }) => {
  await openResearcher(page);
  await expect(page.getByRole("heading", { name: "3.2.4. Phase analysis" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "3.2.5. Microhardness profile" })).toBeVisible();
  const phaseParagraph = page.locator(".commentable-paragraph").filter({ hasText: "Fig. 12 shows the XRD patterns" });
  await expect(phaseParagraph.getByRole("button", { name: /Inspect Fig\. 12/i }).first()).toBeVisible();
  await expect(phaseParagraph.getByRole("button", { name: "Inspect reference 47" }).first()).toBeVisible();
  await expect(phaseParagraph.getByRole("button", { name: /comment/i })).toBeVisible();
  await phaseParagraph.getByRole("button", { name: /Inspect Fig\. 12/i }).first().click();
  await expect(page.getByRole("complementary", { name: "Research figure and citation inspector" }).getByRole("heading", { name: "Figure 12" })).toBeVisible();
});

test("compact figures and Table 4 use PDF-like flow on desktop and stack on mobile", async ({ page }, testInfo) => {
  await openResearcher(page);
  const geometry = await page.evaluate(() => {
    const article = document.querySelector(".article-body")!.getBoundingClientRect();
    const read = (selector: string) => {
      const element = document.querySelector(selector)!;
      const box = element.getBoundingClientRect();
      return { width: box.width, height: box.height, float: getComputedStyle(element).float };
    };
    return { article: article.width, figure1: read("#figure-1"), figure2: read("#figure-2"), figure4: read("#figure-4"), figure12: read("#figure-12"), table4: read("#table-4"), figure8: read("#figure-8") };
  });
  if (testInfo.project.name === "desktop") {
    expect(geometry.figure1.float).toBe("right");
    expect(geometry.figure1.width).toBeLessThanOrEqual(geometry.article * .52);
    expect(geometry.figure2.float).toBe("right");
    expect(geometry.figure2.width).toBeLessThanOrEqual(geometry.article * .45);
    expect(geometry.table4.float).toBe("right");
    expect(geometry.table4.width).toBeLessThanOrEqual(geometry.article * .52);
    expect(geometry.figure8.float).toBe("right");
    expect(geometry.figure8.width).toBeLessThanOrEqual(geometry.article * .52);
    expect(geometry.figure4.width).toBeLessThan(700);
    expect(geometry.figure12.float).toBe("right");
    expect(geometry.figure12.width).toBeLessThanOrEqual(geometry.article * .62);
  } else {
    expect(geometry.figure1.float).toBe("none");
    expect(geometry.table4.float).toBe("none");
    expect(geometry.figure8.float).toBe("none");
    expect(geometry.figure2.float).toBe("none");
    expect(geometry.figure12.float).toBe("none");
  }
});

test("Figures 7–9 use the correct images and captions in the article and inspector", async ({ page }) => {
  await openResearcher(page);
  await expect(page.locator("#figure-7 .figure7-interactive")).toBeVisible();
  await expect(page.locator("#figure-7 figcaption")).toContainText("Ni and Cu EDS line scans");
  await expect(page.locator("#figure-7 figcaption a").first()).toHaveAttribute("href", "/figures/figure-9.png");
  for (const [number, file, caption] of [
    [8, 7, "direct Inconel 718"],
    [9, 8, "graded Inconel 718"],
  ] as const) {
    const figure = page.locator(`#figure-${number}`);
    await expect(figure.locator(".figure-image img")).toHaveAttribute("src", `/figures/figure-${file}.png`);
    await expect(figure.locator("figcaption")).toContainText(caption);
    await expect(figure.locator("figcaption a").first()).toHaveAttribute("href", `/figures/figure-${file}.png`);
  }
  await page.getByRole("button", { name: /Inspect Fig\. 7/i }).first().click();
  const inspector = page.getByRole("complementary", { name: "Research figure and citation inspector" });
  await expect(inspector.locator(".figure7-interactive")).toBeVisible();
  await expect(inspector.locator(".inspector-caption")).toContainText("Ni and Cu EDS line scans");
  await page.getByRole("button", { name: /Inspect Fig\. 9a/i }).first().click();
  const tallStage = inspector.locator(".vertical-inspector-stage");
  await expect(tallStage).toHaveAttribute("data-figure-number", "9");
  expect((await tallStage.boundingBox())!.height).toBeGreaterThan(320);
});

test("Figure 11 uses the supplied complete EBSD micrograph in every viewer", async ({ page }) => {
  await openResearcher(page);
  const figure = page.locator("#figure-11");
  const image = figure.locator(".figure-image img");
  await expect(image).toHaveAttribute("src", "/figures/figure-11.png");
  await expect(figure.locator("figcaption")).toContainText("EBSD crystal-orientation maps");
  expect(await image.evaluate((node) => ({ width: (node as HTMLImageElement).naturalWidth, height: (node as HTMLImageElement).naturalHeight }))).toEqual({ width: 397, height: 787 });
  await figure.getByRole("button", { name: "Explore figure 11" }).click();
  await expect(page.getByRole("dialog", { name: "Figure 11 viewer" }).locator(".lightbox-stage img")).toHaveAttribute("src", "/figures/figure-11.png");
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await page.getByRole("button", { name: /Inspect Fig\. 11/i }).first().click();
  const inspector = page.getByRole("complementary", { name: "Research figure and citation inspector" });
  await expect(inspector.locator('img[src="/figures/figure-11.png"]')).toBeVisible();
});

test("Figure 5 pointer tooltips stay inside the plot and clear of the pointer", async ({ page }) => {
  await openResearcher(page);
  const plots = page.locator("#figure-5 .figure5-plot");
  for (const [index, points] of [
    [0, [[500, 150], [200, 690], [800, 690], [500, 700]]],
    [1, [[500, 160], [200, 200], [800, 200], [500, 700]]],
  ] as const) {
    const plot = plots.nth(index);
    const rect = (await plot.boundingBox())!;
    for (const [x, y] of points) {
      const position = { x: rect.width * x / 1000, y: rect.height * y / 850 };
      await plot.locator("svg").hover({ position });
      const tip = plot.locator(".figure5-tooltip");
      await expect(tip).toBeVisible();
      const bounds = (await tip.boundingBox())!;
      const plotBounds = (await plot.boundingBox())!;
      const cursorX = plotBounds.x + position.x;
      const cursorY = plotBounds.y + position.y;
      expect(bounds.x).toBeGreaterThanOrEqual(plotBounds.x - 1);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(plotBounds.x + plotBounds.width + 1);
      expect(bounds.y).toBeGreaterThanOrEqual(plotBounds.y - 1);
      expect(bounds.y + bounds.height).toBeLessThanOrEqual(plotBounds.y + plotBounds.height + 1);
      expect(cursorX < bounds.x - 8 || cursorX > bounds.x + bounds.width + 8 || cursorY < bounds.y - 8 || cursorY > bounds.y + bounds.height + 8).toBe(true);
    }
  }
  const checkZoomedPlot = async (plot: import("@playwright/test").Locator, viewer: import("@playwright/test").Locator = plot) => {
    await plot.scrollIntoViewIfNeeded();
    const pointer = await plot.locator("svg").evaluate((element: SVGSVGElement) => {
      const point = element.createSVGPoint();
      point.x = 500; point.y = 450;
      const screen = point.matrixTransform(element.getScreenCTM()!);
      return { x: screen.x, y: screen.y };
    });
    await page.mouse.move(pointer.x, pointer.y);
    await expect(viewer.locator(".figure5-tooltip")).toBeVisible();
    const bounds = (await viewer.locator(".figure5-tooltip").boundingBox())!;
    const container = (await viewer.boundingBox())!;
    expect(bounds.x).toBeGreaterThanOrEqual(container.x - 1);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(container.x + container.width + 1);
    expect(pointer.x < bounds.x - 8 || pointer.x > bounds.x + bounds.width + 8 || pointer.y < bounds.y - 8 || pointer.y > bounds.y + bounds.height + 8).toBe(true);
  };
  await page.getByRole("button", { name: /Inspect Fig\. 5/i }).first().click();
  const inspector = page.getByRole("complementary", { name: "Research figure and citation inspector" });
  await inspector.getByRole("button", { name: "Zoom inspector figure in" }).click();
  await checkZoomedPlot(inspector.locator(".figure5-plot").first(), inspector.locator(".inspector-figure-stage"));
  await inspector.getByRole("button", { name: "Open full viewer" }).click();
  const dialog = page.getByRole("dialog", { name: "Figure 5 viewer" });
  await dialog.getByRole("button", { name: "Zoom in" }).click();
  await checkZoomedPlot(dialog.locator(".figure5-plot").first());
});

test("left reading tabs preserve inspection while comments remain on the right", async ({ page }, testInfo) => {
  await openResearcher(page);
  const contents = page.getByRole("tab", { name: "Table of contents" });
  const inspectorTab = page.getByRole("tab", { name: "Reading inspector" });
  await expect(contents).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("complementary", { name: "Article contents" })).toBeVisible();
  await page.getByRole("button", { name: /Inspect Fig\. 5/i }).first().click();
  await expect(inspectorTab).toHaveAttribute("aria-selected", "true");
  const inspector = page.getByRole("complementary", { name: "Research figure and citation inspector" });
  await expect(inspector.getByRole("heading", { name: "Figure 5" })).toBeVisible();
  await contents.click();
  await expect(page.getByRole("complementary", { name: "Article contents" })).toBeVisible();
  await inspectorTab.click();
  await expect(inspector.getByRole("heading", { name: "Figure 5" })).toBeVisible();
  if (testInfo.project.name === "desktop") {
    const placement = await page.evaluate(() => {
      const left = document.querySelector(".research-left-rail")!.getBoundingClientRect();
      const article = document.querySelector(".article-body")!.getBoundingClientRect();
      const comments = document.querySelector(".researcher-margin")!.getBoundingClientRect();
      return { left: left.right <= article.left, right: comments.left >= article.right - 1 };
    });
    expect(placement.left).toBe(true);
    expect(placement.right).toBe(true);
  }
});

test("vertical figures share article width with their paragraphs on desktop", async ({ page }, testInfo) => {
  await openResearcher(page);
  for (const number of [9, 11]) {
    const figure = page.locator(`#figure-${number}`);
    const layout = await figure.evaluate((element) => {
      const paragraph = element.nextElementSibling;
      const figureBox = element.getBoundingClientRect();
      const paragraphBox = paragraph?.getBoundingClientRect();
      return { float: getComputedStyle(element).float, width: figureBox.width, articleWidth: element.closest(".article-body")!.getBoundingClientRect().width, adjacent: Boolean(paragraphBox && paragraphBox.top < figureBox.bottom) };
    });
    if (testInfo.project.name === "desktop") {
      expect(layout.float).toBe("right");
      expect(layout.width).toBeLessThan(layout.articleWidth * .5);
      expect(layout.adjacent).toBe(true);
    } else {
      expect(layout.float).toBe("none");
    }
  }
});

test("Figure 3 remains responsive at large desktop widths", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "large-monitor geometry is desktop-only");
  for (const width of [1440, 1920, 2560]) {
    await page.setViewportSize({ width, height: 1100 });
    await openResearcher(page);
    const figure = page.locator("#figure-3");
    await figure.scrollIntoViewIfNeeded();
    await expect(figure.locator(".ternary-diagram")).toHaveCount(2);
    const geometry = await figure.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return { left: rect.left, right: rect.right, viewport: window.innerWidth, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    expect(geometry.left).toBeGreaterThanOrEqual(0);
    expect(geometry.right).toBeLessThanOrEqual(geometry.viewport);
    expect(geometry.overflow).toBeLessThanOrEqual(1);
  }
});

test("researcher layout expands across large desktop viewports without overlap", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "large-monitor geometry is desktop-only");
  const measurements: Array<{ viewport: number; layout: number; left: number; article: number; comments: number }> = [];

  for (const viewport of [1440, 1920, 2560]) {
    await page.setViewportSize({ width: viewport, height: 1100 });
    await openResearcher(page);
    const geometry = await page.evaluate(() => {
      const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
      const layout = box(".article-layout.mode-researcher");
      const left = box(".research-left-rail");
      const articleBody = box(".article-body");
      const comments = box(".researcher-margin");
      return {
        layout: layout.width,
        left: left.width,
        article: articleBody.width,
        comments: comments.width,
        leftRight: left.right,
        articleLeft: articleBody.left,
        articleRight: articleBody.right,
        commentsLeft: comments.left,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    expect(geometry.layout).toBeGreaterThan(viewport * .84);
    expect(geometry.article).toBeGreaterThanOrEqual(650);
    expect(geometry.article).toBeLessThanOrEqual(881);
    expect(geometry.comments).toBeGreaterThanOrEqual(270);
    expect(geometry.leftRight).toBeLessThanOrEqual(geometry.articleLeft);
    expect(geometry.articleRight).toBeLessThanOrEqual(geometry.commentsLeft);
    expect(geometry.overflow).toBeLessThanOrEqual(1);
    measurements.push({ viewport, layout: geometry.layout, left: geometry.left, article: geometry.article, comments: geometry.comments });
  }

  expect(measurements[2].left).toBeGreaterThan(measurements[0].left);
  expect(measurements[2].comments).toBeGreaterThan(measurements[0].comments);
});

test("figure references load the persistent inspector without moving the reader", async ({ page }) => {
  await openResearcher(page);
  const reference = page.getByRole("button", { name: /Inspect Fig\. 10a-c/i }).first();
  await reference.scrollIntoViewIfNeeded();
  const before = await page.evaluate(() => window.scrollY);
  await reference.click();
  const inspector = page.getByRole("complementary", { name: "Research figure and citation inspector" });
  await expect(inspector.getByRole("heading", { name: "Figure 10" })).toBeVisible();
  await expect(reference).toHaveAttribute("aria-pressed", "true");
  expect(Math.abs((await page.evaluate(() => window.scrollY)) - before)).toBeLessThan(3);
  await expect(page).not.toHaveURL(/#figure-/);

  await inspector.getByRole("button", { name: "Zoom inspector figure in" }).click();
  await expect(inspector.getByText("125%")).toBeVisible();
  await inspector.getByRole("button", { name: "Open full viewer" }).click();
  await expect(page.getByRole("dialog", { name: "Figure 10 viewer" })).toBeVisible();
  await page.getByRole("button", { name: "Close", exact: true }).click();
});

test("scholarly citations load verified metadata and abstract in the same inspector", async ({ page }) => {
  await openResearcher(page);
  const citation = page.getByRole("button", { name: "Inspect reference 29" }).first();
  await citation.scrollIntoViewIfNeeded();
  const before = await page.evaluate(() => window.scrollY);
  await citation.click();
  const inspector = page.getByRole("complementary", { name: "Research figure and citation inspector" });
  await expect(inspector).toContainText("Effect of laser power and deposition sequence");
  await expect(inspector.getByRole("heading", { name: "Abstract" })).toBeVisible();
  await expect(inspector.getByText("Abstract not available from the verified metadata source.")).toHaveCount(0);
  await expect(inspector.getByRole("link", { name: "DOI / publisher record" })).toBeVisible();
  expect(Math.abs((await page.evaluate(() => window.scrollY)) - before)).toBeLessThan(3);

  await page.getByRole("button", { name: "Inspect reference 27" }).first().click();
  await expect(inspector.getByText("Abstract not available from the verified metadata source.")).toBeVisible();
});

test("reference-list entries use the same citation inspector", async ({ page }) => {
  await openResearcher(page);
  const entry = page.locator("#reference-29 .reference-entry-button");
  await entry.scrollIntoViewIfNeeded();
  await entry.click();
  const inspector = page.getByRole("complementary", { name: "Research figure and citation inspector" });
  await expect(inspector).toContainText("Reference [29]");
  await expect(entry).toHaveAttribute("aria-pressed", "true");
});

test("mobile inspector behaves as a bottom sheet without horizontal overflow", async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 1000) > 780, "mobile project only");
  await openResearcher(page);
  await page.getByRole("button", { name: /Inspect Fig\. 2a/i }).first().click();
  const inspector = page.getByRole("complementary", { name: "Research figure and citation inspector" });
  await expect(inspector).toBeVisible();
  const rail = page.locator(".research-left-rail");
  expect(await rail.evaluate((node) => getComputedStyle(node).position)).toBe("fixed");
  const box = await rail.boundingBox();
  expect(Math.abs((box?.y ?? 0) + (box?.height ?? 0) - (page.viewportSize()?.height ?? 0))).toBeLessThan(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)).toBeTruthy();
});


test("researcher comments follow paragraphs into and out of the reading region", async ({ page }) => {
  const marker = `Viewport context ${Date.now()}-${Math.random()}`;
  seedResearcherComment(marker, "paragraph-abstract-1");
  let articleCommentRequests = 0;
  page.on("request", (request) => {
    if (request.url().includes("/api/comments?") && request.url().includes("all=true")) articleCommentRequests += 1;
  });
  await openResearcher(page);
  const mobile = (page.viewportSize()?.width ?? 1000) <= 780;
  const margin = page.getByRole("complementary", { name: "Researcher article comments" });
  const group = margin.locator('[data-comment-context="paragraph-abstract-1"]');

  if (mobile) await expect(margin).toBeHidden();
  await page.locator('[data-comment-anchor="paragraph-abstract-1"]').evaluate((node) => node.scrollIntoView({ block: "center" }));
  await page.waitForTimeout(150);
  if (mobile) {
    await expect(margin).toBeHidden();
    await page.getByRole("button", { name: "View all comments" }).click();
  }
  await expect(group.getByText(marker)).toBeVisible();

  if (mobile) await margin.getByRole("button", { name: "Close article comments" }).click();
  await page.locator('[data-comment-anchor="paragraph-conclusion-1"]').evaluate((node) => node.scrollIntoView({ block: "center" }));
  await page.waitForTimeout(150);
  if (mobile) await page.getByRole("button", { name: "View all comments" }).click();
  await expect(group).toHaveCount(0);
  await expect(margin.getByText("No comments on the paragraphs currently in view.")).toBeVisible();

  if (mobile) await margin.getByRole("button", { name: "Close article comments" }).click();
  await page.locator('[data-comment-anchor="paragraph-abstract-1"]').evaluate((node) => node.scrollIntoView({ block: "center" }));
  await page.waitForTimeout(150);
  if (mobile) await page.getByRole("button", { name: "View all comments" }).click();
  await expect(group.getByText(marker)).toBeVisible();
  expect(articleCommentRequests).toBe(1);
});

test("multiple visible paragraph conversations are shown in article order", async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 1000) <= 780, "desktop margin behavior");
  const first = `First visible context ${Date.now()}-${Math.random()}`;
  const second = `Second visible context ${Date.now()}-${Math.random()}`;
  seedResearcherComment(first, "paragraph-appendix-1");
  seedResearcherComment(second, "paragraph-appendix-2");
  await page.setViewportSize({ width: 1600, height: 1400 });
  await openResearcher(page);
  await page.locator('[data-comment-anchor="paragraph-appendix-1"]').evaluate((node) => node.scrollIntoView({ block: "center" }));
  const margin = page.getByRole("complementary", { name: "Researcher article comments" });
  await expect(margin.getByText(first)).toBeVisible();
  await expect(margin.getByText(second)).toBeVisible();
  const contexts = await margin.locator(".conversation-group").evaluateAll((groups) => groups.map((group) => group.getAttribute("data-comment-context")));
  expect(contexts.indexOf("paragraph-appendix-1")).toBeLessThan(contexts.indexOf("paragraph-appendix-2"));
});

test("a focused researcher comment draft remains visible until submitted or cancelled", async ({ page }) => {
  const existing = `Existing context ${Date.now()}-${Math.random()}`;
  const posted = `Posted context ${Date.now()}-${Math.random()}`;
  const reply = `Reply context ${Date.now()}-${Math.random()}`;
  seedResearcherComment(existing, "paragraph-abstract-1");
  createdMarkers.push(posted, reply);
  await openResearcher(page);
  const mobile = (page.viewportSize()?.width ?? 1000) <= 780;
  const margin = page.getByRole("complementary", { name: "Researcher article comments" });
  await page.locator('[data-comment-anchor="paragraph-abstract-1"]').scrollIntoViewIfNeeded();
  await page.locator('[data-comment-anchor="paragraph-abstract-1"] > button').click();
  const group = margin.locator('[data-comment-context="paragraph-abstract-1"]');
  await group.getByLabel(/Display name/).fill("Draft tester");
  await group.getByLabel("Contribution").fill(posted);

  await page.locator('[data-comment-anchor="paragraph-conclusion-1"]').evaluate((node) => node.scrollIntoView({ block: "center" }));
  await page.waitForTimeout(150);
  await expect(group).toBeVisible();
  await expect(group.getByLabel("Contribution")).toHaveValue(posted);
  await group.getByRole("button", { name: "Cancel" }).click();
  await expect(group).toHaveCount(0);

  if (mobile) await margin.getByRole("button", { name: "Close article comments" }).click();
  await page.locator('[data-comment-anchor="paragraph-abstract-1"]').scrollIntoViewIfNeeded();
  await page.locator('[data-comment-anchor="paragraph-abstract-1"] > button').click();
  await group.getByLabel(/Display name/).fill("Posting tester");
  await group.getByLabel("Contribution").fill(posted);
  await group.getByRole("button", { name: "Post comment" }).click();
  await expect(group.getByText(posted)).toBeVisible();
  const postedComment = group.locator(".comment").filter({ hasText: posted }).first();
  await postedComment.getByRole("button", { name: "Reply" }).click();
  await postedComment.getByLabel(/Display name/).fill("Reply tester");
  await postedComment.getByLabel("Contribution").fill(reply);
  await postedComment.getByRole("button", { name: "Post reply" }).click();
  await expect(postedComment.getByText(reply)).toBeVisible();
});

test("Public retains one general discussion and Researcher keeps paragraph comments", async ({ page }) => {
  const marker = `Public context ${Date.now()}`;
  createdMarkers.push(marker);
  await page.goto(`${article}#discussion`);
  const discussion = page.locator('.discussion[data-context="article:main"]');
  await discussion.getByLabel(/Display name/).fill("Public tester");
  await discussion.getByLabel("Contribution").fill(marker);
  await discussion.getByRole("button", { name: "Join the discussion" }).click();
  await expect(discussion.getByText(marker)).toBeVisible();
  await page.getByRole("radio", { name: /researcher/i }).click();
  await expect(page.locator(".discussion")).toHaveCount(0);
});

test("demonstration reviews remain explicitly labeled", async ({ page }) => {
  await page.goto(`${article}?view=researcher#peer-review`);
  await expect(page.getByText(/Fictional demonstration review/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Demonstration Reviewer 1" })).toBeVisible();
  await expect(page.locator("#peer-review .review-card")).toHaveCount(1);
  await expect(page.getByRole("heading", { name: "Demonstration Reviewer 2" })).toHaveCount(0);
  await expect(page.locator("#peer-review .author-response")).toHaveCount(2);
  await expect(page.locator("#peer-review .author-response span").first()).toHaveText("Author response");
});
