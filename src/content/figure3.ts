import rawData from "./figure3-data.json";

export type Figure3OverlayState = {
  base: "phases" | "solidification";
  experimental: boolean;
  gradient: boolean;
};

export type Figure3Category = {
  id: string;
  group: "A" | "B" | "C";
  color: string;
  label: string;
};

export type Figure3Marker = {
  composition: [number, number, number];
  result: "green" | "yellow" | "red";
  label: string;
};

export type Figure3Star = {
  id: string;
  composition: [number, number, number];
  label: string;
};

export type Figure3Diagram = {
  id: "grcop42-cu-ni" | "grcop42-in718-ni";
  title: string;
  components: [string, string, string];
  points: Array<[number, number, number, number]>;
  categoryCounts: number[];
  sourceColumns: string[];
  experimental: Figure3Marker[];
  gradient: {
    paths: Array<Array<[number, number, number]>>;
    stars: Figure3Star[];
  };
};

export type Figure3Data = {
  schemaVersion: number;
  basis: string;
  categories: Figure3Category[];
  diagrams: Figure3Diagram[];
};

export const figure3Data = rawData as Figure3Data;
export const defaultFigure3Overlays: Figure3OverlayState = { base: "phases", experimental: true, gradient: true };
