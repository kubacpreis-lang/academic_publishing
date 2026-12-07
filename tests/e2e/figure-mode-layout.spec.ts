import { expect, test, type Locator } from "@playwright/test";

const article = "/article/joining-inconel-718-grcop42?view=researcher";
const figures = [1, 2, 3, 4, 5, 6, 7, 12, 13];

async function positions(control: Locator) {
  return control.evaluate((element) => [element, ...element.querySelectorAll("button")].map((node) => {
    const { x, y, width, height } = node.getBoundingClientRect();
    return [x, y, width, height];
  }));
}

async function switchWithoutMoving(control: Locator) {
  await control.scrollIntoViewIfNeeded();
  const initial = await positions(control);
  for (const mode of ["Original figure", "Interactive figure"]) {
    const button = control.getByRole("radio", { name: mode, exact: true });
    await button.click();
    await expect(button).toHaveAttribute("aria-checked", "true");
    await control.page().evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    await expect.poll(async () => {
      const current = await positions(control);
      return Math.max(...current.flatMap((bounds, index) => bounds.map((value, dimension) => Math.abs(value - initial[index][dimension]))));
    }, { message: `${mode} must keep the mode selector and both buttons in place` }).toBeLessThanOrEqual(1);
  }
}

test("embedded figure mode controls stay in place when switching modes", async ({ page }) => {
  test.setTimeout(60_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(article);
  await page.evaluate(() => document.fonts.ready);
  for (const number of figures) {
    const figure = page.locator(`#figure-${number}`);
    await switchWithoutMoving(figure.getByRole("radiogroup", { name: `Figure ${number} display mode`, exact: true }));
  }
  // The action that formerly disappeared remains usable in Original mode.
  const figure = page.locator("#figure-3");
  await figure.getByRole("radio", { name: "Original figure", exact: true }).click();
  await figure.locator(".embedded-open-viewer").click();
  const dialog = page.getByRole("dialog", { name: "Figure 3 viewer", exact: true });
  await expect(dialog.locator(".lightbox-stage")).toHaveAttribute("data-figure-mode", "original");
  await expect(dialog.locator(".lightbox-stage > img")).toHaveAttribute("src", "/figures/figure-3.png");
});

test("full viewer mode controls stay in place including panel-label changes", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(article);
  for (const number of [1, 3, 4, 12]) {
    await page.locator(`#figure-${number}`).getByRole("button", { name: `Explore figure ${number}`, exact: true }).click();
    const dialog = page.getByRole("dialog", { name: `Figure ${number} viewer`, exact: true });
    await switchWithoutMoving(dialog.getByRole("radiogroup", { name: `Figure ${number} display mode`, exact: true }));
    await dialog.getByRole("button", { name: "Close", exact: true }).click();
  }
});

test("inspector mode controls stay in place and remain keyboard operable", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(article);
  const inspector = page.getByRole("complementary", { name: "Research figure and citation inspector" });
  for (const number of [1, 3, 4, 12]) {
    await page.getByRole("button", { name: new RegExp(`^Inspect Fig\\. ${number}(?:\\D|$)`) }).first().click();
    await switchWithoutMoving(inspector.getByRole("radiogroup", { name: `Figure ${number} display mode`, exact: true }));
    const original = inspector.getByRole("radio", { name: "Original figure", exact: true });
    await original.focus();
    await page.keyboard.press("Space");
    await expect(original).toHaveAttribute("aria-checked", "true");
    if (await page.getByRole("button", { name: "Close reading tools", exact: true }).isVisible()) {
      await page.getByRole("button", { name: "Close reading tools", exact: true }).click();
    }
  }
});
