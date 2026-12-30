import type { ReactNode } from "react";
import { FigureViewerReference } from "./FigureViewer";
import type { FigurePanelId } from "@/content/figure-panels";

// Renders the small markdown subset used in content/site-text.md:
// paragraphs, "- " and "1. " lists, **bold**, [links](https://…) and [Figure 2(a)](figure:2a).

const inlinePattern = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;

export function Inline({ text, linkClassName }: { text: string; linkClassName?: string }) {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(inlinePattern)) {
    const index = match.index ?? 0;
    if (index > last) parts.push(text.slice(last, index));
    const [, bold, label, href] = match;
    if (bold !== undefined) parts.push(<strong key={index}><Inline text={bold} linkClassName={linkClassName} /></strong>);
    else {
      const figure = /^figure:(\d+)([a-z])?$/i.exec(href);
      const content = <Inline text={label} />;
      if (figure) parts.push(<FigureViewerReference key={index} number={Number(figure[1])} panel={figure[2]?.toLowerCase() as FigurePanelId | undefined}>{content}</FigureViewerReference>);
      else if (/^https?:\/\//.test(href)) parts.push(<a key={index} className={linkClassName} href={href} target="_blank" rel="noopener noreferrer">{content}</a>);
      else parts.push(<a key={index} className={linkClassName} href={href}>{content}</a>);
    }
    last = index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}

const blocks = (text: string) => text.split(/\n\s*\n/).map((block) => block.trim()).filter(Boolean);
const bullet = /^\s*-\s+/;
const numbered = /^\s*\d+[.)]\s+/;

/** The "- " items of a list field, without their markers. */
export function listItems(text: string) {
  return text.split("\n").filter((line) => bullet.test(line)).map((line) => line.replace(bullet, "").trim());
}

/** Paragraphs and lists, as separate elements. */
export function RichText({ text, linkClassName }: { text: string; linkClassName?: string }) {
  return <>{blocks(text).map((block, index) => {
    const lines = block.split("\n");
    if (lines.every((line) => bullet.test(line))) return <ul key={index}>{lines.map((line, item) => <li key={item}><Inline text={line.replace(bullet, "")} linkClassName={linkClassName} /></li>)}</ul>;
    if (lines.every((line) => numbered.test(line))) return <ol key={index}>{lines.map((line, item) => <li key={item}><Inline text={line.replace(numbered, "")} linkClassName={linkClassName} /></li>)}</ol>;
    return <p key={index}><Inline text={lines.map((line) => line.trim()).join(" ")} linkClassName={linkClassName} /></p>;
  })}</>;
}
