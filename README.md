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

Commenting is locked. Existing published discussions are read-only, loaded from
`src/content/published-discussions.json`; there are no posting or reply forms and
no comment-write API. The private `data/comments.db` is preserved locally and is
never deployed. Updating the public snapshot is an explicit publisher action:
`npm run snapshot:discussions`. Review the JSON before publishing it.

The Researcher edition presents continuous semantic text extracted from the saved publisher HTML. Its Word-style margin discussions remain scoped to stable paragraph anchors. The Public edition retains one article-wide read-only discussion. Demonstration peer reviews are explicitly fictional and are stored separately in `src/content/reviews.ts`.

## Editing the website text

All the wording on the home, Papers, About and Key features pages, and the
Public edition's five questions, lives in one file:
[`content/site-text.md`](content/site-text.md). Change the text under each heading;
leave the heading lines (`#` and `##`) as they are. The notes at the top of that
file explain links, bold text, lists and figure references.

1. **Preview (optional):** start the site (see *Run locally*; if PowerShell refuses
   `npm`, type `npm.cmd` instead) and open <http://localhost:3000>. Each time
   you save the file, refresh the browser to see the change.
2. **Save to GitHub:** commit `content/site-text.md` (and the
   `src/content/site-text.json` it updates) and push to `main`. You can also edit
   the file directly on github.com with the pencil icon.
3. **Publish:** on GitHub, open Actions → *Publish NPI to GitHub Pages* → *Run workflow*.

If a heading was changed by mistake, the site prints a message naming the
heading to put back. The paper itself (title, authors, abstract and the
Researcher edition) comes from the published article and is not edited there.

## GitHub Pages and newpublishinginitiative.org

```powershell
npm ci
npm run build:pages
npm run preview:pages
```

This produces an `out/` directory containing the complete static website and
previews it at <http://localhost:3000>. No Next.js server, database, or paid hosting
is needed for this read-only edition. Public/Researcher URL selection is restored
in the browser; unknown paper routes return 404. All media paths assume the custom
domain's root, rather than a `/academic_publishing/` project subpath.

See [the deployment and Squarespace DNS instructions](docs/github-pages.md).
The prepared Pages workflow is manual; adding files locally does not publish the
site or change DNS. The local development commands above remain available.

## Checks

```powershell
npm run typecheck
npm test
npm run build
```

## Experimental Luma redesign

The `design/shadcn-refresh` branch starts from clean `main` at `7eb217c`.
The original source, configuration, media, and local data were copied to
`.artifacts/shadcn-baseline-20261128` before implementation. The backup is ignored
by Git and includes the original lockfile. No commit, merge, or push is part of
the redesign workflow.

The exact preset is <https://ui.shadcn.com/create?preset=b1VlIttI>, decoded with
the official CLI: Luma, neutral base/theme/chart palette, Inter with inherited
headings, Lucide, default radius, subtle menu accent, and default menu color.
`components.json` selects Base UI's Luma implementation. Inter is installed
locally through `@fontsource-variable/inter`. NPI green is retained as the primary
action color. Scientific phase colors and scales remain independent of UI theme
tokens; custom scientific charts retain their original data/rendering logic.

Before/after screenshots are in `.artifacts/shadcn-comparison`. Regenerate them
with `node scripts/capture_design_comparison.mjs before` or `after` against a
running local production build. Refresh the feature-page examples with
`node scripts/capture_edition_preview.mjs` and
`node scripts/capture_review_discussion.mjs`. Do not rebuild `.next` while a
production capture is running; restart after a new build first.

The open-review feature renders the same `PeerReviewContent` component as the
Researcher article, rather than a screenshot. Its scrolling demonstration uses
the existing M450 powder-use thread in `2.3. LDED process`. Reproduce that capture
with `node scripts/capture_review_discussion.mjs --comment-id=476`; without an ID,
the script selects the newest root comment in that subsection and checks that it
uses the approved demonstration identities. It reads SQLite without writing,
includes the selected thread only, preserves Jane Doe and Jakub Preis (Author),
and checks the comments and demo-profile fingerprint afterward. Desktop captures and mobile
reframes preserve the live paragraph-visibility behavior. The generated manifest
records the paragraph link, dimensions and absent/present/absent checkpoints;
proof frames are saved in `.artifacts/review-discussion-proof`.

The animation scrolls continuously for 12 seconds with no stationary frames.
The embedded player has no native toolbar; Animation options provides a keyboard
accessible static alternative, also used by default for reduced motion.
`scripts/update_demo_participants.mjs` backs up and updates only the two approved
M450 comment identities. Their statuses are stored in `comment_demo_profiles`
and are explicitly fictional demonstration badges, not email authentication.
New comments remain unverified; institutional/professional email verification is
planned functionality. No account or verification-email service is connected.

To view the original version without disturbing uncommitted redesign work, create
a separate worktree from `main`, outside this directory, after choosing its location.
Alternatively, stop the server and copy the saved baseline into a separate empty
directory, run `npm ci`, and use another port (`npm run dev -- --port 3001`). Keep
`data/comments.db` private. Do not switch branches expecting uncommitted changes to
be saved automatically, and do not reset or overwrite the redesign to compare it.

## Content notes

The `/features/interactive-figures` page uses the article's `FigureViewer`,
ternary plots, segmentation-based `Figure4Micrograph`, and Figure 6 panels.
`FigureExamplesProvider` scopes example navigation and selection to that page:
composition links update its local Figure 6, while Figure 3 offers working links
to the corresponding Figure 4 article panels. Without the provider, the existing
article event behavior remains the default. SVG definitions and viewer/panel IDs
are unique across embedded examples and full viewers. Comparison cells use
container queries to keep scientific labels readable independently of viewport
width. Editable copy is in `src/content/features.ts`.

- `src/content/paper.ts` contains editable metadata, summaries, reading-level content, captions, and transparency data.
- `src/content/article-source.json` contains the clean article hierarchy extracted from the saved publisher HTML.
- `scripts/extract_html_article.py` regenerates that content from a locally saved ScienceDirect page. Install its dependency with `python -m pip install -r requirements.txt`.
- Original PDF links use the publisher-hosted URL in `paper.pdfUrl`; the website does not bundle the paper PDF.
- `public/figures` contains the 13 raster figures extracted from the supplied paper.
- The publisher HTML and original PDF remain authoritative for complex tables, equations, and typographic details.

### Interactive Figure 3 data

`src/content/figure3-data.json` is the browser-safe, static dataset behind the two interactive ternary phase maps. The site never loads Python pickle files and does not require Python at runtime.

The source pickles are author-supplied Pandas DataFrames with temperature, three integer alloy coordinates, and CALPHAD phase-volume-fraction columns. Before extraction, `scripts/inspect_pickle_safely.py` inventories pickle opcodes and schema strings without executing the pickle. After provenance is confirmed, `scripts/build_figure3_data.py` performs the offline conversion.

For each 1 wt.% composition point, the converter selects the last fully solid calculation row before liquid first appears while heating. It classifies the equilibrium FCC, NbNi3, BCC_B2, and C15 Laves phases according to the nine categories in the published Figure 3 legend. Simultaneous liquid fractions above 0.01 identify the two-liquid miscibility-gap paths. The browser uses nearest-neighbor lookup on this original 1 wt.% grid; it does not interpolate or manually trace phase boundaries. Ternary plotting uses barycentric coordinates, and the experimental compositions and proposed gradient path come directly from the supplied plotting scripts and article text.

### Interactive Figure 4 data

`src/content/figure4-data.json` contains 120 temperature samples for each of the three phase-fraction plots. Regenerate it offline with `python scripts/build_figure4_data.py --source "G:/My Drive/Oregon_state_transfer/Sophalloy_paper/Figures_scripts_and_excel"`. The original Figure 4 image remains available and supplies the three micrographs.

Path A uses the exact 60 Ni / 20 Inconel 718 / 20 GRCop42 rows in `Inconel718_Ni_GRCop42_Ternary_HT_TCCU5.pk1`; its Cu-deprived FCC and Cu-deprived liquid fractions match the two regions of panel (a). Paths B and C use `40_GRC_60_718.csv` and `80_GRC_20_718.csv`, respectively, with temperatures from the matching composition rows in `Inconel718_GRCop42_TCCU5.pk1`. Their first CSV rows match the phase fractions at 1180 K in the pickle. `plotting_80_GRC_20_718.py` incorrectly sets `comp_input = 40`; the CSV and Figure 4 identify that plot as 80 wt.% GRCop42. The generator uses 80 and maps each phase by CSV header to the original legend color. Pickles are inspected with `scripts/inspect_pickle_safely.py` before offline extraction; the web app reads JSON only.
