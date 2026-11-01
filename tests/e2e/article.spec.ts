import { expect, test } from "@playwright/test";
import { DatabaseSync } from "node:sqlite";
import path from "node:path";

const article = "/article/joining-inconel-718-grcop42";
const createdMarkers: string[] = [];
test.afterEach(() => {
  if (createdMarkers.length === 0) return;
  const db = new DatabaseSync(path.join(process.cwd(), "data", "comments.db"));
  const remove = db.prepare("DELETE FROM comments WHERE body = ?");
  for (const marker of createdMarkers) remove.run(marker);
  db.close();
  createdMarkers.length = 0;
});

test("homepage opens the real article and PDF is available", async ({ page, request }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Scientific publishing/ })).toBeVisible();
  await page.getByRole("link", { name: /Read the featured paper/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Joining Inconel 718");
  const pdf = await request.get("/original-paper.pdf");
  expect(pdf.ok()).toBeTruthy();
  expect(pdf.headers()["content-type"]).toContain("application/pdf");
});

test("researcher mode is continuous and figures support full navigation", async ({ page }) => {
  await page.goto(article);
  await page.getByRole("radio", { name: /researcher/i }).click();
  await expect(page.getByText("Continuous scholarly edition")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Experimental methodology", exact: true })).toBeVisible();
  await expect(page.locator(".source-pages")).toHaveCount(0);
  const subsectionHeadings = await page.locator(".research-section h3").allTextContents();
  const firstResultsSubsection = subsectionHeadings.findIndex((heading) => heading.startsWith("3.1.1"));
  const finalResultsSubsection = subsectionHeadings.findIndex((heading) => heading.startsWith("3.2.5"));
  expect(firstResultsSubsection).toBeGreaterThan(-1);
  expect(finalResultsSubsection).toBeGreaterThan(firstResultsSubsection);
  await page.getByRole("button", { name: "Explore figure 1", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Figure 1 viewer" })).toBeVisible();
  await page.getByRole("button", { name: "Zoom in" }).click();
  await page.getByRole("button", { name: "Next figure" }).click();
  await expect(page.getByRole("dialog", { name: "Figure 2 viewer" })).toBeVisible();
  await page.getByRole("button", { name: "Previous figure" }).click();
  await expect(page.getByRole("dialog", { name: "Figure 1 viewer" })).toBeVisible();
  await page.getByRole("button", { name: "Close" }).click();
});

test("inline figure references link to stable figure anchors", async ({ page }) => {
  await page.goto(article);
  await page.getByRole("radio", { name: /researcher/i }).click();
  const reference = page.locator("button.inline-reference").first();
  await expect(reference).toBeVisible();
  const label = await reference.textContent();
  const figureNumber = label?.match(/\d+/)?.[0];
  expect(figureNumber).toBeTruthy();
  await reference.click();
  await expect(page).toHaveURL(new RegExp(`#figure-${figureNumber}$`));
  await expect(page.locator(`#figure-${figureNumber}`)).toBeVisible();
});

test("section discussions persist and remain isolated", async ({ page }) => {
  const marker = `Introduction context ${Date.now()}`;
  createdMarkers.push(marker);
  await page.goto(article);
  await page.getByRole("radio", { name: /researcher/i }).click();
  const introduction = page.locator('[data-context="section:introduction"]');
  await introduction.getByRole("button", { name: /Discuss this section/ }).click();
  await introduction.getByLabel(/Display name/).fill("Section tester");
  await introduction.getByLabel("Contribution").fill(marker);
  await introduction.getByRole("button", { name: "Join the discussion" }).click();
  await expect(introduction.getByText(marker)).toBeVisible();
  const methods = page.locator('[data-context="section:methods"]');
  await methods.getByRole("button", { name: /Discuss this section/ }).click();
  await expect(methods.getByText(marker)).toHaveCount(0);
  await page.reload();
  await page.getByRole("radio", { name: /researcher/i }).click();
  const reloaded = page.locator('[data-context="section:introduction"]');
  await reloaded.getByRole("button", { name: /Discuss this section/ }).click();
  await expect(reloaded.getByText(marker)).toBeVisible();
});

test("public and student general discussions use separate contexts", async ({ page }) => {
  const marker = `Public context ${Date.now()}`;
  createdMarkers.push(marker);
  await page.goto(`${article}#discussion`);
  const publicDiscussion = page.locator('.discussion[data-context="article:main"]');
  await publicDiscussion.getByLabel(/Display name/).fill("Public tester");
  await publicDiscussion.getByLabel("Contribution").fill(marker);
  await publicDiscussion.getByRole("button", { name: "Join the discussion" }).click();
  await expect(publicDiscussion.getByText(marker)).toBeVisible();
  await page.getByRole("radio", { name: /student/i }).click();
  await expect(page.locator('.discussion[data-context="article:main"]').getByText(marker)).toHaveCount(0);
});

test("demonstration reviews cannot be mistaken for genuine reviews", async ({ page }) => {
  await page.goto(`${article}#peer-review`);
  await expect(page.getByText("Fictional demonstration review — created to illustrate the platform")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Demonstration Reviewer 1" })).toBeVisible();
  await expect(page.getByText("Demonstration author response — not written or approved by the paper’s authors.").first()).toBeVisible();
});
