import source from "./paper-source.json";

type SourceBlock = { x0: number; y0: number; x1: number; y1: number; text: string };
export type ArticleItem = { type: "heading" | "paragraph"; text: string; id?: string };
export type ResearchSection = { id: string; number?: string; title: string; items: ArticleItem[] };

const page = (number: number) => source.pages[number - 1].blocks as SourceBlock[];
const body = (block: SourceBlock) => block.y0 > 45 && block.y1 < 751;
const columnOrder = (a: SourceBlock, b: SourceBlock) => {
  const aColumn = a.x0 < 300 ? 0 : 1;
  const bColumn = b.x0 < 300 ? 0 : 1;
  return aColumn === bColumn ? a.y0 - b.y0 : aColumn - bColumn;
};

function clean(text: string) {
  return text
    .replace(/\u00ad/g, "")
    .replace(/(?<=\p{L})-\s+(?=\p{Ll})/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

function isExcluded(text: string) {
  const value = clean(text);
  return /^(J\. Preis et al\.|Materials & Design 252|\d{1,2}$|Fig\.\s*\d+\.|Table\s+(?:A?\d|A\.\d))/i.test(value);
}

function headingId(text: string) {
  const number = text.match(/^(\d+(?:\.\d+)*)\.?/)?.[1];
  return number ? `section-${number.replaceAll(".", "-")}` : undefined;
}

function toItems(blocks: SourceBlock[], omitHeadings: RegExp[] = []): ArticleItem[] {
  const items: ArticleItem[] = [];
  for (const block of blocks.filter(body).filter((entry) => !isExcluded(entry.text))) {
    const lines = block.text.replace(/\u00ad/g, "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    const first = lines[0] ?? "";
    if (/^\d+(?:\.\d+)*\.\s+\S/.test(first)) {
      if (!omitHeadings.some((pattern) => pattern.test(first))) {
        items.push({ type: "heading", text: clean(first), id: headingId(first) });
      }
      const remainder = clean(lines.slice(1).join(" "));
      if (remainder) items.push({ type: "paragraph", text: remainder });
    } else {
      const paragraph = clean(lines.join(" "));
      if (paragraph) items.push({ type: "paragraph", text: paragraph });
    }
  }
  return items;
}

const orderedPage = (number: number, predicate: (block: SourceBlock) => boolean = () => true) =>
  page(number).filter(predicate).sort(columnOrder);

const introduction = [
  ...orderedPage(1, (b) => b.y0 >= 451 && b.y1 < 650),
  ...orderedPage(2, (b) => b.y0 < 418),
];
const methodology = [
  ...orderedPage(2, (b) => b.x0 >= 300 && b.y0 >= 418),
  ...orderedPage(3, (b) => b.y0 >= 382),
  ...orderedPage(4, (b) => b.x0 >= 300),
];
const results = [
  ...orderedPage(5, (b) => b.y0 >= 535),
  ...orderedPage(6), ...orderedPage(7), ...orderedPage(8), ...orderedPage(9), ...orderedPage(10),
  ...orderedPage(11, (b) => b.x0 < 300 || b.y0 < 592),
];
const conclusion = [
  ...orderedPage(11, (b) => b.x0 >= 300 && b.y0 >= 592),
  ...orderedPage(12, (b) => b.x0 < 300 && b.y0 < 160),
];

export const researcherSections: ResearchSection[] = [
  { id: "introduction", number: "1", title: "Introduction", items: toItems(introduction, [/^1\. Introduction/]) },
  { id: "methods", number: "2", title: "Experimental methodology", items: toItems(methodology, [/^2\. Experimental methodology/]) },
  { id: "results", number: "3", title: "Results and discussion", items: toItems(results, [/^3\. Results and discussion/]) },
  { id: "conclusion", number: "4", title: "Conclusion", items: toItems(conclusion, [/^4\. Conclusion/]) },
];

const referenceBlocks = page(13)
  .filter((b) => (b.x0 < 300 && b.y0 >= 110) || (b.x0 >= 300 && b.y0 >= 50))
  .sort(columnOrder)
  .map((b) => clean(b.text))
  .join(" ");

export const references = referenceBlocks
  .split(/(?=\[\d+\]\s)/)
  .map((reference) => reference.trim())
  .filter((reference) => /^\[\d+\]/.test(reference));

export const scientificTables = {
  feedstock: {
    id: "table-1", label: "Table 1", caption: "Composition of feedstock used for arc melting and LDED. Powder particle sizes are in µm; compositions are wt.%.",
    columns: ["Material", "Use", "D10", "D50", "D90", "Ni", "Cr", "Nb", "Mo", "Cu", "Fe", "Al", "Other"],
    rows: [
      ["Inconel 718 wire", "Arc, LDED", "—", "—", "—", "52.3", "17.9", "5.1", "2.96", "—", "18.7", "0.49", "—"],
      ["Ni wire", "Arc", "—", "—", "—", "99.6", "—", "—", "—", "<0.01", "0.17", "—", "0.2"],
      ["Cu wire", "Arc", "—", "—", "—", "—", "—", "—", "—", "99.9", "—", "—", "0.1"],
      ["Ni powder", "LDED", "49.2", "67.4", "92.3", "99.9", "—", "—", "—", "<0.01", "<0.01", "—", "—"],
      ["Cu powder", "LDED", "39.8", "67.9", "107", "—", "—", "—", "—", "99.95", "—", "—", "—"],
      ["GRCop42 powder", "Arc, LDED", "44.4", "65.4", "95.7", "—", "3.3", "2.7", "—", "Balance", "—", "—", "—"],
    ],
  },
  hardness: {
    id: "table-4", label: "Table 4", caption: "Microhardness of arc-melted feedstocks and transition compositions.",
    columns: ["Sample", "Microhardness (HV.5)"],
    rows: [["Inconel 718", "215 ± 27"], ["GRCop42", "107 ± 14"], ["Ni", "75 ± 4"], ["Cu", "49 ± 4"], ["Transition 1", "101 ± 14"], ["Transition 2", "112 ± 19"]],
  },
} as const;

export const extractionNotice = "The continuous text was reconstructed from the publisher PDF text layer. Column order and line wrapping were normalized without changing scientific claims. The original PDF remains authoritative for symbols, tables, and typographic detail.";
