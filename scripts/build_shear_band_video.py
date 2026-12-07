"""Stage unchanged source media and a stream-copied, fast-start MP4.

Usage: python scripts/build_shear_band_video.py [--review]
Optional --source-video/--source-image override the supplied Downloads paths.
After the first run, saved project sources also permit offline rebuilding.
--review exports every decoded frame with the reference-style callout, plus sheets.
No tracking is inferred from the strain-map color scale. Coordinates are manually
reviewable in src/content/shear-band-callout.json.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import shutil
import subprocess
from pathlib import Path

import imageio_ffmpeg
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "public/media/shear-bands"
TRACKING = ROOT / "src/content/shear-band-callout.json"


def digest(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def tip_at(tracking: dict, time: float) -> list[float]:
    keys = tracking["keyframes"]
    for left, right in zip(keys, keys[1:]):
        if left["time"] <= time <= right["time"]:
            amount = (time - left["time"]) / (right["time"] - left["time"])
            return [a + (b - a) * amount for a, b in zip(left["tip"], right["tip"])]
    return keys[-1]["tip"]


def arrow_points(tracking: dict, time: float) -> list[tuple[float, float]]:
    arrow = tracking["arrow"]
    tip = tip_at(tracking, time)
    tail = arrow["tail"]
    dx, dy = tip[0] - tail[0], tip[1] - tail[1]
    length = (dx * dx + dy * dy) ** .5
    ux, uy = dx / length, dy / length
    nx, ny = -uy, ux
    neck = [tip[0] - ux * arrow["headLength"], tip[1] - uy * arrow["headLength"]]
    def side(point, offset):
        return (point[0] + nx * offset, point[1] + ny * offset)
    shaft, head = arrow["shaftWidth"] / 2, arrow["headWidth"] / 2
    return [side(tail, shaft), side(neck, shaft), side(neck, head), tuple(tip), side(neck, -head), side(neck, -shaft), side(tail, -shaft)]


def dotted_guides(tracking: dict, time: float) -> list[list[tuple[float, float]]]:
    guides = tracking["dottedGuides"]
    keys = guides["gaugeKeyframes"]
    right = next(key for key in keys if key["time"] >= time)
    left = keys[max(0, keys.index(right) - 1)]
    amount = 0 if right["time"] == left["time"] else (time - left["time"]) / (right["time"] - left["time"])
    bounds = [a + (b - a) * amount for a, b in zip(left["bounds"], right["bounds"])]
    source = guides["referenceGauge"]
    return [[(bounds[0] + (x - source[0]) / (source[2] - source[0]) * (bounds[2] - bounds[0]),
              bounds[1] + (y - source[1]) / (source[3] - source[1]) * (bounds[3] - bounds[1])) for x, y in line] for line in guides["referenceLines"]]


def draw_dotted_guides(draw, tracking: dict, time: float) -> None:
    for start, end in dotted_guides(tracking, time):
        dx, dy = end[0] - start[0], end[1] - start[1]
        length = (dx * dx + dy * dy) ** .5
        position = 0
        while position < length:
            stop = min(length, position + 22)
            a = (start[0] + dx * position / length, start[1] + dy * position / length)
            b = (start[0] + dx * stop / length, start[1] + dy * stop / length)
            draw.line((a, b), fill="#111111", width=6)
            position += 40


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source-video", type=Path, default=Path("C:/Users/jpreis/Downloads/parameter2_figure.mp4"))
    parser.add_argument("--source-image", type=Path, default=Path("C:/Users/jpreis/Downloads/Image_original.png"))
    parser.add_argument("--review", action="store_true")
    args = parser.parse_args()
    OUTPUT.mkdir(parents=True, exist_ok=True)
    source = OUTPUT / "source.mp4"
    original = OUTPUT / "original.png"
    for supplied, saved in [(args.source_video, source), (args.source_image, original)]:
        if supplied.exists() and supplied.resolve() != saved.resolve():
            shutil.copyfile(supplied, saved)
        if not saved.exists():
            raise FileNotFoundError(f"Missing supplied media: {supplied}")
    video = OUTPUT / "deformation.mp4"
    subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-v", "error", "-i", str(source), "-map", "0:v:0", "-c:v", "copy", "-an", "-movflags", "+faststart", str(video)], check=True)
    tracking = json.loads(TRACKING.read_text())
    review = ROOT / ".artifacts/shear-band-video/review"
    if args.review:
        review.mkdir(parents=True, exist_ok=True)
    reader = imageio_ffmpeg.read_frames(str(video), pix_fmt="rgb24")
    metadata = next(reader)
    decoded = hashlib.sha256()
    posters = []
    frame_count = 0
    label_font = ImageFont.truetype("C:/Windows/Fonts/times.ttf", tracking["label"]["fontSize"])
    poster_index = round(tracking["posterTime"] * metadata["fps"])
    for index, frame in enumerate(reader):
        frame_count += 1
        decoded.update(frame)
        if not args.review and index != poster_index:
            continue
        picture = Image.frombytes("RGB", metadata["size"], frame)
        if index == poster_index:
            picture.save(OUTPUT / "poster.png")
        if not args.review:
            continue
        time = index / metadata["fps"]
        draw = ImageDraw.Draw(picture)
        if tracking["visibility"]["start"] <= time <= tracking["visibility"]["end"]:
            draw_dotted_guides(draw, tracking, time)
            draw.polygon(arrow_points(tracking, time), fill="white", outline="#17221f", width=4)
            x, y, width, height = tracking["label"]["box"]
            draw.rectangle((x, y, x + width, y + height), fill="white", outline="#17221f", width=2)
            draw.text((x + width / 2, y + height / 2), tracking["label"]["text"], anchor="mm", fill="#17221f", font=label_font)
        picture.save(review / f"{index:04d}.png")
        if index % 15 == 0 or index == poster_index:
            thumb = ImageOps.contain(picture, (230, 390))
            cell = Image.new("RGB", (250, 420), "white")
            cell.paste(thumb, ((250 - thumb.width) // 2, 0))
            ImageDraw.Draw(cell).text((8, 400), f"{time:.2f}s / frame {index}", fill="black")
            posters.append(cell)
    reader.close()
    source_decoded = hashlib.sha256()
    source_reader = imageio_ffmpeg.read_frames(str(source), pix_fmt="rgb24")
    next(source_reader)
    for frame in source_reader:
        source_decoded.update(frame)
    source_reader.close()
    if source_decoded.digest() != decoded.digest():
        raise ValueError("Export changed decoded source-video pixels")
    if args.review:
        for start in range(0, len(posters), 12):
            batch = posters[start:start + 12]
            sheet = Image.new("RGB", (1000, 420 * ((len(batch) + 3) // 4)), "#e8e8e8")
            for i, cell in enumerate(batch):
                sheet.paste(cell, ((i % 4) * 250, (i // 4) * 420))
            sheet.save(review / f"sheet-{start // 12 + 1}.png")
    with Image.open(original) as image:
        image_size = list(image.size)
    manifest = {
        "sourceVideo": "parameter2_figure.mp4", "sourceImage": "Image_original.png",
        "sourceVideoSha256": digest(source), "sourceImageSha256": digest(original),
        "exportSha256": digest(video), "decodedVideoSha256": decoded.hexdigest(),
        "unchangedDecodedFrames": True, "frameCount": frame_count,
        "width": metadata["size"][0], "height": metadata["size"][1],
        "fps": metadata["fps"], "duration": frame_count / metadata["fps"],
        "codec": metadata["codec"], "pixelFormat": metadata["pix_fmt"],
        "originalImageSize": image_size, "posterTime": tracking["posterTime"],
        "transformation": "Video-only stream copy with MP4 faststart. Original timing, frames and aspect ratio retained. No burned-in annotations.",
        "trackingSource": "src/content/shear-band-callout.json"
    }
    (OUTPUT / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(manifest, indent=2))


if __name__ == "__main__":
    main()
