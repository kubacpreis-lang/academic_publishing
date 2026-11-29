r"""Extract the article's semantic text from a saved ScienceDirect HTML page.

Usage:
    python scripts/extract_html_article.py C:\path\to\Save.html

The generated JSON is checked into the app so the website does not need the
saved publisher page at runtime. Figures and tables are rendered by dedicated
React components and are therefore intentionally excluded from body text.
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

from bs4 import BeautifulSoup, Tag


ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "src" / "content" / "article-source.json"
MAIN_HEADINGS = (
    "1. Introduction",
    "2. Experimental methodology",
    "3. Results and discussion",
    "4. Conclusion",
)
MAIN_IDS = ("introduction", "methods", "results", "conclusion")
END_MATTER_HEADINGS = (
    "CRediT authorship contribution statement",
    "Declaration of competing interest",
    "Acknowledgements",
    "Data availability",
)


def clean(value: str) -> str:
    value = re.sub(r"\s+", " ", value.replace("\u00ad", "").replace("\u2062", " ")).strip()
    value = re.sub(r"\s+([,.;:!?\)])", r"\1", value)
    value = re.sub(r"(Fig\.\s+\d+)\s+([a-z](?:–[a-z])?)\b", r"\1\2", value)
    return value


def direct_heading(section: Tag) -> Tag:
    heading = section.find(["h2", "h3", "h4"], recursive=False)
    if heading is None:
        raise ValueError("Article section has no direct heading")
    return heading


def section_id(title: str) -> str:
    number = re.match(r"(\d+(?:\.\d+)*)", title)
    if number:
        return f"section-{number.group(1).replace('.', '-')}"
    return re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")


def paragraph_text(element: Tag) -> str:
    # Captions, tables, and screen-reader duplicates have their own components.
    clone = BeautifulSoup(str(element), "html.parser")
    for child in clone.select("figure, table, .screen-reader-only"):
        child.decompose()
    return clean(clone.get_text(" ", strip=True))


def extract_items(section: Tag, include_heading: bool = False) -> list[dict[str, str]]:
    items: list[dict[str, str]] = []
    for child in section.children:
        if not isinstance(child, Tag):
            continue
        if child.name in {"h2", "h3", "h4"}:
            if include_heading:
                title = clean(child.get_text(" ", strip=True))
                items.append({"type": "heading", "id": section_id(title), "text": title})
            continue
        if child.name == "section":
            items.extend(extract_items(child, include_heading=True))
            continue
        if child.name == "div" and "u-margin-s-bottom" in (child.get("class") or []):
            text = paragraph_text(child)
            # Figure and table elements have already been removed by
            # paragraph_text(). Scientific paragraphs frequently begin with a
            # figure reference (for example, "Fig. 12 shows …"), so filtering
            # by the first word silently drops legitimate article text.
            if text and text != ".":
                items.append({"type": "paragraph", "text": text})
    return items


def find_heading(soup: BeautifulSoup, title: str) -> Tag:
    for heading in soup.find_all(["h2", "h3", "h4"]):
        if clean(heading.get_text(" ", strip=True)) == title:
            return heading
    raise ValueError(f"Could not find heading: {title}")


def main(source_path: Path) -> None:
    soup = BeautifulSoup(source_path.read_text(encoding="utf-8"), "html.parser")

    abstract_heading = find_heading(soup, "Abstract")
    abstract_container = abstract_heading.parent
    abstract_body = abstract_container.find("div", class_="u-margin-s-bottom")
    if abstract_body is None:
        # The saved page currently wraps the body in a second `.abstract` div.
        candidates = abstract_container.find_all("div", recursive=False)
        abstract_body = candidates[-1] if candidates else None
    if abstract_body is None:
        raise ValueError("Could not locate abstract body")

    sections = []
    for full_title, stable_id in zip(MAIN_HEADINGS, MAIN_IDS, strict=True):
        heading = find_heading(soup, full_title)
        number, title = full_title.split(". ", 1)
        sections.append(
            {
                "id": stable_id,
                "number": number,
                "title": title,
                "items": extract_items(heading.parent),
            }
        )

    end_matter = []
    for title in END_MATTER_HEADINGS:
        heading = find_heading(soup, title)
        paragraphs = [item["text"] for item in extract_items(heading.parent) if item["type"] == "paragraph"]
        end_matter.append({"id": section_id(title), "title": title, "paragraphs": paragraphs})

    appendix_heading = next(
        heading
        for heading in soup.find_all("h2")
        if clean(heading.get_text(" ", strip=True)).startswith("Appendix A.")
    )
    appendix_items = extract_items(appendix_heading.parent)

    references_heading = find_heading(soup, "References")
    references = [clean(item.get_text(" ", strip=True)) for item in references_heading.parent.select("li")]

    payload = {
        "source": "Saved publisher HTML",
        "abstract": paragraph_text(abstract_body),
        "sections": sections,
        "endMatter": end_matter,
        "appendix": {
            "id": "appendix",
            "title": "Modeling the increase in strengthening between composition 1 and composition 2",
            "items": appendix_items,
        },
        "references": references,
    }
    OUTPUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {OUTPUT.relative_to(ROOT)} with {len(references)} references")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Pass the path to the saved HTML file")
    main(Path(sys.argv[1]).resolve())
