"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Download, ExternalLink, Fullscreen, Maximize2, Minus, Plus, RotateCcw, X } from "lucide-react";
import { getInteractiveFigure, isInteractiveFigure, normalizeFigurePanel, type FigurePanelId, type FigureViewMode } from "@/content/figure-panels";
import { defaultFigure3Overlays, type Figure3OverlayState } from "@/content/figure3";
import { figureImageSource, paper } from "@/content/paper";
import { FigureModeControl, FigurePanelNavigation } from "./FigurePanelControls";
import { InteractiveFigure3 } from "./InteractiveFigure3";
import { InteractiveFigure4 } from "./InteractiveFigure4";
import { InteractiveFigure5 } from "./InteractiveFigure5";
import { InteractiveFigure6 } from "./InteractiveFigure6";
import { InteractiveFigure7 } from "./InteractiveFigure7";
import { InteractiveFigure12 } from "./InteractiveFigure12";
import { InteractiveFigure13 } from "./InteractiveFigure13";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useFigureExampleNavigation } from "./FigureExampleNavigation";

type OpenFigureDetail = { number?: number; panel?: FigurePanelId; mode?: FigureViewMode; figure3Overlays?: Figure3OverlayState; figure5Gradient?: boolean; trigger?: HTMLButtonElement };

export function FigureViewerReference({ number, panel, children }: { number: number; panel?: FigurePanelId; children: React.ReactNode }) {
  return <button type="button" className="inline-reference" onClick={(event) => window.dispatchEvent(new CustomEvent<OpenFigureDetail>("npi:open-figure", { detail: { number, panel, mode: "interactive", trigger: event.currentTarget } }))}>{children}</button>;
}

export function FigureViewer({ number, page, caption, showPdfSource = false, panelRequest }: { number: number; page: number; caption: string; showPdfSource?: boolean; panelRequest?: { panel: FigurePanelId; request: number } }) {
  const examples = useFigureExampleNavigation();
  const interactiveFigure = getInteractiveFigure(number);
  const interactiveAvailable = isInteractiveFigure(number);
  const customInteractiveAvailable = interactiveAvailable && !interactiveFigure;
  const isFigure3 = number === 3;
  const isFigure4 = number === 4;
  const isFigure5 = number === 5;
  const isFigure6 = number === 6;
  const isFigure7 = number === 7;
  const isFigure12 = number === 12;
  const isFigure13 = number === 13;
  const [open, setOpen] = useState(false);
  const [viewMode, setViewMode] = useState<FigureViewMode>(interactiveAvailable ? "interactive" : "original");
  const [panel, setPanel] = useState<FigurePanelId>("a");
  const [figure3Overlays, setFigure3Overlays] = useState<Figure3OverlayState>(defaultFigure3Overlays);
  const [figure5Gradient, setFigure5Gradient] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const externalOpener = useRef<HTMLButtonElement | null>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const modal = useRef<HTMLDivElement>(null);
  const panelData = interactiveFigure?.panels.find((item) => item.id === panel);
  const interactiveMode = viewMode === "interactive" && Boolean(panelData);
  const figure3InteractiveMode = isFigure3 && viewMode === "interactive";
  const figure4InteractiveMode = isFigure4 && viewMode === "interactive";
  const figure5InteractiveMode = isFigure5 && viewMode === "interactive";
  const figure6InteractiveMode = isFigure6 && viewMode === "interactive";
  const figure7InteractiveMode = isFigure7 && viewMode === "interactive";
  const figure12InteractiveMode = isFigure12 && viewMode === "interactive";
  const figure13InteractiveMode = isFigure13 && viewMode === "interactive";
  const customInteractiveMode = figure3InteractiveMode || figure4InteractiveMode || figure5InteractiveMode || figure6InteractiveMode || figure7InteractiveMode || figure12InteractiveMode || figure13InteractiveMode;
  const src = interactiveMode ? panelData!.src : figureImageSource(number);
  const displayLabel = interactiveMode ? `Figure ${number}(${panel})` : `Figure ${number}`;
  const displayCaption = interactiveMode ? panelData!.description : caption;
  const reset = useCallback(() => { setZoom(1); setOffset({ x: 0, y: 0 }); }, []);
  useEffect(() => {
    if (!panelRequest) return;
    setPanel(panelRequest.panel); setViewMode("interactive"); reset();
  }, [panelRequest, reset]);
  useEffect(() => {
    if (!examples?.figure6Selection.request) return;
    if (number === 6) setViewMode("interactive");
    else setOpen(false);
  }, [examples?.figure6Selection.request, number]);

  const changePanel = useCallback((direction: -1 | 1) => {
    if (!interactiveFigure) return;
    const panelIndex = interactiveFigure.panels.findIndex((item) => item.id === panel);
    const next = interactiveFigure.panels[panelIndex + direction];
    if (next) { setPanel(next.id); reset(); }
  }, [interactiveFigure, panel, reset]);

  const openViewer = useCallback((trigger?: HTMLButtonElement | null, detail?: OpenFigureDetail) => {
    externalOpener.current = trigger ?? null;
    setViewMode(interactiveAvailable ? examples ? "interactive" : detail?.mode ?? viewMode : "original");
    setPanel(normalizeFigurePanel(detail?.panel ?? panel));
    if (isFigure3 && detail?.figure3Overlays) setFigure3Overlays(detail.figure3Overlays);
    if (isFigure5 && detail?.figure5Gradient !== undefined) setFigure5Gradient(detail.figure5Gradient);
    reset();
    setOpen(true);
  }, [interactiveAvailable, isFigure3, isFigure5, panel, reset, viewMode, Boolean(examples)]);

  useEffect(() => {
    if (examples) return;
    const focusFigure4 = (event: Event) => {
      if (number === 4) {
        const path = (event as CustomEvent<{ path: string }>).detail.path;
        setViewMode("interactive");
        window.setTimeout(() => document.querySelector<HTMLElement>(`#figure-4 [data-figure4-path="${path}"]`)?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" }), 0);
        window.history.replaceState(null, "", `#figure-4-path-${path.toLowerCase()}`);
      } else if (open) setOpen(false);
    };
    window.addEventListener("npi:focus-figure4", focusFigure4);
    return () => window.removeEventListener("npi:focus-figure4", focusFigure4);
  }, [number, open, examples]);

  useEffect(() => {
    if (examples) return;
    const onOpenFigure = (event: Event) => {
      const detail = (event as CustomEvent<OpenFigureDetail>).detail;
      if (detail?.number === number) openViewer(detail.trigger, detail);
    };
    window.addEventListener("npi:open-figure", onOpenFigure);
    return () => window.removeEventListener("npi:open-figure", onOpenFigure);
  }, [number, openViewer, examples]);

  useEffect(() => {
    if (examples) return;
    const focusFigure6 = () => {
      if (number === 6) {
        setViewMode("interactive");
        window.setTimeout(() => document.getElementById("figure-6")?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" }), 0);
        window.history.replaceState(null, "", "#figure-6");
      } else if (open) setOpen(false);
    };
    window.addEventListener("npi:focus-figure6", focusFigure6);
    return () => window.removeEventListener("npi:focus-figure6", focusFigure6);
  }, [number, open, examples]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButton.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
      if (interactiveMode && event.key === "ArrowLeft") { event.preventDefault(); changePanel(-1); }
      if (interactiveMode && event.key === "ArrowRight") { event.preventDefault(); changePanel(1); }
      if (event.key === "+" || event.key === "=") setZoom((value) => Math.min(4, value + 0.25));
      if (event.key === "-") setZoom((value) => Math.max(0.6, value - 0.25));
      if (event.key === "0") reset();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
      (externalOpener.current ?? opener.current)?.focus({ preventScroll: true });
      externalOpener.current = null;
    };
  }, [open, interactiveMode, changePanel, reset]);

  const chooseMode = (nextMode: FigureViewMode) => { setViewMode(examples ? "interactive" : nextMode); reset(); };
  const choosePanel = (nextPanel: FigurePanelId) => { setPanel(nextPanel); reset(); };
  const renderInteractive = (variant: "embedded" | "full") => figure3InteractiveMode ? <InteractiveFigure3 overlays={figure3Overlays} onChange={setFigure3Overlays} variant={variant} /> : figure4InteractiveMode ? <InteractiveFigure4 variant={variant} /> : figure5InteractiveMode ? <InteractiveFigure5 gradient={figure5Gradient} onChange={setFigure5Gradient} variant={variant} /> : figure6InteractiveMode ? <InteractiveFigure6 variant={variant} /> : figure7InteractiveMode ? <InteractiveFigure7 variant={variant} /> : figure12InteractiveMode ? <InteractiveFigure12 variant={variant} /> : <InteractiveFigure13 variant={variant} />;
  const layoutClass = number === 1 ? " compact-flow compact-half compact-figure1"
    : number === 2 ? " compact-flow compact-figure2"
      : number === 4 ? " compact-figure4"
        : number === 8 ? " compact-flow compact-half compact-figure8"
          : [9, 11].includes(number) ? " compact-flow compact-vertical"
            : number === 12 ? " compact-flow compact-figure12"
              : "";

  const embeddedFrame = <>
    {interactiveAvailable && (!examples || customInteractiveAvailable) && <div className="embedded-figure-toolbar">
      {!examples && <strong>{displayLabel}</strong>}
      {!examples && <FigureModeControl figureNumber={number} mode={viewMode} onChange={chooseMode} />}
      {customInteractiveAvailable && <button ref={opener} className="embedded-open-viewer" onClick={(event) => openViewer(event.currentTarget, { number, mode: viewMode, figure3Overlays, figure5Gradient })} aria-label={`Explore figure ${number}`}><Maximize2 size={16} /> Full viewer</button>}
    </div>}
    {customInteractiveMode ? <div className="figure3-embedded-shell">
      {renderInteractive("embedded")}
    </div> : <button ref={opener} className="figure-image" onClick={(event) => openViewer(event.currentTarget, { number, panel, mode: viewMode })} aria-label={customInteractiveAvailable ? `Open original figure ${number} in full viewer` : `Explore figure ${number}`}>
        <img src={src} alt={`${displayLabel}. ${displayCaption}`} />
        <span><Maximize2 size={16} /> Explore figure</span>
      </button>}
    {interactiveMode && <FigurePanelNavigation figureNumber={number} panel={panel} onChange={choosePanel} />}
  </>;

  return <figure className={`science-figure${layoutClass}`} id={`${examples ? `${examples.scope}-` : ""}figure-${number}`} data-interactive-figure={interactiveAvailable ? number : undefined}>
    {examples ? <div className="figure-example-frame">{embeddedFrame}</div> : embeddedFrame}
    <figcaption>{!examples && <b>{displayLabel}</b>} {displayCaption}{!examples && <span className="figure-links"><a href={figureImageSource(number)} target="_blank">Original resolution <Download size={13} /></a>{showPdfSource && <a href={paper.pdfUrl} target="_blank" rel="noopener noreferrer" aria-label={`Source page ${page} in publisher PDF (opens in a new tab)`}>Source page {page} <ExternalLink size={13} /></a>}</span>}</figcaption>
    {open && <Dialog open={open} onOpenChange={setOpen}><DialogContent ref={modal} showCloseButton={false} initialFocus={closeButton} finalFocus={() => externalOpener.current ?? opener.current} className="lightbox !top-0 !left-0 !max-w-none !translate-x-0 !translate-y-0 !gap-0 !rounded-none !p-0" aria-label={`Figure ${number} viewer`}>
      <DialogTitle className="sr-only">Figure {number} viewer</DialogTitle>
      <DialogDescription className="sr-only">{examples ? "Inspect this interactive figure, zoom, or return to the examples." : "Inspect this figure, switch its display mode, zoom, or return to the article."}</DialogDescription>
      <div className="lightbox-bar">
        <strong>{examples ? "Interactive figure" : displayLabel}</strong>
        {interactiveAvailable && !examples && <FigureModeControl figureNumber={number} mode={viewMode} onChange={chooseMode} />}
        <div className="lightbox-tools">
          <button onClick={() => setZoom((value) => Math.max(0.6, value - 0.25))} aria-label="Zoom out"><Minus /></button><span>{Math.round(zoom * 100)}%</span>
          <button onClick={() => setZoom((value) => Math.min(4, value + 0.25))} aria-label="Zoom in"><Plus /></button>
          <button onClick={reset} aria-label="Reset view"><RotateCcw /></button>
          <button onClick={() => modal.current?.requestFullscreen()} aria-label="Enter fullscreen"><Fullscreen /></button>
          {!examples && <a href={src} target="_blank" aria-label="Open displayed image at original resolution"><Download /></a>}
          {showPdfSource && !examples && <a href={paper.pdfUrl} target="_blank" rel="noopener noreferrer" aria-label={`Open publisher PDF (source page ${page}; opens in a new tab)`}><ExternalLink /></a>}
          <button ref={closeButton} onClick={() => setOpen(false)} aria-label="Close"><X /></button>
        </div>
      </div>
      <div className="lightbox-main">
        <div className="lightbox-panel-stage">
          <div className={`lightbox-stage${customInteractiveMode ? " figure3-lightbox-stage" : ""}`} data-figure-number={number} data-figure-mode={viewMode} data-figure-panel={interactiveMode ? panel : undefined} onWheel={(event) => { event.preventDefault(); setZoom((value) => Math.min(4, Math.max(0.6, value + (event.deltaY < 0 ? 0.15 : -0.15)))); }} onPointerDown={(event) => { if (zoom <= 1) return; drag.current = { x: event.clientX, y: event.clientY, ox: offset.x, oy: offset.y }; event.currentTarget.setPointerCapture(event.pointerId); }} onPointerMove={(event) => { if (drag.current) setOffset({ x: drag.current.ox + event.clientX - drag.current.x, y: drag.current.oy + event.clientY - drag.current.y }); }} onPointerUp={() => { drag.current = null; }}>
            {customInteractiveMode ? <div className="figure3-lightbox-transform" style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})` }}>{renderInteractive("full")}</div> : <img draggable={false} src={src} alt={`${displayLabel}. ${displayCaption}`} style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})` }} />}
          </div>
          {interactiveMode && <FigurePanelNavigation figureNumber={number} panel={panel} onChange={choosePanel} />}
        </div>
      </div>
      <div className="lightbox-caption"><p>{!examples && <b>{displayLabel}</b>} {displayCaption}</p></div>
    </DialogContent></Dialog>}
  </figure>;
}
