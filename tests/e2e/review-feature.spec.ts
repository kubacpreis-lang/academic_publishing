import { expect, test } from "@playwright/test";
import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import fs from "node:fs";

const url = "/features/open-review";
const capture = JSON.parse(fs.readFileSync("public/media/review-discussion/capture.json", "utf8"));
const fingerprint = () => {
  const db = new DatabaseSync("data/comments.db", { readOnly: true });
  try { return createHash("sha256").update(JSON.stringify({ comments: db.prepare("SELECT * FROM comments ORDER BY id").all(), demoProfiles: db.prepare("SELECT * FROM comment_demo_profiles ORDER BY comment_id").all() })).digest("hex"); }
  finally { db.close(); }
};

test("review feature uses replacement copy once, shared HTML, and correct Researcher links", async ({ page }) => {
  const before = fingerprint();
  const writes: string[] = [];
  page.on("request", (request) => { if (request.method() !== "GET" && request.url().includes("/api/comments")) writes.push(request.method()); });
  await page.goto(url);
  await expect(page.getByRole("link", { name: "Nature Communications", exact: true })).toHaveAttribute("href", "https://www.nature.com/ncomms/editorial-policies/peer-review");
  await expect(page.locator(".feature-policy-note")).toHaveCount(0);
  await expect(page.getByText(/^Peer review is a critical part of scientific communication/)).toHaveCount(1);
  await expect(page.getByText(/^At NPI, we believe a publication should be a living document/)).toHaveCount(1);
  await expect(page.getByText(/^Our intended model requires/)).toHaveCount(1);
  await expect(page.locator(".feature-planned-note")).toHaveCount(0);
  await expect(page.getByText(/^NPI provides a shared comment section in both the public and researcher view/)).toHaveCount(1);
  await expect(page.locator(".review-feature-sections .demo-disclosure")).toContainText("fictional demonstrations");
  await expect(page.locator(".review-feature-image")).toHaveCount(0);
  const review = page.locator(".review-feature-sections .review-card");
  await expect(review).toHaveCount(1);
  await expect(review.getByRole("heading", { name: "Demonstration Reviewer 1", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Demonstration Reviewer 2", exact: true })).toHaveCount(0);
  await expect(review.locator(".review-comments > li")).toHaveCount(2);
  await expect(review.locator(".author-response")).toHaveCount(2);
  const reviewText = await review.innerText();
  expect(await page.locator("[id]").evaluateAll((elements) => new Set(elements.map((element) => element.id)).size === elements.length)).toBe(true);
  await page.getByRole("link", { name: "Explore the in-article peer-review demonstration" }).click();
  await expect(page.getByRole("radio", { name: /researcher/ })).toHaveAttribute("aria-checked", "true");
  await expect(page.locator("#peer-review .review-card")).toHaveText(reviewText, { useInnerText: true });
  await page.goBack();
  await page.getByRole("link", { name: "Explore paragraph discussions in the featured paper" }).click();
  await expect(page).toHaveURL(new RegExp(`view=researcher#${capture.paragraphId}$`));
  await expect(page.locator(`#${capture.paragraphId}`)).toBeVisible();
  expect(writes).toEqual([]);
  expect(fingerprint()).toBe(before);
});

test("only approved demo identities show verified labels and preserve the M450 exchange", async ({ page, request, isMobile }) => {
  const before = fingerprint();
  const response = await request.get("/api/comments?readingMode=researcher&contextType=paragraph&all=true");
  const rows = await response.json();
  expect(rows.filter((row: { demoVerified: number }) => row.demoVerified).map((row: { id: number }) => row.id).sort()).toEqual([476,477]);
  const question = rows.find((row: { id: number }) => row.id === 476);
  const reply = rows.find((row: { id: number }) => row.id === 477);
  expect(question).toMatchObject({ author: "Jane Doe", parentId: null, createdAt: "2026-12-01 07:17:30", body: "What was your experience using the M450 for powder?" });
  expect(reply).toMatchObject({ author: "Jakub Preis (Author)", parentId: 476, createdAt: "2026-12-01 07:18:23", body: "The M450 is not optimized, for powder, but we were able to make it work using a custom retrofit which included sealing the chamber." });
  // An unverified browser-only sample proves labels are not replaced globally.
  await page.route("**/api/comments**", async (route) => {
    expect(route.request().method()).toBe("GET");
    const original = await route.fetch();
    await route.fulfill({ response: original, json: [...await original.json(), { ...question, id: -1, author: "Unverified display sample", body: "Browser-only unverified example.", demoVerified: 0 }] });
  });
  await page.goto(`/article/joining-inconel-718-grcop42?view=researcher#${capture.paragraphId}`);
  await page.locator(`#${capture.paragraphId}`).scrollIntoViewIfNeeded();
  if (isMobile) await page.getByRole("button", { name: "View all comments", exact: true }).click();
  const group = page.locator(`[data-comment-context="${capture.paragraphId}"]`);
  await expect(group.getByText("Jane Doe", { exact: true })).toBeVisible();
  await expect(group.getByText("Jakub Preis (Author)", { exact: true })).toBeVisible();
  await expect(group.locator('[data-demo-verified="true"]')).toHaveCount(2);
  await expect(group.getByText("Unverified participant", { exact: true })).toBeVisible();
  await expect(group.locator(".demo-identity-disclosure")).toContainText("email verification is not connected");
  expect(fingerprint()).toBe(before);
});

test("continuous discussion animation has no native controls and has accessible motion options", async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(url);
  const figure = page.locator(".discussion-feature-preview");
  await expect(figure.locator("video")).toHaveCount(0);
  await expect(figure.locator("img")).toBeVisible();
  await expect(figure.locator("figcaption")).toHaveCount(0);
  const options = figure.locator("summary");
  await options.focus(); await page.keyboard.press("Enter");
  const play = figure.getByRole("button", { name: "Play animation", exact: true });
  await play.focus(); await page.keyboard.press("Enter");
  const video = figure.locator("video");
  expect(await video.evaluate((element: HTMLVideoElement) => element.controls)).toBe(false);
  await expect(video).toHaveAttribute("autoplay", "");
  await expect(video).toHaveAttribute("loop", "");
  await expect(video).toHaveAttribute("playsinline", "");
  await expect(video.locator("source")).toHaveAttribute("src", isMobile ? "/media/review-discussion/discussion-mobile.mp4" : "/media/review-discussion/discussion.mp4");
  await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.duration)).toBe(capture.duration);
  await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.currentTime)).toBeGreaterThan(0.2);
  expect(await video.evaluate((element: HTMLVideoElement) => element.muted)).toBe(true);
  const size = isMobile ? "mobile" : "desktop";
  expect(capture.continuousScroll).toBe(true);
  expect(capture.commentPauseSeconds).toBe(0);
  expect(capture.layouts[size].observedCommentPauseSeconds).toBe(0);
  expect(capture.layouts[size].minimumScrollStepPixels).toBeGreaterThan(0);
  expect(capture.anonymizedDisplayNames).toBe(false);
  expect(capture.approvedDemonstrationIdentitiesOnly).toBe(true);
  expect(capture.demonstrationVerificationOnly).toBe(true);
  expect(capture.commentDatabaseUnchanged).toBe(true);
  expect(capture.changes.filter((entry: { size: string }) => entry.size === size).map((entry: { contexts: string }) => entry.contexts)).toEqual(["", capture.paragraphId, ""]);
  expect(capture.checkpoints.filter((entry: { size: string }) => entry.size === size).map((entry: { visible: boolean }) => entry.visible)).toEqual([false, true, false]);
  expect(await video.evaluate((element: HTMLVideoElement) => [element.videoWidth, element.videoHeight])).toEqual([capture.layouts[size].width, capture.layouts[size].height]);
  const stop = figure.getByRole("button", { name: "Use static preview", exact: true });
  await stop.focus(); await page.keyboard.press("Enter");
  await expect(figure.locator("video")).toHaveCount(0);
  await expect(figure.locator("img")).toBeVisible();
  await options.click();
  await expect(figure.getByRole("button")).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(figure.locator("video")).toHaveCount(1);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(figure.locator("video")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
