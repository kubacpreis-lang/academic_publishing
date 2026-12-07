import { expect, test } from "@playwright/test";

test("Luma theme uses local Inter and shared controls without changing scientific colors", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("body")).toHaveCSS("font-family", /Inter Variable/);
  await expect(page.locator(".feature-card-shell[data-slot=card]")).toHaveCount(3);
  await expect(page.locator(".prototype-badge")).toHaveCount(0);
  await page.goto("/article/joining-inconel-718-grcop42?view=researcher");
  await expect(page.locator(".mode-selector [data-slot=button]")).toHaveCount(2);
  await expect(page.locator(".research-rail-tabs[data-slot=tabs-list]")).toHaveCount(1);
  const figure = page.locator("#figure-3");
  await figure.scrollIntoViewIfNeeded();
  await expect(figure.locator(".gradient-path").first()).toHaveCSS("stroke", "rgb(237, 107, 45)");
  await figure.getByRole("button", { name: "Explore figure 3", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Figure 3 viewer", exact: true });
  await expect(dialog).toHaveAttribute("data-slot", "dialog-content");
  await expect(dialog.getByRole("button", { name: "Close", exact: true })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});
