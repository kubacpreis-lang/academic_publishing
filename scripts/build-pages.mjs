import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const result = spawnSync(process.execPath, ["node_modules/next/dist/bin/next", "build"], { stdio: "inherit", env: { ...process.env, NPI_STATIC_EXPORT: "1" } });
if (result.status !== 0) process.exit(result.status ?? 1);
for (const page of ["index.html", "about/index.html", "papers/index.html", "article/joining-inconel-718-grcop42/index.html", "CNAME"]) {
  if (!existsSync(join("out", page))) throw new Error(`Missing published page: ${page}`);
}
const files = (directory) => readdirSync(directory, { withFileTypes: true }).flatMap((entry) => entry.isDirectory() ? files(join(directory, entry.name)) : [join(directory, entry.name)]);
const published = files("out");
if (existsSync(join("out", "original-paper.pdf"))) throw new Error("The publisher PDF must remain externally hosted, not included in the export.");
if (published.some((file) => /\.(?:db|sqlite)(?:-wal|-shm)?$/i.test(file))) throw new Error("A private database must not be published.");
const bytes = published.reduce((sum, file) => sum + statSync(file).size, 0);
if (bytes > 1_000_000_000) throw new Error("Export exceeds the GitHub Pages site size limit.");
writeFileSync("out/.nojekyll", "");
console.log(`Static site ready: ${published.length} files, ${(bytes / 1_000_000).toFixed(1)} MB. Comments are read-only; no API server is deployed.`);
