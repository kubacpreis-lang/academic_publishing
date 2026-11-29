"use client";

import { useCallback, useEffect, useState } from "react";
import { BookOpen, ChevronRight, ExternalLink, FileText, MessageSquareText } from "lucide-react";
import { researcherSections } from "@/content/article";
import { paper, transparency } from "@/content/paper";
import { Discussion } from "./Discussion";
import { Mode, ModeSelector } from "./ModeSelector";
import { PeerReviews } from "./PeerReviews";
import { PublicEdition } from "./ReaderEditions";
import { ResearcherArticle, type ParagraphSelection } from "./ResearcherArticle";
import { ResearcherDiscussion } from "./ResearcherDiscussion";
import { ResearchInspector, type InspectorSelection } from "./ResearchInspector";

const articleId = "joining-inconel-718-grcop42";
const researcherToc = [
  ["abstract", "Abstract"],
  ...researcherSections.map((section) => [section.id, `${section.number}. ${section.title}`]),
  ["author-contributions", "Author contributions"],
  ["appendix", "Appendix"],
] as const;
const toc = {
  public: [
    ["overview", "60-second overview"],
    ["question-problem", "1. The problem"],
    ["question-relevance", "2. Why it matters"],
    ["question-methods", "3. What researchers did"],
    ["question-results", "4. What they found"],
    ["question-impact", "5. What comes next"],
  ] as const,
  researcher: researcherToc,
};
const closingToc = {
  public: [["discussion", "Discussion"], ["transparency", "Transparency"]] as const,
  researcher: [["peer-review", "Peer review"], ["transparency", "Transparency"], ["references", "References"]] as const,
};

function PdfLink() {
  return <a className="button pdf-link" href="/original-paper.pdf" target="_blank" rel="noreferrer"><FileText size={16} /> Original PDF <ExternalLink size={12} /></a>;
}

function ArticleToc({ mode }: { mode: Mode }) {
  const [active, setActive] = useState<string>(toc[mode][0]?.[0] ?? "");
  useEffect(() => {
    setActive(toc[mode][0]?.[0] ?? "");
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (visible) setActive(visible.target.id);
    }, { rootMargin: "-16% 0px -72% 0px" });
    [...toc[mode], ...closingToc[mode]].forEach(([id]) => { const node = document.getElementById(id); if (node) observer.observe(node); });
    return () => observer.disconnect();
  }, [mode]);
  return <aside className="toc" aria-label="Article contents">
    <div className="toc-label">In this edition</div>
    {toc[mode].map(([id, label]) => <a className={active === id ? "active" : ""} key={id} href={`#${id}`}>{label}</a>)}
    <hr />
    {closingToc[mode].map(([id, label]) => <a className={active === id ? "active" : ""} key={id} href={`#${id}`}>{label}</a>)}
  </aside>;
}

function Transparency() {
  return <section id="transparency" className="transparency">
    <div className="section-eyebrow">Research transparency</div><h2>Funding, interests & provenance</h2>
    {Object.entries(transparency).map(([key, value]) => <details key={key}><summary>{key.replaceAll("_", " ")}<ChevronRight /></summary><p>{value}</p></details>)}
  </section>;
}

function EditionContext() {
  return <aside className="context">
    <div className="context-card"><BookOpen /><span>Current edition</span><b>Public</b><p>Visual, plain-language guide</p></div>
    <div className="context-card"><span>Article identity</span><b>{paper.journal}</b><p>Volume {paper.volume} · {paper.articleNumber}</p><a href={`https://doi.org/${paper.doi}`} target="_blank" rel="noreferrer">Publisher record <ExternalLink /></a></div>
  </aside>;
}

function modeFromLocation(): Mode {
  const view = new URL(window.location.href).searchParams.get("view");
  return view === "researcher" ? "researcher" : "public";
}

export function ArticleExperience({ initialMode = "public" }: { initialMode?: Mode }) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [selection, setSelection] = useState<ParagraphSelection | null>(null);
  const [inspectorSelection, setInspectorSelection] = useState<InspectorSelection | null>(null);
  const [commentCounts, setCommentCounts] = useState<Record<string, number>>({});
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [leftTab, setLeftTab] = useState<"contents" | "inspector">("contents");
  const [leftRailOpen, setLeftRailOpen] = useState(false);

  const resetEditionState = useCallback((nextMode: Mode) => {
    if (nextMode !== "researcher") { setSelection(null); setInspectorSelection(null); setCommentsOpen(false); }
  }, []);
  const changeMode = (nextMode: Mode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    if (nextMode === "researcher") setLeftTab("contents");
    setLeftRailOpen(false);
    resetEditionState(nextMode);
    const url = new URL(window.location.href);
    url.searchParams.set("view", nextMode);
    window.history.pushState(null, "", `${url.pathname}${url.search}${url.hash}`);
  };
  useEffect(() => {
    const restoreMode = () => {
      const restoredMode = modeFromLocation();
      setMode(restoredMode);
      if (restoredMode === "researcher") setLeftTab("contents");
      setLeftRailOpen(false);
      resetEditionState(restoredMode);
    };
    window.addEventListener("popstate", restoreMode);
    return () => window.removeEventListener("popstate", restoreMode);
  }, [resetEditionState]);
  const selectParagraph = (paragraph: ParagraphSelection) => {
    setSelection(paragraph);
    setCommentsOpen(true);
    if (window.matchMedia("(max-width: 780px)").matches) { setInspectorSelection(null); setLeftRailOpen(false); }
  };
  const selectInspector = (nextSelection: InspectorSelection) => {
    setInspectorSelection(nextSelection);
    setLeftTab("inspector");
    setLeftRailOpen(true);
    if (window.matchMedia("(max-width: 780px)").matches) { setSelection(null); setCommentsOpen(false); }
  };
  const updateCommentCounts = useCallback((counts: Record<string, number>) => setCommentCounts(counts), []);
  const closeComments = () => { setCommentsOpen(false); setSelection(null); };

  return <>
    <div className="article-tools">
      <ModeSelector mode={mode} onChange={changeMode} />
      {mode === "researcher" && <PdfLink />}
      {mode === "researcher" && <button className="button mobile-comments-button" onClick={() => { setCommentsOpen(true); setInspectorSelection(null); setLeftRailOpen(false); }}><MessageSquareText size={16} /> View all comments</button>}
    </div>
    <div className={`article-layout mode-${mode}`}>
      {mode === "researcher" ? <div className={`research-left-rail${leftRailOpen ? " is-open" : ""}`} aria-label="Research reading tools">
        <div className="research-rail-tabs" role="tablist" aria-label="Research reading tools">
          <button id="research-tab-contents" type="button" role="tab" aria-selected={leftTab === "contents"} aria-controls="research-panel-contents" tabIndex={leftTab === "contents" ? 0 : -1} onClick={() => setLeftTab("contents")} onKeyDown={(event) => { if (event.key === "ArrowRight" || event.key === "ArrowLeft") { event.preventDefault(); setLeftTab("inspector"); document.getElementById("research-tab-inspector")?.focus(); } }}>Table of contents</button>
          <button id="research-tab-inspector" type="button" role="tab" aria-selected={leftTab === "inspector"} aria-controls="research-panel-inspector" tabIndex={leftTab === "inspector" ? 0 : -1} onClick={() => setLeftTab("inspector")} onKeyDown={(event) => { if (event.key === "ArrowRight" || event.key === "ArrowLeft") { event.preventDefault(); setLeftTab("contents"); document.getElementById("research-tab-contents")?.focus(); } }}>Reading inspector</button>
          <button className="research-rail-close" type="button" aria-label="Close reading tools" onClick={() => setLeftRailOpen(false)}>Close</button>
        </div>
        <div id="research-panel-contents" className="research-rail-panel" role="tabpanel" aria-labelledby="research-tab-contents" hidden={leftTab !== "contents"}><ArticleToc mode={mode} /></div>
        <div id="research-panel-inspector" className="research-rail-panel" role="tabpanel" aria-labelledby="research-tab-inspector" hidden={leftTab !== "inspector"}><ResearchInspector selection={inspectorSelection} onClose={() => { setInspectorSelection(null); setLeftTab("contents"); setLeftRailOpen(false); }} /></div>
      </div> : <ArticleToc mode={mode} />}
      <article className="article-body" aria-live="polite">
        {mode === "public" && <PublicEdition />}
        {mode === "researcher" && <ResearcherArticle selectedParagraphId={selection?.id ?? null} inspectorSelection={inspectorSelection} commentCounts={commentCounts} onSelectParagraph={selectParagraph} onSelectInspector={selectInspector} beforeReferences={<><PeerReviews /><Transparency /></>} />}
        {mode !== "researcher" && <>
          <Discussion readingMode={mode} contextType="article" contextId="main" sectionId="discussion" title="Scientific discussion" description="Ask for clarification, examine methods, or offer a grounded interpretation." />
          <Transparency />
        </>}
      </article>
      {mode === "researcher" ? <ResearcherDiscussion articleId={articleId} selection={selection} open={commentsOpen} onClose={closeComments} onDeselect={() => setSelection(null)} onSelect={selectParagraph} onCountsChange={updateCommentCounts} /> : <EditionContext />}
    </div>
  </>;
}
