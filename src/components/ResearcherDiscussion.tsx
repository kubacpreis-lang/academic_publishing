"use client";

import { useEffect, useMemo, useState } from "react";
import { LocateFixed, MessageCircle, MessageSquareText, X } from "lucide-react";
import { researcherParagraphs, type ResearcherParagraph } from "@/content/article";
import type { ParagraphSelection } from "./ResearcherArticle";
import { demoIdentityDisclosure } from "@/content/discussion-demo";
import { commentsLockedMessage, publishedDiscussion, type PublishedComment } from "@/lib/published-discussions";

type Comment = PublishedComment;
type Props = {
  articleId: string;
  selection: ParagraphSelection | null;
  open: boolean;
  onClose: () => void;
  onSelect: (paragraph: ParagraphSelection) => void;
  onCountsChange: (counts: Record<string, number>) => void;
};

const sameSet = (left: Set<string>, right: Set<string>) => left.size === right.size && [...left].every((id) => right.has(id));

export function ResearcherDiscussion({ articleId, selection, open, onClose, onSelect, onCountsChange }: Props) {
  const items = useMemo(() => publishedDiscussion({ articleId, readingMode: "researcher", contextType: "paragraph" }), [articleId]);
  const [visibilityReady, setVisibilityReady] = useState(false);
  const [visibleIds, setVisibleIds] = useState<Set<string>>(() => new Set());
  const [viewportIds, setViewportIds] = useState<Set<string>>(() => new Set());
  const [centerParagraphId, setCenterParagraphId] = useState<string | null>(null);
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
    if (selection && viewportIds.has(selection.id) && (counts[selection.id] ?? 0) > 0) ids.add(selection.id);
    return researcherParagraphs.filter((paragraph) => ids.has(paragraph.id));
  }, [counts, selection, viewportIds]);

  const jumpToParagraph = (paragraph: ResearcherParagraph) => {
    onSelect({ id: paragraph.id, label: paragraph.label });
    document.getElementById(paragraph.id)?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
    window.history.replaceState(null, "", `#${paragraph.id}`);
  };
  const children = (contextId: string, id: number) => items.filter((item) => item.contextId === contextId && item.parentId === id);

  const renderItem = (item: Comment, depth = 0): React.ReactNode => <article className="comment" style={{ marginLeft: `${Math.min(depth, 2) * 18}px` }} key={item.id}>
    <div className="comment-head"><span className="avatar">{item.author.slice(0, 1).toUpperCase()}</span><div><b>{item.author}</b><small><span data-demo-verified={Boolean(item.demoVerified)} title={item.demoVerified ? demoIdentityDisclosure : undefined}>{item.demoVerified ? "Verified participant" : "Unverified participant"}</span> · <time>{new Date(item.createdAt).toLocaleString()}</time></small></div></div>
    <p>{item.body}</p>
    {children(item.contextId, item.id).map((child) => renderItem(child, depth + 1))}
  </article>;

  const loading = !visibilityReady;
  return <>
    {open && <button className="comment-drawer-backdrop" aria-label="Close article comments" onClick={onClose} />}
    <aside className={`researcher-margin${open ? " open" : ""}`} aria-label="Researcher article comments" data-comment-source="published-snapshot">
      <header><div><MessageSquareText /><span>Margin comments</span></div><button onClick={onClose} aria-label="Close article comments"><X /></button></header>
      <div className="comment-stream-intro"><h2>Comments in your reading context</h2><p>Conversations appear as their paragraphs enter the reading area.</p></div>
      <p className="discussion-lock">{commentsLockedMessage}</p>
      {loading && <div className="comment-stream-status" role="status">Loading contextual comments…</div>}
      {!loading && items.length === 0 && <div className="margin-empty"><MessageCircle /><h2>No comments yet</h2><p>No Researcher comments have been published.</p></div>}
      {!loading && items.length > 0 && groups.length === 0 && <div className="comment-stream-status">No comments on the paragraphs currently in view.</div>}
      <div className="conversation-groups">{groups.map((paragraph) => {
        const active = selection?.id === paragraph.id;
        const centered = centerParagraphId === paragraph.id;
        const roots = items.filter((item) => item.contextId === paragraph.id && item.parentId === null);
        const count = counts[paragraph.id] ?? 0;
        return <section id={`comment-group-${paragraph.id}`} className={`conversation-group${active ? " selected" : ""}${centered ? " reading-focus" : ""}`} data-comment-context={paragraph.id} key={paragraph.id}>
          <header><div><span>{paragraph.label.split(":")[0]}</span><h3>{paragraph.label.includes(":") ? paragraph.label.slice(paragraph.label.indexOf(":") + 1).trim() : paragraph.label}</h3><small>{count} {count === 1 ? "comment" : "comments"}</small></div><button onClick={() => jumpToParagraph(paragraph)} aria-label={`Jump to paragraph: ${paragraph.label}`}><LocateFixed /> <span>Paragraph</span></button></header>
          {items.some((item) => item.contextId === paragraph.id && item.demoVerified) && <p className="demo-identity-disclosure">{demoIdentityDisclosure}</p>}
          {roots.length > 0 && <div className="comments">{roots.map((item) => renderItem(item))}</div>}
        </section>;
      })}</div>
    </aside>
  </>;
}
