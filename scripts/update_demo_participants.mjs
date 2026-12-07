// Explicit, idempotent local update of the two approved demonstration records.
// No email authentication or account verification is performed.
import { DatabaseSync } from "node:sqlite";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const db = new DatabaseSync("data/comments.db");
db.exec("PRAGMA busy_timeout=5000; BEGIN IMMEDIATE;");
try {
  const before = db.prepare("SELECT * FROM comments ORDER BY id").all();
  const question = before.find((row) => row.id === 476);
  const reply = before.find((row) => row.id === 477);
  if (!question || !reply || question.parent_id !== null || reply.parent_id !== question.id ||
      question.context_id !== "paragraph-methods-4" || reply.context_id !== question.context_id ||
      question.reading_mode !== "researcher" || reply.reading_mode !== "researcher" ||
      question.body !== "What was your experience using the M450 for powder?" ||
      reply.body !== "The M450 is not optimized, for powder, but we were able to make it work using a custom retrofit which included sealing the chamber." ||
      !["Reader 1", "Jane Doe"].includes(question.author) || reply.author !== "Jakub Preis (Author)") {
    throw new Error("The approved M450 question/reply records do not match; no changes made.");
  }
  const exists = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='comment_demo_profiles'").get();
  const profilesBefore = exists ? db.prepare("SELECT * FROM comment_demo_profiles ORDER BY comment_id").all() : [];
  const directory = path.resolve(".artifacts/comment-backups");
  mkdirSync(directory, { recursive: true });
  const backup = path.join(directory, `demo-participants-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  writeFileSync(backup, JSON.stringify({ comments: before, demoProfiles: profilesBefore }, null, 2) + "\n", { flag: "wx" });
  db.exec(`CREATE TABLE IF NOT EXISTS comment_demo_profiles (
    comment_id INTEGER PRIMARY KEY REFERENCES comments(id) ON DELETE CASCADE,
    demo_verified INTEGER NOT NULL DEFAULT 0 CHECK (demo_verified IN (0,1))
  )`);
  db.prepare("UPDATE comments SET author = ? WHERE id = ?").run("Jane Doe", question.id);
  const profile = db.prepare("INSERT INTO comment_demo_profiles(comment_id,demo_verified) VALUES(?,1) ON CONFLICT(comment_id) DO UPDATE SET demo_verified=1");
  profile.run(question.id); profile.run(reply.id);
  const after = db.prepare("SELECT * FROM comments ORDER BY id").all();
  const expected = before.map((row) => row.id === question.id ? { ...row, author: "Jane Doe" } : row);
  if (JSON.stringify(after) !== JSON.stringify(expected)) throw new Error("Unexpected comment changes; rolling back");
  const profilesAfter = db.prepare("SELECT * FROM comment_demo_profiles ORDER BY comment_id").all();
  if (JSON.stringify(profilesAfter.filter((row) => ![476,477].includes(row.comment_id))) !== JSON.stringify(profilesBefore.filter((row) => ![476,477].includes(row.comment_id)))) throw new Error("Unrelated demonstration metadata changed");
  db.exec("COMMIT");
  console.log(JSON.stringify({ backup, updatedCommentIds: [476,477], bodiesTimestampsAndReplyLinksPreserved: true, unrelatedRecordsUnchanged: true }));
} catch (error) { db.exec("ROLLBACK"); throw error; } finally { db.close(); }
