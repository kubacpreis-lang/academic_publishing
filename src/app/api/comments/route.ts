import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const contextTypes = new Set(["article", "section", "figure", "equation", "table", "paragraph"]);
const readingModes = new Set(["public", "student", "researcher"]);
const clean = (value: unknown, maximum: number) => String(value ?? "").trim().slice(0, maximum);

export async function GET(req: NextRequest) {
  const articleId = clean(req.nextUrl.searchParams.get("articleId") || "joining-inconel-718-grcop42", 100);
  const readingMode = clean(req.nextUrl.searchParams.get("readingMode") || "public", 20);
  const contextType = clean(req.nextUrl.searchParams.get("contextType") || "article", 20);
  const contextId = clean(req.nextUrl.searchParams.get("contextId") || "main", 100);
  if (!readingModes.has(readingMode) || !contextTypes.has(contextType)) {
    return NextResponse.json({ error: "Invalid discussion context." }, { status: 400 });
  }
  if (req.nextUrl.searchParams.get("counts") === "true") {
    const rows = db.prepare(`
      SELECT context_id AS contextId, COUNT(*) AS count
      FROM comments
      WHERE article_id = ? AND reading_mode = ? AND context_type = ?
      GROUP BY context_id
    `).all(articleId, readingMode, contextType);
    return NextResponse.json(rows, { headers: { "Cache-Control": "no-store, max-age=0" } });
  }
  if (req.nextUrl.searchParams.get("all") === "true") {
    const rows = db.prepare(`
      SELECT id, parent_id AS parentId, author, body, created_at AS createdAt, context_id AS contextId,
        COALESCE(comment_demo_profiles.demo_verified, 0) AS demoVerified
      FROM comments
      LEFT JOIN comment_demo_profiles ON comment_demo_profiles.comment_id = comments.id
      WHERE article_id = ? AND reading_mode = ? AND context_type = ?
      ORDER BY datetime(created_at), id
    `).all(articleId, readingMode, contextType);
    return NextResponse.json(rows, { headers: { "Cache-Control": "no-store, max-age=0" } });
  }
  const rows = db.prepare(`
    SELECT id, parent_id AS parentId, author, body, created_at AS createdAt,
      COALESCE(comment_demo_profiles.demo_verified, 0) AS demoVerified
    FROM comments
    LEFT JOIN comment_demo_profiles ON comment_demo_profiles.comment_id = comments.id
    WHERE article_id = ? AND reading_mode = ? AND context_type = ? AND context_id = ?
    ORDER BY datetime(created_at), id
  `).all(articleId, readingMode, contextType, contextId);
  return NextResponse.json(rows, { headers: { "Cache-Control": "no-store, max-age=0" } });
}

export async function POST(req: NextRequest) {
  const input = await req.json();
  const author = clean(input.author, 60);
  const body = clean(input.body, 2000);
  const articleId = clean(input.articleId || "joining-inconel-718-grcop42", 100);
  const readingMode = clean(input.readingMode || "public", 20);
  const contextType = clean(input.contextType || "article", 20);
  const contextId = clean(input.contextId || "main", 100);
  const parentId = input.parentId == null ? null : Number(input.parentId);
  if (!author || !body || Number.isNaN(parentId)) {
    return NextResponse.json({ error: "A display name and comment are required." }, { status: 400 });
  }
  if (!readingModes.has(readingMode) || !contextTypes.has(contextType) || !articleId || !contextId) {
    return NextResponse.json({ error: "Invalid discussion context." }, { status: 400 });
  }
  if (parentId !== null) {
    const parent = db.prepare(`
      SELECT id FROM comments
      WHERE id = ? AND article_id = ? AND reading_mode = ? AND context_type = ? AND context_id = ?
    `).get(parentId, articleId, readingMode, contextType, contextId);
    if (!parent) return NextResponse.json({ error: "Parent comment not found in this context." }, { status: 400 });
  }
  const result = db.prepare(`
    INSERT INTO comments(parent_id, author, body, article_id, reading_mode, context_type, context_id)
    VALUES(?, ?, ?, ?, ?, ?, ?)
  `).run(parentId, author, body, articleId, readingMode, contextType, contextId);
  return NextResponse.json({ id: Number(result.lastInsertRowid) }, { status: 201 });
}
