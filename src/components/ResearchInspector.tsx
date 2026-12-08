"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Download, ExternalLink, FileSearch, LocateFixed, Maximize2, Minus, Plus, RotateCcw, X } from "lucide-react";
import { citationByNumber } from "@/content/citations";
import { getInteractiveFigure, isInteractiveFigure, normalizeFigurePanel, type FigurePanelId, type FigureViewMode } from "@/content/figure-panels";
import { defaultFigure3Overlays, type Figure3OverlayState } from "@/content/figure3";
import { figureImageSource, figures, paper } from "@/content/paper";
import { FigureModeControl, FigurePanelNavigation } from "./FigurePanelControls";
import { InteractiveFigure3 } from "./InteractiveFigure3";
import { InteractiveFigure4 } from "./InteractiveFigure4";
import { InteractiveFigure5 } from "./InteractiveFigure5";
import { InteractiveFigure6 } from "./InteractiveFigure6";
import { InteractiveFigure7 } from "./InteractiveFigure7";
import { InteractiveFigure12 } from "./InteractiveFigure12";
import { InteractiveFigure13 } from "./InteractiveFigure13";

export type InspectorSelection =
  | { kind: "figure"; number: number; referenceText: string; panel?: FigurePanelId }
  | { kind: "citation"; number: number };

export function ResearchInspector({ selection, onClose }: {
  selection: InspectorSelection | null;
  onClose: () => void;
}) {
  return <aside className={`research-inspector${selection ? " has-selection" : ""}`} aria-label="Research figure and citation inspector">
    <header>
      <div><FileSearch /><span>Reading inspector</span></div>
      {selection && <button onClick={onClose} aria-label="Close reading inspector"><X /></button>}
    </header>
    <div className="inspector-announcement" aria-live="polite">{selection ? selection.kind === "figure" ? `Figure ${selection.number} selected` : `Reference ${selection.number} selected` : "Inspector ready"}</div>
    {!selection && <div className="inspector-empty"><FileSearch /><h2>Inspect evidence in context</h2><p>Select a figure or citation to inspect it while you read.</p></div>}
    {selection?.kind === "figure" && <FigureInspectorContent key={`${selection.number}-${selection.referenceText}-${selection.panel ?? "original"}`} selection={selection} />}
    {selection?.kind === "citation" && <CitationInspectorContent key={selection.number} number={selection.number} />}
  </aside>;
}

function FigureInspectorContent({ selection }: { selection: Extract<InspectorSelection, { kind: "figure" }> }) {
  const figure = figures.find((item) => item[0] === selection.number);
  const interactiveFigure = getInteractiveFigure(selection.number);
  const interactiveAvailable = isInteractiveFigure(selection.number);
  const isFigure3 = selection.number === 3;
  const isFigure4 = selection.number === 4;
  const isFigure5 = selection.number === 5;
  const isFigure6 = selection.number === 6;
  const isFigure7 = selection.number === 7;
  const isFigure12 = selection.number === 12;
  const isFigure13 = selection.number === 13;
  const [mode, setMode] = useState<FigureViewMode>(interactiveAvailable ? "interactive" : "original");
  const [panel, setPanel] = useState<FigurePanelId>(normalizeFigurePanel(selection.panel));
  const [figure3Overlays, setFigure3Overlays] = useState<Figure3OverlayState>(defaultFigure3Overlays);
  const [figure5Gradient, setFigure5Gradient] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const reset = useCallback(() => { setZoom(1); setOffset({ x: 0, y: 0 }); }, []);
  const changePanel = useCallback((direction: -1 | 1) => {
    if (!interactiveFigure) return;
    const index = interactiveFigure.panels.findIndex((item) => item.id === panel);
    const next = interactiveFigure.panels[index + direction];
    if (next) { setPanel(next.id); reset(); }
  }, [interactiveFigure, panel, reset]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!stage.current?.contains(document.activeElement)) return;
      if (event.key === "+" || event.key === "=") setZoom((value) => Math.min(4, value + 0.25));
      if (event.key === "-") setZoom((value) => Math.max(1, value - 0.25));
      if (event.key === "0") reset();
      if (mode === "interactive" && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
        event.preventDefault();
        changePanel(event.key === "ArrowLeft" ? -1 : 1);
        return;
      }
      if (zoom > 1 && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) {
        event.preventDefault();
        const step = event.shiftKey ? 40 : 16;
        setOffset((value) => ({
          x: value.x + (event.key === "ArrowLeft" ? step : event.key === "ArrowRight" ? -step : 0),
          y: value.y + (event.key === "ArrowUp" ? step : event.key === "ArrowDown" ? -step : 0),
        }));
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [changePanel, mode, reset, zoom]);

  if (!figure) return <div className="inspector-missing">Figure metadata is unavailable.</div>;
  const pointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (zoom <= 1) return;
    drag.current = { x: event.clientX, y: event.clientY, ox: offset.x, oy: offset.y };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const pointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (drag.current) setOffset({ x: drag.current.ox + event.clientX - drag.current.x, y: drag.current.oy + event.clientY - drag.current.y });
  };
  const pointerUp = () => { drag.current = null; };
  const panelData = interactiveFigure?.panels.find((item) => item.id === panel);
  const interactiveMode = mode === "interactive" && Boolean(panelData);
  const figure3InteractiveMode = isFigure3 && mode === "interactive";
  const figure4InteractiveMode = isFigure4 && mode === "interactive";
  const figure5InteractiveMode = isFigure5 && mode === "interactive";
  const figure6InteractiveMode = isFigure6 && mode === "interactive";
  const figure7InteractiveMode = isFigure7 && mode === "interactive";
  const figure12InteractiveMode = isFigure12 && mode === "interactive";
  const figure13InteractiveMode = isFigure13 && mode === "interactive";
  const customInteractiveMode = figure3InteractiveMode || figure4InteractiveMode || figure5InteractiveMode || figure6InteractiveMode || figure7InteractiveMode || figure12InteractiveMode || figure13InteractiveMode;
  const renderInteractive = () => figure3InteractiveMode ? <InteractiveFigure3 overlays={figure3Overlays} onChange={setFigure3Overlays} variant="inspector" /> : figure4InteractiveMode ? <InteractiveFigure4 variant="inspector" /> : figure5InteractiveMode ? <InteractiveFigure5 gradient={figure5Gradient} onChange={setFigure5Gradient} variant="inspector" /> : figure6InteractiveMode ? <InteractiveFigure6 variant="inspector" /> : figure7InteractiveMode ? <InteractiveFigure7 variant="inspector" /> : figure12InteractiveMode ? <InteractiveFigure12 variant="inspector" /> : <InteractiveFigure13 variant="inspector" />;
  const displaySource = interactiveMode ? panelData!.src : figureImageSource(selection.number);
  const displayLabel = interactiveMode ? `Figure ${selection.number}(${panel})` : `Figure ${selection.number}`;
  const openFullViewer = (trigger: HTMLButtonElement) => window.dispatchEvent(new CustomEvent("npi:open-figure", { detail: { number: selection.number, panel, mode, figure3Overlays, figure5Gradient, trigger } }));
  const jumpToFigure = () => {
    document.getElementById(`figure-${selection.number}`)?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
    window.history.replaceState(null, "", `#figure-${selection.number}`);
  };

  return <div className="figure-inspector-content">
    <div className="figure-inspector-scroll">
      <div className="inspector-title"><span>{selection.referenceText}</span><h2>{displayLabel}</h2></div>
      {interactiveAvailable && <FigureModeControl figureNumber={selection.number} mode={mode} onChange={(nextMode) => { setMode(nextMode); reset(); }} />}
      <div className="inspector-figure-tools" role="group" aria-label={`Figure ${selection.number} zoom controls`}>
      <button onClick={() => setZoom((value) => Math.max(1, value - 0.25))} aria-label="Zoom inspector figure out"><Minus /></button>
      <span>{Math.round(zoom * 100)}%</span>
      <button onClick={() => setZoom((value) => Math.min(4, value + 0.25))} aria-label="Zoom inspector figure in"><Plus /></button>
      <button onClick={reset} aria-label="Reset inspector figure"><RotateCcw /></button>
      </div>
      <div
      ref={stage}
      className={`inspector-figure-stage${zoom > 1 ? " zoomed" : ""}${customInteractiveMode ? " figure3-inspector-stage" : ""}${mode === "original" && [2, 9, 11, 12].includes(selection.number) ? " vertical-inspector-stage" : ""}`}
      tabIndex={0}
      onWheel={(event) => { event.preventDefault(); setZoom((value) => Math.min(4, Math.max(1, value + (event.deltaY < 0 ? 0.15 : -0.15)))); }}
      onPointerDown={pointerDown}
      onPointerMove={pointerMove}
      onPointerUp={pointerUp}
      onPointerCancel={pointerUp}
      aria-label={`Pan and zoom ${displayLabel}`}
      data-figure-mode={mode}
      data-figure-number={selection.number}
      data-figure-panel={interactiveMode ? panel : undefined}
      >{customInteractiveMode ? <div className="figure3-inspector-transform" style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})` }}>{renderInteractive()}</div> : <img draggable={false} src={displaySource} alt={`${displayLabel}. ${interactiveMode ? panelData!.description : figure[2]}`} style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})` }} />}</div>
      {interactiveMode && <FigurePanelNavigation figureNumber={selection.number} panel={panel} onChange={(nextPanel) => { setPanel(nextPanel); reset(); }} />}
      <p className="inspector-caption"><b>{displayLabel}</b> {interactiveMode ? panelData!.description : figure[2]}</p>
    </div>
    <div className="figure-inspector-footer">
      <div className="inspector-primary-actions">
        <button onClick={(event) => openFullViewer(event.currentTarget)}><Maximize2 /> Open full viewer</button>
        <button onClick={jumpToFigure}><LocateFixed /> Jump to figure</button>
      </div>
      <div className="inspector-source-links">
        <a href={figureImageSource(selection.number)} target="_blank" rel="noreferrer"><Download /> Original resolution</a>
        <a href={paper.pdfUrl} target="_blank" rel="noopener noreferrer" aria-label={`Source page ${figure[1]} in publisher PDF (opens in a new tab)`}><ExternalLink /> Source page {figure[1]}</a>
      </div>
    </div>
  </div>;
}

function CitationInspectorContent({ number }: { number: number }) {
  const citation = citationByNumber.get(number);
  if (!citation) return <div className="inspector-missing">Reference metadata is unavailable.</div>;
  const publication = [citation.container, citation.year, citation.volume && `Vol. ${citation.volume}`, citation.issue && `No. ${citation.issue}`, citation.pages && `pp. ${citation.pages}`].filter(Boolean).join(" · ");
  const jumpToReference = () => {
    document.getElementById(`reference-${number}`)?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
    window.history.replaceState(null, "", `#reference-${number}`);
  };
  return <div className="citation-inspector-content">
    <div className="inspector-title"><span>Reference [{number}]</span><h2>{citation.title}</h2></div>
    <p className="citation-authors">{citation.authors.length ? citation.authors.join(", ") : "Authors unavailable from the verified metadata source"}</p>
    <p className="citation-publication">{publication || "Publication details unavailable from the verified metadata source"}</p>
    <p className="citation-doi">{citation.doi ? `DOI: ${citation.doi}` : "DOI not available from the verified metadata source"}</p>
    <section className="citation-abstract"><h3>Abstract</h3>{citation.abstract
      ? <p>{citation.abstract}</p>
      : <p className="abstract-unavailable">Abstract not available from the verified metadata source.</p>}</section>
    <p className="citation-provenance">Metadata: {citation.metadataSource}{citation.abstractSource ? ` · Abstract: ${citation.abstractSource}` : ""} · Retrieved {citation.retrieved}</p>
    <div className="inspector-primary-actions">
      {citation.url && <a href={citation.url} target="_blank" rel="noreferrer"><ExternalLink /> DOI / publisher record</a>}
      <button onClick={jumpToReference}><LocateFixed /> Reference list entry</button>
    </div>
  </div>;
}
