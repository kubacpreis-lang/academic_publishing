"use client";

import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import raw from "@/content/figure13-data.json";
import { BuildDirectionSymbol } from "./ScientificChartSymbols";

type Panel = { id: string; label: string; xMax: number; samples: number[][]; regions: Array<[number, number, string]>; references: number[][]; referenceLegend?: string; axis: { distanceTicks: number[]; distanceUnit: string; buildDirection: "up" } };
const panels = (raw as unknown as { panels: Panel[] }).panels;
const colors: Record<string, string> = { "Inconel 718": "#c7c8c9", "Transition 1": "#c8c0a6", "Transition 2": "#ead486", GRCop42: "#ffe08a" };

function HardnessPanel({ panel }: { panel: Panel }) {
  const shell = useRef<HTMLDivElement>(null); const svg = useRef<SVGSVGElement>(null); const bubble = useRef<HTMLDivElement>(null);
  const plot = { left: 62, right: 475, top: 70, bottom: 600 };
  const yMax = Math.max(...panel.samples.map((row) => row[0]), ...panel.regions.map((row) => row[1]));
  const legendWords = panel.referenceLegend?.split(" ") ?? [];
  const legendLastWord = legendWords.at(-1) ?? "";
  const legendFirstLine = legendWords.slice(0, -1).join(" ");
  const xAt = (value: number) => plot.right - value / panel.xMax * (plot.right - plot.left);
  const yAt = (value: number) => plot.bottom - value / yMax * (plot.bottom - plot.top);
  const [selected, setSelected] = useState<number | null>(null); const [tip, setTip] = useState({ left: 0, top: 0 });
  useLayoutEffect(() => {
    if (selected === null || !shell.current || !svg.current || !bubble.current) return;
    const row = panel.samples[selected]; const point = svg.current.createSVGPoint(); point.x = xAt(row[1]); point.y = yAt(row[0]);
    const screen = point.matrixTransform(svg.current.getScreenCTM()!); const bounds = shell.current.getBoundingClientRect();
    setTip({ left: Math.max(6, Math.min(screen.x - bounds.left + 14, bounds.width - bubble.current.offsetWidth - 6)), top: Math.max(6, Math.min(screen.y - bounds.top + 14, bounds.height - bubble.current.offsetHeight - 6)) });
  }, [selected]);
  const inspect = (event: PointerEvent<SVGSVGElement>) => {
    const matrix = event.currentTarget.getScreenCTM(); if (!matrix) return; const p = event.currentTarget.createSVGPoint(); p.x = event.clientX; p.y = event.clientY;
    const local = p.matrixTransform(matrix.inverse()); let nearest = 0; let distance = Infinity;
    panel.samples.forEach((row, index) => { const value = Math.hypot(xAt(row[1]) - local.x, yAt(row[0]) - local.y); if (value < distance) { distance = value; nearest = index; } });
    setSelected(distance <= 32 ? nearest : null);
  };
  const key = (event: KeyboardEvent<SVGSVGElement>) => { if (!["ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return; event.preventDefault(); const current = selected ?? 0; setSelected(event.key === "Home" ? 0 : event.key === "End" ? panel.samples.length - 1 : Math.max(0, Math.min(panel.samples.length - 1, current + (event.key === "ArrowUp" ? 1 : -1)))); };
  return <section className="figure13-panel"><h3><b>({panel.id})</b> {panel.label}</h3><div className="interactive-chart-shell" ref={shell}>
    <svg ref={svg} viewBox="0 0 610 670" role="application" tabIndex={0} aria-label={`${panel.label} microhardness. Distance and build direction increase upward. Hover a point or use arrow keys.`} onPointerMove={inspect} onPointerDown={inspect} onPointerLeave={(event) => { if (event.pointerType === "mouse") setSelected(null); }} onFocus={() => setSelected(0)} onKeyDown={key}>
      {panel.referenceLegend && <g className="hardness-reference-legend" role="img" aria-label={`${panel.referenceLegend}, shown as a red dashed line`}><rect x="62" y="7" width="413" height="52" /><line x1="78" x2="135" y1="33" y2="33" /><text x="147" y="27"><tspan x="147">{legendFirstLine} </tspan><tspan x="147" dy="18">{legendLastWord}</tspan></text></g>}
      {panel.regions.map(([start, end, label]) => <g key={label}><rect x={plot.left} y={yAt(end)} width={plot.right - plot.left} height={yAt(start) - yAt(end)} fill={colors[label]} opacity=".76" /><text className="figure13-region-label" x="23" y={(yAt(start) + yAt(end)) / 2} transform={`rotate(-90 23 ${(yAt(start) + yAt(end)) / 2})`} textAnchor="middle">{label}</text></g>)}
      {panel.references.map(([start, end, value], index) => <line key={index} className="hardness-reference" x1={xAt(value)} x2={xAt(value)} y1={yAt(start)} y2={yAt(end)} />)}
      {[0, 100, 200, 300, 400, 500, 600].filter((value) => value <= panel.xMax).map((value) => <g key={value}><line x1={xAt(value)} x2={xAt(value)} y1={plot.bottom} y2={plot.bottom + 5} stroke="#222" /><text className="chart-tick" x={xAt(value)} y="625" textAnchor="middle">{value}</text></g>)}
      {panel.axis.distanceTicks.filter((value) => value <= yMax).map((value) => <g className="figure13-distance-tick" data-distance-tick={value} key={value}><line x1={plot.right} x2={plot.right + 7} y1={yAt(value)} y2={yAt(value)} /><text x={plot.right + 13} y={yAt(value) + 5}>{value}</text></g>)}
      <rect x={plot.left} y={plot.top} width={plot.right - plot.left} height={plot.bottom - plot.top} fill="none" stroke="#222" />
      {panel.samples.map((row, index) => <g key={index} className={selected === index ? "hardness-point active" : "hardness-point"}><line x1={xAt(row[1] - row[2])} x2={xAt(row[1] + row[2])} y1={yAt(row[0])} y2={yAt(row[0])} /><line x1={xAt(row[1] - row[2])} x2={xAt(row[1] - row[2])} y1={yAt(row[0]) - 4} y2={yAt(row[0]) + 4} /><line x1={xAt(row[1] + row[2])} x2={xAt(row[1] + row[2])} y1={yAt(row[0]) - 4} y2={yAt(row[0]) + 4} /><circle cx={xAt(row[1])} cy={yAt(row[0])} r={selected === index ? 6 : 4} /></g>)}
      <text className="chart-axis-title" x={(plot.left + plot.right) / 2} y="652" textAnchor="middle">Microhardness [HV.5]</text><text className="chart-axis-title" x="530" y="335" transform="rotate(-90 530 335)" textAnchor="middle">Distance [{panel.axis.distanceUnit}]</text>
      <BuildDirectionSymbol x={550} y={70} />
    </svg>
    {selected !== null && <div ref={bubble} className="scientific-tooltip" role="status" style={tip}><b>{panel.label}</b><span>{panel.samples[selected][0].toFixed(3)} mm</span><strong>{panel.samples[selected][1].toFixed(1)} HV.5</strong><small>Measured average · error {panel.samples[selected][2].toFixed(1)} HV.5</small></div>}
  </div></section>;
}

export function InteractiveFigure13({ variant = "embedded" }: { variant?: "embedded" | "inspector" | "full" }) {
  return <div className={`figure13-interactive figure13-${variant}`} aria-label="Interactive Figure 13 microhardness profiles">{panels.map((panel) => <HardnessPanel key={panel.id} panel={panel} />)}</div>;
}
