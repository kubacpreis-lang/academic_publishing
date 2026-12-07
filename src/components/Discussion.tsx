"use client";

import { useEffect, useMemo } from "react";
import { MessageCircle } from "lucide-react";
import { commentsLockedMessage, publishedDiscussion, type PublishedComment } from "@/lib/published-discussions";
import type { Mode } from "./ModeSelector";

export type DiscussionContext = "article" | "section" | "figure" | "equation" | "table" | "paragraph";
type Props = {
  articleId?: string;
  readingMode: Mode;
  contextType?: DiscussionContext;
  contextId?: string;
  title?: string;
  description?: string;
  sectionId?: string;
  onCountChange?: (count: number) => void;
};

export function Discussion({ articleId = "joining-inconel-718-grcop42", readingMode, contextType = "article", contextId = "main", title = "Scientific discussion", description = "Read existing questions, responses, and methodological discussion.", sectionId, onCountChange }: Props) {
  const items = useMemo(() => publishedDiscussion({ articleId, readingMode, contextType, contextId }), [articleId, readingMode, contextType, contextId]);
  useEffect(() => { onCountChange?.(items.length); }, [items.length, onCountChange]);
  const renderItem = (item: PublishedComment, depth = 0): React.ReactNode => <article className="comment" style={{ marginLeft: `${Math.min(depth, 2) * 28}px` }} key={item.id}>
    <div className="comment-head"><span className="avatar">{item.author.slice(0, 1).toUpperCase()}</span><div><b>{item.author}</b><small>Unverified participant · <time>{new Date(item.createdAt).toLocaleString()}</time></small></div></div>
    <p>{item.body}</p>
    {items.filter((child) => child.parentId === item.id).map((child) => renderItem(child, depth + 1))}
  </article>;
  const roots = items.filter((item) => item.parentId === null);
  return <section id={sectionId ?? "discussion"} className="discussion" data-context={`${contextType}:${contextId}`}>
    <div className="section-eyebrow">Post-publication exchange</div><h2>{title}</h2>
    <p className="section-intro">{description} Display names are not verified identities in this prototype.</p>
    <p className="discussion-lock">{commentsLockedMessage}</p>
    {roots.length ? <div className="comments">{roots.map((item) => renderItem(item))}</div> : <div className="empty-state"><MessageCircle /><h3>No comments yet</h3><p>No public comments have been posted in this context.</p></div>}
  </section>;
}
