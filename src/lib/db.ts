import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

const dataDir=path.join(process.cwd(),"data");fs.mkdirSync(dataDir,{recursive:true});
const db=new DatabaseSync(path.join(dataDir,"comments.db"));
db.exec("PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;");
db.exec(`CREATE TABLE IF NOT EXISTS comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  parent_id INTEGER REFERENCES comments(id),
  author TEXT NOT NULL,
  body TEXT NOT NULL,
  article_id TEXT NOT NULL DEFAULT 'joining-inconel-718-grcop42',
  reading_mode TEXT NOT NULL DEFAULT 'public',
  context_type TEXT NOT NULL DEFAULT 'article',
  context_id TEXT NOT NULL DEFAULT 'main',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);`);

const columns = new Set(
  (db.prepare("PRAGMA table_info(comments)").all() as { name: string }[]).map((column) => column.name),
);
if (!columns.has("article_id")) {
  db.exec("ALTER TABLE comments ADD COLUMN article_id TEXT NOT NULL DEFAULT 'joining-inconel-718-grcop42'");
}
if (!columns.has("reading_mode")) {
  db.exec("ALTER TABLE comments ADD COLUMN reading_mode TEXT NOT NULL DEFAULT 'public'");
}
db.exec("CREATE INDEX IF NOT EXISTS comments_context_idx ON comments(article_id, reading_mode, context_type, context_id, created_at)");
// Explicit presentation metadata for approved demo comments, never authentication.
db.exec(`CREATE TABLE IF NOT EXISTS comment_demo_profiles (
  comment_id INTEGER PRIMARY KEY REFERENCES comments(id) ON DELETE CASCADE,
  demo_verified INTEGER NOT NULL DEFAULT 0 CHECK (demo_verified IN (0, 1))
);`);
export default db;
