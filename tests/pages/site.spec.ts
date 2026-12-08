import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";

const article = "/article/joining-inconel-718-grcop42/";
const comments = JSON.parse(readFileSync("src/content/published-discussions.json", "utf8"));
const fingerprint = () => {
  const db = new DatabaseSync("data/comments.db", { readOnly: true });
  try { return createHash("sha256").update(JSON.stringify({ comments: db.prepare("SELECT * FROM comments ORDER BY id").all(), profiles: db.prepare("SELECT * FROM comment_demo_profiles ORDER BY comment_id").all() })).digest("hex"); }
  finally { db.close(); }
};

test("static routes, navigation and direct edition URLs work without a Next.js server", async ({ page, request }) => {
  for (const [path, title] of [["/about/", "About"], ["/papers/", "Papers"], ["/features/adaptive-articles/", "Adaptive articles"], ["/features/interactive-figures/", "Interactive Figures"], ["/features/open-review/", "Open review and academic discussion"]]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
    const trigger = page.getByRole("button", { name: "Key features", exact: true });
    if (path.startsWith("/features/")) await expect(trigger).toHaveAttribute("data-active", "true");
  }
  await page.goto(article + "?view=researcher#section-2-3");
  await expect(page.getByRole("radio", { name: /researcher/i })).toHaveAttribute("aria-checked", "true");
  await expect(page.getByRole("heading", { name: "2.3. LDED process", exact: true })).toBeVisible();
  await expect(page.getByRole("navigation").getByRole("link", { name: "Papers", exact: true })).toHaveAttribute("aria-current", "page");
  for (const edition of ["public", "researcher", "public"]) {
    await page.getByRole("radio", { name: new RegExp(edition, "i") }).click();
    await expect(page).toHaveURL(new RegExp(`view=${edition}`));
  }
  await page.goBack();
  await expect(page.getByRole("radio", { name: /researcher/i })).toHaveAttribute("aria-checked", "true");
  await page.goForward();
  await expect(page.getByRole("radio", { name: /public/i })).toHaveAttribute("aria-checked", "true");
  await page.goto(article + "?view=student");
  await expect(page).toHaveURL(/view=public/);
  expect((await request.get("/article/unknown-paper/")).status()).toBe(404);
});

test("commenting and replies are locked in both editions and direct writes cannot succeed", async ({ page, request }) => {
  const before = fingerprint();
  const commentRequests: string[] = [];
  page.on("request", (request) => { if (request.url().includes("/api/comments")) commentRequests.push(request.method()); });
  for (const view of ["public", "researcher"]) {
    await page.goto(article + `?view=${view}`);
    await expect(page.getByRole("radio", { name: new RegExp(view, "i") })).toHaveAttribute("aria-checked", "true");
    await expect(page.locator(".comment-form, textarea[name=body], input[name=author]")).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^(?:Reply|Post reply|Post comment|Join the discussion|Comment on this paragraph)$/ })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^Add comment/ })).toHaveCount(0);
    await expect(page.locator(".discussion-lock")).toContainText("Commenting is currently closed");
  }
  for (const parentId of [null, comments[0].id]) {
    const response = await request.post("/api/comments", { data: { author: "Attempted visitor", body: "Should not be saved", parentId } });
    expect(response.status()).toBeGreaterThanOrEqual(400);
  }
  expect((await request.get("/api/comments")).status()).toBe(404);
  expect((await request.get("/data/comments.db")).status()).toBe(404);
  expect(commentRequests).toEqual([]);
  expect(fingerprint()).toBe(before);
});

test("existing question and author reply still follow their paragraph into and out of view", async ({ page, isMobile }) => {
  await page.goto(article + "?view=researcher");
  await expect(page.getByRole("heading", { name: "Abstract", exact: true })).toBeVisible();
  const paragraph = comments[0].contextId;
  const margin = page.getByRole("complementary", { name: "Researcher article comments" });
  const group = margin.locator(`[data-comment-context="${paragraph}"]`);
  await page.locator("#abstract").scrollIntoViewIfNeeded();
  await expect(group).toHaveCount(0);
  await page.locator(`#${paragraph}`).evaluate((element) => element.scrollIntoView({ block: "center" }));
  if (isMobile) await page.getByRole("button", { name: "View all comments", exact: true }).click();
  for (const comment of comments) await expect(group.getByText(comment.body, { exact: true })).toBeVisible();
  await expect(group.locator(".comment")).toHaveCount(2);
  await expect(group.locator(".comment .comment")).toHaveCount(1);
  await expect(group.locator(".demo-identity-disclosure")).toContainText(/demonstration/i);
  if (isMobile) await margin.getByRole("button", { name: "Close article comments", exact: true }).click();
  await page.locator("#conclusion").evaluate((element) => element.scrollIntoView({ block: "center" }));
  await expect(group).toHaveCount(0);
});

test("figure panels, overlays, composition links, citations and publisher PDF access survive static export", async ({ page }) => {
  await page.goto(article);
  await page.getByRole("button", { name: "Figure 2(a)", exact: true }).click();
  const figure2 = page.getByRole("dialog", { name: "Figure 2 viewer", exact: true });
  await expect(figure2.locator(".lightbox-stage")).toHaveAttribute("data-figure-panel", "a");
  await expect(figure2.locator(".lightbox-stage img")).toHaveAttribute("src", "/figures/panels/figure-2a.png");
  await figure2.getByRole("button", { name: "Close", exact: true }).click();
  await page.getByRole("radio", { name: /researcher/i }).click();
  await page.locator('#figure-5 [data-tip-panel="b"]').click();
  await expect(page.locator('#figure-6 [data-figure6-panel="b"]')).toHaveClass(/highlighted/);
  await page.getByRole("button", { name: "Inspect reference 47", exact: true }).first().click();
  await expect(page.getByRole("complementary", { name: "Research figure and citation inspector" }).locator(".citation-inspector-content")).toBeVisible();
  const close = page.getByRole("button", { name: "Close reading tools", exact: true });
  if (await close.isVisible()) await close.click();
  const pdf = page.getByRole("link", { name: /Original PDF/ });
  await expect(pdf).toHaveAttribute("href", "https://www.sciencedirect.com/science/article/pii/S0264127525001534/pdfft?md5=0ec6a98dc4edde7b699db0a2511e24e0&pid=1-s2.0-S0264127525001534-main.pdf");
  await expect(pdf).toHaveAttribute("target", "_blank");
  await expect(pdf).toHaveAttribute("rel", "noopener noreferrer");
  await expect(pdf).toHaveAccessibleName(/opens in a new tab/);
  await page.locator("#figure-3").getByRole("button", { name: "Experimental results", exact: true }).click();
  await expect(page.locator("#figure-3 .experimental-marker")).toHaveCount(0);
});

test("video streams and seeks from the static artifact and the domain file is correct", async ({ page, request }) => {
  await expect((await request.get("/CNAME")).text()).resolves.toBe("newpublishinginitiative.org\n");
  const range = await request.get("/media/npi-study-summary.mp4", { headers: { Range: "bytes=0-1023" } });
  expect(range.status()).toBe(206);
  expect((await range.body()).length).toBe(1024);
  await page.goto(article);
  const video = page.locator("#overview video");
  await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.duration)).toBeGreaterThan(110);
  await video.evaluate(async (element: HTMLVideoElement) => { element.muted = true; await element.play(); element.currentTime = 80; });
  await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.currentTime)).toBeGreaterThanOrEqual(80);
  await expect(video.locator("track")).toHaveCount(0);
});
