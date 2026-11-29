export type FigurePanelId = "a" | "b" | "c";
export type FigureViewMode = "interactive" | "original";

export type FigurePanel = {
  id: FigurePanelId;
  src: string;
  description: string;
};

export type InteractiveFigure = {
  number: 1 | 2;
  panels: readonly FigurePanel[];
};

export const interactiveFigurePanels: Record<1 | 2, InteractiveFigure> = {
  1: {
    number: 1,
    panels: [
      { id: "a", src: "/figures/panels/figure-1a.png", description: "Meltio M450 deposition head and substrate stage." },
      { id: "b", src: "/figures/panels/figure-1b.png", description: "Bottom view showing the wire nozzle, powder nozzles, and laser exits." },
      { id: "c", src: "/figures/panels/figure-1c.png", description: "Schematic of laser powder directed-energy deposition." },
    ],
  },
  2: {
    number: 2,
    panels: [
      { id: "a", src: "/figures/panels/figure-2a.png", description: "Direct bimetallic deposition sequence with GRCop42 deposited on Inconel 718." },
      { id: "b", src: "/figures/panels/figure-2b.png", description: "Graded deposition sequence using transition compositions 1 and 2." },
      { id: "c", src: "/figures/panels/figure-2c.png", description: "Top view of the fabricated graded joint." },
    ],
  },
};

export function getInteractiveFigure(number: number): InteractiveFigure | undefined {
  return number === 1 || number === 2 ? interactiveFigurePanels[number] : undefined;
}

export function isInteractiveFigure(number: number) {
  return (number >= 1 && number <= 7) || number === 12 || number === 13;
}

export function normalizeFigurePanel(panel?: string): FigurePanelId {
  return panel === "b" || panel === "c" ? panel : "a";
}
