"use client";

import { useFigureExampleNavigation } from "./FigureExampleNavigation";

import { Button } from "@/components/ui/button";

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import rawData from "@/content/figure5-data.json";
import { focusFigure6, type Figure6PanelId } from "./InteractiveFigure6";

type Measurement = { composition: number[]; rawComposition: number[]; sourceTotal: number; hardness: number; xy: [number, number] };
type Dataset = { id: string; title: string; components: [string, string, string]; vertices: [[number, number], [number, number], [number, number]]; measurements: Measurement[]; triangles: number[][]; bands: Array<[number, Array<[number, number]>]> };
type Figure5Data = { valueRange: [number, number]; levels: number[]; palette: string[]; datasets: Dataset[] };
type Tip = { x: number; y: number; title: string; detail: string; note?: string; emphasis?: string; actionPanel?: Figure6PanelId };

const figure = rawData as unknown as Figure5Data;
// Figure 5 labels its left first star at 25/40/35, whereas Figure 3 uses
// 20/40/40 as an approximate transition. Both Figure 5 stars are CSV rows.
const figure5Gradients = {
  "grcop42-cu-ni": {
    paths: [[[25, 40, 35], [60, 40, 0], [100, 0, 0]]],
    stars: [
      { id: "1", composition: [25, 40, 35], label: "25 wt.% GRCop42, 40 wt.% Cu, 35 wt.% Ni", crossReference: "Figure 6, comp. 1", figure6Panel: "a" },
      { id: "2", composition: [60, 40, 0], label: "60 wt.% GRCop42, 40 wt.% Cu", crossReference: "Figure 6, comp. 3", figure6Panel: "c" },
    ],
  },
  "grcop42-in718-ni": {
    paths: [[[0, 100, 0], [60, 0, 40]]],
    stars: [{ id: "1", composition: [60, 0, 40], label: "Approximately 60 wt.% GRCop42, 40 wt.% Ni (Figure 5 dashed path)" }],
  },
} as const;
const geometry = { left: 90, right: 910, top: 70, bottom: 780, width: 820, height: 710 };
const svgPoint = ([x, y]: [number, number]) => [geometry.left + x * geometry.width, geometry.top + y * geometry.height] as const;
const compositionPoint = (dataset: Dataset, composition: readonly number[]) => svgPoint([
  composition.reduce((sum, value, index) => sum + value * dataset.vertices[index][0], 0) / 100,
  composition.reduce((sum, value, index) => sum + value * dataset.vertices[index][1], 0) / 100,
]);

function barycentric(point: [number, number], a: [number, number], b: [number, number], c: [number, number]) {
  const denominator = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
  if (Math.abs(denominator) < 1e-12) return null;
  const first = ((b[1] - c[1]) * (point[0] - c[0]) + (c[0] - b[0]) * (point[1] - c[1])) / denominator;
  const second = ((c[1] - a[1]) * (point[0] - c[0]) + (a[0] - c[0]) * (point[1] - c[1])) / denominator;
  const third = 1 - first - second;
  return first >= -1e-5 && second >= -1e-5 && third >= -1e-5 ? [first, second, third] : null;
}

function interpolatedAt(dataset: Dataset, x: number, y: number) {
  const point: [number, number] = [(x - geometry.left) / geometry.width, (y - geometry.top) / geometry.height];
  for (const triangle of dataset.triangles) {
    const [a, b, c] = triangle.map((index) => dataset.measurements[index]);
    const weights = barycentric(point, a.xy, b.xy, c.xy);
    if (!weights) continue;
    const hardness = weights[0] * a.hardness + weights[1] * b.hardness + weights[2] * c.hardness;
    const weightsAtVertices = barycentric(point, ...dataset.vertices);
    if (!weightsAtVertices) return null;
    return { hardness, composition: weightsAtVertices.map((weight) => weight * 100) };
  }
  return null; // The measured convex hull is the only supported region.
}

function compositionText(components: string[], values: number[]) {
  return components.map((name, index) => `${values[index].toFixed(1)} wt.% ${name}`).join(" · ");
}

function shorten(start: readonly [number, number], end: readonly [number, number], startInset: number, endInset: number) {
  const dx = end[0] - start[0];
  const dy = end[1] - start[1];
  const length = Math.hypot(dx, dy) || 1;
  return { start: [start[0] + dx / length * startInset, start[1] + dy / length * startInset],
    end: [end[0] - dx / length * endInset, end[1] - dy / length * endInset] };
}

function MicrohardnessPlot({ dataset, gradient, variant }: { dataset: Dataset; gradient: boolean; variant: "embedded" | "inspector" | "full" }) {
  const examples = useFigureExampleNavigation();
  const shell = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<Tip | null>(null);
  const [tipPosition, setTipPosition] = useState({ left: 0, top: 0 });
  const [keyboardPoint, setKeyboardPoint] = useState<[number, number]>([500, 450]);
  const [hiddenTicks, setHiddenTicks] = useState<number[]>([]);
  const clipId = useId().replaceAll(":", "");
  const arrowId = `${clipId}-arrow`;
  const diagram = figure5Gradients[dataset.id as keyof typeof figure5Gradients];
  const approximate = dataset.id === "grcop42-in718-ni";

  useLayoutEffect(() => {
    const plot = svg.current;
    if (!plot) return;
    let disposed = false;
    const update = () => {
      if (disposed) return;
      // SVG bounds share the same coordinate system at every viewer zoom.
      // Hidden text keeps its bounds so resizing can restore a number safely.
      const names = Array.from(plot.querySelectorAll<SVGTextElement>(".figure5-vertex"), (name) => name.getBBox());
      const collisions = Array.from(plot.querySelectorAll<SVGTextElement>(".figure5-ticks text")).flatMap((tick, index) => {
        const box = tick.getBBox();
        const overlaps = names.some((name) => box.x < name.x + name.width + 6 && box.x + box.width > name.x - 6 && box.y < name.y + name.height + 6 && box.y + box.height > name.y - 6);
        return overlaps ? [index] : [];
      });
      setHiddenTicks((previous) => previous.join(",") === collisions.join(",") ? previous : collisions);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(plot);
    document.fonts.ready.then(update);
    document.fonts.addEventListener("loadingdone", update);
    window.addEventListener("resize", update);
    return () => {
      disposed = true;
      observer.disconnect();
      document.fonts.removeEventListener("loadingdone", update);
      window.removeEventListener("resize", update);
    };
  }, [dataset.id]);

  useLayoutEffect(() => {
    if (!tip || !shell.current || !bubble.current) return;
    const container = variant === "inspector" ? shell.current.closest<HTMLElement>(".inspector-figure-stage") ?? shell.current : shell.current;
    const tooltip = bubble.current;
    const place = () => {
      let x = tip.x / 1000 * container.clientWidth;
      let y = tip.y / 850 * container.clientHeight;
      if (svg.current?.getScreenCTM()) {
        const point = svg.current.createSVGPoint();
        point.x = tip.x; point.y = tip.y;
        const screen = point.matrixTransform(svg.current.getScreenCTM()!);
        const bounds = container.getBoundingClientRect();
        x = screen.x - bounds.left;
        y = screen.y - bounds.top;
      }
      const gap = 18;
      const width = tooltip.offsetWidth;
      const height = tooltip.offsetHeight;
      const candidates = [
        { left: x + gap, top: y + gap },
        { left: x + gap, top: y - height - gap },
        { left: x - width - gap, top: y + gap },
        { left: x - width - gap, top: y - height - gap },
        { left: x - width / 2, top: y + gap },
        { left: x - width / 2, top: y - height - gap },
      ];
      const fits = (position: { left: number; top: number }) => position.left >= 6 && position.top >= 6 && position.left + width <= container.clientWidth - 6 && position.top + height <= container.clientHeight - 6;
      const clamped = candidates.map((candidate) => ({
        left: Math.max(6, Math.min(candidate.left, container.clientWidth - width - 6)),
        top: Math.max(6, Math.min(candidate.top, container.clientHeight - height - 6)),
      }));
      const best = candidates.find(fits) ?? clamped.find((candidate) => x < candidate.left - 9 || x > candidate.left + width + 9 || y < candidate.top - 9 || y > candidate.top + height + 9) ?? clamped[0];
      setTipPosition(best);
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(container);
    observer.observe(tooltip);
    window.addEventListener("scroll", place, true);
    return () => { observer.disconnect(); window.removeEventListener("scroll", place, true); };
  }, [tip, variant]);

  useEffect(() => { if (!gradient && tip && !tip.title.includes("microhardness")) setTip(null); }, [gradient, tip]);

  const measuredTip = (measurement: Measurement): Tip => {
    const [x, y] = svgPoint(measurement.xy);
    return { x, y, title: "Measured microhardness", detail: `${measurement.hardness.toFixed(2)} HV0.5 · ${compositionText(dataset.components, measurement.composition)}`,
      note: measurement.sourceTotal !== 100 ? `Source row totals ${measurement.sourceTotal} wt.%; composition normalized for plotting.` : undefined };
  };
  const onPointer = (event: PointerEvent<SVGSVGElement>) => {
    const target = event.target as Element;
    const matrix = event.currentTarget.getScreenCTM();
    if (!matrix) return;
    const point = event.currentTarget.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    const local = point.matrixTransform(matrix.inverse());
    const overlay = target.closest<SVGElement>("[data-tip-title]");
    if (overlay) { setTip({ x: local.x, y: local.y, title: overlay.dataset.tipTitle ?? "", detail: overlay.dataset.tipDetail ?? "", emphasis: overlay.dataset.tipEmphasis, actionPanel: overlay.dataset.tipPanel as Figure6PanelId | undefined }); return; }
    const sample = target.closest<SVGElement>("[data-sample-index]");
    if (sample) { setTip({ ...measuredTip(dataset.measurements[Number(sample.dataset.sampleIndex)]), x: local.x, y: local.y }); return; }
    const estimate = interpolatedAt(dataset, local.x, local.y);
    setTip(estimate ? { x: local.x, y: local.y, title: "Interpolated microhardness", detail: `${estimate.hardness.toFixed(1)} HV0.5 · ${compositionText(dataset.components, estimate.composition)}` } : null);
  };
  const onKey = (event: KeyboardEvent<SVGSVGElement>) => {
    if (event.target !== event.currentTarget) return;
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    const next: [number, number] = [Math.max(geometry.left, Math.min(geometry.right, keyboardPoint[0] + (event.key === "ArrowLeft" ? -18 : event.key === "ArrowRight" ? 18 : 0))),
      Math.max(geometry.top, Math.min(geometry.bottom, keyboardPoint[1] + (event.key === "ArrowUp" ? -18 : event.key === "ArrowDown" ? 18 : 0)))];
    setKeyboardPoint(next);
    const estimate = interpolatedAt(dataset, ...next);
    setTip(estimate ? { x: next[0], y: next[1], title: "Interpolated microhardness", detail: `${estimate.hardness.toFixed(1)} HV0.5 · ${compositionText(dataset.components, estimate.composition)}` } : null);
  };
  const showOverlayTip = (x: number, y: number, title: string, detail: string, emphasis?: string, actionPanel?: Figure6PanelId) => setTip({ x, y, title, detail, emphasis, actionPanel });
  const openFigure6Panel = (panel: Figure6PanelId) => {
    setTip(null);
    if (examples) examples.selectFigure6Panel(panel);
    else focusFigure6(panel);
  };
  const activateFigure6FromKeyboard = (event: KeyboardEvent<SVGGElement>, panel: Figure6PanelId) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    event.stopPropagation();
    openFigure6Panel(panel);
  };
  const grid = [20, 40, 60, 80];
  const gridLine = (start: [number, number, number], end: [number, number, number], key: string) => {
    const [x1, y1] = compositionPoint(dataset, start);
    const [x2, y2] = compositionPoint(dataset, end);
    return <line key={key} x1={x1} y1={y1} x2={x2} y2={y2} className="figure5-grid-line" />;
  };
  const borderPoints = dataset.vertices.map((vertex) => svgPoint(vertex).join(",")).join(" ");
  const pointsDown = dataset.id === "grcop42-in718-ni";
  return <div className="figure5-diagram">
    <h3>{dataset.title}</h3>
    <div className="figure5-plot" ref={shell}>
      <svg ref={svg} viewBox="0 0 1000 850" role="application" tabIndex={0} aria-label={`${dataset.title} microhardness. Hover or tap to inspect; use arrow keys for keyboard inspection. Focus a measured point for its source value.`} onPointerMove={onPointer} onPointerDown={onPointer} onFocus={(event) => { if (event.target !== event.currentTarget) return; const estimate = interpolatedAt(dataset, ...keyboardPoint); if (estimate) setTip({ x: keyboardPoint[0], y: keyboardPoint[1], title: "Interpolated microhardness", detail: `${estimate.hardness.toFixed(1)} HV0.5 · ${compositionText(dataset.components, estimate.composition)}` }); }} onBlur={(event) => { const next = event.relatedTarget as Node | null; if (!event.currentTarget.contains(next) && !bubble.current?.contains(next)) setTip(null); }} onKeyDown={onKey}>
        <defs><clipPath id={clipId}><polygon points={borderPoints} /></clipPath><marker id={arrowId} markerWidth="30" markerHeight="26" viewBox="0 0 7 6" refX="6" refY="3" markerUnits="userSpaceOnUse" orient="auto"><path d="M0,0 L0,6 L7,3 z" fill="#ed6b2d" /></marker></defs>
        <g clipPath={`url(#${clipId})`}>{dataset.bands.map(([band, polygon], index) => <polygon key={index} className="figure5-band" data-band={band} points={polygon.map(([x, y]) => svgPoint([x, y]).join(",")).join(" ")} fill={figure.palette[band]} stroke={figure.palette[band]} strokeWidth=".7" />)}</g>
        {grid.flatMap((value) => [gridLine([value, 100 - value, 0], [value, 0, 100 - value], `top-${value}`), gridLine([0, value, 100 - value], [100 - value, value, 0], `left-${value}`), gridLine([0, 100 - value, value], [100 - value, 0, value], `right-${value}`)])}
        <polygon points={borderPoints} className="figure5-border" />
        {grid.map((value, tickIndex) => {
          const sideY = (pointsDown ? geometry.top + value / 100 * geometry.height : geometry.bottom - value / 100 * geometry.height) + 6;
          const positions = [[geometry.left + value / 100 * geometry.width, pointsDown ? 55 : 806], [geometry.left + value / 200 * geometry.width - 50, sideY], [geometry.right - value / 200 * geometry.width + 50, sideY]];
          return <g key={`ticks-${value}`} className="figure5-ticks">{positions.map(([x, y], axis) => <text key={axis} x={x} y={y} visibility={hiddenTicks.includes(tickIndex * 3 + axis) ? "hidden" : "visible"}>{value}</text>)}</g>;
        })}
        {pointsDown ? <><text className="figure5-vertex" x="82" y="42" textAnchor="start">{dataset.components[0]}</text><text className="figure5-vertex" x="920" y="42" textAnchor="end">{dataset.components[1]}</text><text className="figure5-vertex" x="500" y="838" textAnchor="middle">{dataset.components[2]}</text></> : <><text className="figure5-vertex" x="500" y="42" textAnchor="middle">{dataset.components[0]}</text><text className="figure5-vertex" x="82" y="838" textAnchor="start">{dataset.components[1]}</text><text className="figure5-vertex" x="920" y="838" textAnchor="end">{dataset.components[2]}</text></>}
        {dataset.measurements.map((measurement, index) => {
          const [x, y] = svgPoint(measurement.xy);
          return <g key={index} data-sample-index={index} role="button" tabIndex={0} aria-label={`${measurement.hardness.toFixed(2)} HV0.5 measured at ${compositionText(dataset.components, measurement.composition)}`} onPointerEnter={() => setTip(measuredTip(measurement))} onFocus={() => setTip(measuredTip(measurement))} onClick={() => setTip(measuredTip(measurement))}><circle className="figure5-sample-hit" cx={x} cy={y} r="15" /><circle className="figure5-sample-dot" cx={x} cy={y} r="3.5" /></g>;
        })}
        {gradient && diagram.paths.flatMap((path, pathIndex) => path.slice(1).map((composition, segmentIndex) => {
          const startComposition = path[segmentIndex];
          const start = compositionPoint(dataset, startComposition);
          const end = compositionPoint(dataset, composition);
          const isStartStar = diagram.stars.some((star) => star.composition.every((value, index) => value === startComposition[index]));
          const isEndStar = diagram.stars.some((star) => star.composition.every((value, index) => value === composition[index]));
          const line = shorten(start, end, isStartStar ? 38 : 0, isEndStar ? 39 : 0);
          const title = approximate ? "Approximate gradient path" : "Gradient path";
          const x = (start[0] + end[0]) / 2;
          const y = (start[1] + end[1]) / 2;
          return <line key={`${pathIndex}-${segmentIndex}`} role="button" tabIndex={0} className={`gradient-path figure5-gradient-path${approximate ? " approximate" : ""}`} x1={line.start[0]} y1={line.start[1]} x2={line.end[0]} y2={line.end[1]} markerEnd={`url(#${arrowId})`} aria-label={title} data-tip-title={title} data-tip-detail="Composition path shown in Figure 5" onFocus={() => showOverlayTip(x, y, title, "Composition path shown in Figure 5")} onClick={() => showOverlayTip(x, y, title, "Composition path shown in Figure 5")} />;
        }))}
        {gradient && dataset.id === "grcop42-cu-ni" && (() => {
          const [x, y] = compositionPoint(dataset, [40, 40, 20]);
          const title = "Comp. 2";
          const detail = "40 wt.% GRCop42, 40 wt.% Cu, 20 wt.% Ni";
          return <g role="button" tabIndex={0} className="figure5-composition-marker" transform={`translate(${x} ${y})`} aria-label={`${title}. ${detail}. Figure 6, comp. 2`} data-tip-title={title} data-tip-detail={detail} data-tip-emphasis="Figure 6, comp. 2" data-tip-panel="b" onFocus={() => showOverlayTip(x, y, title, detail, "Figure 6, comp. 2", "b")} onClick={() => openFigure6Panel("b")} onKeyDown={(event) => activateFigure6FromKeyboard(event, "b")}><rect x="-16" y="-16" width="32" height="32" rx="2" /><text y="7">2</text></g>;
        })()}
        {gradient && diagram.stars.map((star) => {
          const [x, y] = compositionPoint(dataset, star.composition);
          const emphasis = "crossReference" in star ? star.crossReference : undefined;
          const actionPanel = "figure6Panel" in star ? star.figure6Panel : undefined;
          return <g key={star.id} role="button" tabIndex={0} className="figure5-transition-star" transform={`translate(${x} ${y})`} aria-label={`Transition ${star.id}. ${star.label}${emphasis ? `. ${emphasis}` : ""}`} data-tip-title={`Transition ${star.id}`} data-tip-detail={star.label} data-tip-emphasis={emphasis} data-tip-panel={actionPanel} onFocus={() => showOverlayTip(x, y, `Transition ${star.id}`, star.label, emphasis, actionPanel)} onClick={() => actionPanel ? openFigure6Panel(actionPanel) : showOverlayTip(x, y, `Transition ${star.id}`, star.label, emphasis)} onKeyDown={actionPanel ? (event) => activateFigure6FromKeyboard(event, actionPanel) : undefined}><path d="M0,-34 L10,-11 L34,-11 L14,5 L22,30 L0,16 L-22,30 L-14,5 L-34,-11 L-10,-11 Z" /><text y="8">{star.id}</text></g>;
        })}
      </svg>
      {tip && (() => {
        const tooltip = <div ref={bubble} className={`figure5-tooltip${tip.actionPanel ? " actionable" : ""}`} role="status" style={{ left: tipPosition.left, top: tipPosition.top }}><b>{tip.title}</b><span>{tip.detail}</span>{tip.emphasis && (tip.actionPanel ? <Button type="button" className="figure5-cross-reference" onPointerDown={(event) => event.stopPropagation()} onClick={() => openFigure6Panel(tip.actionPanel!)}>{tip.emphasis}</Button> : <strong>{tip.emphasis}</strong>)}{tip.note && <small>{tip.note}</small>}</div>;
        const stage = variant === "inspector" ? shell.current?.closest(".inspector-figure-stage") : null;
        return stage ? createPortal(tooltip, stage) : tooltip;
      })()}
    </div>
  </div>;
}

function ColorKey() {
  const ticks = figure.levels.filter((_, index) => index % 2 === 0);
  return <div className="figure5-key" aria-label="Vickers microhardness color key, 49 to 215 HV0.5">
    <strong>Vickers microhardness <span>[HV0.5]</span></strong>
    <div className="figure5-key-body"><div className="figure5-key-bar">{figure.palette.toReversed().map((color, index) => <span key={index} style={{ backgroundColor: color }} />)}</div><div className="figure5-key-ticks">{ticks.toReversed().map((value) => <span key={value}>{value.toFixed(1)}</span>)}</div></div>
  </div>;
}

export function InteractiveFigure5({ gradient, onChange, variant = "embedded" }: { gradient: boolean; onChange: (gradient: boolean) => void; variant?: "embedded" | "inspector" | "full" }) {
  return <div className={`figure5-interactive figure5-${variant}`} aria-label="Interactive Figure 5 microhardness">
    <div className="figure5-controls"><Button type="button" aria-pressed={gradient} className={gradient ? "active" : ""} onClick={() => onChange(!gradient)}>Gradient path</Button></div>
    <div className="figure5-layout"><div className="figure5-plots">{figure.datasets.map((dataset) => <MicrohardnessPlot key={dataset.id} dataset={dataset} gradient={gradient} variant={variant} />)}</div><ColorKey /></div>
    <p className="figure5-description">Hover or tap the color field for an interpolated value. Small points mark measured compositions. Arrow keys inspect the field; focus a point to read its measurement.</p>
  </div>;
}
