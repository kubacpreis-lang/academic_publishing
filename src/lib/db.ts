import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

const dataDir=path.join(process.cwd(),"data");fs.mkdirSync(dataDir,{recursive:true});
const db=new DatabaseSync(path.join(dataDir,"comments.db"));
db.exec(`CREATE TABLE IF NOT EXISTS comments (id INTEGER PRIMARY KEY AUTOINCREMENT,parent_id INTEGER REFERENCES comments(id),author TEXT NOT NULL,body TEXT NOT NULL,context_type TEXT NOT NULL DEFAULT 'article',context_id TEXT NOT NULL DEFAULT 'main',created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);`);
export default db;
