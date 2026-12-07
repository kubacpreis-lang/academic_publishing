"use client";

import { createContext, useCallback, useContext, useId, useState, type ReactNode } from "react";
import type { Figure6PanelId } from "./InteractiveFigure6";
import type { Figure4PathId } from "./InteractiveFigure4";

type Navigation = {
  scope: string;
  figure4Path: Figure4PathId | null;
  selectFigure4Path: (path: Figure4PathId) => void;
  figure6Selection: { panel: Figure6PanelId | null; request: number };
  selectFigure6Panel: (panel: Figure6PanelId) => void;
};
const Context = createContext<Navigation | null>(null);
export const useFigureExampleNavigation = () => useContext(Context);

export function FigureExamplesProvider({ children }: { children: ReactNode }) {
  const scope = `figure-examples-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [figure4Path, selectFigure4Path] = useState<Figure4PathId | null>(null);
  const [figure6Selection, setFigure6Selection] = useState<Navigation["figure6Selection"]>({ panel: null, request: 0 });
  const selectFigure6Panel = useCallback((panel: Figure6PanelId) => {
    setFigure6Selection((current) => ({ panel, request: current.request + 1 }));
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const target = document.getElementById(`${scope}-figure-6`)?.querySelector<HTMLElement>(`[data-figure6-panel="${panel}"]`);
      if (!target) return;
      const bounds = target.getBoundingClientRect();
      if (bounds.top < 16 || bounds.bottom > window.innerHeight - 16) target.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "center" });
      target.focus({ preventScroll: true });
    }));
  }, [scope]);
  return <Context.Provider value={{ scope, figure4Path, selectFigure4Path, figure6Selection, selectFigure6Panel }}><div data-figure-example-scope={scope}>{children}</div></Context.Provider>;
}
