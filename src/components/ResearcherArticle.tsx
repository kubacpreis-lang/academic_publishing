"use client";

import { Fragment, type ReactNode } from "react";
import katex from "katex";
import { FileCheck2, MessageSquarePlus } from "lucide-react";
import { articleSource, scientificTables, type ArticleItem, type ResearchSection } from "@/content/article";
import { citationByNumber } from "@/content/citations";
import { getInteractiveFigure, normalizeFigurePanel, type FigurePanelId } from "@/content/figure-panels";
import { figures, paper } from "@/content/paper";
import { FigureViewer } from "./FigureViewer";
import type { InspectorSelection } from "./ResearchInspector";

export type ParagraphSelection = { id: string; label: string };
type Props = {
  selectedParagraphId: string | null;
  inspectorSelection: InspectorSelection | null;
  commentCounts: Record<string, number>;
  onSelectParagraph: (paragraph: ParagraphSelection) => void;
  onSelectInspector: (selection: InspectorSelection) => void;
  beforeReferences?: ReactNode;
};

function FigureReference({ text, number, panel, active, onSelect }: { text: string; number: number; panel?: FigurePanelId; active: boolean; onSelect: (selection: InspectorSelection) => void }) {
  return <button className={`inline-reference${active ? " active" : ""}`} aria-label={`Inspect ${text}`} aria-pressed={active} onClick={() => onSelect({ kind: "figure", referenceText: text, number, panel })}>{text}</button>;
}

function CitationReference({ number, active, onSelect }: { number: number; active: boolean; onSelect: (selection: InspectorSelection) => void }) {
  return <button className={`citation-reference${active ? " active" : ""}`} aria-label={`Inspect reference ${number}`} aria-pressed={active} onClick={() => onSelect({ kind: "citation", number })}>{number}</button>;
}

function citationNumbers(token: string) {
  const numbers: number[] = [];
  token.slice(1, -1).split(",").forEach((part) => {
    const range = part.trim().match(/^(\d+)\s*[–-]\s*(\d+)$/);
    if (range) {
      const from = Number(range[1]);
      const to = Number(range[2]);
      for (let value = from; value <= to && value - from < 100; value += 1) numbers.push(value);
    } else if (/^\d+$/.test(part.trim())) numbers.push(Number(part.trim()));
  });
  return numbers;
}

function RichParagraph({ text, selection, onSelect }: { text: string; selection: InspectorSelection | null; onSelect: (selection: InspectorSelection) => void }) {
  const parts = text.split(/(Fig\.\s*\d+(?:[a-z](?:[–-][a-z])?)?|Table\s+\d+|section\s+\d+(?:\.\d+)*|\[(?:\d+(?:\s*[,–-]\s*\d+)*)\])/gi);
  return <p>{parts.map((part, index) => {
    const figure = part.match(/^Fig\.\s*(\d+)/i);
    if (figure) {
      const number = Number(figure[1]);
      const requestedPanel = part.match(/^Fig\.\s*\d+([a-c])/i)?.[1]?.toLowerCase();
      const panel = getInteractiveFigure(number) ? normalizeFigurePanel(requestedPanel) : undefined;
      return <FigureReference key={`${part}-${index}`} text={part} number={number} panel={panel} active={selection?.kind === "figure" && selection.number === number && selection.panel === panel} onSelect={onSelect} />;
    }
    if (/^\[.+]$/.test(part)) {
      const numbers = citationNumbers(part);
      if (!numbers.length) return part;
      return <span className="citation-group" key={`${part}-${index}`}>[{numbers.map((number, citationIndex) => <Fragment key={number}>{citationIndex > 0 && ", "}<CitationReference number={number} active={selection?.kind === "citation" && selection.number === number} onSelect={onSelect} /></Fragment>)}]</span>;
    }
    const table = part.match(/^Table\s+(\d+)/i);
    if (table) return <a className="inline-reference" key={`${part}-${index}`} href={`#table-${table[1]}`}>{part}</a>;
    const section = part.match(/^section\s+(\d+(?:\.\d+)*)/i);
    if (section) return <a className="inline-reference" key={`${part}-${index}`} href={`#section-${section[1].replaceAll(".", "-")}`}>{part}</a>;
    return part;
  })}</p>;
}

function CommentableParagraph({ id, text, selected, inspectorSelection, count = 0, onSelectParagraph, onSelectInspector }: {
  id: string;
  text: string;
  selected: boolean;
  inspectorSelection: InspectorSelection | null;
  count?: number;
  onSelectParagraph: (paragraph: ParagraphSelection) => void;
  onSelectInspector: (selection: InspectorSelection) => void;
}) {
  const label = text.length > 115 ? `${text.slice(0, 112)}…` : text;
  return <div id={id} className={`commentable-paragraph${selected ? " selected" : ""}`} data-comment-anchor={id}>
    <RichParagraph text={text} selection={inspectorSelection} onSelect={onSelectInspector} />
    <button type="button" onClick={() => onSelectParagraph({ id, label })} aria-label={`${count ? `Open ${count} comments on` : "Add comment to"} paragraph: ${label}`}>
      <MessageSquarePlus /><span>{count || "Add comment"}</span>
    </button>
  </div>;
}

type ScientificTableData = typeof scientificTables.feedstock | typeof scientificTables.hardness;

function ScientificTable({ table }: { table: ScientificTableData }) {
  return <figure className={`article-table${table.id === "table-4" ? " compact-table" : ""}`} id={table.id}>
    <figcaption><b>{table.label}</b> {table.caption}</figcaption>
    <div className="table-scroll"><table><thead><tr>{table.columns.map((column) => <th key={column}>{column}</th>)}</tr></thead>
      <tbody>{table.rows.map((row, rowIndex) => <tr key={rowIndex}>{row.map((cell, cellIndex) => <td key={`${rowIndex}-${cellIndex}`}>{cell}</td>)}</tr>)}</tbody></table></div>
  </figure>;
}

const figureByNumber = new Map<number, (typeof figures)[number]>(figures.map((figure) => [figure[0], figure]));
function Figure({ number }: { number: number }) {
  const figure = figureByNumber.get(number);
  return figure ? <FigureViewer number={figure[0]} page={figure[1]} caption={figure[2]} showPdfSource /> : null;
}

function InsertAfterHeading({ sectionId, headingId }: { sectionId: string; headingId?: string }) {
  if (sectionId === "methods" && headingId === "section-2-2") return <ScientificTable table={scientificTables.feedstock} />;
  if (sectionId === "results" && headingId === "section-3-1-1") return <><Figure number={3} /><Figure number={4} /></>;
  if (sectionId === "results" && headingId === "section-3-1-2") return <><Figure number={5} /><Figure number={6} /></>;
  if (sectionId === "results" && headingId === "section-3-1-3") return <ScientificTable table={scientificTables.hardness} />;
  if (sectionId === "results" && headingId === "section-3-2-1") return <Figure number={7} />;
  // The three microstructure figures sit beside the paragraphs that discuss them.
  if (sectionId === "results" && headingId === "section-3-2-3") return <Figure number={11} />;
  if (sectionId === "results" && headingId === "section-3-2-4") return <Figure number={12} />;
  if (sectionId === "results" && headingId === "section-3-2-5") return <Figure number={13} />;
  return null;
}

function ArticleHeading({ item }: { item: ArticleItem }) {
  const number = item.text.match(/^(\d+(?:\.\d+)*)/)?.[1];
  return (number?.split(".").length ?? 0) > 2 ? <h4 id={item.id}>{item.text}</h4> : <h3 id={item.id}>{item.text}</h3>;
}

function SectionContent({ section, selectedParagraphId, inspectorSelection, commentCounts, onSelectParagraph, onSelectInspector }: {
  section: ResearchSection;
  selectedParagraphId: string | null;
  inspectorSelection: InspectorSelection | null;
  commentCounts: Record<string, number>;
  onSelectParagraph: (paragraph: ParagraphSelection) => void;
  onSelectInspector: (selection: InspectorSelection) => void;
}) {
  let paragraphNumber = 0;
  let currentHeadingId = "";
  let paragraphInHeading = 0;
  return <>{section.items.map((item, index) => {
    if (item.type === "heading") { currentHeadingId = item.id ?? ""; paragraphInHeading = 0; return <Fragment key={`${item.id ?? "heading"}-${index}`}><ArticleHeading item={item} /><InsertAfterHeading sectionId={section.id} headingId={item.id} /></Fragment>; }
    paragraphNumber += 1;
    paragraphInHeading += 1;
    const paragraphId = `paragraph-${section.id}-${paragraphNumber}`;
    const methodsFigure = section.id === "methods" && currentHeadingId === "section-2-3" ? paragraphInHeading === 2 ? 1 : paragraphInHeading === 3 ? 2 : undefined : undefined;
    const microstructureFigure = section.id === "results" && currentHeadingId === "section-3-2-2" ? [8, 9, 10][paragraphInHeading - 1] : undefined;
    return <Fragment key={paragraphId}>{methodsFigure && <Figure number={methodsFigure} />}{microstructureFigure && <Figure number={microstructureFigure} />}<CommentableParagraph id={paragraphId} text={item.text} selected={selectedParagraphId === paragraphId} inspectorSelection={inspectorSelection} count={commentCounts[paragraphId]} onSelectParagraph={onSelectParagraph} onSelectInspector={onSelectInspector} /></Fragment>;
  })}</>;
}

export function ResearcherArticle({ selectedParagraphId, inspectorSelection, commentCounts, onSelectParagraph, onSelectInspector, beforeReferences }: Props) {
  const shared = { inspectorSelection, onSelectParagraph, onSelectInspector };
  const strengthening = katex.renderToString(String.raw`\Delta \sigma = \left(\sum_i k_i^{1/n}c_i\right)^n`, { throwOnError: false, displayMode: true });
  const hardness = katex.renderToString(String.raw`\Delta H_v = 3\Delta \sigma`, { throwOnError: false, displayMode: true });

  return <div className="researcher-copy">
    <div className="source-note"><FileCheck2 /><div><b>Full scholarly text</b><p>Structured directly from the publisher’s saved HTML. Figures and tables remain embedded; paragraph discussions open in the reading margin.</p></div></div>
    <section id="abstract" className="research-section">
      <div className="section-eyebrow">Original abstract</div><h2>Abstract</h2>
      <CommentableParagraph id="paragraph-abstract-1" text={articleSource.abstract} selected={selectedParagraphId === "paragraph-abstract-1"} count={commentCounts["paragraph-abstract-1"]} {...shared} />
      <div className="keyword-row"><b>Keywords</b>{paper.keywords.map((keyword) => <span key={keyword}>{keyword}</span>)}</div>
    </section>
    {articleSource.sections.map((section) => <section id={section.id} className="research-section" key={section.id}>
      <div className="section-heading"><span>{section.number}</span><h2>{section.title}</h2></div>
      <SectionContent section={section} selectedParagraphId={selectedParagraphId} commentCounts={commentCounts} {...shared} />
    </section>)}
    <section id="author-contributions" className="research-section end-matter">
      {articleSource.endMatter.map((section) => <div id={section.id} key={section.id}><h2>{section.title}</h2>{section.paragraphs.map((paragraph, index) => {
        const paragraphId = `paragraph-${section.id}-${index + 1}`;
        return <CommentableParagraph key={paragraphId} id={paragraphId} text={paragraph} selected={selectedParagraphId === paragraphId} count={commentCounts[paragraphId]} {...shared} />;
      })}</div>)}
    </section>
    <section id="appendix" className="research-section appendix">
      <div className="section-heading"><span>A</span><h2>{articleSource.appendix.title}</h2></div>
      <CommentableParagraph id="paragraph-appendix-1" text="Solid-solution strengthening in the Ni-rich dendrites was estimated from the chromium and niobium concentrations:" selected={selectedParagraphId === "paragraph-appendix-1"} count={commentCounts["paragraph-appendix-1"]} {...shared} />
      <div id="equation-a1" className="equation" dangerouslySetInnerHTML={{ __html: strengthening }} />
      <CommentableParagraph id="paragraph-appendix-2" text="Here, n equals 1/2, cᵢ is the concentration of element i, and kᵢ is its strengthening constant. The calculated Δσ values were 86 MPa for composition 1 and 109 MPa for composition 2." selected={selectedParagraphId === "paragraph-appendix-2"} count={commentCounts["paragraph-appendix-2"]} {...shared} />
      <div id="equation-a2" className="equation" dangerouslySetInnerHTML={{ __html: hardness }} />
      <CommentableParagraph id="paragraph-appendix-3" text="The calculated microhardness increase was 81%, compared with the experimentally measured increase of 64%." selected={selectedParagraphId === "paragraph-appendix-3"} count={commentCounts["paragraph-appendix-3"]} {...shared} />
    </section>
    {beforeReferences}
    <section id="references" className="research-section references">
      <div className="section-heading"><span>R</span><h2>References</h2></div>
      <ol>{articleSource.references.map((reference, index) => {
        const number = index + 1;
        const metadata = citationByNumber.get(number);
        const active = inspectorSelection?.kind === "citation" && inspectorSelection.number === number;
        return <li id={`reference-${number}`} key={`${index}-${reference.slice(0, 20)}`}><button className={`reference-entry-button${active ? " active" : ""}`} aria-pressed={active} onClick={() => onSelectInspector({ kind: "citation", number })}><span className="reference-number">[{number}]</span><span>{metadata?.title && metadata.title !== `Reference ${number}` ? <><b>{metadata.title}.</b> {reference.replace(/^\[\d+\]\s*/, "")}</> : reference.replace(/^\[\d+\]\s*/, "")}</span></button></li>;
      })}</ol>
    </section>
  </div>;
}
