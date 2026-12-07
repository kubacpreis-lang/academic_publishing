"use client";

import { Button } from "@/components/ui/button";

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { figure3Data, type Figure3Diagram, type Figure3OverlayState } from "@/content/figure3";
import { focusFigure4Path, type Figure4PathId } from "./InteractiveFigure4";
import { useFigureExampleNavigation } from "./FigureExampleNavigation";
import { featuredPaperHref } from "@/content/features";

type Point = { x: number; y: number };
type Tooltip = { x: number; y: number; title: string; detail: string };

const markerColors = { green: "#15933d", yellow: "#f2df00", red: "#ed1717" } as const;
const solidificationColors = { A: "#78c86b", B: "#54b8d4", C: "#8b5fbf" } as const;
const publicSolidificationColors = { A: "#4f9f65", B: "#c84f55", C: "#8f2938" } as const;
const solidificationDescriptions = { A: "No Miscibility Gap", B: "Miscibility Gap, Dendritic", C: "Miscibility Gap, Islands" } as const;
const colorInset = .004;
const starRadius = 34;
const arrowTipExtension = 5;
const figure4Compositions: Array<{ id: Figure4PathId; composition: [number, number, number]; detail: string; panels: string }> = [
  { id: "A", composition: [20, 20, 60], detail: "60 wt.% Ni · 20 wt.% GRCop42 · 20 wt.% Inconel 718", panels: "Figure 4(a–b)" },
  { id: "B", composition: [40, 60, 0], detail: "40 wt.% GRCop42 · 60 wt.% Inconel 718", panels: "Figure 4(c–d)" },
  { id: "C", composition: [80, 20, 0], detail: "80 wt.% GRCop42 · 20 wt.% Inconel 718", panels: "Figure 4(e–f)" },
];

function verticesFor(diagram: Figure3Diagram): [Point, Point, Point] {
  return diagram.id === "grcop42-cu-ni"
    ? [{ x: .5, y: .13 }, { x: .12, y: .84 }, { x: .88, y: .84 }]
    : [{ x: .12, y: .16 }, { x: .88, y: .16 }, { x: .5, y: .84 }];
}

function position(composition: readonly number[], vertices: [Point, Point, Point]): Point {
  return {
    x: (composition[0] * vertices[0].x + composition[1] * vertices[1].x + composition[2] * vertices[2].x) / 100,
    y: (composition[0] * vertices[0].y + composition[1] * vertices[1].y + composition[2] * vertices[2].y) / 100,
  };
}

function insetVertices(vertices: [Point, Point, Point], amount: number): [Point, Point, Point] {
  const center = {
    x: vertices.reduce((sum, vertex) => sum + vertex.x, 0) / 3,
    y: vertices.reduce((sum, vertex) => sum + vertex.y, 0) / 3,
  };
  return vertices.map((vertex) => ({
    x: vertex.x + (center.x - vertex.x) * amount,
    y: vertex.y + (center.y - vertex.y) * amount,
  })) as [Point, Point, Point];
}

function barycentric(point: Point, vertices: [Point, Point, Point]): [number, number, number] | null {
  const [a, b, c] = vertices;
  const denominator = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y);
  const first = ((b.y - c.y) * (point.x - c.x) + (c.x - b.x) * (point.y - c.y)) / denominator;
  const second = ((c.y - a.y) * (point.x - c.x) + (a.x - c.x) * (point.y - c.y)) / denominator;
  const third = 1 - first - second;
  return first >= 0 && second >= 0 && third >= 0 ? [first, second, third] : null;
}

function nearestComposition(weights: [number, number, number]): [number, number, number] {
  const raw = weights.map((value) => Math.max(0, value * 100));
  const rounded = raw.map(Math.floor);
  const remainder = 100 - rounded.reduce((sum, value) => sum + value, 0);
  const order = raw.map((value, index) => ({ index, fraction: value - rounded[index] })).sort((a, b) => b.fraction - a.fraction);
  for (let index = 0; index < remainder; index += 1) rounded[order[index % 3].index] += 1;
  for (let index = 0; index < 3; index += 1) {
    if (rounded[index] !== 0) continue;
    const donor = rounded.indexOf(Math.max(...rounded));
    rounded[index] = 1;
    rounded[donor] -= 1;
  }
  return rounded as [number, number, number];
}

function compositionText(diagram: Figure3Diagram, composition: readonly number[]) {
  return composition.map((value, index) => `${value} wt.% ${diagram.components[index]}`).join(" · ");
}

function parseColor(color: string) {
  return [Number.parseInt(color.slice(1, 3), 16), Number.parseInt(color.slice(3, 5), 16), Number.parseInt(color.slice(5, 7), 16)] as const;
}

function svgPoint(point: Point): Point {
  return { x: point.x * 1000, y: point.y * 800 };
}

function sameComposition(first: readonly number[], second: readonly number[]) {
  return first.every((value, index) => value === second[index]);
}

function shortenSegment(start: Point, end: Point, startInset: number, endInset: number) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const length = Math.hypot(dx, dy) || 1;
  return {
    start: { x: start.x + (dx / length) * startInset, y: start.y + (dy / length) * startInset },
    end: { x: end.x - (dx / length) * endInset, y: end.y - (dy / length) * endInset },
  };
}

function outwardNormal(edgeStart: Point, edgeEnd: Point, center: Point): Point {
  const dx = edgeEnd.x - edgeStart.x;
  const dy = edgeEnd.y - edgeStart.y;
  const length = Math.hypot(dx, dy) || 1;
  let normal = { x: -dy / length, y: dx / length };
  const midpoint = { x: (edgeStart.x + edgeEnd.x) / 2, y: (edgeStart.y + edgeEnd.y) / 2 };
  if (normal.x * (center.x - midpoint.x) + normal.y * (center.y - midpoint.y) > 0) normal = { x: -normal.x, y: -normal.y };
  return normal;
}

function Diagram({ diagram, overlays, compact, publicMode }: { diagram: Figure3Diagram; overlays: Figure3OverlayState; compact: boolean; publicMode: boolean }) {
  const examples = useFigureExampleNavigation();
  const arrowId = `arrow-${diagram.id}-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const selectFigure4Path = examples?.selectFigure4Path ?? focusFigure4Path;
  const shell = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const tooltipElement = useRef<HTMLDivElement>(null);
  const vertices = useMemo(() => verticesFor(diagram), [diagram]);
  const colorVertices = useMemo(() => insetVertices(vertices, colorInset), [vertices]);
  const categoryLookup = useMemo(() => {
    const lookup = new Int16Array(10201).fill(-1);
    for (const [first, second, _third, category] of diagram.points) lookup[first * 101 + second] = category;
    return lookup;
  }, [diagram.points]);
  const [tooltip, setTooltip] = useState<Tooltip | null>(null);
  const [tooltipPosition, setTooltipPosition] = useState({ left: 0, top: 0 });
  const [probe, setProbe] = useState<Point | null>(null);
  const phaseClipPath = `polygon(${colorVertices.map((vertex) => `${vertex.x * 100}% ${vertex.y * 100}%`).join(", ")})`;

  const categoryAt = useCallback((composition: [number, number, number]) => {
    const index = categoryLookup[composition[0] * 101 + composition[1]];
    return figure3Data.categories[index] ?? figure3Data.categories[0];
  }, [categoryLookup]);

  const placeTooltip = useCallback(() => {
    const container = shell.current;
    const element = tooltipElement.current;
    if (!tooltip || !container || !element) return;
    const padding = 6;
    const offset = 10;
    const anchorX = tooltip.x * container.clientWidth;
    const anchorY = tooltip.y * container.clientHeight;
    const width = element.offsetWidth;
    const height = element.offsetHeight;
    let left = anchorX + offset;
    let top = anchorY + offset;
    if (left + width > container.clientWidth - padding) left = anchorX - width - offset;
    if (top + height > container.clientHeight - padding) top = anchorY - height - offset;
    left = Math.min(container.clientWidth - width - padding, Math.max(padding, left));
    top = Math.min(container.clientHeight - height - padding, Math.max(padding, top));
    setTooltipPosition((current) => current.left === left && current.top === top ? current : { left, top });
  }, [tooltip]);

  useLayoutEffect(placeTooltip, [placeTooltip]);
  useEffect(() => {
    if (!tooltip || !shell.current || !tooltipElement.current) return;
    const observer = new ResizeObserver(placeTooltip);
    observer.observe(shell.current);
    observer.observe(tooltipElement.current);
    return () => observer.disconnect();
  }, [placeTooltip, tooltip]);

  useEffect(() => {
    const element = shell.current;
    const target = canvas.current;
    if (!element || !target) return;
    let frame = 0;
    const draw = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const width = Math.max(1, Math.round(element.clientWidth));
        const height = Math.max(1, Math.round(element.clientHeight));
        const density = Math.min(window.devicePixelRatio || 1, 1.5);
        const pixelWidth = Math.round(width * density);
        const pixelHeight = Math.round(height * density);
        if (target.width !== pixelWidth || target.height !== pixelHeight) {
          target.width = pixelWidth;
          target.height = pixelHeight;
        }
        const scaledVertices = vertices.map((vertex) => ({ x: vertex.x * pixelWidth, y: vertex.y * pixelHeight })) as [Point, Point, Point];
        const scaledColorVertices = colorVertices.map((vertex) => ({ x: vertex.x * pixelWidth, y: vertex.y * pixelHeight })) as [Point, Point, Point];
        const image = new ImageData(pixelWidth, pixelHeight);
        const colors = figure3Data.categories.map((category) => parseColor(overlays.base === "solidification" ? (publicMode ? publicSolidificationColors : solidificationColors)[category.group] : category.color));
        for (let y = 0; y < pixelHeight; y += 1) {
          for (let x = 0; x < pixelWidth; x += 1) {
            const sample = { x: x + .5, y: y + .5 };
            if (!barycentric(sample, scaledColorVertices)) continue;
            const weights = barycentric(sample, scaledVertices);
            if (!weights) continue;
            const composition = nearestComposition(weights);
            const categoryIndex = categoryLookup[composition[0] * 101 + composition[1]];
            if (categoryIndex < 0) continue;
            const offset = (y * pixelWidth + x) * 4;
            const color = colors[categoryIndex];
            image.data[offset] = color[0];
            image.data[offset + 1] = color[1];
            image.data[offset + 2] = color[2];
            image.data[offset + 3] = 255;
          }
        }
        target.getContext("2d")?.putImageData(image, 0, 0);
      });
    };
    const observer = new ResizeObserver(draw);
    observer.observe(element);
    draw();
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [categoryLookup, colorVertices, overlays.base, publicMode, vertices]);

  const showPhaseAt = (point: Point) => {
    const weights = barycentric(point, vertices);
    if (!weights) { setTooltip(null); return; }
    const composition = nearestComposition(weights);
    const category = categoryAt(composition);
    const warning = publicMode && overlays.base === "solidification" && category.group !== "A" ? "Avoid due to miscibility gap · " : "";
    setTooltip({
      x: point.x,
      y: point.y,
      title: overlays.base === "solidification" ? `Solidification path ${category.group}` : category.label,
      detail: overlays.base === "solidification" ? `${warning}${category.label} · ${compositionText(diagram, composition)}` : compositionText(diagram, composition),
    });
  };
  const pointerPhase = (event: PointerEvent<HTMLDivElement>) => {
    if ((event.target as Element).closest(".experimental-marker, .transition-star, .gradient-path, .figure4-composition-marker")) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    showPhaseAt({ x: (event.clientX - bounds.left) / bounds.width, y: (event.clientY - bounds.top) / bounds.height });
  };
  const keyboardExplore = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!event.key.startsWith("Arrow")) return;
    event.preventDefault();
    const current = probe ?? position([34, 33, 33], vertices);
    const step = event.shiftKey ? .05 : .025;
    const next = {
      x: Math.min(.95, Math.max(.05, current.x + (event.key === "ArrowRight" ? step : event.key === "ArrowLeft" ? -step : 0))),
      y: Math.min(.95, Math.max(.05, current.y + (event.key === "ArrowDown" ? step : event.key === "ArrowUp" ? -step : 0))),
    };
    if (!barycentric(next, vertices)) return;
    setProbe(next);
    showPhaseAt(next);
  };
  const showItem = (point: Point, title: string, detail: string) => setTooltip({ x: point.x, y: point.y, title, detail });
  const gridValues = [20, 40, 60, 80];
  const centerSvg = svgPoint(position([100 / 3, 100 / 3, 100 / 3], vertices));

  return <section className={`ternary-diagram${compact ? " compact" : ""}`} aria-label={`${diagram.title} ternary phase diagram`}>
    <h3>{diagram.title}</h3>
    <div ref={shell} className="ternary-plot" role="application" tabIndex={0} aria-label={`Explore ${diagram.title} CALPHAD results. Use the pointer or arrow keys.`} onPointerMove={pointerPhase} onPointerDown={pointerPhase} onPointerLeave={() => setTooltip(null)} onFocus={(event) => { if (event.target !== event.currentTarget) return; const center = position([34, 33, 33], vertices); setProbe(center); showPhaseAt(center); }} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) { setProbe(null); setTooltip(null); } }} onKeyDown={keyboardExplore}>
      <canvas ref={canvas} aria-hidden="true" style={{ clipPath: phaseClipPath }} />
      <svg viewBox="0 0 1000 800" role="group" aria-label={`${diagram.title} data overlays`}>
        <defs><marker id={arrowId} markerWidth="30" markerHeight="26" viewBox="0 0 7 6" refX="6" refY="3" markerUnits="userSpaceOnUse" orient="auto"><path d="M0,0 L0,6 L7,3 z" fill="#ed6b2d" /></marker></defs>
        {gridValues.flatMap((value) => [0, 1, 2].map((fixed) => {
          const remaining = 100 - value;
          const start = [0, 0, 0]; const end = [0, 0, 0];
          start[fixed] = value; end[fixed] = value;
          start[(fixed + 1) % 3] = remaining; end[(fixed + 2) % 3] = remaining;
          const first = position(start, vertices); const second = position(end, vertices);
          return <line key={`${fixed}-${value}`} x1={first.x * 1000} y1={first.y * 800} x2={second.x * 1000} y2={second.y * 800} className="ternary-grid-line" />;
        }))}
        <polygon points={vertices.map((vertex) => `${vertex.x * 1000},${vertex.y * 800}`).join(" ")} className="ternary-border" />
        {overlays.gradient && diagram.gradient.paths.flatMap((path, pathIndex) => path.slice(1).map((point, segmentIndex) => {
          const start = position(path[segmentIndex], vertices); const end = position(point, vertices);
          const startSvg = svgPoint(start); const endSvg = svgPoint(end);
          const startStar = diagram.gradient.stars.find((star) => sameComposition(star.composition, path[segmentIndex]));
          const endStar = diagram.gradient.stars.find((star) => sameComposition(star.composition, point));
          const shortened = shortenSegment(startSvg, endSvg, startStar ? starRadius + 4 : 0, endStar ? starRadius + arrowTipExtension : 0);
          const approximate = diagram.id === "grcop42-in718-ni";
          const title = approximate ? "Approximate gradient path" : "Gradient path";
          const detail = `${compositionText(diagram, path[segmentIndex])} → ${compositionText(diagram, point)}`;
          const tooltipPoint = { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 };
          return <line key={`${pathIndex}-${segmentIndex}`} role="button" tabIndex={0} aria-label={`${title}. ${detail}`} x1={shortened.start.x} y1={shortened.start.y} x2={shortened.end.x} y2={shortened.end.y} data-end-star={endStar?.id} data-target-x={endStar ? endSvg.x : undefined} data-target-y={endStar ? endSvg.y : undefined} className={`gradient-path${approximate ? " approximate" : ""}`} markerEnd={`url(#${arrowId})`} onPointerEnter={() => showItem(tooltipPoint, title, detail)} onFocus={() => showItem(tooltipPoint, title, detail)} onClick={() => showItem(tooltipPoint, title, detail)} />;
        }))}
        {overlays.experimental && diagram.experimental.map((marker, index) => {
          const placed = position(marker.composition, vertices);
          return <g key={index} role="button" tabIndex={0} aria-label={`${marker.label}. ${compositionText(diagram, marker.composition)}`} className="experimental-marker" transform={`translate(${placed.x * 1000} ${placed.y * 800})`} onPointerEnter={() => showItem(placed, marker.label, compositionText(diagram, marker.composition))} onFocus={() => showItem(placed, marker.label, compositionText(diagram, marker.composition))} onClick={() => showItem(placed, marker.label, compositionText(diagram, marker.composition))}><circle r="11" fill={markerColors[marker.result]} /></g>;
        })}
        {diagram.id === "grcop42-in718-ni" && figure4Compositions.map((marker) => {
          const placed = position(marker.composition, vertices);
          const title = `Select solidification path ${marker.id}`;
          const detail = `${marker.detail} · ${examples ? "Selects a link to" : "Opens and highlights"} ${marker.panels}`;
          const publicDetail = marker.id === "A" ? `No Miscibility Gap · ${marker.detail}` : `Avoid due to miscibility gap · ${solidificationDescriptions[marker.id]} · ${marker.detail}`;
          const markerTitle = publicMode ? `Solidification path ${marker.id}` : title;
          const markerDetail = publicMode ? publicDetail : detail;
          const activate = (event: KeyboardEvent<SVGGElement>) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); event.stopPropagation(); if (publicMode) showItem(placed, markerTitle, markerDetail); else selectFigure4Path(marker.id); } };
          return <g key={marker.id} role="button" tabIndex={0} className="figure4-composition-marker" transform={`translate(${placed.x * 1000} ${placed.y * 800})`} aria-label={`${markerTitle}. ${markerDetail}`} onPointerEnter={() => showItem(placed, markerTitle, markerDetail)} onFocus={() => showItem(placed, markerTitle, markerDetail)} onClick={() => publicMode ? showItem(placed, markerTitle, markerDetail) : selectFigure4Path(marker.id)} onKeyDown={activate}><rect x="-26" y="-26" width="52" height="52" rx="7" /><text className="figure4-composition-id" y="10">{marker.id}</text>{!publicMode && <text className="figure4-composition-link-glyph" x="16" y="-11" aria-hidden="true">↗</text>}</g>;
        })}
        {overlays.gradient && diagram.gradient.stars.map((star) => {
          const placed = position(star.composition, vertices);
          return <g key={`${star.id}-${star.label}`} role="button" tabIndex={0} aria-label={`Transition ${star.id}. ${star.label}`} className="transition-star" transform={`translate(${placed.x * 1000} ${placed.y * 800})`} onPointerEnter={() => showItem(placed, `Transition ${star.id}`, star.label)} onFocus={() => showItem(placed, `Transition ${star.id}`, star.label)} onClick={() => showItem(placed, `Transition ${star.id}`, star.label)}><path d="M0,-34 L10,-11 L34,-11 L14,5 L22,30 L0,16 L-22,30 L-14,5 L-34,-11 L-10,-11 Z" /><text y="8">{star.id}</text></g>;
        })}
        {probe && <circle className="keyboard-probe" cx={probe.x * 1000} cy={probe.y * 800} r="10" />}
        {gridValues.flatMap((value) => [0, 1, 2].map((fixed) => {
          const tickComposition = [0, 0, 0]; tickComposition[fixed] = value; tickComposition[(fixed + 1) % 3] = 100 - value;
          const placedSvg = svgPoint(position(tickComposition, vertices));
          const normal = outwardNormal(svgPoint(vertices[fixed]), svgPoint(vertices[(fixed + 1) % 3]), centerSvg);
          return <text key={`tick-${fixed}-${value}`} className="ternary-tick" data-axis={fixed} data-value={value} x={placedSvg.x + normal.x * 36} y={placedSvg.y + normal.y * 36} dominantBaseline="middle">{value}</text>;
        }))}
        <text className="vertex-label" x={vertices[0].x * 1000} y={vertices[0].y * 800 - 24} textAnchor="middle">{diagram.components[0]}</text>
        <text className="vertex-label" x={vertices[1].x * 1000 - 12} y={vertices[1].y * 800 + (diagram.id === "grcop42-cu-ni" ? 42 : -24)} textAnchor="end">{diagram.components[1]}</text>
        <text className="vertex-label" x={vertices[2].x * 1000 + (diagram.id === "grcop42-cu-ni" ? 12 : 0)} y={vertices[2].y * 800 + 42} textAnchor={diagram.id === "grcop42-cu-ni" ? "start" : "middle"}>{diagram.components[2]}</text>
      </svg>
      {tooltip && <div ref={tooltipElement} className="ternary-tooltip" role="status" style={{ left: tooltipPosition.left, top: tooltipPosition.top }}><b>{tooltip.title}</b>{overlays.base === "solidification" && tooltip.title.startsWith("Solidification path ") ? <strong>{solidificationDescriptions[tooltip.title.at(-1) as keyof typeof solidificationDescriptions]}</strong> : null}<span>{tooltip.detail}</span></div>}
    </div>
  </section>;
}

export function InteractiveFigure3({ overlays, onChange, variant = "embedded", publicMode = false }: { overlays: Figure3OverlayState; onChange: (overlays: Figure3OverlayState) => void; variant?: "embedded" | "inspector" | "full"; publicMode?: boolean }) {
  const examples = useFigureExampleNavigation();
  const compact = variant === "inspector";
  const selectBase = (base: Figure3OverlayState["base"]) => onChange({ ...overlays, base });
  const changeBaseWithKeyboard = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const base = event.key === "ArrowLeft" || event.key === "Home" ? "phases" : "solidification";
    selectBase(base);
    event.currentTarget.querySelectorAll<HTMLButtonElement>("[role=radio]")[base === "phases" ? 0 : 1]?.focus();
  };
  return <div className={`figure3-interactive figure3-${variant}${publicMode ? " figure3-public" : ""}`} aria-label={publicMode ? "Interactive Figure 3 solidification-path map" : "Interactive Figure 3 CALPHAD phase maps"}>
    {!publicMode && <div className="figure3-controls">
      <div className="figure3-base-controls" role="radiogroup" aria-label="CALPHAD base view" onKeyDown={changeBaseWithKeyboard}>
        <Button type="button" role="radio" aria-checked={overlays.base === "phases"} className={overlays.base === "phases" ? "active" : ""} onClick={() => selectBase("phases")}>CALPHAD phases</Button>
        <Button type="button" role="radio" aria-checked={overlays.base === "solidification"} className={overlays.base === "solidification" ? "active" : ""} onClick={() => selectBase("solidification")}>CALPHAD solidification paths</Button>
      </div>
      <div className="figure3-overlay-controls" role="group" aria-label="Figure 3 overlays">
        <Button type="button" aria-pressed={overlays.experimental} className={overlays.experimental ? "active" : ""} onClick={() => onChange({ ...overlays, experimental: !overlays.experimental })}>Experimental results</Button>
        <Button type="button" aria-pressed={overlays.gradient} className={overlays.gradient ? "active" : ""} onClick={() => onChange({ ...overlays, gradient: !overlays.gradient })}>Gradient path</Button>
      </div>
    </div>}
    {publicMode ? <><p className="figure3-description">The maps group possible routes into three solidification behaviors. Select A, B, or C on the right map to inspect the route.</p><div className="public-path-key" aria-label="Solidification path key"><span className="path-a"><i />A <b>No miscibility gap</b></span><span className="path-b"><i />B <b>Avoid: dendritic miscibility gap</b></span><span className="path-c"><i />C <b>Avoid: island-forming miscibility gap</b></span></div></> : <p className="figure3-description">CALPHAD equilibrium results at the solidus. Switch between detailed phases and grouped solidification paths; add experimental and gradient overlays independently. <strong>{examples ? "Select A, B, or C to choose a link to the corresponding Figure 4 panels in the Researcher article." : "Select A, B, or C to view the corresponding phase-fraction plot and micrograph in Figure 4."}</strong>{examples?.figure4Path && <a className="figure-example-source-link" href={`${featuredPaperHref}?view=researcher#figure-4-path-${examples.figure4Path.toLowerCase()}`}>Open Figure 4, path {examples.figure4Path} in the Researcher article →</a>}</p>}
    <div className="ternary-diagram-grid">{figure3Data.diagrams.map((diagram) => <Diagram key={diagram.id} diagram={diagram} overlays={overlays} compact={compact} publicMode={publicMode} />)}</div>
  </div>;
}
