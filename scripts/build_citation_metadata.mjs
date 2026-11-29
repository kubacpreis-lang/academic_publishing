import fs from "node:fs/promises";

const source = JSON.parse(await fs.readFile("src/content/article-source.json", "utf8"));
const outputPath = "src/content/citation-metadata.json";
const retrievalDate = "2026-11-04";
const userAgent = "NPI-scientific-publishing-prototype/1.0 (metadata research prototype)";

const localOverrides = {
  11: { authors: ["K. C. G. Candioto", "F. R. Caliari", "D. A. P. Reis", "A. A. Couto", "C. A. Nunes"], title: "Characterization of the superalloy Inconel 718 after double aging heat treatment", container: "Advanced Structured Materials", year: 2015, volume: "70" },
  18: { authors: ["D. L. Ellis", "G. M. Michal"], title: "Mechanical and Thermal Properties of Two Cu-Cr-Nb Alloys and NARloy-Z", container: "NASA Contractor Report 198529", year: 1996 },
  24: { authors: ["P. R. Gradl", "C. S. Protz", "D. L. Ellis", "S. E. Greene"], title: "Progress in additively manufactured copper-alloy GRCop-84, GRCop-42, and bimetallic combustion chambers for liquid rocket engines", container: "Proceedings of the International Astronautical Congress", year: 2019, volume: "2019-October" },
  27: { authors: ["S. Hales", "C. Domack"], title: "Electron Beam Freeform Fabrication of Dissimilar Materials: Cracking in Inconel 625 Deposited on GRCop-84", container: "Technical report", year: 2020 },
  32: { authors: ["N. Coniglio", "C. E. Cross", "T. Michael", "M. Lammers"], title: "Defining a critical weld dilution to avoid solidification cracking in aluminum", container: "Welding Journal", year: 2008, volume: "87", issue: "9" },
  37: { authors: ["H. Okamoto"], title: "Phase Diagrams for Binary Alloys", container: "ASM International", year: 2010 },
  38: { authors: ["Thermo-Calc Software"], title: "TCCU5 Cu-based Alloys Database", container: "Thermo-Calc Software database", year: null },
  39: { authors: ["J. Koutsky", "Z. Kletecka"], title: "Vacuum arc re-melting and its influence on mechanical properties of steels", container: "Vacuum", year: 1969, volume: "19", issue: "4" },
  40: { authors: ["S. Kou"], title: "A simple index for predicting the susceptibility to solidification cracking", container: "Welding Journal", year: 2015, volume: "94", issue: "12" },
  44: { authors: ["D. S. Scannapieco", "J. J. Lewandowski", "R. B. Rogers", "D. L. Ellis"], title: "In-situ alloying of GRCop-42 via additive manufacturing: Precipitate analysis", container: "Technical report", year: 2020 },
};

function cleanDoi(citation) {
  return citation.match(/10\.\d{4,9}\/[^\s,]+/i)?.[0]?.replace(/[.)]+$/, "") ?? null;
}

function stripMarkup(value = "") {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#x201[34];/gi, "–")
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, " ")
    .trim();
}

function openAlexAbstract(index) {
  if (!index || typeof index !== "object") return null;
  const words = [];
  for (const [word, positions] of Object.entries(index)) {
    for (const position of positions) words[position] = word;
  }
  const abstract = words.filter(Boolean).join(" ").trim();
  return abstract || null;
}

function authorName(author) {
  return [author.given, author.family].filter(Boolean).join(" ").trim();
}

async function fetchJson(url) {
  const response = await fetch(url, { headers: { "User-Agent": userAgent } });
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
  return response.json();
}

async function doiMetadata(doi) {
  const crossref = (await fetchJson(`https://api.crossref.org/works/${encodeURIComponent(doi)}`)).message;
  let abstract = stripMarkup(crossref.abstract ?? "") || null;
  let abstractSource = abstract ? "Crossref" : null;
  let openAlexId = null;

  if (!abstract) {
    try {
      const work = await fetchJson(`https://api.openalex.org/works/https://doi.org/${encodeURIComponent(doi)}?mailto=prototype@example.com`);
      openAlexId = work.id ?? null;
      abstract = openAlexAbstract(work.abstract_inverted_index);
      if (abstract) abstractSource = "OpenAlex";
    } catch {
      // A Crossref record is still a verified metadata result when OpenAlex has no match.
    }
  }

  const dateParts = crossref.published?.["date-parts"]?.[0] ?? crossref.issued?.["date-parts"]?.[0] ?? [];
  return {
    title: stripMarkup(crossref.title?.[0] ?? ""),
    authors: (crossref.author ?? []).map(authorName).filter(Boolean),
    container: stripMarkup(crossref["container-title"]?.[0] ?? crossref.publisher ?? ""),
    year: dateParts[0] ?? null,
    volume: crossref.volume ?? null,
    issue: crossref.issue ?? null,
    pages: crossref.page ?? crossref["article-number"] ?? null,
    doi: crossref.DOI ?? doi,
    url: crossref.URL ?? `https://doi.org/${doi}`,
    abstract,
    abstractStatus: abstract ? "verified" : "unavailable",
    abstractSource,
    metadataSource: "Crossref",
    openAlexId,
  };
}

const citations = [];
for (let index = 0; index < source.references.length; index += 1) {
  const number = index + 1;
  const rawCitation = source.references[index];
  const doi = cleanDoi(rawCitation);
  let metadata;
  if (doi) {
    try {
      metadata = await doiMetadata(doi);
    } catch (error) {
      const local = localOverrides[number];
      metadata = {
        title: local?.title ?? `Reference ${number}`,
        authors: local?.authors ?? [],
        container: local?.container ?? "",
        year: local?.year ?? null,
        volume: local?.volume ?? null,
        issue: local?.issue ?? null,
        pages: null,
        doi,
        url: `https://doi.org/${doi}`,
        abstract: null,
        abstractStatus: "unavailable",
        abstractSource: null,
        metadataSource: "Local publisher bibliography",
        metadataError: String(error),
        openAlexId: null,
      };
    }
  } else {
    const local = localOverrides[number];
    metadata = {
      ...local,
      volume: local?.volume ?? null,
      issue: local?.issue ?? null,
      pages: null,
      doi: null,
      url: null,
      abstract: null,
      abstractStatus: "unavailable",
      abstractSource: null,
      metadataSource: "Local publisher bibliography",
      openAlexId: null,
    };
  }
  citations.push({ number, rawCitation, retrieved: retrievalDate, ...metadata });
  await new Promise((resolve) => setTimeout(resolve, 65));
}

await fs.writeFile(outputPath, `${JSON.stringify(citations, null, 2)}\n`, "utf8");
const verifiedAbstracts = citations.filter((citation) => citation.abstractStatus === "verified").length;
console.log(`Wrote ${citations.length} citations to ${outputPath}; ${verifiedAbstracts} verified abstracts.`);
