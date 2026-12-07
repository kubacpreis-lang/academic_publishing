"use client";

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import rawData from "@/content/figure4-data.json";
import rawMasks from "@/content/figure4-micrograph-masks.json";

type Path = { id: string; panel: string; composition: string; source: string; phases: string[][]; samples: number[][] };
type Selection = { temperature: number; fractions: number[]; phase: number; x: number; y: number };

const paths = (rawData as { paths: Path[] }).paths;
export type Figure4PathId = "A" | "B" | "C";
let lastFocusedFigure4Path: Figure4PathId | null = null;
export function focusFigure4Path(path: Figure4PathId) {
  lastFocusedFigure4Path = path;
  window.dispatchEvent(new CustomEvent("npi:focus-figure4", { detail: { path } }));
}
const plot = { left: 58, top: 18, width: 452, height: 282 };
const minTemperature = paths[0].samples[0][0];
const maxTemperature = paths[0].samples.at(-1)![0];
const plotX = (temperature: number) => plot.left + (temperature - minTemperature) / (maxTemperature - minTemperature) * plot.width;

function interpolate(path: Path, temperature: number) {
  // All 120 source rows are present. Interpolate only between adjacent 10 °C
  // samples (including path B's 1136.85–1166.85 °C transition), never outside
  // the measured 906.85–2096.85 °C interval. The plotted area uses the same lines.
  const samples = path.samples;
  if (temperature < samples[0][0] || temperature > samples.at(-1)![0]) return null;
  let upper = samples.findIndex((sample) => sample[0] >= temperature);
  if (upper < 0) upper = samples.length - 1;
  const lower = Math.max(0, upper - 1);
  const first = samples[lower];
  const second = samples[upper];
  const weight = first === second ? 0 : (temperature - first[0]) / (second[0] - first[0]);
  return path.phases.map((_, index) => first[index + 1] + (second[index + 1] - first[index + 1]) * weight);
}

function inspect(path: Path, x: number, y: number): Selection | null {
  if (x < plot.left || x > plot.left + plot.width || y < plot.top || y > plot.top + plot.height) return null;
  const temperature = minTemperature + (x - plot.left) / plot.width * (maxTemperature - minTemperature);
  const fractions = interpolate(path, temperature);
  if (!fractions) return null;
  const fractionLevel = 1 - (y - plot.top) / plot.height;
  let bottom = 0;
  let phase = fractions.length - 1;
  for (let index = 0; index < fractions.length; index += 1) {
    bottom += fractions[index];
    if (fractionLevel <= bottom + 1e-6) { phase = index; break; }
  }
  return { temperature, fractions, phase, x, y };
}

function phaseArea(path: Path, phase: number) {
  const bottom = (sample: number[]) => sample.slice(1, phase + 1).reduce((sum, value) => sum + value, 0);
  const y = (fraction: number) => plot.top + (1 - fraction) * plot.height;
  const upperEdge = path.samples.map((sample) => `${plotX(sample[0])},${y(bottom(sample) + sample[phase + 1])}`);
  const lowerEdge = path.samples.toReversed().map((sample) => `${plotX(sample[0])},${y(bottom(sample))}`);
  return `M${upperEdge.join("L")}L${lowerEdge.join("L")}Z`;
}

function PhasePlot({ path }: { path: Path }) {
  const shell = useRef<HTMLDivElement>(null);
  const tooltip = useRef<HTMLDivElement>(null);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [tooltipPosition, setTooltipPosition] = useState({ left: 0, top: 0 });
  const [keyboardPoint, setKeyboardPoint] = useState({ x: plot.left + plot.width / 2, y: plot.top + plot.height / 2 });

  useLayoutEffect(() => {
    if (!selection || !shell.current || !tooltip.current) return;
    const container = shell.current;
    const bubble = tooltip.current;
    const place = () => {
      const x = selection.x / 530 * container.clientWidth;
      const y = selection.y / 350 * container.clientHeight;
      const left = Math.max(6, Math.min(x + 12, container.clientWidth - bubble.offsetWidth - 6));
      const top = Math.max(6, Math.min(y + 12, container.clientHeight - bubble.offsetHeight - 6));
      setTooltipPosition({ left, top });
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(container);
    observer.observe(bubble);
    return () => observer.disconnect();
  }, [selection]);

  const onPointer = (event: PointerEvent<SVGSVGElement>) => {
    const svg = event.currentTarget;
    const matrix = svg.getScreenCTM();
    if (!matrix) return;
    const point = svg.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    const local = point.matrixTransform(matrix.inverse());
    setSelection(inspect(path, local.x, local.y));
  };
  const onKey = (event: KeyboardEvent<SVGSVGElement>) => {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    const next = {
      x: Math.max(plot.left + 1, Math.min(plot.left + plot.width - 1, keyboardPoint.x + (event.key === "ArrowLeft" ? -4 : event.key === "ArrowRight" ? 4 : 0))),
      y: Math.max(plot.top + 1, Math.min(plot.top + plot.height - 1, keyboardPoint.y + (event.key === "ArrowUp" ? -8 : event.key === "ArrowDown" ? 8 : 0))),
    };
    setKeyboardPoint(next);
    setSelection(inspect(path, next.x, next.y));
  };

  return <div className="figure4-chart" ref={shell}>
    <svg viewBox="0 0 530 350" role="application" tabIndex={0} aria-label={`Solidification path ${path.id} phase fractions. Hover, tap or use arrow keys to inspect one phase at a time.`} onPointerMove={onPointer} onPointerDown={onPointer} onPointerLeave={(event) => { if (event.pointerType === "mouse") setSelection(null); }} onFocus={() => setSelection(inspect(path, keyboardPoint.x, keyboardPoint.y))} onBlur={() => setSelection(null)} onKeyDown={onKey}>
      <rect x={plot.left} y={plot.top} width={plot.width} height={plot.height} fill="#fff" />
      {[0, .2, .4, .6, .8, 1].map((value) => <g key={value}><line x1={plot.left - 4} x2={plot.left} y1={plot.top + plot.height * (1 - value)} y2={plot.top + plot.height * (1 - value)} stroke="#222" /><text x={plot.left - 8} y={plot.top + plot.height * (1 - value) + 4} textAnchor="end">{value.toFixed(1)}</text></g>)}
      {[1000, 1200, 1400, 1600, 1800, 2000].map((value) => <g key={value}><line x1={plotX(value)} x2={plotX(value)} y1={plot.top + plot.height} y2={plot.top + plot.height + 4} stroke="#222" /><text x={plotX(value)} y={plot.top + plot.height + 19} textAnchor="middle">{value}</text></g>)}
      {path.phases.map(([name, color], index) => <path key={name} className="figure4-phase-region" data-phase={name} d={phaseArea(path, index)} fill={color} stroke={color} strokeWidth="0.4" />)}
      <rect x={plot.left} y={plot.top} width={plot.width} height={plot.height} fill="none" stroke="#333" strokeWidth="1" pointerEvents="none" />
      <text className="figure4-axis-title" x={plot.left + plot.width / 2} y="344" textAnchor="middle">Temperature [°C]</text>
      <text className="figure4-axis-title" transform="translate(14 159) rotate(-90)" textAnchor="middle">Phase amount [vol. frac.]</text>
    </svg>
    {selection && <div className="figure4-tooltip" ref={tooltip} role="status" style={{ left: tooltipPosition.left, top: tooltipPosition.top }}>
      <strong>{selection.temperature.toFixed(1)} °C</strong>
      <div className="figure4-tooltip-list"><div className="active"><span className="figure4-phase-swatch" style={{ background: path.phases[selection.phase][1] }} /><span>{path.phases[selection.phase][0]}</span><b>{(selection.fractions[selection.phase] * 100).toFixed(1)}%</b></div></div>
    </div>}
  </div>;
}

const micrographs: Record<string, { panel: string; width: number; height: number }> = {
  A: { panel: "b", width: 841, height: 635 },
  B: { panel: "d", width: 850, height: 638 },
  C: { panel: "f", width: 852, height: 643 },
};

type Mask = { width: number; height: number; rows: number[][][] };
type MicrographSelection = { x: number; y: number; region: number; keyboard: boolean };
const masks = (rawMasks as unknown as { panels: Record<string, Mask> }).panels;
const regionNames: Record<string, Record<number, string>> = {
  B: { 1: "Cu-deprived phase", 2: "Cu-rich phase" },
  C: { 1: "Cu-deprived island with brittle phases", 2: "Cu-rich phase" },
};
const keyboardLandmarks: Record<string, { yellow: [number, number]; reddish: [number, number] }> = {
  B: { yellow: [280 / 850, 150 / 638], reddish: [470 / 850, 320 / 638] },
  C: { yellow: [150 / 852, 300 / 643], reddish: [400 / 852, 480 / 643] },
};

function maskedRegion(mask: Mask, x: number, y: number) {
  if (x < 0 || x >= 1 || y < 0 || y >= 1) return 0;
  const pixelX = Math.floor(x * mask.width);
  const runs = mask.rows[Math.floor(y * mask.height)];
  let low = 0;
  let high = runs.length - 1;
  while (low <= high) {
    const middle = (low + high) >> 1;
    const [start, end, region] = runs[middle];
    if (pixelX < start) high = middle - 1;
    else if (pixelX >= end) low = middle + 1;
    else return region;
  }
  return 0;
}

export function Figure4Micrograph({ pathId, showPanelLabel = true, showInteractionCue = true }: { pathId: string; showPanelLabel?: boolean; showInteractionCue?: boolean }) {
  const { panel, width, height } = micrographs[pathId];
  const shell = useRef<HTMLDivElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const [selection, setSelection] = useState<MicrographSelection | null>(null);
  const [tooltipPosition, setTooltipPosition] = useState({ left: 0, top: 0 });
  const [keyboardPoint, setKeyboardPoint] = useState<[number, number]>(pathId === "A" ? [0, 0] : keyboardLandmarks[pathId].yellow);
  const mask = masks[pathId];

  useLayoutEffect(() => {
    if (!selection?.region || !shell.current || !bubble.current) return;
    const container = shell.current;
    const tooltip = bubble.current;
    const place = () => {
      const left = Math.max(6, Math.min(selection.x * container.clientWidth + 13, container.clientWidth - tooltip.offsetWidth - 6));
      const top = Math.max(6, Math.min(selection.y * container.clientHeight + 13, container.clientHeight - tooltip.offsetHeight - 6));
      setTooltipPosition({ left, top });
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(container);
    observer.observe(tooltip);
    return () => observer.disconnect();
  }, [selection]);

  const inspectPointer = (event: PointerEvent<HTMLDivElement>) => {
    if (!mask) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    const region = maskedRegion(mask, x, y);
    setSelection(region ? { x, y, region, keyboard: false } : null);
  };
  const inspectKeyboard = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!mask || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    let [x, y] = keyboardPoint;
    if (event.key === "Home") [x, y] = keyboardLandmarks[pathId].yellow;
    else if (event.key === "End") [x, y] = keyboardLandmarks[pathId].reddish;
    else {
      x = Math.max(0, Math.min(.999, x + (event.key === "ArrowLeft" ? -24 / width : event.key === "ArrowRight" ? 24 / width : 0)));
      y = Math.max(0, Math.min(.999, y + (event.key === "ArrowUp" ? -24 / height : event.key === "ArrowDown" ? 24 / height : 0)));
    }
    setKeyboardPoint([x, y]);
    setSelection({ x, y, region: maskedRegion(mask, x, y), keyboard: true });
  };

  return <div className="figure4-micrograph-panel">
    {showPanelLabel && <span className="figure4-panel-label"><b>({panel})</b> Micrograph</span>}
    {mask && showInteractionCue && <span className="figure4-interaction-cue">Hover or tap a region to identify its phase</span>}
    <div className="figure4-micrograph" ref={shell} role={mask ? "application" : undefined} tabIndex={mask ? 0 : undefined} aria-label={mask ? `Panel (${panel}) micrograph. Hover or tap a region to identify it. Use arrow keys to inspect with a keyboard; Home selects bright yellow and End selects reddish.` : undefined} onPointerMove={(event) => { if (event.pointerType !== "touch") inspectPointer(event); }} onPointerDown={inspectPointer} onPointerLeave={(event) => { if (event.pointerType === "mouse") setSelection(null); }} onBlur={() => setSelection(null)} onKeyDown={inspectKeyboard}>
      <img src={`/figures/figure4-micrographs/solidification_path_${pathId}.png`} alt={`Unannotated micrograph for solidification path ${pathId}, panel (${panel})`} width={width} height={height} />
      {selection && (selection.region > 0 || selection.keyboard) && <span className={`figure4-region-marker${selection.region === 0 ? " uncertain" : ""}`} style={{ left: `${selection.x * 100}%`, top: `${selection.y * 100}%` }} aria-hidden="true" />}
      {selection?.region ? <div className="figure4-region-tooltip" ref={bubble} role="status" style={{ left: tooltipPosition.left, top: tooltipPosition.top }}>{regionNames[pathId][selection.region]}</div> : selection?.keyboard ? <span className="sr-only" role="status">No confidently identified phase at this position.</span> : null}
    </div>
  </div>;
}

export function InteractiveFigure4({ variant = "embedded" }: { variant?: "embedded" | "inspector" | "full" }) {
  const [focusedPath, setFocusedPath] = useState<Figure4PathId | null>(lastFocusedFigure4Path);
  useEffect(() => {
    const focus = (event: Event) => setFocusedPath((event as CustomEvent<{ path: Figure4PathId }>).detail.path);
    window.addEventListener("npi:focus-figure4", focus);
    return () => window.removeEventListener("npi:focus-figure4", focus);
  }, []);
  return <div className={`figure4-interactive figure4-${variant}`} aria-label="Interactive Figure 4 solidification plots">
    {paths.map((path) => <section id={variant === "embedded" ? `figure-4-path-${path.id.toLowerCase()}` : undefined} className={`figure4-path${focusedPath === path.id ? " highlighted" : ""}`} data-figure4-path={path.id} aria-label={`Solidification path ${path.id}${focusedPath === path.id ? ", highlighted from Figure 3" : ""}`} key={path.id}>
      <h3>Solidification path {path.id}: {path.composition}</h3>
      <div className="figure4-pair">
        <div><span className="figure4-panel-label"><b>({path.panel})</b> Phase fractions</span><PhasePlot path={path} /></div>
        <Figure4Micrograph pathId={path.id} />
      </div>
    </section>)}
  </div>;
}
