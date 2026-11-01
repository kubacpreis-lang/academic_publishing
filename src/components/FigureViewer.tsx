"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Download, ExternalLink, Fullscreen, Maximize2, Minus, Plus, RotateCcw, X } from "lucide-react";
import { figures } from "@/content/paper";
import { Discussion } from "./Discussion";

export function FigureViewer({ number, page, caption, enableDiscussion = false }: { number: number; page: number; caption: string; enableDiscussion?: boolean }) {
  const [open, setOpen] = useState(false);
  const [currentNumber, setCurrentNumber] = useState(number);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const modal = useRef<HTMLDivElement>(null);
  const index = figures.findIndex((figure) => figure[0] === currentNumber);
  const current = figures[index] ?? [number, page, caption];
  const src = `/figures/figure-${current[0]}.png`;
  const reset = useCallback(() => { setZoom(1); setOffset({ x: 0, y: 0 }); }, []);
  const changeFigure = useCallback((direction: -1 | 1) => {
    const next = (index + direction + figures.length) % figures.length;
    setCurrentNumber(figures[next][0]); reset();
  }, [index, reset]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButton.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
      if (event.key === "ArrowLeft") changeFigure(-1);
      if (event.key === "ArrowRight") changeFigure(1);
      if (event.key === "+" || event.key === "=") setZoom((value) => Math.min(4, value + 0.25));
      if (event.key === "-") setZoom((value) => Math.max(0.6, value - 0.25));
      if (event.key === "0") reset();
    };
    document.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = previousOverflow; document.removeEventListener("keydown", onKey); opener.current?.focus(); };
  }, [open, changeFigure, reset]);

  const openViewer = () => { setCurrentNumber(number); reset(); setOpen(true); };
  return <figure className="science-figure" id={`figure-${number}`}>
    <button ref={opener} className="figure-image" onClick={openViewer} aria-label={`Explore figure ${number}`}>
      <img src={`/figures/figure-${number}.png`} alt={`Figure ${number}. ${caption}`} />
      <span><Maximize2 size={16} /> Explore figure</span>
    </button>
    <figcaption><b>Figure {number}</b> {caption}<span className="figure-links"><a href={`/figures/figure-${number}.png`} target="_blank">Original resolution <Download size={13} /></a><a href={`/original-paper.pdf#page=${page}`} target="_blank">Source page {page} <ExternalLink size={13} /></a></span></figcaption>
    {enableDiscussion && <Discussion readingMode="researcher" contextType="figure" contextId={`figure-${number}`} collapsible description={`Discuss the evidence, interpretation, or presentation of Figure ${number}.`} />}
    {open && <div ref={modal} className="lightbox" role="dialog" aria-modal="true" aria-label={`Figure ${current[0]} viewer`}>
      <div className="lightbox-bar"><strong>Figure {current[0]} <small>{index + 1} of {figures.length}</small></strong><div>
        <button onClick={() => setZoom((value) => Math.max(0.6, value - 0.25))} aria-label="Zoom out"><Minus /></button><span>{Math.round(zoom * 100)}%</span>
        <button onClick={() => setZoom((value) => Math.min(4, value + 0.25))} aria-label="Zoom in"><Plus /></button>
        <button onClick={reset} aria-label="Reset view"><RotateCcw /></button>
        <button onClick={() => modal.current?.requestFullscreen()} aria-label="Enter fullscreen"><Fullscreen /></button>
        <a href={src} target="_blank" aria-label="Open original-resolution image"><Download /></a>
        <a href={`/original-paper.pdf#page=${current[1]}`} target="_blank" aria-label="Open source page"><ExternalLink /></a>
        <button ref={closeButton} onClick={() => setOpen(false)} aria-label="Close"><X /></button>
      </div></div>
      <div className="lightbox-main"><button className="figure-step previous" onClick={() => changeFigure(-1)} aria-label="Previous figure"><ChevronLeft /></button>
        <div className="lightbox-stage" onWheel={(event) => { event.preventDefault(); setZoom((value) => Math.min(4, Math.max(0.6, value + (event.deltaY < 0 ? 0.15 : -0.15)))); }} onPointerDown={(event) => { drag.current = { x: event.clientX, y: event.clientY, ox: offset.x, oy: offset.y }; event.currentTarget.setPointerCapture(event.pointerId); }} onPointerMove={(event) => { if (drag.current) setOffset({ x: drag.current.ox + event.clientX - drag.current.x, y: drag.current.oy + event.clientY - drag.current.y }); }} onPointerUp={() => { drag.current = null; }}><img draggable={false} src={src} alt={`Figure ${current[0]}. ${current[2]}`} style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})` }} /></div>
        <button className="figure-step next" onClick={() => changeFigure(1)} aria-label="Next figure"><ChevronRight /></button></div>
      <div className="lightbox-caption"><p><b>Figure {current[0]}</b> {current[2]}</p><div className="lightbox-thumbs" aria-label="Figure navigator">{figures.map((figure) => <button key={figure[0]} className={figure[0] === current[0] ? "active" : ""} onClick={() => { setCurrentNumber(figure[0]); reset(); }} aria-label={`View figure ${figure[0]}`}><img src={`/figures/figure-${figure[0]}.png`} alt="" /><span>{figure[0]}</span></button>)}</div></div>
    </div>}
  </figure>;
}
