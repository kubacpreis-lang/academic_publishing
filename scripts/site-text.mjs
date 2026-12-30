// Converts content/site-text.md into src/content/site-text.json, which the pages read.
//
// Format: "# Page" lines start a page, "## Field" lines start a piece of text on
// that page, and everything up to the next heading is that field's text.
// HTML comments (<!-- ... -->) are ignored, so they can hold editing notes.
//
// Run directly with `node scripts/site-text.mjs`. It also runs automatically
// whenever the site is started or built (see next.config.ts).
import { existsSync, readFileSync, unwatchFile, watchFile, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
export const markdownPath = join(root, "content", "site-text.md");
export const jsonPath = join(root, "src", "content", "site-text.json");

const key = (heading) => heading
  .normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
  .toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()
  .replace(/ (\w)/g, (_, letter) => letter.toUpperCase());

// "noteBelowTheList" → "Note below the list" (the heading the key was made from).
const heading = (value) => value.replace(/([A-Z])/g, " $1").replace(/(\d+)/g, " $1 ").replace(/\s+/g, " ").trim().toLowerCase().replace(/^./, (letter) => letter.toUpperCase());

export function parseSiteText(markdown) {
  const text = markdown.replace(/\r\n?/g, "\n").replace(/<!--[\s\S]*?-->/g, "");
  const pages = {};
  const headings = {};
  let page = null;
  let field = null;
  let lines = [];
  const problems = [];
  const finish = () => {
    if (!page || !field) return;
    const value = lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
    if (!value) problems.push(`"${headings[page]} → ${headings[`${page}.${field}`]}" has no text under it.`);
    pages[page][field] = value;
  };
  text.split("\n").forEach((line, index) => {
    const heading = /^(#{1,2})\s+(.+?)\s*#*\s*$/.exec(line);
    if (!heading) {
      if (field) lines.push(line);
      else if (line.trim()) problems.push(`Line ${index + 1} is not under a "## " heading: "${line.trim().slice(0, 60)}"`);
      return;
    }
    finish();
    lines = [];
    if (heading[1] === "#") {
      page = key(heading[2]);
      field = null;
      headings[page] = heading[2];
      if (pages[page]) problems.push(`The page heading "# ${heading[2]}" appears twice.`);
      pages[page] = {};
    } else {
      if (!page) { problems.push(`"## ${heading[2]}" (line ${index + 1}) is not under a "# " page heading.`); return; }
      field = key(heading[2]);
      headings[`${page}.${field}`] = heading[2];
      if (field in pages[page]) problems.push(`"${headings[page]} → ${heading[2]}" appears twice.`);
    }
  });
  finish();
  return { pages, headings, problems };
}

export function writeSiteText({ quiet = false } = {}) {
  const { pages, problems } = parseSiteText(readFileSync(markdownPath, "utf8"));
  // Every heading the website uses must still be present; compare with the last good version.
  if (existsSync(jsonPath)) {
    const previous = JSON.parse(readFileSync(jsonPath, "utf8"));
    for (const [page, fields] of Object.entries(previous)) {
      if (!pages[page]) { problems.push(`The page heading "# ${heading(page)}" is missing or was renamed. Put it back exactly as it was.`); continue; }
      for (const field of Object.keys(fields)) if (!(field in pages[page])) problems.push(`The heading "## ${heading(field)}" under "# ${heading(page)}" is missing or was renamed. Put it back exactly as it was.`);
    }
  }
  if (problems.length) {
    const message = `content/site-text.md could not be read:\n  - ${problems.join("\n  - ")}\nThe website keeps using the last good text until this is fixed.`;
    if (quiet) { console.error(`\n${message}\n`); return false; }
    throw new Error(message);
  }
  const output = `${JSON.stringify(pages, null, 2)}\n`;
  if (!existsSync(jsonPath) || readFileSync(jsonPath, "utf8").replace(/\r\n/g, "\n") !== output) writeFileSync(jsonPath, output);
  return true;
}

// While `npm run dev` runs, regenerate the text whenever the markdown file is saved.
export function watchSiteText() {
  if (globalThis.__npiSiteTextWatching) return;
  globalThis.__npiSiteTextWatching = true;
  watchFile(markdownPath, { interval: 400 }, () => {
    if (writeSiteText({ quiet: true })) console.log("✓ Updated site text from content/site-text.md");
  });
  process.once("exit", () => unwatchFile(markdownPath));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  writeSiteText();
  console.log("Site text is up to date.");
}
