// Local preview of the exact Pages artifact; no application server or database.
import { createServer } from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import { extname, isAbsolute, join, relative, resolve } from "node:path";

const root = resolve("out");
if (!existsSync(join(root, "index.html"))) throw new Error("Run npm run build:pages first.");
const argument = process.argv.indexOf("--port");
const port = Number(argument >= 0 ? process.argv[argument + 1] : process.env.PORT || 3000);
const types = { ".html": "text/html; charset=utf-8", ".txt": "text/plain; charset=utf-8", ".js": "application/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".woff2": "font/woff2", ".woff": "font/woff", ".mp4": "video/mp4", ".webm": "video/webm", ".m4a": "audio/mp4", ".pdf": "application/pdf" };

createServer((request, response) => {
  if (!["GET", "HEAD"].includes(request.method)) { response.writeHead(405, { Allow: "GET, HEAD" }).end(); return; }
  const url = new URL(request.url, "http://localhost");
  let pathname;
  try { pathname = decodeURIComponent(url.pathname); } catch { response.writeHead(400).end(); return; }
  let file = resolve(root, `.${pathname}`);
  const subpath = relative(root, file);
  if (subpath.startsWith("..") || isAbsolute(subpath)) { response.writeHead(403).end(); return; }
  if (existsSync(file) && statSync(file).isDirectory()) {
    if (!pathname.endsWith("/")) { response.writeHead(308, { Location: url.pathname + "/" + url.search }).end(); return; }
    file = join(file, "index.html");
  }
  let status = 200;
  if (!existsSync(file) || !statSync(file).isFile()) { file = join(root, "404.html"); status = 404; }
  if (!existsSync(file)) { response.writeHead(404).end(); return; }
  const size = statSync(file).size;
  let start = 0, end = size - 1;
  const headers = { "Content-Type": types[extname(file)] || "application/octet-stream", "Accept-Ranges": "bytes" };
  if (request.headers.range && status === 200) {
    const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range);
    if (range && (range[1] || range[2])) {
      start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
      end = range[2] && range[1] ? Math.min(size - 1, Number(range[2])) : size - 1;
    } else start = -1;
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || start > end || start >= size) { response.writeHead(416, { "Content-Range": `bytes */${size}` }).end(); return; }
    status = 206;
    headers["Content-Range"] = `bytes ${start}-${end}/${size}`;
  }
  headers["Content-Length"] = String(end - start + 1);
  response.writeHead(status, headers);
  if (request.method === "HEAD" || size === 0) { response.end(); return; }
  createReadStream(file, { start, end }).on("error", () => response.destroy()).pipe(response);
}).listen(port, "127.0.0.1", () => console.log(`Read-only GitHub Pages preview: http://127.0.0.1:${port}`));
