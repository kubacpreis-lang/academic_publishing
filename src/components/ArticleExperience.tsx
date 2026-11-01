"use client";

import { useEffect, useState } from "react";
import { BookOpen, ChevronRight, ExternalLink, FileText, Microscope } from "lucide-react";
import { figures, paper, publicSections, studentSections, transparency } from "@/content/paper";
import { researcherSections } from "@/content/researcher";
import { Mode, ModeSelector } from "./ModeSelector";
import { SummaryGrid } from "./SummaryGrid";
import { FigureViewer } from "./FigureViewer";
import { Discussion } from "./Discussion";
import { ResearcherArticle } from "./ResearcherArticle";
import { PeerReviews } from "./PeerReviews";

const researcherToc = [
  ["abstract", "Abstract"],
  ...researcherSections.map((section) => [section.id, `${section.number}. ${section.title}`]),
  ["author-contributions", "Author contributions"],
  ["appendix", "Appendix"],
  ["references", "References"],
] as const;
const toc = {
  public: publicSections.map((section) => [section.id, section.title]),
  student: studentSections.map((section) => [section.id, section.title]),
  researcher: researcherToc,
};

function PdfLink({ compact = false }: { compact?: boolean }) {
  return <a className={compact ? "pdf-link compact" : "button pdf-link"} href="/original-paper.pdf" target="_blank"><FileText size={17} /> View original PDF <ExternalLink size={13} /></a>;
}

function ReaderText({ mode }: { mode: "public" | "student" }) {
  const sections = mode === "public" ? publicSections : studentSections;
  return <div className="reader-copy"><div className="mode-lead"><span>{mode === "public" ? "Plain-language edition" : "Undergraduate edition"}</span><h2>{mode === "public" ? "A safer bridge between two very different metals" : "Designing a path through composition space"}</h2><p>{mode === "public" ? "A guided explanation of why these alloys are hard to join—and how two intermediate mixtures helped." : "Technical context and reasoning, with the full scientific record always one click away."}</p></div>{sections.map((section, index) => <section id={section.id} key={section.id}><span className="section-number">0{index + 1}</span><h2>{section.title}</h2><p>{section.body}</p>{index === 2 && <FigureViewer number={3} page={5} caption={figures[2][2]} />}{mode === "student" && index === 3 && <div className="concept"><Microscope /><div><b>Methods lens</b><p>CALPHAD predicts thermodynamic phase stability; experiments were still necessary to screen cracking, microstructure, and hardness.</p></div></div>}</section>)}</div>;
}

function ArticleToc({ mode }: { mode: Mode }) {
  const [active, setActive] = useState<string>(toc[mode][0]?.[0] ?? "");
  useEffect(() => {
    setActive(toc[mode][0]?.[0] ?? "");
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (visible) setActive(visible.target.id);
    }, { rootMargin: "-18% 0px -70% 0px" });
    toc[mode].forEach(([id]) => { const node = document.getElementById(id); if (node) observer.observe(node); });
    return () => observer.disconnect();
  }, [mode]);
  return <aside className="toc"><div className="toc-label">In this edition</div>{toc[mode].map(([id, label]) => <a className={active === id ? "active" : ""} key={id} href={`#${id}`}>{label}</a>)}<hr /><a href="#figures">Figure gallery</a><a href="#transparency">Transparency</a><a href="#peer-review">Peer review</a><a href="#discussion">Discussion</a></aside>;
}

export function ArticleExperience() {
  const [mode, setMode] = useState<Mode>("public");
  return <><div className="article-tools"><ModeSelector mode={mode} onChange={setMode} /><PdfLink /></div><SummaryGrid /><div className={`article-layout mode-${mode}`}><ArticleToc mode={mode} /><article className="article-body" aria-live="polite">{mode === "researcher" ? <ResearcherArticle /> : <ReaderText mode={mode} />}
    <section id="figures" className="gallery"><div className="section-eyebrow">Visual evidence</div><h2>Figure gallery</h2><div className="gallery-grid">{figures.map((figure) => <a href={`#figure-${figure[0]}`} key={figure[0]}><img src={`/figures/figure-${figure[0]}.png`} alt="" /><span>Figure {figure[0]}</span></a>)}</div></section>
    <section id="transparency" className="transparency"><div className="section-eyebrow">Research transparency</div><h2>Funding, interests & provenance</h2>{Object.entries(transparency).map(([key, value]) => <details key={key}><summary>{key.replaceAll("_", " ")}<ChevronRight /></summary><p>{value}</p></details>)}</section>
    <PeerReviews />
    <Discussion readingMode={mode} contextType="article" contextId="main" sectionId="discussion" title={mode === "researcher" ? "Article-wide researcher discussion" : "Scientific discussion"} description={mode === "researcher" ? "Use this space for questions about the article as a whole; section and figure discussions remain attached to their contexts." : "Ask for clarification, examine methods, or offer a grounded interpretation."} />
  </article><aside className="context"><div className="context-card"><BookOpen /><span>Current edition</span><b>{mode[0].toUpperCase() + mode.slice(1)}</b><p>{mode === "researcher" ? "Continuous technical record" : mode === "student" ? "Undergraduate context" : "Plain-language guide"}</p></div><div className="context-card"><span>Article identity</span><b>{paper.journal}</b><p>Volume {paper.volume} · {paper.articleNumber}</p><a href={`https://doi.org/${paper.doi}`} target="_blank">Publisher record <ExternalLink /></a></div><PdfLink compact /></aside></div></>;
}
