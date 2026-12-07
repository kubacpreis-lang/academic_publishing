// Explicit publisher action: snapshot only fields already shown publicly.
// The database stays private and is never included in the published site.
import { DatabaseSync } from "node:sqlite";
import { writeFileSync } from "node:fs";

const database = new DatabaseSync("data/comments.db", { readOnly: true });
try {
  const comments = database.prepare(`SELECT comments.id, parent_id AS parentId,
    author, body, created_at AS createdAt, article_id AS articleId,
    reading_mode AS readingMode, context_type AS contextType, context_id AS contextId,
    COALESCE(comment_demo_profiles.demo_verified, 0) AS demoVerified
    FROM comments LEFT JOIN comment_demo_profiles ON comment_demo_profiles.comment_id = comments.id
    WHERE article_id = 'joining-inconel-718-grcop42' AND reading_mode IN ('public', 'researcher')
    ORDER BY datetime(created_at), comments.id`).all();
  writeFileSync("src/content/published-discussions.json", JSON.stringify(comments, null, 2) + "\n");
  console.log(`Saved ${comments.length} public discussion records. The database was opened read-only.`);
} finally { database.close(); }
