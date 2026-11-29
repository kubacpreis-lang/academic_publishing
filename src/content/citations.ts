import metadata from "./citation-metadata.json";

export type CitationRecord = {
  number: number;
  rawCitation: string;
  retrieved: string;
  title: string;
  authors: string[];
  container: string;
  year: number | null;
  volume: string | null;
  issue: string | null;
  pages: string | null;
  doi: string | null;
  url: string | null;
  abstract: string | null;
  abstractStatus: "verified" | "unavailable";
  abstractSource: string | null;
  metadataSource: string;
  openAlexId: string | null;
};

export const citations = metadata as CitationRecord[];
export const citationByNumber = new Map(citations.map((citation) => [citation.number, citation]));
