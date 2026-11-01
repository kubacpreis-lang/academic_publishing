"""One-off development helper for the single-paper prototype."""
from pathlib import Path
import json
import re
import shutil
import fitz

ROOT = Path(__file__).resolve().parents[1]
SOURCE = Path(r"C:\Users\jpreis\Downloads\1-s2.0-S0264127525001534-main.pdf")
PUBLIC = ROOT / "public"
FIGURES = PUBLIC / "figures"
DATA = ROOT / "src" / "content"

PUBLIC.mkdir(exist_ok=True)
FIGURES.mkdir(exist_ok=True)
DATA.mkdir(parents=True, exist_ok=True)
shutil.copy2(SOURCE, PUBLIC / "original-paper.pdf")

doc = fitz.open(SOURCE)

# The publication contains one composite raster per numbered figure (two/three on
# pages 7, 8, and 10). Xrefs are selected from the inspected source, not guessed.
figure_xrefs = {
    1: (3, 37), 2: (4, 53), 3: (5, 65), 4: (6, 78),
    5: (7, 90), 6: (7, 92), 7: (8, 105), 8: (8, 107),
    9: (8, 109), 10: (9, 121), 11: (10, 144), 12: (10, 146),
    13: (11, 163),
}
for number, (page, xref) in figure_xrefs.items():
    image = doc.extract_image(xref)
    path = FIGURES / f"figure-{number}.{image['ext']}"
    path.write_bytes(image["image"])

pages = []
for index, page in enumerate(doc):
    text = page.get_text("text", sort=True).replace("\u00ad", "")
    blocks = []
    for block in page.get_text("blocks"):
        x0, y0, x1, y1, block_text = block[:5]
        blocks.append({
            "x0": round(x0, 2), "y0": round(y0, 2),
            "x1": round(x1, 2), "y1": round(y1, 2),
            "text": block_text.strip(),
        })
    pages.append({"page": index + 1, "text": text.strip(), "blocks": blocks})

(DATA / "paper-source.json").write_text(
    json.dumps({"metadata": doc.metadata, "pages": pages}, ensure_ascii=False, indent=2),
    encoding="utf-8",
)
print(f"Copied PDF, extracted {len(figure_xrefs)} figures, preserved {len(pages)} text pages")
