"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { ChevronDown, CornerDownRight, MessageCircle, MessagesSquare } from "lucide-react";
import type { Mode } from "./ModeSelector";

export type DiscussionContext = "article" | "section" | "figure" | "equation" | "table";
type Comment = { id: number; parentId: number | null; author: string; body: string; createdAt: string };
type Props = {
  articleId?: string;
  readingMode: Mode;
  contextType?: DiscussionContext;
  contextId?: string;
  title?: string;
  description?: string;
  collapsible?: boolean;
  sectionId?: string;
};

export function Discussion({
  articleId = "joining-inconel-718-grcop42",
  readingMode,
  contextType = "article",
  contextId = "main",
  title = "Scientific discussion",
  description = "Ask for clarification, examine methods, or offer a grounded interpretation.",
  collapsible = false,
  sectionId,
}: Props) {
  const [items, setItems] = useState<Comment[]>([]);
  const [reply, setReply] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(!collapsible);
  const query = new URLSearchParams({ articleId, readingMode, contextType, contextId }).toString();
  const load = useCallback(() => fetch(`/api/comments?${query}`, { cache: "no-store" }).then((response) => response.json()).then(setItems), [query]);
  useEffect(() => { void load(); }, [load]);

  async function submit(event: FormEvent<HTMLFormElement>, parentId: number | null) {
    event.preventDefault();
    setBusy(true);
    const form = event.currentTarget;
    const data = new FormData(form);
    const author = String(data.get("author"));
    const body = String(data.get("body"));
    const response = await fetch("/api/comments", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ author, body, parentId, articleId, readingMode, contextType, contextId }),
    });
    if (response.ok) {
      const saved = await response.json();
      setItems((current) => [...current, { id: saved.id, parentId, author, body, createdAt: new Date().toISOString() }]);
      form.reset();
      setReply(null);
      await load();
    }
    setBusy(false);
  }

  const roots = items.filter((item) => item.parentId === null);
  const children = (id: number) => items.filter((item) => item.parentId === id);
  const Form = ({ parentId = null }: { parentId?: number | null }) => (
    <form className="comment-form" onSubmit={(event) => submit(event, parentId)}>
      <label>Display name <span>Unverified</span><input required name="author" maxLength={60} placeholder="Your name" /></label>
      <label>Contribution<textarea required name="body" maxLength={2000} rows={3} placeholder={parentId ? "Write a considered reply…" : "Add a question, interpretation, or methodological note…"} /></label>
      <button className="button primary" disabled={busy}>{busy ? "Saving…" : parentId ? "Post reply" : "Join the discussion"}</button>
    </form>
  );
  const Item = ({ item, depth = 0 }: { item: Comment; depth?: number }) => (
    <article className="comment" style={{ marginLeft: `${Math.min(depth, 2) * 28}px` }}>
      <div className="comment-head"><span className="avatar">{item.author.slice(0, 1).toUpperCase()}</span><div><b>{item.author}</b><small>Unverified participant · <time>{new Date(item.createdAt).toLocaleString()}</time></small></div></div>
      <p>{item.body}</p>
      {depth < 2 && <button className="reply-button" onClick={() => setReply(reply === item.id ? null : item.id)}><CornerDownRight size={14} /> Reply</button>}
      {reply === item.id && <Form parentId={item.id} />}
      {children(item.id).map((child) => <Item key={child.id} item={child} depth={depth + 1} />)}
    </article>
  );

  if (collapsible) {
    return <div className="inline-discussion" data-context={`${contextType}:${contextId}`}>
      <button className="discussion-toggle" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <MessagesSquare size={16} /><span>Discuss this {contextType}</span><b>{items.length}</b><ChevronDown className={open ? "rotated" : ""} size={15} />
      </button>
      {open && <div className="discussion-panel"><p>{description} <span>Display names are unverified.</span></p><Form />{roots.length === 0 ? <div className="compact-empty">No comments in this context yet.</div> : <div className="comments">{roots.map((item) => <Item key={item.id} item={item} />)}</div>}</div>}
    </div>;
  }

  return <section id={sectionId ?? "discussion"} className="discussion" data-context={`${contextType}:${contextId}`}>
    <div className="section-eyebrow">Post-publication exchange</div><h2>{title}</h2>
    <p className="section-intro">{description} Display names are not verified identities in this prototype.</p>
    <Form />
    {roots.length === 0 ? <div className="empty-state"><MessageCircle /><h3>Begin the conversation</h3><p>No public comments have been posted in this context yet.</p></div> : <div className="comments">{roots.map((item) => <Item key={item.id} item={item} />)}</div>}
  </section>;
}
