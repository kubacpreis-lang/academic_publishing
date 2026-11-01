"use client";

import katex from "katex";
import { AlertTriangle, FileCheck2 } from "lucide-react";
import { figures, paper, transparency } from "@/content/paper";
import { extractionNotice, references, researcherSections, scientificTables, type ArticleItem } from "@/content/researcher";
import { Discussion } from "./Discussion";
import { FigureViewer } from "./FigureViewer";

function FigureReference({ text, number }: { text: string; number: number }) {
  return <button className="inline-reference" onClick={() => {
    const figure = document.getElementById(`figure-${number}`);
    figure?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
    window.history.replaceState(null, "", `#figure-${number}`);
  }}>{text}</button>;
}

function RichParagraph({ text }: { text: string }) {
  const parts = text.split(/(Fig\.\s*\d+(?:[a-z](?:–[a-z])?)?|Table\s+\d+|section\s+\d+(?:\.\d+)*)/gi);
  return <p>{parts.map((part, index) => {
    const figure = part.match(/^Fig\.\s*(\d+)/i);
    if (figure) return <FigureReference key={`${part}-${index}`} text={part} number={Number(figure[1])} />;
    const table = part.match(/^Table\s+(\d+)/i);
    if (table) return <a className="inline-reference" key={`${part}-${index}`} href={`#table-${table[1]}`}>{part}</a>;
    const section = part.match(/^section\s+(\d+(?:\.\d+)*)/i);
    if (section) return <a className="inline-reference" key={`${part}-${index}`} href={`#section-${section[1].replaceAll(".", "-")}`}>{part}</a>;
    return part;
  })}</p>;
}

function ScientificTable({ table }: { table: typeof scientificTables.feedstock | typeof scientificTables.hardness }) {
  return <figure className="article-table" id={table.id}><figcaption><b>{table.label}</b> {table.caption}</figcaption><div><table><thead><tr>{table.columns.map((column) => <th key={column}>{column}</th>)}</tr></thead><tbody>{table.rows.map((row, index) => <tr key={index}>{row.map((cell, cellIndex) => <td key={`${cell}-${cellIndex}`}>{cell}</td>)}</tr>)}</tbody></table></div><Discussion readingMode="researcher" contextType="table" contextId={table.id} collapsible description={`Discuss ${table.label}, its values, or their interpretation.`} /></figure>;
}

const figureByNumber = new Map<number, (typeof figures)[number]>(figures.map((figure) => [figure[0], figure]));
function Figure({ number }: { number: number }) {
  const figure = figureByNumber.get(number);
  return figure ? <FigureViewer number={figure[0]} page={figure[1]} caption={figure[2]} enableDiscussion /> : null;
}

function Inserts({ sectionId, headingId }: { sectionId: string; headingId?: string }) {
  if (sectionId === "methods" && headingId === "section-2-2") return <ScientificTable table={scientificTables.feedstock} />;
  if (sectionId === "methods" && headingId === "section-2-3") return <><Figure number={1} /><Figure number={2} /></>;
  if (sectionId === "results" && headingId === "section-3-1-1") return <><Figure number={3} /><Figure number={4} /></>;
  if (sectionId === "results" && headingId === "section-3-1-2") return <><Figure number={5} /><Figure number={6} /></>;
  if (sectionId === "results" && headingId === "section-3-1-3") return <ScientificTable table={scientificTables.hardness} />;
  if (sectionId === "results" && headingId === "section-3-2-1") return <Figure number={7} />;
  if (sectionId === "results" && headingId === "section-3-2-2") return <><Figure number={8} /><Figure number={9} /><Figure number={10} /></>;
  if (sectionId === "results" && headingId === "section-3-2-3") return <Figure number={11} />;
  if (sectionId === "results" && headingId === "section-3-2-4") return <Figure number={12} />;
  if (sectionId === "results" && headingId === "section-3-2-5") return <Figure number={13} />;
  return null;
}

function ArticleItemView({ item }: { item: ArticleItem }) {
  if (item.type === "heading") return <h3 id={item.id}>{item.text}</h3>;
  return <RichParagraph text={item.text} />;
}

export function ResearcherArticle() {
  const strengthening = katex.renderToString(String.raw`\Delta \sigma = \left(\sum_i k_i^{1/n}c_i\right)^n`, { throwOnError: false, displayMode: true });
  const hardness = katex.renderToString(String.raw`\Delta H_v = 3\Delta \sigma`, { throwOnError: false, displayMode: true });
  return <div className="researcher-copy continuous-article">
    <div className="extraction-notice"><FileCheck2 /><p><b>Continuous scholarly edition</b>{extractionNotice}</p></div>
    <section id="abstract" className="research-section"><div className="section-eyebrow">Original abstract</div><h2>Abstract</h2><RichParagraph text={paper.abstract} /><div className="keyword-row"><b>Keywords</b>{paper.keywords.map((keyword) => <span key={keyword}>{keyword}</span>)}</div><Discussion readingMode="researcher" contextType="section" contextId="abstract" collapsible description="Discuss the abstract, scope, or framing of the study." /></section>
    {researcherSections.map((section) => <section id={section.id} className="research-section" key={section.id}><span className="section-number">{section.number}</span><h2>{section.title}</h2>{section.items.filter((item) => item.id !== `section-${section.number}`).map((item, index) => <div key={`${item.id ?? "paragraph"}-${index}`} className={item.type === "heading" ? "subsection-heading" : "article-paragraph"}><ArticleItemView item={item} /><Inserts sectionId={section.id} headingId={item.id} /></div>)}<Discussion readingMode="researcher" contextType="section" contextId={section.id} collapsible description={`Discuss the ${section.title.toLowerCase()} section.`} /></section>)}
    <section id="author-contributions" className="research-section end-matter"><h2>Author contributions</h2><p>{transparency.contributions}</p><h2 id="competing-interests">Declaration of competing interest</h2><p>{transparency.competing}</p><h2 id="acknowledgments">Acknowledgments</h2><p>{transparency.acknowledgements}</p><h2 id="data-availability">Data availability</h2><p>{transparency.data}</p></section>
    <section id="appendix" className="research-section"><span className="section-number">A</span><h2>Modeling the increase in strengthening between composition 1 and composition 2</h2><p>The appendix evaluates strengthening from Cr and Nb in the Ni-rich dendrites. In equation A.1, <i>n</i> equals 1/2, <i>cᵢ</i> is the concentration of element <i>i</i>, and <i>kᵢ</i> is its strengthening constant.</p><div id="equation-a1" className="equation" dangerouslySetInnerHTML={{ __html: strengthening }} /><p>Using k<sub>Cr</sub> = 337 MPa/(at. frac)<sup>1/2</sup> and k<sub>Nb</sub> = 1183 MPa/(at. frac)<sup>1/2</sup>, the calculated Δσ values were 86 MPa for composition 1 and 109 MPa for composition 2.</p><div id="equation-a2" className="equation" dangerouslySetInnerHTML={{ __html: hardness }} /><p>The source reports a calculated microhardness increase of 81%, compared with the experimentally measured increase of 64%.</p><Discussion readingMode="researcher" contextType="equation" contextId="equation-a1" collapsible description="Discuss the appendix strengthening model or its assumptions." /></section>
    <section id="references" className="research-section references"><span className="section-number">R</span><h2>References</h2><p className="verification-note"><AlertTriangle /> Bibliographic text was normalized from the PDF. Verify punctuation and special characters against the original PDF before reuse.</p><ol>{references.map((reference) => <li key={reference.slice(0, 25)}>{reference.replace(/^\[\d+\]\s*/, "")}</li>)}</ol></section>
  </div>;
}
