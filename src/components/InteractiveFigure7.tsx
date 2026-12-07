"use client";

import { Button } from "@/components/ui/button";

import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import raw from "@/content/figure7-data.json";
import { BuildDirectionSymbol } from "./ScientificChartSymbols";

type Data = { samples: number[][]; regions: Array<[number, number, string]>; feedstock: Record<"Ni" | "Cu", Array<[number, number, number]>>; axis: { distanceTicks: number[]; distanceUnit: string; buildDirection: "up" } };
const data = raw as unknown as Data;
const box = { top: 34, bottom: 550, left: [62, 482], right: [410, 830] };
const yMax = data.samples.at(-1)![0];
const elements = [{ name: "Ni", max: 60, color: "#655b2c" }, { name: "Cu", max: 100, color: "#655b2c" }] as const;
const regionColors = ["#c7c8c9", "#c5bea7", "#ead384", "#ffe08a"];
const xAt = (value: number, index: number) => box.right[index] - value / elements[index].max * (box.right[index] - box.left[index]);
const yAt = (distance: number) => box.bottom - distance / yMax * (box.bottom - box.top);

export function InteractiveFigure7({ variant = "embedded" }: { variant?: "embedded" | "inspector" | "full" }) {
  const shell = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const [feedstock, setFeedstock] = useState(true);
  const [selection, setSelection] = useState<{ sample: number; element: number; x: number; y: number } | null>(null);
  const [tip, setTip] = useState({ left: 0, top: 0 });

  useLayoutEffect(() => {
    if (!selection || !shell.current || !svg.current || !bubble.current) return;
    const point = svg.current.createSVGPoint(); point.x = selection.x; point.y = selection.y;
    const screen = point.matrixTransform(svg.current.getScreenCTM()!);
    const bounds = shell.current.getBoundingClientRect();
    const width = bubble.current.offsetWidth; const height = bubble.current.offsetHeight;
    const x = screen.x - bounds.left; const y = screen.y - bounds.top;
    setTip({ left: Math.max(6, Math.min(x + 14, bounds.width - width - 6)), top: Math.max(6, Math.min(y + 14, bounds.height - height - 6)) });
  }, [selection]);

  const choose = (element: number, distance: number, pointerX?: number) => {
    let sample = 0;
    for (let index = 1; index < data.samples.length; index += 1) if (Math.abs(data.samples[index][0] - distance) < Math.abs(data.samples[sample][0] - distance)) sample = index;
    const row = data.samples[sample];
    const x = xAt(row[element + 1], element); const y = yAt(row[0]);
    if (pointerX !== undefined && Math.abs(pointerX - x) > 32) { setSelection(null); return; }
    setSelection({ sample, element, x, y });
  };
  const pointer = (event: PointerEvent<SVGSVGElement>) => {
    const matrix = event.currentTarget.getScreenCTM(); if (!matrix) return;
    const point = event.currentTarget.createSVGPoint(); point.x = event.clientX; point.y = event.clientY;
    const local = point.matrixTransform(matrix.inverse());
    const element = local.x < 450 ? 0 : 1;
    if (local.y < box.top || local.y > box.bottom || local.x < box.left[element] || local.x > box.right[element]) { setSelection(null); return; }
    choose(element, (box.bottom - local.y) / (box.bottom - box.top) * yMax, local.x);
  };
  const keyboard = (event: KeyboardEvent<SVGSVGElement>) => {
    if (!event.key.startsWith("Arrow")) return;
    event.preventDefault(); event.stopPropagation();
    const current = selection ?? { sample: Math.floor(data.samples.length / 2), element: 0, x: 0, y: 0 };
    const element = event.key === "ArrowLeft" ? 0 : event.key === "ArrowRight" ? 1 : current.element;
    const sample = Math.max(0, Math.min(data.samples.length - 1, current.sample + (event.key === "ArrowUp" ? 1 : event.key === "ArrowDown" ? -1 : 0)));
    const row = data.samples[sample]; setSelection({ sample, element, x: xAt(row[element + 1], element), y: yAt(row[0]) });
  };

  return <div className={`figure7-interactive figure7-${variant}`} aria-label="Interactive Figure 7 EDS line scans">
    <div className="scientific-figure-controls"><Button type="button" className={feedstock ? "active" : ""} aria-pressed={feedstock} onClick={() => setFeedstock((value) => !value)}>Feedstock composition</Button></div>
    <div className="interactive-chart-shell" ref={shell}>
      <svg ref={svg} viewBox="0 0 970 620" role="application" tabIndex={0} aria-label="Nickel and copper EDS line scans. Distance increases upward with build direction. Hover near a line or use arrow keys to inspect measured values." onPointerMove={pointer} onPointerDown={pointer} onPointerLeave={(event) => { if (event.pointerType === "mouse") setSelection(null); }} onKeyDown={keyboard} onFocus={() => choose(0, yMax / 2)}>
        {data.regions.map(([start, end, label], index) => <g key={label}><rect x="62" y={yAt(end)} width="768" height={yAt(start) - yAt(end)} fill={regionColors[index]} opacity=".72" /><text className="chart-region-label" x="22" y={(yAt(start) + yAt(end)) / 2} transform={`rotate(-90 22 ${(yAt(start) + yAt(end)) / 2})`} textAnchor="middle">{label}</text></g>)}
        {elements.map((element, elementIndex) => <g key={element.name}>
          {[0, 20, 40, 60, 80, 100].filter((value) => value <= element.max).map((value) => <g key={value}><line x1={xAt(value, elementIndex)} x2={xAt(value, elementIndex)} y1={box.bottom} y2={box.bottom + 5} stroke="#222" /><text className="chart-tick" x={xAt(value, elementIndex)} y="574" textAnchor="middle">{value}</text></g>)}
          <rect x={box.left[elementIndex]} y={box.top} width={box.right[elementIndex] - box.left[elementIndex]} height={box.bottom - box.top} fill="none" stroke="#222" />
          <polyline className={`figure7-measured-line${selection?.element === elementIndex ? " active" : ""}`} points={data.samples.map((row) => `${xAt(row[elementIndex + 1], elementIndex)},${yAt(row[0])}`).join(" ")} />
          {feedstock && data.feedstock[element.name].map(([start, end, value], index) => <line key={index} className="feedstock-line" x1={xAt(value, elementIndex)} x2={xAt(value, elementIndex)} y1={yAt(start)} y2={yAt(end)} />)}
          <text className="chart-axis-title" x={(box.left[elementIndex] + box.right[elementIndex]) / 2} y="606" textAnchor="middle">{element.name} amount [wt. %]</text>
        </g>)}
        {data.axis.distanceTicks.filter((value) => value <= yMax).map((value) => <g className="figure7-distance-tick" key={value}><line x1={box.right[1]} x2={box.right[1] + 7} y1={yAt(value)} y2={yAt(value)} /><text x={box.right[1] + 13} y={yAt(value) + 5}>{value}</text></g>)}
        <text className="chart-axis-title" x="880" y="292" transform="rotate(-90 880 292)" textAnchor="middle">Distance [{data.axis.distanceUnit}]</text>
        <BuildDirectionSymbol x={906} y={48} />
        {selection && <circle className="interactive-probe" cx={selection.x} cy={selection.y} r="7" />}
      </svg>
      {selection && <div ref={bubble} className="scientific-tooltip" role="status" style={tip}><b>{elements[selection.element].name}</b><span>{data.samples[selection.sample][0].toFixed(3)} mm</span><strong>{data.samples[selection.sample][selection.element + 1].toFixed(2)} wt.%</strong><small>Measured EDS value</small></div>}
    </div>
  </div>;
}
