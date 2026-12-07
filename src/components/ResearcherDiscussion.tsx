"use client";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { CornerDownRight, LocateFixed, MessageCircle, MessageSquareText, X } from "lucide-react";
import { researcherParagraphs, type ResearcherParagraph } from "@/content/article";
import type { ParagraphSelection } from "./ResearcherArticle";
import { demoIdentityDisclosure } from "@/content/discussion-demo";

type Comment = { id: number; parentId: number | null; author: string; body: string; createdAt: string; contextId: string; demoVerified?: number };
type Props = {
  articleId: string;
  selection: ParagraphSelection | null;
  open: boolean;
  onClose: () => void;
  onDeselect: () => void;
  onSelect: (paragraph: ParagraphSelection) => void;
  onCountsChange: (counts: Record<string, number>) => void;
};

const sameSet = (left: Set<string>, right: Set<string>) => left.size === right.size && [...left].every((id) => right.has(id));

export function ResearcherDiscussion({ articleId, selection, open, onClose, onDeselect, onSelect, onCountsChange }: Props) {
  const [items, setItems] = useState<Comment[]>([]);
  const [reply, setReply] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [visibilityReady, setVisibilityReady] = useState(false);
  const [visibleIds, setVisibleIds] = useState<Set<string>>(() => new Set());
  const [viewportIds, setViewportIds] = useState<Set<string>>(() => new Set());
  const [protectedIds, setProtectedIds] = useState<Set<string>>(() => new Set());
  const [centerParagraphId, setCenterParagraphId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const query = useMemo(() => new URLSearchParams({ articleId, readingMode: "researcher", contextType: "paragraph", contextId: "all", all: "true" }).toString(), [articleId]);
  const load = useCallback(() => fetch(`/api/comments?${query}`, { cache: "no-store" })
    .then((response) => response.json())
    .then((rows: Comment[]) => { setItems(rows); setReady(true); }), [query]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    const counts: Record<string, number> = {};
    items.forEach((item) => { counts[item.contextId] = (counts[item.contextId] ?? 0) + 1; });
    onCountsChange(counts);
  }, [items, onCountsChange]);

  useEffect(() => {
    const nodes = researcherParagraphs.map((paragraph) => document.getElementById(paragraph.id)).filter((node): node is HTMLElement => Boolean(node));
    if (!nodes.length) { setVisibilityReady(true); return; }
    const update = (setter: typeof setVisibleIds, entries: IntersectionObserverEntry[]) => setter((current) => {
      const next = new Set(current);
      entries.forEach((entry) => entry.isIntersecting ? next.add(entry.target.id) : next.delete(entry.target.id));
      return sameSet(current, next) ? current : next;
    });
    const activeObserver = new IntersectionObserver((entries) => {
      update(setVisibleIds, entries);
    }, { rootMargin: "-22% 0px -22% 0px", threshold: [0, 0.01, 0.25, 0.5, 0.75, 1] });
    const viewportObserver = new IntersectionObserver((entries) => {
      update(setViewportIds, entries);
      setVisibilityReady(true);
    }, { rootMargin: "-8% 0px -8% 0px", threshold: 0.01 });
    nodes.forEach((node) => { activeObserver.observe(node); viewportObserver.observe(node); });
    return () => { activeObserver.disconnect(); viewportObserver.disconnect(); };
  }, []);

  useEffect(() => {
    if (!visibleIds.size) { setCenterParagraphId(null); return; }
    const center = window.innerHeight / 2;
    const nearest = [...visibleIds].map((id) => document.getElementById(id)).filter((node): node is HTMLElement => Boolean(node))
      .sort((left, right) => Math.abs((left.getBoundingClientRect().top + left.getBoundingClientRect().bottom) / 2 - center) - Math.abs((right.getBoundingClientRect().top + right.getBoundingClientRect().bottom) / 2 - center))[0];
    setCenterParagraphId(nearest?.id ?? null);
  }, [visibleIds]);

  useEffect(() => {
    if (!selection) return;
    const group = document.getElementById(`comment-group-${selection.id}`);
    const rail = group?.closest<HTMLElement>(".researcher-margin");
    if (!group || !rail) return;
    const groupTop = group.getBoundingClientRect().top;
    const railTop = rail.getBoundingClientRect().top;
    rail.scrollTo({ top: Math.max(0, rail.scrollTop + groupTop - railTop - 54), behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [selection]);

  const counts = useMemo(() => {
    const result: Record<string, number> = {};
    items.forEach((item) => { result[item.contextId] = (result[item.contextId] ?? 0) + 1; });
    return result;
  }, [items]);
  const groups = useMemo(() => {
    const ids = new Set([...viewportIds].filter((id) => (counts[id] ?? 0) > 0));
    protectedIds.forEach((id) => ids.add(id));
    if (selection && viewportIds.has(selection.id)) ids.add(selection.id);
    return researcherParagraphs.filter((paragraph) => ids.has(paragraph.id));
  }, [counts, protectedIds, selection, viewportIds]);

  const protect = (contextId: string) => setProtectedIds((current) => current.has(contextId) ? current : new Set(current).add(contextId));
  const unprotect = (contextId: string) => setProtectedIds((current) => {
    if (!current.has(contextId)) return current;
    const next = new Set(current); next.delete(contextId); return next;
  });
  const formHasText = (form: HTMLFormElement) => [...form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input, textarea")].some((field) => field.value.trim());
  const updateProtection = (contextId: string, form: HTMLFormElement) => formHasText(form) ? protect(contextId) : unprotect(contextId);
  const releaseAfterBlur = (contextId: string, form: HTMLFormElement) => window.setTimeout(() => {
    if (form.contains(document.activeElement) || formHasText(form)) protect(contextId); else unprotect(contextId);
  }, 0);

  async function submit(event: FormEvent<HTMLFormElement>, contextId: string, parentId: number | null) {
    event.preventDefault();
    setBusy(true);
    const form = event.currentTarget;
    const data = new FormData(form);
    const author = String(data.get("author"));
    const body = String(data.get("body"));
    const response = await fetch("/api/comments", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ author, body, parentId, articleId, readingMode: "researcher", contextType: "paragraph", contextId }),
    });
    if (response.ok) {
      const saved = await response.json();
      setItems((current) => [...current, { id: saved.id, parentId, author, body, contextId, createdAt: new Date().toISOString() }]);
      form.reset();
      unprotect(contextId);
      setReply(null);
      setAnnouncement(parentId ? "Reply posted." : "Comment posted and now visible in the article discussion.");
      await load();
    }
    setBusy(false);
  }

  const jumpToParagraph = (paragraph: ResearcherParagraph) => {
    onSelect({ id: paragraph.id, label: paragraph.label });
    document.getElementById(paragraph.id)?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
    window.history.replaceState(null, "", `#${paragraph.id}`);
  };
  const cancelForm = (form: HTMLFormElement, contextId: string, parentId: number | null) => {
    form.reset();
    unprotect(contextId);
    if (parentId === null) onDeselect(); else setReply(null);
  };
  const children = (contextId: string, id: number) => items.filter((item) => item.contextId === contextId && item.parentId === id);

  const renderForm = (contextId: string, parentId: number | null = null) => <form className="comment-form" onSubmit={(event) => submit(event, contextId, parentId)} onFocusCapture={() => protect(contextId)} onBlurCapture={(event) => releaseAfterBlur(contextId, event.currentTarget)} onInput={(event) => updateProtection(contextId, event.currentTarget)}>
    <label>Display name <span>Unverified</span><Input required name="author" maxLength={60} placeholder="Your name" /></label>
    <label>Contribution<Textarea required name="body" maxLength={2000} rows={3} placeholder={parentId ? "Write a considered reply…" : "Add a question, interpretation, or methodological note…"} /></label>
    <div className="comment-form-actions"><button className="button primary" disabled={busy}>{busy ? "Saving…" : parentId ? "Post reply" : "Post comment"}</button><button type="button" className="cancel-comment" onClick={(event) => cancelForm(event.currentTarget.form!, contextId, parentId)}>Cancel</button></div>
  </form>;

  const renderItem = (item: Comment, depth = 0): React.ReactNode => <article className="comment" style={{ marginLeft: `${Math.min(depth, 2) * 18}px` }} key={item.id}>
    <div className="comment-head"><span className="avatar">{item.author.slice(0, 1).toUpperCase()}</span><div><b>{item.author}</b><small><span data-demo-verified={Boolean(item.demoVerified)} title={item.demoVerified ? demoIdentityDisclosure : undefined}>{item.demoVerified ? "Verified participant" : "Unverified participant"}</span> · <time>{new Date(item.createdAt).toLocaleString()}</time></small></div></div>
    <p>{item.body}</p>
    {depth < 2 && <button className="reply-button" onClick={() => setReply(reply === item.id ? null : item.id)}><CornerDownRight size={14} /> Reply</button>}
    {reply === item.id && renderForm(item.contextId, item.id)}
    {children(item.contextId, item.id).map((child) => renderItem(child, depth + 1))}
  </article>;

  const loading = !ready || !visibilityReady;
  return <>
    {open && <button className="comment-drawer-backdrop" aria-label="Close article comments" onClick={onClose} />}
    <aside className={`researcher-margin${open ? " open" : ""}`} aria-label="Researcher article comments" data-comment-requests="one-article-wide-request">
      <header><div><MessageSquareText /><span>Margin comments</span></div><button onClick={onClose} aria-label="Close article comments"><X /></button></header>
      <div className="comment-stream-intro"><h2>Comments in your reading context</h2><p>Conversations appear as their paragraphs enter the reading area.</p></div>
      <div className="comment-announcement" aria-live="polite">{announcement}</div>
      {loading && <div className="comment-stream-status" role="status">Loading contextual comments…</div>}
      {!loading && items.length === 0 && <div className="margin-empty"><MessageCircle /><h2>Begin the conversation</h2><p>No public Researcher comments have been posted yet. Select “Add comment” beside a paragraph to start one.</p></div>}
      {!loading && items.length > 0 && groups.length === 0 && <div className="comment-stream-status">No comments on the paragraphs currently in view.</div>}
      <div className="conversation-groups">{groups.map((paragraph) => {
        const active = selection?.id === paragraph.id;
        const centered = centerParagraphId === paragraph.id;
        const roots = items.filter((item) => item.contextId === paragraph.id && item.parentId === null);
        const count = counts[paragraph.id] ?? 0;
        return <section id={`comment-group-${paragraph.id}`} className={`conversation-group${active ? " selected" : ""}${centered ? " reading-focus" : ""}`} data-comment-context={paragraph.id} key={paragraph.id}>
          <header><div><span>{paragraph.label.split(":")[0]}</span><h3>{paragraph.label.includes(":") ? paragraph.label.slice(paragraph.label.indexOf(":") + 1).trim() : paragraph.label}</h3><small>{count} {count === 1 ? "comment" : "comments"}</small></div><button onClick={() => jumpToParagraph(paragraph)} aria-label={`Jump to paragraph: ${paragraph.label}`}><LocateFixed /> <span>Paragraph</span></button></header>
          {items.some((item) => item.contextId === paragraph.id && item.demoVerified) && <p className="demo-identity-disclosure">{demoIdentityDisclosure}</p>}
          {!active && <button className="contribute-button" onClick={() => onSelect({ id: paragraph.id, label: paragraph.label })}>Comment on this paragraph</button>}
          {active && renderForm(paragraph.id)}
          {roots.length > 0 && <div className="comments">{roots.map((item) => renderItem(item))}</div>}
          {active && count === 0 && items.length > 0 && <p className="conversation-empty">No comments on this paragraph yet.</p>}
        </section>;
      })}</div>
    </aside>
  </>;
}
