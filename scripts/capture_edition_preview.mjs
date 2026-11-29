// Run against a running local build: node scripts/capture_edition_preview.mjs
import { chromium, expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const baseURL = process.env.NPI_PREVIEW_URL || "http://localhost:3000";
const output = path.resolve("public/media/edition-preview");
await mkdir(output, { recursive: true });
const browser = await chromium.launch();
const manifest = {};
try {
  for (const [size, width, height] of [["desktop", 1100, 430], ["mobile", 390, 360]]) {
    const page = await browser.newPage({ viewport: { width, height: 1000 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
    manifest[size] = { width, height, buttons: {} };
    for (const edition of ["public", "researcher"]) {
      await page.goto(`${baseURL}/article/joining-inconel-718-grcop42?view=${edition}`);
      await expect(page.getByRole("radio", { name: new RegExp(edition, "i") })).toHaveAttribute("aria-checked", "true");
      await page.evaluate(async () => {
        await document.fonts.ready;
        // Capture the normal Public poster, but never start its video.
        const video = document.querySelector("video");
        video?.pause();
        document.querySelector(".public-video-reduced-motion")?.setAttribute("style", "display:none");
        video?.setAttribute("style", "display:block");
      });
      const selector = page.getByRole("radiogroup", { name: "Reading level" });
      await selector.evaluate((element) => window.scrollTo(0, element.getBoundingClientRect().top + window.scrollY - 14));
      await expect.poll(async () => Math.round((await selector.boundingBox()).y)).toBe(14);
      const selectorStrip = await page.screenshot({ clip: { x: 0, y: 0, width, height: 70 }, animations: "disabled" });
      for (const mode of ["public", "researcher"]) {
        const box = await page.getByRole("radio", { name: new RegExp(mode, "i") }).boundingBox();
        manifest[size].buttons[mode] = { x: (box.x + box.width * 0.6) / width * 100, y: (box.y + box.height * 0.65) / height * 100 };
      }
      // A selector strip plus a reading-area crop keeps the real text legible in
      // a short preview, skipping the intervening toolbar/introductory spacing.
      // The article itself is never modified. Desktop crops retain both margins.
      const content = page.locator(edition === "public" ? "#overview" : "#abstract");
      const cropTop = size === "desktop" ? 84 : 12;
      await content.evaluate((element, top) => window.scrollTo(0, window.scrollY + element.getBoundingClientRect().top - top), cropTop);
      const readingArea = await page.screenshot({ clip: { x: 0, y: cropTop, width, height: height - 70 }, animations: "disabled" });
      const composed = await page.evaluate(async ({ strip, reading, width, height }) => {
        const load = (source) => new Promise((resolve, reject) => { const image = new Image(); image.onload = () => resolve(image); image.onerror = reject; image.src = `data:image/png;base64,${source}`; });
        const canvas = document.createElement("canvas"); canvas.width = width; canvas.height = height;
        const context = canvas.getContext("2d");
        context.drawImage(await load(strip), 0, 0);
        context.drawImage(await load(reading), 0, 70);
        return canvas.toDataURL("image/png").split(",")[1];
      }, { strip: selectorStrip.toString("base64"), reading: readingArea.toString("base64"), width, height });
      await writeFile(path.join(output, `${size}-${edition}.png`), Buffer.from(composed, "base64"));
    }
    await page.close();
  }
  await writeFile(path.join(output, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
} finally { await browser.close(); }
