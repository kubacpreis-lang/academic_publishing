import { expect, test } from "@playwright/test";

test("homepage opens the real article and PDF is available", async ({ page, request }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Scientific publishing/ })).toBeVisible();
  await page.getByRole("link", { name: /Read the featured paper/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Joining Inconel 718");
  const pdf = await request.get("/original-paper.pdf");
  expect(pdf.ok()).toBeTruthy(); expect(pdf.headers()["content-type"]).toContain("application/pdf");
});

test("reading modes switch instantly and a figure opens", async ({ page }) => {
  await page.goto("/article/joining-inconel-718-grcop42");
  await expect(page.getByText("A safer bridge between two very different metals")).toBeVisible();
  await page.getByRole("radio", { name: /student/i }).click();
  await expect(page.getByText("Designing a path through composition space")).toBeVisible();
  await page.getByRole("radio", { name: /researcher/i }).click();
  await expect(page.getByRole("heading", { name: "Experimental methodology" })).toBeVisible();
  await page.getByRole("button", { name: "Enlarge figure 2" }).click();
  await expect(page.getByRole("dialog", { name: "Figure 2 viewer" })).toBeVisible();
  await page.getByRole("button", { name: "Zoom in" }).click();
  await page.getByRole("button", { name: "Close" }).click();
});

test("comments and replies persist", async ({ page }) => {
  const marker = `Verification ${Date.now()}`;
  await page.goto("/article/joining-inconel-718-grcop42#discussion");
  const form = page.locator(".discussion > .comment-form");
  await form.getByLabel(/Display name/).fill("Prototype tester");
  await form.getByLabel("Contribution").fill(marker);
  await form.getByRole("button", { name: "Join the discussion" }).click();
  await expect(page.getByText(marker)).toBeVisible();
  await page.reload();
  await expect(page.getByText(marker)).toBeVisible();
  const comment = page.locator(".comment").filter({ hasText: marker }).first();
  await comment.getByRole("button", { name: "Reply" }).click();
  await comment.getByLabel(/Display name/).fill("Second tester");
  await comment.getByLabel("Contribution").fill("A persisted threaded reply.");
  await comment.getByRole("button", { name: "Post reply" }).click();
  await expect(comment.getByText("A persisted threaded reply.")).toBeVisible();
});
