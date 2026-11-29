// Start the local site, then run: node scripts/capture_review_discussion.mjs
// Reads existing test comments only; never posts or modifies stored discussion.
import { chromium, expect } from "@playwright/test";
import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import path from "node:path";

const output = path.resolve("public/media/review-discussion");
await mkdir(output, { recursive: true });
const database = new DatabaseSync("data/comments.db", { readOnly: true });
const fingerprint = () => createHash("sha256").update(JSON.stringify(database.prepare("SELECT * FROM comments ORDER BY id").all())).digest("hex");
const before = fingerprint();
const base = process.env.NPI_PREVIEW_URL || "http://localhost:3000";
const article = `${base}/article/joining-inconel-718-grcop42?view=researcher`;
const browser = await chromium.launch();
const changes = [];
const paragraphs = ["paragraph-introduction-4", "paragraph-introduction-7"];
try {
  const page = await browser.newPage({ viewport: { width: 760, height: 1100 }, reducedMotion: "reduce" });
  await page.goto(article);
  await page.evaluate(() => document.fonts.ready);
  const review = page.locator("#peer-review");
  await expect(review.locator(".demo-disclosure")).toContainText("Fictional demonstration");
  await expect(review.locator(".demo-disclosure")).toHaveCSS("background-color", "rgb(255, 245, 222)");
  const card = review.locator(".review-card").first();
  const parts = [];
  // Consecutive excerpts retain the original disclosure and real review/response
  // text. Intervening strengths/other exchanges are omitted, not rewritten.
  for (const element of [review.locator(".demo-disclosure"), card.locator(":scope > header"), card.locator(".review-exchange").first()]) {
    parts.push((await element.screenshot({ animations: "disabled" })).toString("base64"));
  }
  const peer = await page.evaluate(async (parts) => {
    const images = await Promise.all(parts.map((source) => new Promise((resolve, reject) => { const img = new Image(); img.onload = () => resolve(img); img.onerror = reject; img.src = `data:image/png;base64,${source}`; })));
    const canvas = document.createElement("canvas"); canvas.width = Math.max(...images.map((img) => img.width)) + 32; canvas.height = images.reduce((sum, img) => sum + img.height + 18, 54);
    const ctx = canvas.getContext("2d"); ctx.fillStyle = "#fbfcfa"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#176b57"; ctx.font = "bold 18px Georgia"; ctx.fillText("Public peer review · excerpt from the Researcher edition", 16, 30);
    let y = 50; for (const img of images) { ctx.drawImage(img, 16, y); y += img.height + 18; }
    return canvas.toDataURL("image/png").split(",")[1];
  }, parts);
  await writeFile(path.join(output, "peer-review.png"), Buffer.from(peer, "base64"));
  await page.close();

  for (const size of ["desktop", "mobile"]) {
  const discussion = await browser.newPage({ viewport: { width: size === "desktop" ? 1440 : 1100, height: 900 }, reducedMotion: "reduce" });
  await discussion.route("**/api/comments**", async (route) => {
    if (route.request().method() !== "GET") throw new Error("Capture must never write comments");
    const response = await route.fetch(); const rows = await response.json();
    // Only existing simple test contributions are suitable for a public demo.
    // Personal display names are anonymized in the capture, not in storage.
    const safe = rows.filter((row) => ["Test", "Test comment."].includes(row.body)).map((row) => ({ ...row, author: "Participant (anonymized)" }));
    await route.fulfill({ response, json: safe });
  });
  await discussion.goto(article);
  await discussion.evaluate(() => document.fonts.ready);
  await expect(discussion.locator(".researcher-margin")).toHaveCSS("position", "sticky");
  await discussion.addStyleTag({ content: ".researcher-margin time{visibility:hidden} .article-tools{visibility:hidden} .comment-head small{display:none}" });
  const positions = [];
  for (const id of paragraphs) {
    const element = discussion.locator(`#${id}`);
    await element.scrollIntoViewIfNeeded();
    positions.push(await element.evaluate((el) => window.scrollY + el.getBoundingClientRect().top - 260));
  }
  await expect(discussion.locator('[data-comment-context="paragraph-introduction-7"]')).toBeVisible();
  const body = await discussion.locator(".article-body").boundingBox();
  const margin = await discussion.locator(".researcher-margin").boundingBox();
  const clip = { x: Math.floor(body.x - 8), y: 86, width: Math.floor(margin.x + margin.width - body.x + 16), height: 700 };
  // Screenshot frames are encoded from a pipe, so no frame files remain behind.
  const ffmpeg = spawnSync("python", ["-c", "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())"], { encoding: "utf8" }).stdout.trim();
  const { spawn } = await import("node:child_process");
  const encoder = spawn(ffmpeg, ["-y", "-loglevel", "error", "-f", "image2pipe", "-vcodec", "png", "-r", "10", "-i", "-", "-an", "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2", "-c:v", "libx264", "-preset", "veryfast", "-crf", "23", "-pix_fmt", "yuv420p", "-movflags", "+faststart", path.join(output, size === "desktop" ? "discussion.mp4" : "discussion-mobile.mp4")], { stdio: ["pipe", "inherit", "inherit"] });
  const done = new Promise((resolve, reject) => { encoder.on("error", reject); encoder.on("close", (code) => code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}`))); });
  const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  let previous = "";
  for (let frame = 0; frame < 180; frame++) {
    const t = frame / 10;
    const last = positions[1] + 650;
    const y = t < 2 ? positions[0] : t < 7 ? positions[0] + (positions[1] - positions[0]) * smooth((t - 2) / 5) : t < 9 ? positions[1] : t < 13 ? positions[1] + (last - positions[1]) * smooth((t - 9) / 4) : t < 15 ? last : last + (positions[0] - last) * smooth((t - 15) / 3);
    await discussion.evaluate((top) => window.scrollTo(0, top), y);
    await discussion.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const ids = await discussion.locator(".conversation-group").evaluateAll((nodes) => nodes.map((node) => node.getAttribute("data-comment-context")).join(","));
    if (ids !== previous) { changes.push({ size, time: t, contexts: ids }); previous = ids; }
    let image;
    if (size === "desktop") image = await discussion.screenshot({ clip, animations: "disabled" });
    else {
      // Reframe actual screenshot excerpts for small screens: paragraph above,
      // associated margin below. This does not change the live article layout.
      const paragraph = await discussion.screenshot({ clip: { x: Math.floor(body.x), y: 220, width: Math.floor(body.width), height: 310 }, animations: "disabled" });
      const comments = await discussion.screenshot({ clip: { x: Math.floor(margin.x), y: 260, width: Math.floor(margin.width), height: 340 }, animations: "disabled" });
      const composed = await discussion.evaluate(async ({ paragraph, comments }) => {
        const load = (value) => new Promise((resolve, reject) => { const img = new Image(); img.onload = () => resolve(img); img.onerror = reject; img.src = `data:image/png;base64,${value}`; });
        const a = await load(paragraph), b = await load(comments);
        const canvas = document.createElement("canvas"); canvas.width = 640; canvas.height = 1200;
        const ctx = canvas.getContext("2d"); ctx.fillStyle = "#fbfcfa"; ctx.fillRect(0, 0, 640, 1200);
        ctx.fillStyle = "#176b57"; ctx.font = "bold 22px Arial"; ctx.fillText("ARTICLE EXCERPT", 20, 30);
        ctx.drawImage(a, 0, 46, 640, a.height * 640 / a.width);
        ctx.fillStyle = "#e4f0eb"; ctx.fillRect(0, 520, 640, 46); ctx.fillStyle = "#176b57"; ctx.fillText("ASSOCIATED MARGIN DISCUSSION", 20, 550);
        ctx.drawImage(b, 0, 572, 640, b.height * 640 / b.width);
        return canvas.toDataURL("image/png").split(",")[1];
      }, { paragraph: paragraph.toString("base64"), comments: comments.toString("base64") });
      image = Buffer.from(composed, "base64");
    }
    if (frame === 0) await writeFile(path.join(output, size === "desktop" ? "discussion-poster.png" : "discussion-mobile-poster.png"), image);
    if (!encoder.stdin.write(image)) await new Promise((resolve) => encoder.stdin.once("drain", resolve));
  }
  encoder.stdin.end(); await done;
  await discussion.close();
  }
  if (!paragraphs.every((id) => changes.some((change) => change.contexts.includes(id)))) throw new Error("Both existing paragraph discussions must appear in the recording");
  if (changes.length < 3) throw new Error("No meaningful comment visibility transitions were captured");
  if (fingerprint() !== before) throw new Error("Stored comments changed during capture");
  await writeFile(path.join(output, "capture.json"), JSON.stringify({ duration: 18, fps: 10, commentDatabaseUnchanged: true, anonymizedDisplayNames: true, existingTestCommentsOnly: true, changes }, null, 2) + "\n");
} finally { await browser.close(); database.close(); }
