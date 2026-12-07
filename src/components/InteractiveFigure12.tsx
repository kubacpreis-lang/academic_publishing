"use client";

import { Button } from "@/components/ui/button";

import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import raw from "@/content/figure12-data.json";

type GeneratedPhaseMarker = { phase: string; symbol: "square" | "triangle" | "circle"; plane: string; nominalAngle: number; detectedAngle: number; detectedIntensity: number; sourceTrace: "joint" | "powder"; searchHalfWidth: number; prominence: number; meaningful: boolean };
type Panel = { label: string; joint: number[][]; powder: number[][]; displayMaximum: number; phaseMarkers: GeneratedPhaseMarker[] };
type Phase = { symbol: "square" | "triangle" | "circle"; positions: number[]; reflections: Array<{ angle: number; plane: string }>; panels: string[] };
type TraceSelection = { panel: number; trace: "joint" | "powder"; index: number; x: number; y: number };
type PhaseSelection = { panel: number; name: string; symbol: Phase["symbol"]; angle: number; detectedAngle: number; sourceTrace: "joint" | "powder"; plane: string; x: number; y: number };
const data = raw as unknown as { panels: Panel[]; phases: Record<string, Phase> };
const plot = { left: 155, right: 860, top: 18, height: 130, gap: 22 };
const xAt = (angle: number) => plot.left + (angle - 20) / 60 * (plot.right - plot.left);

export function InteractiveFigure12({ variant = "embedded" }: { variant?: "embedded" | "inspector" | "full" }) {
  const shell = useRef<HTMLDivElement>(null); const svg = useRef<SVGSVGElement>(null); const bubble = useRef<HTMLDivElement>(null);
  const [powder, setPowder] = useState(true); const [joint, setJoint] = useState(true); const [phaseIds, setPhaseIds] = useState(true);
  const [selection, setSelection] = useState<TraceSelection | null>(null);
  const [phaseSelection, setPhaseSelection] = useState<PhaseSelection | null>(null);
  const [keyboardAngle, setKeyboardAngle] = useState(44.5); const [keyboardTrace, setKeyboardTrace] = useState<"joint" | "powder">("joint");
  const [tip, setTip] = useState({ left: 0, top: 0 });
  const maxima = data.panels.map((panel) => panel.displayMaximum);
  const panelTop = (index: number) => plot.top + index * (plot.height + plot.gap);
  const yAt = (value: number, panel: number) => panelTop(panel) + plot.height - value / maxima[panel] * (plot.height - 12);
  const nearestIndex = (points: number[][], angle: number) => Math.max(0, Math.min(points.length - 1, Math.round((angle - 20) / .02)));
  const phaseAt = (panel: Panel, angle: number) => Object.entries(data.phases).find(([, phase]) => phase.panels.includes(panel.label) && phase.positions.some((position) => Math.abs(position - angle) <= .35))?.[0];

  useLayoutEffect(() => {
    const active = phaseSelection ?? selection;
    if (!active || !shell.current || !svg.current || !bubble.current) return;
    const p = svg.current.createSVGPoint(); p.x = active.x; p.y = active.y; const screen = p.matrixTransform(svg.current.getScreenCTM()!); const bounds = shell.current.getBoundingClientRect();
    setTip({ left: Math.max(6, Math.min(screen.x - bounds.left + 14, bounds.width - bubble.current.offsetWidth - 6)), top: Math.max(6, Math.min(screen.y - bounds.top + 14, bounds.height - bubble.current.offsetHeight - 6)) });
  }, [selection, phaseSelection]);

  const select = (panelIndex: number, trace: "joint" | "powder", angle: number) => {
    const points = data.panels[panelIndex][trace]; if (!points.length || (trace === "joint" ? !joint : !powder)) { setSelection(null); return; }
    const index = nearestIndex(points, angle); const row = points[index]; setSelection({ panel: panelIndex, trace, index, x: xAt(row[0]), y: yAt(row[1], panelIndex) });
  };
  const pointer = (event: PointerEvent<SVGSVGElement>) => {
    setPhaseSelection(null);
    const matrix = event.currentTarget.getScreenCTM(); if (!matrix) return; const p = event.currentTarget.createSVGPoint(); p.x = event.clientX; p.y = event.clientY; const local = p.matrixTransform(matrix.inverse());
    const panelIndex = Math.floor((local.y - plot.top) / (plot.height + plot.gap)); if (panelIndex < 0 || panelIndex >= data.panels.length || local.x < plot.left || local.x > plot.right) { setSelection(null); return; }
    const angle = 20 + (local.x - plot.left) / (plot.right - plot.left) * 60; const panel = data.panels[panelIndex];
    const options: Array<{ trace: "joint" | "powder"; distance: number }> = [];
    if (joint) { const index = nearestIndex(panel.joint, angle); options.push({ trace: "joint", distance: Math.abs(yAt(panel.joint[index][1], panelIndex) - local.y) }); }
    if (powder && panel.powder.length) { const index = nearestIndex(panel.powder, angle); options.push({ trace: "powder", distance: Math.abs(yAt(panel.powder[index][1], panelIndex) - local.y) }); }
    options.sort((a, b) => a.distance - b.distance); if (!options.length || options[0].distance > 22) { setSelection(null); return; } select(panelIndex, options[0].trace, angle);
  };
  const keyboard = (event: KeyboardEvent<SVGSVGElement>) => {
    if (!event.key.startsWith("Arrow")) return; event.preventDefault(); event.stopPropagation();
    const panel = selection?.panel ?? 0; let trace = keyboardTrace; let angle = keyboardAngle;
    if (event.key === "ArrowLeft") angle = Math.max(20, angle - .2); if (event.key === "ArrowRight") angle = Math.min(80, angle + .2);
    if (event.key === "ArrowUp" || event.key === "ArrowDown") trace = trace === "joint" && powder && data.panels[panel].powder.length ? "powder" : "joint";
    setKeyboardAngle(angle); setKeyboardTrace(trace); select(panel, trace, angle);
  };
  const controls = [["Powder feedstock", powder, setPowder], ["LDED joint", joint, setJoint], ["Phase identification", phaseIds, setPhaseIds]] as const;
  const selectedRow = selection ? data.panels[selection.panel][selection.trace][selection.index] : null;
  const selectedPhase = selection && phaseIds ? phaseAt(data.panels[selection.panel], selectedRow![0]) : undefined;
  const phaseMarkers = (panelIndex: number) => {
    const panel = data.panels[panelIndex];
    const markers = panel.phaseMarkers.map((marker) => ({ ...marker, name: marker.phase, phase: { symbol: marker.symbol },
      x: xAt(marker.detectedAngle), peakY: yAt(marker.detectedIntensity, panelIndex),
      y: Math.max(panelTop(panelIndex) + 10, yAt(marker.detectedIntensity, panelIndex) - 15) }));
    const placed: typeof markers = [];
    for (const marker of markers.toSorted((first, second) => second.y - first.y)) {
      let y = marker.y;
      for (const other of placed) if (Math.abs(marker.x - other.x) < 14 && Math.abs(y - other.y) < 17) y = other.y - 18;
      placed.push({ ...marker, y: Math.max(panelTop(panelIndex) + 10, y) });
    }
    return placed;
  };

  return <div className={`figure12-interactive figure12-${variant}`} aria-label="Interactive Figure 12 XRD patterns">
    <div className="scientific-figure-controls">{controls.map(([label, enabled, setter]) => <Button key={label} type="button" className={enabled ? "active" : ""} aria-pressed={enabled} onClick={() => { setter(!enabled); if (label === "Phase identification" && enabled) setPhaseSelection(null); }}>{label}</Button>)}</div>
    <div className="interactive-chart-shell" ref={shell}><svg ref={svg} viewBox="0 0 920 680" role="application" tabIndex={0} aria-label="XRD patterns. Hover a trace or use arrow keys to inspect. Focus a phase marker to identify its phase and reflection." onPointerMove={pointer} onPointerDown={pointer} onPointerLeave={(event) => { if (event.pointerType === "mouse") { setSelection(null); setPhaseSelection(null); } }} onFocus={(event) => { if (event.target === event.currentTarget) select(0, "joint", keyboardAngle); }} onKeyDown={keyboard}>
      {data.panels.map((panel, panelIndex) => <g key={panel.label} data-xrd-panel={panel.label}>
        <rect x={plot.left} y={panelTop(panelIndex)} width={plot.right - plot.left} height={plot.height} fill="#fff" stroke="#333" />
        {powder && panel.powder.length > 0 && <polyline className={`xrd-line powder${selection?.panel === panelIndex && selection.trace === "powder" ? " active" : ""}`} points={panel.powder.map((row) => `${xAt(row[0])},${yAt(row[1], panelIndex)}`).join(" ")} />}
        {joint && <polyline className={`xrd-line joint${selection?.panel === panelIndex && selection.trace === "joint" ? " active" : ""}`} points={panel.joint.map((row) => `${xAt(row[0])},${yAt(row[1], panelIndex)}`).join(" ")} />}
        <text className="xrd-panel-label" x={plot.left - 12} y={panelTop(panelIndex) + 27} textAnchor="end">{panel.label}</text>
        {phaseIds && phaseMarkers(panelIndex).map((marker) => {
          const active = phaseSelection?.panel === panelIndex && phaseSelection.name === marker.name && phaseSelection.angle === marker.nominalAngle;
          const sourceLabel = marker.sourceTrace === "joint" ? "LDED joint" : "powder feedstock";
          const choosePhase = () => { setSelection(null); setPhaseSelection({ panel: panelIndex, name: marker.name, symbol: marker.phase.symbol, angle: marker.nominalAngle, detectedAngle: marker.detectedAngle, sourceTrace: marker.sourceTrace, plane: marker.plane, x: marker.x, y: marker.y }); };
          return <g key={`${marker.name}-${marker.nominalAngle}`} role="button" tabIndex={0} className={`phase-marker ${marker.phase.symbol}${active ? " active" : ""}`} data-phase-marker={marker.name} data-plane={marker.plane} data-nominal-angle={marker.nominalAngle} data-detected-angle={marker.detectedAngle} data-source-trace={marker.sourceTrace} data-marker-x={marker.x} data-marker-y={marker.y} data-peak-y={marker.peakY} transform={`translate(${marker.x} ${marker.y})`} aria-label={`${marker.name} ${marker.plane} at approximately ${marker.nominalAngle} degrees 2 theta in ${panel.label}; detected ${sourceLabel} peak at ${marker.detectedAngle} degrees`} onPointerEnter={(event) => { event.stopPropagation(); choosePhase(); }} onPointerMove={(event) => event.stopPropagation()} onPointerDown={(event) => { event.stopPropagation(); choosePhase(); }} onPointerLeave={(event) => { if (event.pointerType === "mouse") setPhaseSelection(null); }} onFocus={choosePhase} onBlur={() => setPhaseSelection(null)}>
            <title>{`${marker.name} ${marker.plane} · nominal ${marker.nominalAngle}° 2θ · detected ${sourceLabel} peak ${marker.detectedAngle}° · ${panel.label}`}</title>
            {marker.phase.symbol === "square" ? <rect x="-6" y="-6" width="12" height="12" /> : marker.phase.symbol === "circle" ? <circle r="6" /> : <path d="M-7,-6 L7,-6 L0,7 Z" />}
          </g>;
        })}
      </g>)}
      {[20, 30, 40, 50, 60, 70, 80].map((value) => <g key={value}><line x1={xAt(value)} x2={xAt(value)} y1="626" y2="632" stroke="#222" /><text className="chart-tick" x={xAt(value)} y="646" textAnchor="middle">{value}</text></g>)}
      <text className="chart-axis-title" x={(plot.left + plot.right) / 2} y="676" textAnchor="middle">2θ [deg]</text><text className="chart-axis-title" x="24" y="320" transform="rotate(-90 24 320)" textAnchor="middle">Intensity [sqrt(counts)]</text>
      {selection && <circle className="interactive-probe" cx={selection.x} cy={selection.y} r="6" />}
    </svg>
    {phaseSelection ? <div ref={bubble} className="scientific-tooltip phase-identification-tooltip" role="status" style={tip}><b>{phaseSelection.name}</b><strong>{phaseSelection.plane}</strong><span>Published ID: approximately {phaseSelection.angle.toFixed(1)}° 2θ</span><span>Detected {phaseSelection.sourceTrace === "joint" ? "LDED joint" : "powder feedstock"} peak: {phaseSelection.detectedAngle.toFixed(2)}° 2θ</span><small>{data.panels[phaseSelection.panel].label}</small></div> : selection && selectedRow ? <div ref={bubble} className="scientific-tooltip" role="status" style={tip}><b>{data.panels[selection.panel].label}</b><span>{selection.trace === "joint" ? "LDED joint" : "Powder feedstock"}</span><strong>{selectedRow[0].toFixed(2)}° 2θ · {selectedRow[1].toFixed(2)} sqrt(counts)</strong>{selectedPhase && <small>{selectedPhase}</small>}</div> : null}
    </div>
  </div>;
}
