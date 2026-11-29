import source from "./article-source.json";

export type ArticleItem = {
  type: "heading" | "paragraph";
  text: string;
  id?: string;
};

export type ResearchSection = {
  id: string;
  number: string;
  title: string;
  items: ArticleItem[];
};

type EndMatterSection = {
  id: string;
  title: string;
  paragraphs: string[];
};

type ArticleSource = {
  source: string;
  abstract: string;
  sections: ResearchSection[];
  endMatter: EndMatterSection[];
  appendix: {
    id: string;
    title: string;
    items: ArticleItem[];
  };
  references: string[];
};

export const articleSource = source as ArticleSource;
export const researcherSections = articleSource.sections;

export type ResearcherParagraph = { id: string; label: string; text: string };

const excerpt = (text: string) => text.length > 115 ? `${text.slice(0, 112)}…` : text;
export const researcherParagraphs: ResearcherParagraph[] = [
  { id: "paragraph-abstract-1", label: "Abstract", text: articleSource.abstract },
  ...articleSource.sections.flatMap((section) => {
    let paragraphNumber = 0;
    return section.items.flatMap((item) => {
      if (item.type !== "paragraph") return [];
      paragraphNumber += 1;
      return [{ id: `paragraph-${section.id}-${paragraphNumber}`, label: `${section.number}. ${section.title}`, text: item.text }];
    });
  }),
  ...articleSource.endMatter.flatMap((section) => section.paragraphs.map((text, index) => ({ id: `paragraph-${section.id}-${index + 1}`, label: section.title, text }))),
  { id: "paragraph-appendix-1", label: articleSource.appendix.title, text: "Solid-solution strengthening in the Ni-rich dendrites was estimated from the chromium and niobium concentrations:" },
  { id: "paragraph-appendix-2", label: articleSource.appendix.title, text: "Here, n equals 1/2, cᵢ is the concentration of element i, and kᵢ is its strengthening constant. The calculated Δσ values were 86 MPa for composition 1 and 109 MPa for composition 2." },
  { id: "paragraph-appendix-3", label: articleSource.appendix.title, text: "The calculated microhardness increase was 81%, compared with the experimentally measured increase of 64%." },
].map((paragraph) => ({ ...paragraph, label: `${paragraph.label}: ${excerpt(paragraph.text)}` }));

export const scientificTables = {
  feedstock: {
    id: "table-1",
    label: "Table 1",
    caption: "Composition of feedstock used for arc melting and LDED. Powder particle sizes are in µm; compositions are wt.%.",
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
    id: "table-4",
    label: "Table 4",
    caption: "Microhardness of arc-melted feedstocks and transition compositions.",
    columns: ["Sample", "Microhardness (HV.5)"],
    rows: [
      ["Inconel 718", "215 ± 27"],
      ["GRCop42", "107 ± 14"],
      ["Ni", "75 ± 4"],
      ["Cu", "49 ± 4"],
      ["Transition 1", "101 ± 14"],
      ["Transition 2", "112 ± 19"],
    ],
  },
} as const;
