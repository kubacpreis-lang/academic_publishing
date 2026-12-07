import { expect, test, type Page } from "@playwright/test";

const url = "/features/interactive-figures";
const example = (page: Page) => page.locator('[data-example="video"]');

test("reduced motion provides an annotated poster, keyboard toggle and explicit playback", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(url);
  const demo = example(page);
  await expect(demo.locator(".shear-band-stage > img")).toBeVisible();
  await expect(demo.locator("video")).toHaveCount(0);
  await expect(demo.locator("[data-shear-band]")).toHaveCount(1);
  await expect(demo.locator("[data-shear-band-guide]")).toHaveCount(10);
  expect(await demo.locator(".shear-band-dotted").first().evaluate((element) => getComputedStyle(element).strokeDasharray)).toBe("22px, 18px");
  await expect(demo.locator(".shear-band-overlay polyline")).toHaveCount(0);
  await expect(demo.locator("polygon.shear-band-arrow")).toHaveCount(1);
  await expect(demo.locator(".shear-band-label")).toHaveAttribute("transform", "translate(18 855)");
  const toggle = demo.getByRole("button", { name: "Show shear bands", exact: true });
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await toggle.focus(); await page.keyboard.press("Space");
  await expect(demo.locator(".shear-band-overlay")).toHaveCount(0);
  await expect(demo.locator("[data-shear-band-guide]")).toHaveCount(0);
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await page.keyboard.press("Space");
  await expect(demo.locator(".shear-band-label")).toHaveText("Shear bands");
  await expect(demo.locator("[data-shear-band-guide]")).toHaveCount(10);
  await expect(demo.locator(".figure-example-original img")).toHaveAttribute("src", "/media/shear-bands/original.png");
  await demo.getByRole("button", { name: "Play animation", exact: true }).click();
  await expect.poll(() => demo.locator("video").evaluate((video: HTMLVideoElement) => !video.paused && video.currentTime > 0)).toBe(true);
  await demo.getByRole("button", { name: "Pause animation", exact: true }).click();
  await expect.poll(() => demo.locator("video").evaluate((video: HTMLVideoElement) => video.paused)).toBe(true);
});

test("silent inline autoplay retains its media element, clock and source when annotations toggle", async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(url);
  const demo = example(page);
  const video = demo.locator("video");
  await video.scrollIntoViewIfNeeded();
  await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.readyState >= 2 && !element.paused)).toBe(true);
  expect(await video.evaluate((element: HTMLVideoElement) => ({ muted: element.muted, loop: element.loop, inline: element.playsInline, autoplay: element.autoplay }))).toEqual({ muted: true, loop: true, inline: true, autoplay: true });
  await video.evaluate((element: HTMLVideoElement) => {
    Object.assign(element, { testEvents: { loads: 0, seeks: 0, pauses: 0 }, testIdentity: "same-video" });
    element.currentTime = 10;
  });
  await expect(demo.locator("[data-shear-band]")).toHaveCount(1);
  await expect.poll(() => video.evaluate((element: HTMLVideoElement) => !element.seeking)).toBe(true);
  await video.evaluate((element) => {
    const state = (element as HTMLVideoElement & { testEvents: { loads: number; seeks: number; pauses: number } }).testEvents;
    element.addEventListener("loadstart", () => state.loads++);
    element.addEventListener("seeking", () => state.seeks++);
    element.addEventListener("pause", () => state.pauses++);
  });
  const before = await video.evaluate((element: HTMLVideoElement) => ({ time: element.currentTime, source: element.currentSrc }));
  const toggle = demo.getByRole("button", { name: "Show shear bands", exact: true });
  if (isMobile) await toggle.tap(); else await toggle.click();
  await expect(demo.locator(".shear-band-overlay")).toHaveCount(0);
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await expect(demo.locator("[data-shear-band-guide]")).toHaveCount(0);
  if (isMobile) await toggle.tap(); else { await toggle.focus(); await page.keyboard.press("Enter"); }
  await expect(demo.locator("[data-shear-band]")).toHaveCount(1);
  await expect(demo.locator("[data-shear-band-guide]")).toHaveCount(10);
  const after = await video.evaluate((element: HTMLVideoElement) => ({ time: element.currentTime, source: element.currentSrc, paused: element.paused, identity: (element as HTMLVideoElement & { testIdentity: string }).testIdentity, events: (element as HTMLVideoElement & { testEvents: object }).testEvents }));
  expect(after.identity).toBe("same-video");
  expect(after.source).toBe(before.source);
  expect(after.paused).toBe(false);
  expect(after.time).toBeGreaterThanOrEqual(before.time);
  expect(after.events).toEqual({ loads: 0, seeks: 0, pauses: 0 });
  await demo.getByRole("button", { name: "Pause animation", exact: true }).click();
  for (const [time, count] of [[0, 0], [3, 0], [7, 1], [18, 1], [22.5, 0]] as const) {
    await video.evaluate((element: HTMLVideoElement, time) => { element.currentTime = time; }, time);
    await expect.poll(async () => Math.abs(Number(await demo.locator(".shear-band-stage").getAttribute("data-media-time")) - time)).toBeLessThan(.1);
    await expect(demo.locator("[data-shear-band]")).toHaveCount(count);
    await expect(demo.locator("[data-shear-band-guide]")).toHaveCount(count ? 10 : 0);
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(demo.locator("video")).toHaveCount(0);
  await expect(demo.locator(".shear-band-stage > img")).toBeVisible();
  await expect(demo.locator("[data-shear-band]")).toHaveCount(1);
});

test("the full source sequence plays through and loops natively", async ({ page }) => {
  test.setTimeout(45_000);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(url);
  const demo = example(page);
  const video = demo.locator("video");
  await video.scrollIntoViewIfNeeded();
  await expect.poll(() => video.evaluate((element: HTMLVideoElement) => !element.paused && element.currentTime > 0)).toBe(true);
  expect(await video.evaluate((element: HTMLVideoElement) => ({ width: element.videoWidth, height: element.videoHeight, rate: element.playbackRate }))).toEqual({ width: 658, height: 1080, rate: 1 });
  expect(await video.evaluate((element: HTMLVideoElement) => element.duration)).toBeCloseTo(343 / 15, 1);
  await video.evaluate((element: HTMLVideoElement) => {
    let last = element.currentTime;
    Object.assign(element, { didLoop: false });
    element.addEventListener("timeupdate", () => {
      if (last > 20 && element.currentTime < 2) Object.assign(element, { didLoop: true });
      last = element.currentTime;
    });
  });
  await expect.poll(() => video.evaluate((element) => Boolean((element as HTMLVideoElement & { didLoop: boolean }).didLoop)), { timeout: 30_000, intervals: [200] }).toBe(true);
  await expect(demo.locator(".shear-band-overlay")).toHaveCount(0);
  await expect.poll(() => demo.locator("[data-shear-band]").count(), { timeout: 6000 }).toBe(1);
});
