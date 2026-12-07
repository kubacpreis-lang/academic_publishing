// Start the local site, then run: node scripts/capture_review_discussion.mjs
// Optional: --comment-id=476 selects an existing root/reply in 2.3. LDED process.
// The database is read-only; approved demo names and badges are captured as-is.
import { chromium, expect } from "@playwright/test";
import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { spawn, spawnSync } from "node:child_process";
import path from "node:path";

const output = path.resolve("public/media/review-discussion");
const proof = path.resolve(".artifacts/review-discussion-proof");
await mkdir(output, { recursive: true });
await mkdir(proof, { recursive: true });
const database = new DatabaseSync("data/comments.db", { readOnly: true });
const fingerprint = () => createHash("sha256").update(JSON.stringify({ comments: database.prepare("SELECT * FROM comments ORDER BY id").all(), demoProfiles: database.prepare("SELECT * FROM comment_demo_profiles ORDER BY comment_id").all() })).digest("hex");
const before = fingerprint();
const rows = database.prepare("SELECT comments.*, COALESCE(comment_demo_profiles.demo_verified,0) AS demo_verified FROM comments LEFT JOIN comment_demo_profiles ON comment_demo_profiles.comment_id=comments.id WHERE article_id = ? AND reading_mode = 'researcher' AND context_type = 'paragraph' ORDER BY id").all("joining-inconel-718-grcop42");
const source = JSON.parse(await readFile("src/content/article-source.json", "utf8"));
const methods = source.sections.find((section) => section.id === "methods");
const allowedParagraphs = new Set();
let inLded = false, paragraphNumber = 0;
for (const item of methods.items) {
  if (item.type === "heading") inLded = item.id === "section-2-3";
  else if (item.type === "paragraph") {
    paragraphNumber++;
    if (inLded) allowedParagraphs.add(`paragraph-methods-${paragraphNumber}`);
  }
}
const explicit = process.argv.find((argument) => argument.startsWith("--comment-id="))?.split("=")[1];
let root = explicit ? rows.find((row) => row.id === Number(explicit)) : rows.filter((row) => row.parent_id === null && allowedParagraphs.has(row.context_id)).at(-1);
while (root?.parent_id != null) root = rows.find((row) => row.id === root.parent_id);
if (!root || !allowedParagraphs.has(root.context_id)) throw new Error("No existing comment was found in 2.3. LDED process. No comments were created.");
const threadIds = new Set([root.id]);
for (const row of rows) if (threadIds.has(row.parent_id)) threadIds.add(row.id);
const thread = rows.filter((row) => threadIds.has(row.id));
if (thread.some((row) => !["Jane Doe", "Jakub Preis (Author)"].includes(row.author) || row.demo_verified !== 1)) throw new Error("Select the approved demonstration identities before recording; unrelated names will not be captured.");
const published = JSON.parse(await readFile("src/content/published-discussions.json", "utf8"));
const publishedThread = published.filter((row) => row.readingMode === "researcher" && row.contextType === "paragraph");
if (publishedThread.length !== thread.length || publishedThread.some((row) => !threadIds.has(row.id))) throw new Error("Review the public discussion snapshot before recording; it must contain only the approved thread.");
const base = process.env.NPI_PREVIEW_URL || "http://localhost:3000";
const article = `${base}/article/joining-inconel-718-grcop42?view=researcher`;
const fps = 10, duration = 12, commentPauseSeconds = 0;
const changes = [], layouts = {}, checkpoints = [];
const ffmpegResult = spawnSync("python", ["-c", "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())"], { encoding: "utf8" });
if (ffmpegResult.status !== 0) throw new Error(ffmpegResult.stderr || "FFmpeg is unavailable");
const ffmpeg = ffmpegResult.stdout.trim();
const browser = await chromium.launch();
try {
  for (const size of ["desktop", "mobile"]) {
    const page = await browser.newPage({ viewport: { width: size === "desktop" ? 1440 : 1000, height: size === "desktop" ? 1000 : 800 }, reducedMotion: "reduce", timezoneId: "America/Los_Angeles" });
    page.on("request", (request) => { if (request.method() !== "GET" && request.url().includes("/api/comments")) throw new Error("Capture must never write comments"); });
    await page.goto(article);
    await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map((image) => image.decode().catch(() => {}))); });
    await expect(page.locator(".researcher-margin")).toHaveCSS("position", "sticky");
    const paragraph = page.locator(`#${root.context_id}`);
    const group = page.locator(`[data-comment-context="${root.context_id}"]`);
    await paragraph.scrollIntoViewIfNeeded();
    await expect(group).toBeVisible();
    for (const row of thread) await expect(group.getByText(row.body, { exact: true })).toBeVisible();
    for (const name of ["Jane Doe", "Jakub Preis (Author)"]) await expect(group.getByText(name, { exact: true })).toBeVisible();
    await expect(group.locator('[data-demo-verified="true"]')).toHaveCount(thread.length);
    await expect(group.locator(".demo-identity-disclosure")).toBeVisible();
    const geometry = await paragraph.evaluate((element) => ({ top: scrollY + element.getBoundingClientRect().top, height: element.getBoundingClientRect().height }));
    const body = await page.locator(".article-body").boundingBox();
    const margin = await page.locator(".researcher-margin").boundingBox();
    const clip = { x: Math.floor(body.x - 8), y: 84, width: Math.floor(margin.x + margin.width - body.x + 16) & ~1, height: 900 };
    const dimensions = size === "desktop" ? { width: clip.width, height: clip.height } : { width: 640, height: 1700 };
    layouts[size] = { ...dimensions, viewport: page.viewportSize() };
    const start = Math.max(0, geometry.top - page.viewportSize().height - 80);
    const hold = geometry.top - (size === "desktop" ? 220 : 160);
    const end = geometry.top + geometry.height + 120;
    const readableFrame = Math.round((hold - start) / (end - start) * (duration * fps - 1));
    const filename = size === "desktop" ? "discussion" : "discussion-mobile";
    const encoder = spawn(ffmpeg, ["-y", "-loglevel", "error", "-f", "image2pipe", "-vcodec", "png", "-r", String(fps), "-i", "-", "-an", "-c:v", "libx264", "-preset", "veryfast", "-crf", "23", "-pix_fmt", "yuv420p", "-movflags", "+faststart", path.join(output, `${filename}.mp4`)], { stdio: ["pipe", "inherit", "inherit"] });
    const done = new Promise((resolve, reject) => { encoder.on("error", reject); encoder.on("close", (code) => code === 0 ? resolve() : reject(new Error(`FFmpeg exited ${code}`))); });
    let previous, previousY, stationaryIntervals = 0, maximumPauseIntervals = 0, minimumScrollStep = Infinity;
    for (let frame = 0; frame < duration * fps; frame++) {
      const time = frame / fps;
      // Constant positive scrolling velocity from first to last frame, no holds.
      const y = start + (end - start) * frame / (duration * fps - 1);
      await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const { contexts, scrollY } = await page.locator(".conversation-group").evaluateAll((nodes) => ({ contexts: nodes.map((node) => node.getAttribute("data-comment-context")).join(","), scrollY: window.scrollY }));
      if (previousY !== undefined) minimumScrollStep = Math.min(minimumScrollStep, scrollY - previousY);
      stationaryIntervals = scrollY === previousY ? stationaryIntervals + 1 : 0;
      maximumPauseIntervals = Math.max(maximumPauseIntervals, stationaryIntervals);
      previousY = scrollY;
      if (contexts !== previous) { changes.push({ size, time, contexts }); previous = contexts; }
      let image;
      if (size === "desktop") image = await page.screenshot({ clip, animations: "disabled" });
      else {
        // Both crops come from this same rendered frame. Reframing for mobile
        // does not alter the DOM, comment text, or visibility of any paragraph.
        const articleFrame = await page.screenshot({ clip: { x: Math.floor(body.x), y: 84, width: Math.floor(body.width), height: 460 }, animations: "disabled" });
        const currentMargin = await page.locator(".researcher-margin").boundingBox();
        const marginFrame = await page.screenshot({ clip: { x: Math.floor(margin.x), y: 84, width: Math.floor(margin.width), height: Math.min(page.viewportSize().height - 84, Math.ceil(currentMargin.height)) }, animations: "disabled" });
        const composed = await page.evaluate(async ({ articleFrame, marginFrame }) => {
          const load = (value) => new Promise((resolve, reject) => { const image = new Image(); image.onload = () => resolve(image); image.onerror = reject; image.src = `data:image/png;base64,${value}`; });
          const a = await load(articleFrame), b = await load(marginFrame);
          const canvas = document.createElement("canvas"); canvas.width = 640; canvas.height = 1700;
          const ctx = canvas.getContext("2d"); ctx.fillStyle = "#fafafa"; ctx.fillRect(0, 0, 640, 1700);
          ctx.fillStyle = "#176b57"; ctx.font = '600 20px "Inter Variable", sans-serif'; ctx.fillText("ARTICLE · 2.3. LDED PROCESS", 20, 29);
          ctx.drawImage(a, 0, 44, 640, a.height * 640 / a.width);
          ctx.fillStyle = "#e4f0eb"; ctx.fillRect(0, 612, 640, 40); ctx.fillStyle = "#176b57"; ctx.fillText("ASSOCIATED MARGIN DISCUSSION", 20, 639);
          ctx.drawImage(b, 70, 668, 500, b.height * 500 / b.width);
          return canvas.toDataURL("image/png").split(",")[1];
        }, { articleFrame: articleFrame.toString("base64"), marginFrame: marginFrame.toString("base64") });
        image = Buffer.from(composed, "base64");
      }
      if ([0, readableFrame, duration * fps - 1].includes(frame)) {
        const state = frame === 0 ? "before" : frame === readableFrame ? "readable" : "after";
        const visible = await group.isVisible();
        if (visible !== (state === "readable")) throw new Error(`${size}: incorrect visibility at ${state}`);
        if (visible) for (const row of thread) await expect(group.getByText(row.body, { exact: true })).toBeVisible();
        checkpoints.push({ size, time, state, visible });
        await writeFile(path.join(proof, `${size}-${state}.png`), image);
        if (state === "readable") await writeFile(path.join(output, `${filename}-poster.png`), image);
      }
      if (!encoder.stdin.write(image)) await new Promise((resolve) => encoder.stdin.once("drain", resolve));
      if (frame % 60 === 0) console.log(`${size}: captured ${time}s`);
    }
    encoder.stdin.end(); await done;
    layouts[size].observedCommentPauseSeconds = maximumPauseIntervals / fps;
    layouts[size].minimumScrollStepPixels = minimumScrollStep;
    if (maximumPauseIntervals !== 0 || minimumScrollStep <= 0) throw new Error(`${size}: scrolling must advance in every frame`);
    const sequence = changes.filter((entry) => entry.size === size).map((entry) => entry.contexts);
    if (JSON.stringify(sequence) !== JSON.stringify(["", root.context_id, ""])) throw new Error(`${size}: expected exactly absent → present → absent, got ${JSON.stringify(sequence)}`);
    await page.close();
  }
  if (fingerprint() !== before) throw new Error("Stored comments changed during capture");
  await writeFile(path.join(output, "capture.json"), JSON.stringify({ duration, fps, commentPauseSeconds, continuousScroll: true, sectionTitle: "2.3. LDED process", paragraphId: root.context_id, rootCommentId: root.id, commentIds: [...threadIds], commentDatabaseUnchanged: true, commentDatabaseFingerprint: before, anonymizedDisplayNames: false, approvedDemonstrationIdentitiesOnly: true, demonstrationVerificationOnly: true, existingPostedCommentsOnly: true, originalThreadTextPreserved: true, realParagraphVisibility: true, layouts, changes, checkpoints }, null, 2) + "\n");
  console.log(`Captured existing thread ${root.id} on ${root.context_id}; stored discussions unchanged.`);
} finally { await browser.close(); database.close(); }
