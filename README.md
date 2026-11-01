# Lumin Research prototype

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

The Researcher edition presents continuous section-based text reconstructed from the source PDF. Its discussions are scoped independently to the article, sections, figures, tables, and equations. Public and Student comments remain article-wide. Demonstration peer reviews are explicitly fictional and are stored separately in `src/content/reviews.ts`.

## Checks

```powershell
npm run typecheck
npm test
npm run build
```

## Content notes

- `src/content/paper.ts` contains editable metadata, summaries, reading-level content, captions, and transparency data.
- `src/content/paper-source.json` preserves the page-by-page PyMuPDF extraction for the Researcher edition.
- `public/original-paper.pdf` is an unmodified copy of the supplied publisher PDF.
- `public/figures` contains the 13 raster figures embedded in that PDF.
- The original PDF remains authoritative where extraction introduced line wraps or where tables/equations are too complex for the prototype typesetting.
