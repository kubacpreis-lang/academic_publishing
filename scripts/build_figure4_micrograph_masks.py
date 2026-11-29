"""Build conservative, reviewable color-region masks for Figure 4(d,f).

The phase names come from the author's corrected mapping, not from pixel color.
This script only assigns image regions to bright yellow (1), reddish (2), or
unclassified (0). It does not infer additional metallurgical phases.

Usage: python scripts/build_figure4_micrograph_masks.py --preview-dir test-results
"""

import argparse
import hashlib
import json
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter


ROOT = Path(__file__).resolve().parents[1]
IMAGE_DIR = ROOT / "public/figures/figure4-micrographs"
OUTPUT = ROOT / "src/content/figure4-micrograph-masks.json"
STEP = 2

# Thresholds operate on a lightly blurred RGB image. A deliberate gap between
# yellow and red thresholds, plus one-pixel erosion, leaves boundaries unknown.
LIMITS = {
    "B": {"yellow_min_r": 160, "yellow_min_g": 125, "yellow_min_ratio": .69,
          "red_min_r": 58, "red_min_g": 18, "red_max_ratio": .78},
    "C": {"yellow_min_r": 180, "yellow_min_g": 155, "yellow_min_ratio": .78,
          "red_min_r": 68, "red_min_g": 22, "red_max_ratio": .72},
}


def erode(binary):
    image = Image.fromarray(np.asarray(binary, dtype=np.uint8) * 255)
    return np.asarray(image.filter(ImageFilter.MinFilter(3))) == 255


def remove_tiny_regions(labels, phase, minimum):
    """Keep isolated specks and pore-like marks out of the phase hit map."""
    seen = np.zeros(labels.shape, dtype=bool)
    height, width = labels.shape
    for row, column in np.argwhere(labels == phase):
        row, column = int(row), int(column)
        if seen[row, column]:
            continue
        queue = deque([(row, column)])
        seen[row, column] = True
        region = []
        while queue:
            y, x = queue.popleft()
            region.append((y, x))
            for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (-1, 1), (1, -1), (1, 1)):
                ny, nx = y + dy, x + dx
                if 0 <= ny < height and 0 <= nx < width and not seen[ny, nx] and labels[ny, nx] == phase:
                    seen[ny, nx] = True
                    queue.append((ny, nx))
        if len(region) < minimum:
            for y, x in region:
                labels[y, x] = 0


def classify(image, limits):
    rgb = np.asarray(image.filter(ImageFilter.GaussianBlur(1.2)), dtype=np.float32)
    red, green, blue = (rgb[:, :, index] for index in range(3))
    ratio = green / np.maximum(red, 1)
    colored = (red - blue > 55) & (blue < 105)
    yellow = colored & (red >= limits["yellow_min_r"]) & (green >= limits["yellow_min_g"]) & (ratio >= limits["yellow_min_ratio"])
    reddish = colored & (red >= limits["red_min_r"]) & (green >= limits["red_min_g"]) & (ratio <= limits["red_max_ratio"]) & ~yellow
    labels = np.zeros((image.height, image.width), dtype=np.uint8)
    labels[erode(yellow)] = 1
    labels[erode(reddish)] = 2
    # A 2x2 block needs at least three agreeing classified source pixels.
    # Remaining blocks are unclassified; the full-resolution image is unchanged.
    padded = np.pad(labels, ((0, image.height % STEP), (0, image.width % STEP)))
    blocks = padded.reshape((image.height + 1) // STEP, STEP, (image.width + 1) // STEP, STEP)
    blocks = blocks.transpose(0, 2, 1, 3).reshape((image.height + 1) // STEP, (image.width + 1) // STEP, STEP * STEP)
    result = np.zeros(blocks.shape[:2], dtype=np.uint8)
    result[(blocks == 1).sum(axis=2) >= 3] = 1
    result[(blocks == 2).sum(axis=2) >= 3] = 2
    remove_tiny_regions(result, 1, 6)
    remove_tiny_regions(result, 2, 10)
    return result


def encode_rows(mask):
    rows = []
    for row in mask:
        runs = []
        start = 0
        previous = 0
        for x, value in enumerate(row):
            value = int(value)
            if value == previous:
                continue
            if previous:
                runs.append([start, x, previous])
            start, previous = x, value
        if previous:
            runs.append([start, len(row), previous])
        rows.append(runs)
    return rows


def preview(image, mask, destination):
    palette = np.zeros((mask.shape[0], mask.shape[1], 4), dtype=np.uint8)
    palette[mask == 1] = [250, 242, 50, 105]
    palette[mask == 2] = [229, 55, 51, 120]
    overlay = Image.fromarray(palette, "RGBA").resize(image.size, Image.Resampling.NEAREST)
    Image.alpha_composite(image.convert("RGBA"), overlay).save(destination)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--preview-dir", type=Path)
    args = parser.parse_args()
    if args.preview_dir:
        args.preview_dir.mkdir(parents=True, exist_ok=True)
    output = {"schemaVersion": 1, "pixelStep": STEP, "classes": {"1": "bright yellow", "2": "reddish"}, "panels": {}}
    for panel, limits in LIMITS.items():
        source = IMAGE_DIR / f"solidification_path_{panel}.png"
        image = Image.open(source).convert("RGB")
        mask = classify(image, limits)
        output["panels"][panel] = {
            "source": source.name,
            "sourceSha256": hashlib.sha256(source.read_bytes()).hexdigest(),
            "width": int(mask.shape[1]), "height": int(mask.shape[0]),
            "rows": encode_rows(mask),
        }
        counts = np.bincount(mask.ravel(), minlength=3)
        print(panel, image.size, "mask", mask.shape, "unclassified/yellow/reddish", counts.tolist())
        if args.preview_dir:
            preview(image, mask, args.preview_dir / f"figure4-mask-{panel}.png")
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(output, separators=(",", ":")), encoding="utf-8")
    print("Wrote", OUTPUT, OUTPUT.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
