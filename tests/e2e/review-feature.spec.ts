import { expect, test } from "@playwright/test";
import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import fs from "node:fs";

const url = "/features/open-review";
const fingerprint = () => { const db = new DatabaseSync("data/comments.db", { readOnly: true }); try { return createHash("sha256").update(JSON.stringify(db.prepare("SELECT * FROM comments ORDER BY id").all())).digest("hex"); } finally { db.close(); } };

test("review feature uses qualified policy, disclosed media, and correct Researcher links", async ({ page }) => {
  const before = fingerprint();
  const writes: string[] = [];
  page.on("request", (request) => { if (request.method() !== "GET" && request.url().includes("/api/comments")) writes.push(request.method()); });
  await page.goto(url);
  await expect(page.getByRole("link", { name: "Nature Communications", exact: true })).toHaveAttribute("href", "https://www.nature.com/ncomms/");
  await expect(page.locator(".feature-policy-note")).toContainText("November 1, 2022");
  await expect(page.locator(".feature-demo-disclosure")).toContainText("not the paper’s actual peer-review record");
  const image = page.locator(".review-feature-image img");
  await expect(image).toHaveAttribute("alt", /disclosure.*Demonstration Reviewer 1.*author response/);
  expect(await image.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
  await expect(page.getByRole("heading", { name: "Open peer review", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Academic discussion", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Explore the in-article peer-review demonstration" }).click();
  await expect(page.getByRole("radio", { name: /researcher/ })).toHaveAttribute("aria-checked", "true");
  await expect(page.locator("#peer-review .demo-disclosure")).toBeVisible();
  await page.goBack();
  await page.getByRole("link", { name: "Explore paragraph discussions in the featured paper" }).click();
  await expect(page).toHaveURL(/view=researcher#paragraph-introduction-4$/);
  await expect(page.locator("#paragraph-introduction-4")).toBeVisible();
  expect(writes).toEqual([]);
  expect(fingerprint()).toBe(before);
});

test("discussion recording supports desktop/mobile playback, pause, seek and reduced motion", async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(url);
  const figure = page.locator(".discussion-feature-preview");
  await expect(figure.locator("video")).toHaveCount(0);
  await expect(figure.locator("img")).toBeVisible();
  const play = figure.getByRole("button", { name: "Play scrolling demonstration" });
  await play.focus(); await page.keyboard.press("Enter");
  const video = figure.locator("video");
  await expect(video).toHaveAttribute("controls", "");
  await expect(video.locator("source")).toHaveAttribute("src", isMobile ? "/media/review-discussion/discussion-mobile.mp4" : "/media/review-discussion/discussion.mp4");
  await expect.poll(() => video.evaluate((el: HTMLVideoElement) => el.duration)).toBe(18);
  await video.evaluate(async (el: HTMLVideoElement) => { await el.play(); });
  await expect.poll(() => video.evaluate((el: HTMLVideoElement) => el.currentTime)).toBeGreaterThan(0.2);
  await video.evaluate((el: HTMLVideoElement) => { el.pause(); el.currentTime = 8; });
  await expect.poll(() => video.evaluate((el: HTMLVideoElement) => el.currentTime)).toBe(8);
  expect(await video.evaluate((el: HTMLVideoElement) => el.muted && el.paused)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const capture = JSON.parse(fs.readFileSync("public/media/review-discussion/capture.json", "utf8"));
  expect(capture.commentDatabaseUnchanged).toBe(true);
  expect(capture.anonymizedDisplayNames).toBe(true);
  expect(capture.changes.some((entry: { contexts: string }) => entry.contexts.includes("paragraph-introduction-4"))).toBe(true);
  expect(capture.changes.some((entry: { contexts: string }) => entry.contexts.includes("paragraph-introduction-7"))).toBe(true);
  expect(capture.changes.some((entry: { contexts: string }) => entry.contexts === "")).toBe(true);
});
