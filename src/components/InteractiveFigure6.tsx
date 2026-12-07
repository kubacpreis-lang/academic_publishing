"use client";

import { useEffect, useId, useState } from "react";
import { useFigureExampleNavigation } from "./FigureExampleNavigation";

export type Figure6PanelId = "a" | "b" | "c";

export const figure6Panels = [
  { id: "a" as const, composition: "Comp. 1", src: "/figures/panels/figure-6a.png", description: "SEM and EDS maps for composition 1." },
  { id: "b" as const, composition: "Comp. 2", src: "/figures/panels/figure-6b.png", description: "SEM and EDS maps for composition 2." },
  { id: "c" as const, composition: "Comp. 3", src: "/figures/panels/figure-6c.png", description: "SEM and EDS maps for composition 3." },
] as const;

export const figure6PanelByComposition = { 1: "a", 2: "b", 3: "c" } as const;

let lastFocusedFigure6Panel: Figure6PanelId | null = null;

export function focusFigure6(panel: Figure6PanelId) {
  lastFocusedFigure6Panel = panel;
  window.dispatchEvent(new CustomEvent("npi:focus-figure6", { detail: { panel } }));
}

export function InteractiveFigure6({ variant = "embedded" }: { variant?: "embedded" | "inspector" | "full" }) {
  const examples = useFigureExampleNavigation();
  const instance = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [articleHighlight, setHighlighted] = useState<Figure6PanelId | null>(examples ? null : lastFocusedFigure6Panel);
  const highlighted = examples ? examples.figure6Selection.panel : articleHighlight;

  useEffect(() => {
    if (examples) return;
    const focusPanel = (event: Event) => setHighlighted((event as CustomEvent<{ panel: Figure6PanelId }>).detail.panel);
    window.addEventListener("npi:focus-figure6", focusPanel);
    return () => window.removeEventListener("npi:focus-figure6", focusPanel);
  }, [Boolean(examples)]);

  return <div className={`figure6-interactive figure6-${variant}`} aria-label="Interactive Figure 6 composition panels">
    <div className="figure6-announcement" aria-live="polite">{highlighted ? `Figure 6 panel ${highlighted} highlighted because it corresponds to composition ${highlighted === "a" ? 1 : highlighted === "b" ? 2 : 3} in Figure 5.` : "Figure 6 panels a, b, and c shown."}</div>
    <div className="figure6-panels">
      {figure6Panels.map((panel) => <figure key={panel.id} id={examples || variant !== "embedded" ? `${examples?.scope ?? "article"}-${instance}-figure-6-panel-${panel.id}` : `figure-6-panel-${panel.id}`} data-figure6-panel={panel.id} tabIndex={examples ? -1 : undefined} className={highlighted === panel.id ? "highlighted" : ""} aria-label={`Figure 6 panel ${panel.id}, ${panel.composition}${highlighted === panel.id ? ", highlighted from Figure 5" : ""}`}>
        <div className="figure6-panel-heading"><b>({panel.id})</b><span>{panel.composition}</span></div>
        <img src={panel.src} alt={panel.description} />
      </figure>)}
    </div>
  </div>;
}
