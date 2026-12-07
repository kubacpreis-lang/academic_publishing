"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { figures, figureImageSource } from "@/content/paper";
import type { FigurePanelId } from "@/content/figure-panels";
import { FigureViewer } from "./FigureViewer";
import { Figure4Micrograph } from "./InteractiveFigure4";
import { figure6PanelByComposition } from "./InteractiveFigure6";
import { useFigureExampleNavigation } from "./FigureExampleNavigation";

function ExampleViewer({ number, panelRequest }: { number: number; panelRequest?: { panel: FigurePanelId; request: number } }) {
  const figure = figures.find((item) => item[0] === number)!;
  return <FigureViewer number={number} page={figure[1]} caption={figure[2]} panelRequest={panelRequest} />;
}

function OriginalFigure({ number }: { number: number }) {
  return <figure className="figure-example-original"><div className="figure-original-frame"><img src={figureImageSource(number)} alt={`Original composite Figure ${number} from the paper`} /></div><figcaption><a href={figureImageSource(number)} target="_blank" rel="noreferrer">Open original resolution</a></figcaption></figure>;
}

export function ExampleColumn({ title, instruction, children }: { title: "Original figure" | "Interactive figure"; instruction?: ReactNode; children: ReactNode }) {
  return <div className="figure-example">
    <h3>{title}</h3>
    {instruction && <p className="figure-example-instruction">{instruction}</p>}
    <div className="figure-example-content">{children}</div>
  </div>;
}

// Measure only the natural reference frame. The target never influences this
// measurement, and stacked layouts use their own proportional image heights.
export function useMatchedFrame(referenceSelector: string) {
  const pair = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = pair.current;
    const reference = element?.querySelector<HTMLElement>(referenceSelector);
    if (!element || !reference) return;
    const desktop = window.matchMedia("(min-width: 901px)");
    const update = () => {
      if (desktop.matches) element.style.setProperty("--example-frame-height", `${reference.getBoundingClientRect().height}px`);
      else element.style.removeProperty("--example-frame-height");
    };
    const observer = new ResizeObserver(update);
    observer.observe(reference);
    desktop.addEventListener("change", update);
    update();
    return () => { observer.disconnect(); desktop.removeEventListener("change", update); };
  }, [referenceSelector]);
  return pair;
}

export function MultipartFigureExample() {
  const [panelRequest, setPanelRequest] = useState({ panel: "a" as FigurePanelId, request: 0 });
  const pair = useMatchedFrame(".figure-original-frame");
  return <div data-example="multipart" ref={pair}>
    <div className="figure-comparison">
      <ExampleColumn title="Original figure"><OriginalFigure number={1} /></ExampleColumn>
      <ExampleColumn title="Interactive figure" instruction={<>Try a reference: {(["a", "b", "c"] as const).map((panel) => <button key={panel} type="button" className="inline-reference" onClick={() => setPanelRequest((current) => ({ panel, request: current.request + 1 }))}>Figure 1({panel})</button>)}</>}>
        <ExampleViewer number={1} panelRequest={panelRequest} />
      </ExampleColumn>
    </div>
  </div>;
}

export function NumericalFigureExample() {
  return <div data-example="numerical">
    <div className="figure-comparison">
      <ExampleColumn title="Original figure"><OriginalFigure number={3} /></ExampleColumn>
      <ExampleColumn title="Interactive figure" instruction="Inspect compositions and predicted phases or solidification paths. Toggle experimental results and the gradient path; these maps do not report numerical phase fractions.">
        <ExampleViewer number={3} />
      </ExampleColumn>
    </div>
  </div>;
}

export function MicrographFigureExample() {
  const source = "/figures/figure4-micrographs/solidification_path_B.png";
  return <div data-example="micrograph">
    <div className="figure-comparison">
      <ExampleColumn title="Original figure">
        <figure className="figure-example-original"><div className="figure-original-frame"><img src={source} width={850} height={638} alt="Original unannotated Figure 4(d), static micrograph" /></div><figcaption><a href={source} target="_blank" rel="noreferrer">Open original resolution</a></figcaption></figure>
      </ExampleColumn>
      <ExampleColumn title="Interactive figure" instruction="Hover or tap the interactive image to identify a phase; the original image is static.">
        <Figure4Micrograph pathId="B" showPanelLabel={false} showInteractionCue={false} />
      </ExampleColumn>
    </div>
  </div>;
}

export function LinkedFigureExample() {
  const navigation = useFigureExampleNavigation()!;
  const pair = useMatchedFrame('[data-interactive-figure="6"] .figure-example-frame');
  return <div data-example="linked" ref={pair}>
    <div className="figure-comparison">
      <ExampleColumn title="Interactive figure" instruction={<>Click <b>comp. 1</b>, <b>comp. 2</b>, or <b>comp. 3</b> in Figure 5 to highlight the corresponding panel in Figure 6. The transition-star numbers and composition numbers are different identifiers.</>}>
        <ExampleViewer number={5} />
        <div className="figure-example-compositions" role="group" aria-label="Figure 5 composition shortcuts">{([1, 2, 3] as const).map((composition) => <button type="button" key={composition} className="button" onClick={() => navigation.selectFigure6Panel(figure6PanelByComposition[composition])}>Comp. {composition}</button>)}</div>
      </ExampleColumn>
      <ExampleColumn title="Interactive figure"><ExampleViewer number={6} /></ExampleColumn>
    </div>
  </div>;
}
