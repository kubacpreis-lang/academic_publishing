# New Publishing Initiative prototype

A local, single-paper scientific publishing prototype based on *Joining Inconel 718 and GRCop42* (Materials & Design 252, 2025, 113733).

## Run locally

This repository includes project-local Node and Python tooling created during setup. In PowerShell:

```powershell
$env:Path = "$PWD\.tools\node-v26.13.0-win-x64;$env:Path"
npm install
npm run dev
```

Open <http://localhost:3000>. The featured article is at `/article/joining-inconel-718-grcop42`.

Comments persist in `data/comments.db`. Delete that file while the server is stopped to reset the demonstration discussion.

The Researcher edition presents continuous semantic text extracted from the saved publisher HTML. Its Word-style margin discussions are scoped to stable paragraph anchors. Public and Student comments remain article-wide and isolated by edition. Demonstration peer reviews are explicitly fictional and are stored separately in `src/content/reviews.ts`.

## Checks

```powershell
npm run typecheck
npm test
npm run build
```

## Content notes

- `src/content/paper.ts` contains editable metadata, summaries, reading-level content, captions, and transparency data.
- `src/content/article-source.json` contains the clean article hierarchy extracted from the saved publisher HTML.
- `scripts/extract_html_article.py` regenerates that content from a locally saved ScienceDirect page. Install its dependency with `python -m pip install -r requirements.txt`.
- `public/original-paper.pdf` is an unmodified copy of the supplied publisher PDF.
- `public/figures` contains the 13 raster figures embedded in that PDF.
- The publisher HTML and original PDF remain authoritative for complex tables, equations, and typographic details.

### Interactive Figure 3 data

`src/content/figure3-data.json` is the browser-safe, static dataset behind the two interactive ternary phase maps. The site never loads Python pickle files and does not require Python at runtime.

The source pickles are author-supplied Pandas DataFrames with temperature, three integer alloy coordinates, and CALPHAD phase-volume-fraction columns. Before extraction, `scripts/inspect_pickle_safely.py` inventories pickle opcodes and schema strings without executing the pickle. After provenance is confirmed, `scripts/build_figure3_data.py` performs the offline conversion.

For each 1 wt.% composition point, the converter selects the last fully solid calculation row before liquid first appears while heating. It classifies the equilibrium FCC, NbNi3, BCC_B2, and C15 Laves phases according to the nine categories in the published Figure 3 legend. Simultaneous liquid fractions above 0.01 identify the two-liquid miscibility-gap paths. The browser uses nearest-neighbor lookup on this original 1 wt.% grid; it does not interpolate or manually trace phase boundaries. Ternary plotting uses barycentric coordinates, and the experimental compositions and proposed gradient path come directly from the supplied plotting scripts and article text.

### Interactive Figure 4 data

`src/content/figure4-data.json` contains 120 temperature samples for each of the three phase-fraction plots. Regenerate it offline with `python scripts/build_figure4_data.py --source "G:/My Drive/Oregon_state_transfer/Sophalloy_paper/Figures_scripts_and_excel"`. The original Figure 4 image remains available and supplies the three micrographs.

Path A uses the exact 60 Ni / 20 Inconel 718 / 20 GRCop42 rows in `Inconel718_Ni_GRCop42_Ternary_HT_TCCU5.pk1`; its Cu-deprived FCC and Cu-deprived liquid fractions match the two regions of panel (a). Paths B and C use `40_GRC_60_718.csv` and `80_GRC_20_718.csv`, respectively, with temperatures from the matching composition rows in `Inconel718_GRCop42_TCCU5.pk1`. Their first CSV rows match the phase fractions at 1180 K in the pickle. `plotting_80_GRC_20_718.py` incorrectly sets `comp_input = 40`; the CSV and Figure 4 identify that plot as 80 wt.% GRCop42. The generator uses 80 and maps each phase by CSV header to the original legend color. Pickles are inspected with `scripts/inspect_pickle_safely.py` before offline extraction; the web app reads JSON only.
