"use client";

import { Button } from "@/components/ui/button";

import { ChevronLeft, ChevronRight } from "lucide-react";
import type { FigurePanelId, FigureViewMode } from "@/content/figure-panels";

export function FigureModeControl({ figureNumber, mode, onChange }: {
  figureNumber: number;
  mode: FigureViewMode;
  onChange: (mode: FigureViewMode) => void;
}) {
  return <div className="figure-mode-control" role="radiogroup" aria-label={`Figure ${figureNumber} display mode`}>
    <Button type="button" role="radio" aria-checked={mode === "interactive"} className={mode === "interactive" ? "active" : ""} onClick={() => onChange("interactive")}>Interactive figure</Button>
    <Button type="button" role="radio" aria-checked={mode === "original"} className={mode === "original" ? "active" : ""} onClick={() => onChange("original")}>Original figure</Button>
  </div>;
}

export function FigurePanelNavigation({ figureNumber, panel, onChange }: {
  figureNumber: number;
  panel: FigurePanelId;
  onChange: (panel: FigurePanelId) => void;
}) {
  const index = ["a", "b", "c"].indexOf(panel);
  return <div className="figure-panel-navigation" role="group" aria-label={`Figure ${figureNumber} panel navigation`}>
    {index > 0 && <Button type="button" onClick={() => onChange((["a", "b", "c"] as FigurePanelId[])[index - 1])} aria-label={`Previous panel of Figure ${figureNumber}`}><ChevronLeft /></Button>}
    <span>Panel ({panel}) of 3</span>
    {index < 2 && <Button type="button" onClick={() => onChange((["a", "b", "c"] as FigurePanelId[])[index + 1])} aria-label={`Next panel of Figure ${figureNumber}`}><ChevronRight /></Button>}
  </div>;
}
