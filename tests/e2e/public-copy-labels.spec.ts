import { expect, test, type Locator } from "@playwright/test";

const article = "/article/joining-inconel-718-grcop42";

async function labelReport(figure: Locator) {
  return figure.locator(".figure5-plot svg").evaluateAll((plots) => plots.map((plot) => {
    const scale = (plot as SVGSVGElement).getScreenCTM()!.a;
    const names = Array.from(plot.querySelectorAll<SVGTextElement>(".figure5-vertex"));
    const ticks = Array.from(plot.querySelectorAll<SVGTextElement>(".figure5-ticks text"));
    return {
      names: names.map((name) => ({ text: name.textContent, visible: getComputedStyle(name).visibility === "visible" })),
      gridLines: plot.querySelectorAll(".figure5-grid-line").length,
      ticks: ticks.map((tick) => {
        const box = tick.getBoundingClientRect();
        return {
          text: tick.textContent,
          hidden: getComputedStyle(tick).visibility === "hidden",
          conflicts: names.some((name) => {
            const other = name.getBoundingClientRect();
            return box.left < other.right + 6 * scale && box.right > other.left - 6 * scale && box.top < other.bottom + 6 * scale && box.bottom > other.top - 6 * scale;
          }),
        };
      }),
    };
  }));
}

async function readableLabels(figure: Locator) {
  await expect(figure.locator(".figure5-plot svg")).toHaveCount(2);
  await expect.poll(async () => (await labelReport(figure)).every((plot) => plot.ticks.every((tick) => tick.hidden === tick.conflicts))).toBe(true);
  const report = await labelReport(figure);
  for (const plot of report) {
    expect(plot.names).toHaveLength(3);
    expect(plot.names.every((name) => name.visible)).toBe(true);
    expect(plot.ticks).toHaveLength(12);
    expect(plot.ticks.filter((tick) => !tick.hidden).length).toBeGreaterThanOrEqual(10);
    expect(plot.gridLines).toBe(12);
  }
  expect(report[1].ticks.find((tick, index) => index === 9)?.text).toBe("80");
  expect(report[1].ticks[9].hidden).toBe(true);
}

test("homepage headline uses one consistent font and color", async ({ page }) => {
  await page.goto("/");
  const heading = page.getByRole("heading", { name: "Scientific publishing for the 21st century" });
  const styles = await heading.evaluate((element) => {
    const properties = ["fontFamily", "fontWeight", "fontStyle", "color"] as const;
    return [element, element.querySelector("span")!].map((node) => properties.map((property) => getComputedStyle(node)[property]));
  });
  expect(styles[0]).toEqual(styles[1]);
  expect(styles[1][2]).toBe("normal");
});

test("Public explanations qualify the evidence and Figure 2(a) opens its own panel", async ({ page }) => {
  await page.goto(article);
  await expect(page.locator(".public-question-heading")).toHaveCount(5);
  await expect(page.locator("#question-problem")).toContainText("molten mixtures can separate at certain compositions");
  await expect(page.locator("#question-relevance a")).toHaveText("NASA’s development of bimetallic rocket-engine combustion chambers");
  await expect(page.locator("#question-relevance a")).toHaveAttribute("href", "https://ntrs.nasa.gov/citations/20210018594");
  await expect(page.locator("#question-methods > p")).toContainText("pure nickel and copper");
  await expect(page.locator("#question-methods .figure3-public")).toHaveCount(1);
  await expect(page.locator("#question-results > p")).toContainText("pores remained in Transition 1, and niobium oxide was also detected");
  await expect(page.locator("#question-results #figure-8")).toHaveCount(1);
  await expect(page.locator("#question-results #figure-9")).toHaveCount(1);
  await expect(page.locator("#question-impact > p")).toContainText("optimize processing conditions to eliminate pores and oxides");
  await expect(page.locator("#question-impact > *")).toHaveCount(2);
  await expect(page.locator(".public-roadmap")).toHaveCount(0);

  // An explicit panel reference must override an earlier Original-mode selection.
  await page.locator("#figure-2").getByRole("radio", { name: "Original figure", exact: true }).click();
  const reference = page.getByRole("button", { name: "Figure 2(a)", exact: true });
  await reference.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Figure 2 viewer", exact: true });
  await expect(page.getByRole("dialog")).toHaveCount(1);
  await expect(dialog.locator(".lightbox-stage")).toHaveAttribute("data-figure-mode", "interactive");
  await expect(dialog.locator(".lightbox-stage")).toHaveAttribute("data-figure-panel", "a");
  await expect(dialog.locator(".lightbox-stage > img")).toHaveAttribute("src", "/figures/panels/figure-2a.png");
  await dialog.getByRole("button", { name: "Close", exact: true }).click();
  await expect(reference).toBeFocused();
});

test("Figure 5 retains alloy names and suppresses only colliding ticks in all article viewers", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`${article}?view=researcher`);
  await page.evaluate(() => document.fonts.ready);
  const embedded = page.locator("#figure-5");
  await readableLabels(embedded);
  await embedded.getByRole("button", { name: "Explore figure 5", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Figure 5 viewer", exact: true });
  await readableLabels(dialog);
  await dialog.getByRole("button", { name: "Zoom in", exact: true }).click();
  await readableLabels(dialog);
  await dialog.getByRole("button", { name: "Close", exact: true }).click();

  await page.getByRole("button", { name: /^Inspect Fig\. 5(?:\D|$)/ }).first().click();
  const inspector = page.getByRole("complementary", { name: "Research figure and citation inspector" });
  await readableLabels(inspector);
  await inspector.getByRole("button", { name: "Zoom inspector figure in", exact: true }).click();
  await readableLabels(inspector);
});

test("interconnected Figure 5 labels respond to phone, desktop and large-monitor layouts", async ({ page }) => {
  await page.goto("/features/interactive-figures");
  await page.evaluate(() => document.fonts.ready);
  const example = page.locator('[data-example="linked"] [data-interactive-figure="5"]');
  for (const width of [390, 1440, 2560, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    await readableLabels(example);
    const right = (await labelReport(example))[1];
    expect(right.ticks[0]).toMatchObject({ text: "20", hidden: true });
    expect(right.ticks[3]).toMatchObject({ text: "40", hidden: false });
    expect(right.ticks[6]).toMatchObject({ text: "60", hidden: false });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});
