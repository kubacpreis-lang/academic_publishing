"""Build the narrated 9:16 Public-edition summary video from verified project data."""

from __future__ import annotations

import json
import math
import shutil
import subprocess
import wave
from dataclasses import dataclass
from pathlib import Path
from typing import Callable, Iterable

import imageio_ffmpeg
from PIL import Image, ImageColor, ImageDraw, ImageFont, ImageOps


ROOT = Path(__file__).resolve().parents[1]
FIGURES = ROOT / "public" / "figures"
OUTPUT = ROOT / "public" / "media"
WIDTH, HEIGHT, FPS = 1080, 1920, 30
GREEN = "#176b57"
ORANGE = "#ed6b2d"
INK = "#17221f"
MUTED = "#66736e"
PAPER = "#fbfcfa"
HAZARD = "#bc3f4d"
SAFE = "#cfe7d6"


@dataclass(frozen=True)
class Segment:
    path: Path
    duration: int
    animated: bool = False


def font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    name = "segoeuib.ttf" if bold else "segoeui.ttf"
    return ImageFont.truetype(str(Path("C:/Windows/Fonts") / name), size)


def wrapped(draw: ImageDraw.ImageDraw, text: str, face: ImageFont.FreeTypeFont, max_width: int) -> list[str]:
    words = text.split()
    lines: list[str] = []
    current = ""
    for word in words:
        candidate = f"{current} {word}".strip()
        if draw.textbbox((0, 0), candidate, font=face)[2] <= max_width:
            current = candidate
        else:
            if current:
                lines.append(current)
            current = word
    if current:
        lines.append(current)
    return lines


def draw_text_block(draw: ImageDraw.ImageDraw, text: str, xy: tuple[int, int], face: ImageFont.FreeTypeFont, fill: str, width: int, spacing: int = 14) -> int:
    x, y = xy
    line_height = face.size + spacing
    for line in wrapped(draw, text, face, width):
        draw.text((x, y), line, font=face, fill=fill)
        y += line_height
    return y


def place_image(canvas: Image.Image, source: Path, box: tuple[int, int, int, int], background: str = "white") -> None:
    left, top, right, bottom = box
    with Image.open(source) as opened:
        image = ImageOps.exif_transpose(opened).convert("RGB")
        image.thumbnail((right - left, bottom - top), Image.Resampling.LANCZOS)
        plate = Image.new("RGB", (right - left, bottom - top), background)
        plate.paste(image, ((plate.width - image.width) // 2, (plate.height - image.height) // 2))
        canvas.paste(plate, (left, top))


def base_slide(kicker: str, title: str, number: str) -> tuple[Image.Image, ImageDraw.ImageDraw, int]:
    canvas = Image.new("RGB", (WIDTH, HEIGHT), PAPER)
    draw = ImageDraw.Draw(canvas)
    draw.rectangle((0, 0, WIDTH, 26), fill=GREEN)
    draw.text((76, 72), "NPI  /  STUDY IN 60 SECONDS", font=font(26, True), fill=GREEN)
    draw.text((76, 148), number, font=font(34, True), fill="#9aa7a2")
    draw.text((150, 150), kicker.upper(), font=font(28, True), fill=GREEN)
    y = draw_text_block(draw, title, (76, 218), font(66, True), INK, 920, 16)
    return canvas, draw, y


def make_static_segments(directory: Path) -> list[Segment]:
    segments: list[Segment] = []

    canvas, draw, y = base_slide("Featured research", "Joining two rocket alloys", "00")
    draw.rounded_rectangle((76, y + 52, 1004, y + 412), 28, fill="#e4f0eb")
    draw.text((120, y + 108), "INCONEL 718", font=font(42, True), fill=INK)
    draw.text((120, y + 168), "HIGH-TEMPERATURE STRENGTH", font=font(24, True), fill=MUTED)
    draw.text((120, y + 245), "+", font=font(48, True), fill=GREEN)
    draw.text((210, y + 252), "GRCop42  /  HEAT CONDUCTION", font=font(28, True), fill=INK)
    place_image(canvas, FIGURES / "figure-2.png", (76, y + 470, 1004, 1740))
    path = directory / "00-title.png"
    canvas.save(path, optimize=True)
    segments.append(Segment(path, 5))

    canvas, draw, y = base_slide("The problem", "Direct joint vs. graded joint", "01")
    place_image(canvas, FIGURES / "figure-2.png", (76, y + 52, 1004, 1540))
    draw.rounded_rectangle((76, 1600, 1004, 1785), 24, fill="#fff0ed")
    draw.text((118, 1655), "DIRECT INTERFACE", font=font(29, True), fill="#8b2f38")
    draw.text((118, 1707), "CRACKING  /  BRITTLE-PHASE RISK", font=font(25, True), fill="#8b2f38")
    path = directory / "01-problem.png"
    canvas.save(path, optimize=True)
    segments.append(Segment(path, 10))

    canvas, draw, y = base_slide("Why it matters", "Two alloys. Two functions.", "02")
    cards = [
        ("INCONEL 718", "HIGH-TEMPERATURE STRENGTH", "#e5ece9"),
        ("GRADED JOINT", "CONTROL THE COMPOSITION CHANGE", GREEN),
        ("GRCop42", "HIGH THERMAL CONDUCTIVITY", "#e8f2ee"),
    ]
    card_top = y + 75
    for index, (name, detail, color) in enumerate(cards):
        top = card_top + index * 350
        dark = index == 1
        draw.rounded_rectangle((76, top, 1004, top + 280), 26, fill=color)
        draw.text((122, top + 62), name, font=font(46, True), fill="white" if dark else INK)
        draw.text((122, top + 145), detail, font=font(25, True), fill="#d9ece5" if dark else MUTED)
        if index < 2:
            draw.polygon([(540, top + 300), (514, top + 330), (566, top + 330)], fill=GREEN)
    path = directory / "02-relevance.png"
    canvas.save(path, optimize=True)
    segments.append(Segment(path, 8))

    canvas, draw, y = base_slide("What comes next", "Validation before service", "05")
    items = ["STRENGTH + FATIGUE", "HEAT FLOW + THERMAL CYCLING", "REDUCE PORES + OXIDES", "FULL-SCALE COMPONENTS"]
    top = y + 80
    for index, item in enumerate(items, start=1):
        row = top + (index - 1) * 250
        draw.ellipse((82, row, 154, row + 72), fill=GREEN)
        draw.text((104, row + 13), str(index), font=font(30, True), fill="white")
        draw.text((188, row + 14), item, font=font(34, True), fill=INK)
        if index < len(items):
            draw.line((118, row + 78, 118, row + 230), fill="#9dbbb0", width=6)
    draw.text((76, 1780), "READ THE EVIDENCE  ·  ASK WHAT IT PROVES", font=font(24, True), fill=GREEN)
    path = directory / "05-next.png"
    canvas.save(path, optimize=True)
    segments.append(Segment(path, 8))
    return segments


def barycentric(point: tuple[float, float], vertices: tuple[tuple[float, float], ...]) -> tuple[float, float, float] | None:
    (ax, ay), (bx, by), (cx, cy) = vertices
    denominator = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
    first = ((by - cy) * (point[0] - cx) + (cx - bx) * (point[1] - cy)) / denominator
    second = ((cy - ay) * (point[0] - cx) + (ax - cx) * (point[1] - cy)) / denominator
    third = 1 - first - second
    if min(first, second, third) < 0:
        return None
    return first, second, third


def nearest_composition(weights: tuple[float, float, float]) -> tuple[int, int, int]:
    raw = [max(0.0, value * 100) for value in weights]
    rounded = [math.floor(value) for value in raw]
    remainder = 100 - sum(rounded)
    order = sorted(range(3), key=lambda index: raw[index] - rounded[index], reverse=True)
    for index in range(remainder):
        rounded[order[index % 3]] += 1
    for index, value in enumerate(rounded):
        if value == 0:
            donor = rounded.index(max(rounded))
            rounded[index] = 1
            rounded[donor] -= 1
    return tuple(rounded)  # type: ignore[return-value]


def normalized_vertices(diagram_id: str) -> tuple[tuple[float, float], ...]:
    if diagram_id == "grcop42-cu-ni":
        return ((0.5, 0.14), (0.15, 0.82), (0.85, 0.82))
    return ((0.15, 0.16), (0.85, 0.16), (0.5, 0.84))


def composition_point(composition: tuple[int, int, int], vertices: tuple[tuple[float, float], ...], box: tuple[int, int, int, int]) -> tuple[float, float]:
    left, top, right, bottom = box
    x = sum(composition[index] * vertices[index][0] for index in range(3)) / 100
    y = sum(composition[index] * vertices[index][1] for index in range(3)) / 100
    return left + x * (right - left), top + y * (bottom - top)


def render_solidification_map(diagram: dict, categories: list[dict], size: tuple[int, int]) -> Image.Image:
    width, height = size
    image = Image.new("RGB", size, "#f8faf8")
    draw = ImageDraw.Draw(image)
    vertices = normalized_vertices(diagram["id"])
    lookup = {(first, second, third): categories[category]["group"] for first, second, third, category in diagram["points"]}
    colors = {"A": SAFE, "B": "#e67d82", "C": HAZARD}
    pixels = image.load()
    for y in range(0, height, 2):
        for x in range(0, width, 2):
            weights = barycentric((x / width, y / height), vertices)
            if weights is None:
                continue
            group = lookup.get(nearest_composition(weights))
            if group is None:
                continue
            color = colors[group]
            for py in range(y, min(y + 2, height)):
                for px in range(x, min(x + 2, width)):
                    pixels[px, py] = ImageColor.getrgb(color)
    points = [(x * width, y * height) for x, y in vertices]
    draw.line(points + [points[0]], fill=INK, width=4, joint="curve")
    labels = diagram["components"]
    offsets = [(0, -38), (-14, 12), (14, 12)] if diagram["id"] == "grcop42-cu-ni" else [(-10, -40), (10, -40), (0, 14)]
    anchors = ["mm", "ra", "la"] if diagram["id"] == "grcop42-cu-ni" else ["la", "ra", "ma"]
    for (x, y), label, offset, anchor in zip(points, labels, offsets, anchors):
        draw.text((x + offset[0], y + offset[1]), label, font=font(25, True), fill=INK, anchor=anchor)
    return image


def smoothstep(value: float) -> float:
    value = min(1.0, max(0.0, value))
    return value * value * (3 - 2 * value)


def arrowhead(draw: ImageDraw.ImageDraw, start: tuple[float, float], end: tuple[float, float], color: str, size: float = 22) -> None:
    angle = math.atan2(end[1] - start[1], end[0] - start[0])
    left = (end[0] - size * math.cos(angle - 0.55), end[1] - size * math.sin(angle - 0.55))
    right = (end[0] - size * math.cos(angle + 0.55), end[1] - size * math.sin(angle + 0.55))
    draw.polygon([end, left, right], fill=color)


def draw_progress_line(
    draw: ImageDraw.ImageDraw,
    start: tuple[float, float],
    end: tuple[float, float],
    progress: float,
    dashed: bool = False,
) -> tuple[float, float]:
    progress = min(1.0, max(0.0, progress))
    tip = (start[0] + (end[0] - start[0]) * progress, start[1] + (end[1] - start[1]) * progress)
    if progress <= 0:
        return tip
    if dashed:
        distance = math.dist(start, tip)
        dash, gap = 24.0, 15.0
        offset = 0.0
        while offset < distance:
            first = offset / distance
            second = min(distance, offset + dash) / distance
            dash_start = (start[0] + (tip[0] - start[0]) * first, start[1] + (tip[1] - start[1]) * first)
            dash_end = (start[0] + (tip[0] - start[0]) * second, start[1] + (tip[1] - start[1]) * second)
            draw.line((dash_start, dash_end), fill=ORANGE, width=11)
            offset += dash + gap
    else:
        draw.line((start, tip), fill=ORANGE, width=11)
    if progress > 0.04:
        arrowhead(draw, start, tip, ORANGE)
    return tip


def marker(draw: ImageDraw.ImageDraw, point: tuple[float, float], label: str, detail: str, active: bool = True) -> None:
    radius = 24 if active else 18
    draw.ellipse((point[0] - radius, point[1] - radius, point[0] + radius, point[1] + radius), fill="white", outline=GREEN if active else MUTED, width=7)
    draw.text((point[0], point[1] - 1), label, font=font(18, True), fill=INK, anchor="mm")
    box = draw.textbbox((0, 0), detail, font=font(18, True))
    width = box[2] - box[0] + 20
    draw.rounded_rectangle((point[0] - width / 2, point[1] + 31, point[0] + width / 2, point[1] + 65), 8, fill="#ffffffeb", outline="#cbd5d1")
    draw.text((point[0], point[1] + 48), detail, font=font(18, True), fill=INK, anchor="mm")


def encode_animation(path: Path, duration: int, render: Callable[[float], Image.Image]) -> None:
    command = [
        imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-loglevel", "error",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{WIDTH}x{HEIGHT}", "-r", str(FPS), "-i", "-",
        "-an", "-c:v", "libx264", "-preset", "veryfast", "-crf", "22", "-pix_fmt", "yuv420p", str(path),
    ]
    process = subprocess.Popen(command, stdin=subprocess.PIPE)
    assert process.stdin is not None
    try:
        for frame_number in range(duration * FPS):
            process.stdin.write(render(frame_number / FPS).convert("RGB").tobytes())
    finally:
        process.stdin.close()
    if process.wait() != 0:
        raise RuntimeError(f"Animation encoding failed: {path}")


def make_method_animation(directory: Path) -> Segment:
    data = json.loads((ROOT / "src" / "content" / "figure3-data.json").read_text(encoding="utf-8"))
    diagrams = {diagram["id"]: diagram for diagram in data["diagrams"]}
    right_box = (85, 455, 995, 1035)
    left_box = (85, 1120, 995, 1700)
    right_vertices = normalized_vertices("grcop42-in718-ni")
    left_vertices = normalized_vertices("grcop42-cu-ni")
    right_map = render_solidification_map(diagrams["grcop42-in718-ni"], data["categories"], (right_box[2] - right_box[0], right_box[3] - right_box[1]))
    left_map = render_solidification_map(diagrams["grcop42-cu-ni"], data["categories"], (left_box[2] - left_box[0], left_box[3] - left_box[1]))

    inconel = composition_point((0, 100, 0), right_vertices, right_box)
    t1_projection = composition_point((60, 0, 40), right_vertices, right_box)
    t1 = composition_point((20, 40, 40), left_vertices, left_box)
    t2 = composition_point((60, 40, 0), left_vertices, left_box)
    grcop42 = composition_point((100, 0, 0), left_vertices, left_box)

    def render(time: float) -> Image.Image:
        canvas, draw, _ = base_slide("The approach", "Design the gradient", "03")
        canvas.paste(right_map, (right_box[0], right_box[1]))
        canvas.paste(left_map, (left_box[0], left_box[1]))
        draw.text((540, 424), "GRCop42 / Inconel 718 / Ni", font=font(25, True), fill=INK, anchor="mm")
        draw.text((540, 1100), "GRCop42 / Cu / Ni", font=font(25, True), fill=INK, anchor="mm")
        pulse = int(18 * (0.5 + 0.5 * math.sin(time * math.pi * 2)))
        draw.rounded_rectangle((76, 350, 1004, 398), 12, fill=(188 + pulse, 63 + pulse // 3, 77 + pulse // 4))
        draw.text((540, 374), "RED = MISCIBILITY-GAP / BRITTLE-PHASE RISK", font=font(20, True), fill="white", anchor="mm")

        p1 = smoothstep((time - 0.8) / 4.2)
        p2 = smoothstep((time - 5.7) / 3.6)
        p3 = smoothstep((time - 9.2) / 3.1)
        draw_progress_line(draw, inconel, t1_projection, p1, dashed=True)
        if p1 > 0.96:
            draw.rounded_rectangle((210, 1036, 870, 1074), 9, fill="#eef2f0")
            draw.text((540, 1055), "TERNARY PROJECTION ABOVE → EXACT T1 BELOW", font=font(20, True), fill=MUTED, anchor="mm")
        if p2 > 0:
            draw_progress_line(draw, t1, t2, p2)
        if p3 > 0:
            draw_progress_line(draw, t2, grcop42, p3)

        marker(draw, inconel, "IN", "Inconel 718")
        if p1 > 0.72:
            marker(draw, t1_projection, "T1", "projection: 60 GRC / 40 Ni")
        if p1 > 0.96:
            marker(draw, t1, "T1", "20 GRC / 40 Cu / 40 Ni")
        if p2 > 0.72:
            marker(draw, t2, "T2", "60 GRC / 40 Cu")
        if p3 > 0.72:
            marker(draw, grcop42, "G", "GRCop42")

        if time >= 12.0:
            alpha = min(1.0, (time - 12.0) / 0.7)
            banner = Image.new("RGBA", (928, 104), (23, 107, 87, int(245 * alpha)))
            canvas.paste(banner, (76, 1770), banner)
            draw.text((540, 1800), "DESIGNED TO AVOID BRITTLE FAILURE", font=font(27, True), fill="white", anchor="mm")
            draw.text((540, 1842), "Model risk regions remain; experiments validate the route", font=font(21, True), fill="white", anchor="mm")
        return canvas

    output = directory / "03-method.mp4"
    encode_animation(output, 15, render)
    return Segment(output, 15, True)


def fit_contain(image: Image.Image, size: tuple[int, int], background: str = "white") -> Image.Image:
    fitted = image.copy()
    fitted.thumbnail(size, Image.Resampling.LANCZOS)
    plate = Image.new("RGB", size, background)
    plate.paste(fitted, ((size[0] - fitted.width) // 2, (size[1] - fitted.height) // 2))
    return plate


def make_results_animation(directory: Path) -> Segment:
    """Compare the verified original Figure 8(a) and Figure 9(a) micrographs."""
    sources = OUTPUT / "video-sources"
    direct = Image.open(sources / "islands_figure.png").convert("RGB")
    graded = Image.open(sources / "no_islands_figure.png").convert("RGB")
    viewport = (76, 500, 1004, 1700)
    view_size = (928, 1200)

    def inspect_image(image: Image.Image, target: tuple[float, ...], time: float) -> tuple[Image.Image, tuple[float, ...]]:
        # Expand the initial crop to contain the entire original without distortion.
        aspect = view_size[0] / view_size[1]
        height = max(image.height, image.width / aspect)
        width = height * aspect
        initial = ((image.width - width) / 2, (image.height - height) / 2,
                   (image.width + width) / 2, (image.height + height) / 2)
        progress = smoothstep((time - 1.0) / 2.7)
        crop = tuple(initial[i] + (target[i] - initial[i]) * progress for i in range(4))
        return image.transform(view_size, Image.Transform.EXTENT, crop,
                               Image.Resampling.BICUBIC, fillcolor="#f1f3f1"), crop

    def render(time: float) -> Image.Image:
        canvas, draw, _ = base_slide("The results", "Direct vs. graded joint", "04")
        is_direct = time < 6.0
        local_time = time if is_direct else time - 6.0
        image = direct if is_direct else graded
        # Both target windows have exactly the viewport aspect ratio.
        target = (186.0, 285.0, 488.0, 675.52) if is_direct else (100.0, 410.0, 297.0, 664.74)
        frame, crop = inspect_image(image, target, local_time)
        canvas.paste(frame, viewport[:2])
        color = HAZARD if is_direct else GREEN
        draw.rounded_rectangle((76, 350, 1004, 422), 14, fill=color)
        heading = "DIRECT JOINT: ISLAND FORMATION" if is_direct else "GRADED JOINT: PORES REMAIN"
        draw.text((540, 386), heading, font=font(30, True), fill="white", anchor="mm")
        source_label = "FIGURE 8(a) / ORIGINAL MICROGRAPH" if is_direct else "FIGURE 9(a) / ORIGINAL MICROGRAPH"
        draw.text((540, 460), source_label, font=font(23, True), fill=MUTED, anchor="mm")

        def outline(bounds: tuple[float, ...]) -> None:
            x0 = viewport[0] + (bounds[0] - crop[0]) * view_size[0] / (crop[2] - crop[0])
            y0 = viewport[1] + (bounds[1] - crop[1]) * view_size[1] / (crop[3] - crop[1])
            x1 = viewport[0] + (bounds[2] - crop[0]) * view_size[0] / (crop[2] - crop[0])
            y1 = viewport[1] + (bounds[3] - crop[1]) * view_size[1] / (crop[3] - crop[1])
            draw.ellipse((x0, y0, x1, y1), outline="#fff2b0", width=5)

        if local_time >= 3.3:
            if is_direct:
                # Large Cu-deprived island, matching the Island arrow in Figure 8(b).
                outline((229, 334, 450, 471))
            else:
                # Three large irregular LOF pores in Transition 1, Figure 9(a).
                for x, y, radius in [(197, 493, 23), (163, 542, 18), (198, 589, 20)]:
                    outline((x - radius, y - radius, x + radius, y + radius))
        draw.rounded_rectangle((76, 1735, 1004, 1870), 12, fill="#eaf0ec")
        if is_direct:
            draw.text((540, 1774), "MISCIBILITY GAP: LIQUID SEPARATION", font=font(26, True), fill=INK, anchor="mm")
            draw.text((540, 1824), "Cu-deprived island / brittle phases", font=font(28, True), fill=HAZARD, anchor="mm")
        else:
            draw.text((540, 1774), "NO ISLANDS OBSERVED", font=font(29, True), fill=GREEN, anchor="mm")
            draw.text((540, 1824), "Examined microstructure / residual LOF pores", font=font(24, True), fill=INK, anchor="mm")
        return canvas

    output = directory / "04-results.mp4"
    encode_animation(output, 14, render)
    return Segment(output, 14, True)


def build_narration(directory: Path) -> list[Path]:
    subprocess.run([
        "powershell", "-NoProfile", "-ExecutionPolicy", "Bypass",
        "-File", str(ROOT / "scripts" / "build_public_summary_narration.ps1"),
        "-OutputDirectory", str(directory),
    ], check=True)
    paths = [directory / f"{index:02d}-narration.wav" for index in range(6)]
    # Pin the comparison's audio cut to the image change at six seconds.
    direct_audio = directory / "04-direct.wav"
    paths[4].rename(direct_audio)
    graded_audio = directory / "04-graded.wav"
    subprocess.run([
        imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-loglevel", "error",
        "-i", str(direct_audio), "-i", str(graded_audio),
        "-filter_complex", "[0:a]apad,atrim=duration=6[a];[1:a]apad,atrim=duration=8[b];[a][b]concat=n=2:v=0:a=1[out]",
        "-map", "[out]", str(paths[4]),
    ], check=True)
    for source, maximum in [(direct_audio, 6), (graded_audio, 8)]:
        with wave.open(str(source)) as audio:
            duration = audio.getnframes() / audio.getframerate()
        if duration > maximum:
            raise ValueError(f"Narration exceeds its comparison scene: {source.name}: {duration:.3f}s")
        source.unlink()
    for path, maximum in zip(paths, [5, 10, 8, 15, 14, 8]):
        with wave.open(str(path)) as audio:
            duration = audio.getnframes() / audio.getframerate()
        print(f"Narration {path.name}: {duration:.3f}s / {maximum}s", flush=True)
        if duration > maximum:
            # Preserve pitch while fitting the explicit alloy pronunciation.
            adjusted = path.with_name(path.stem + "-fitted.wav")
            tempo = duration / (maximum - 0.15)
            if tempo > 1.12:
                raise ValueError("Narration needs shortening rather than excessive acceleration")
            subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-loglevel", "error",
                            "-i", str(path), "-af", f"atempo={tempo}", str(adjusted)], check=True)
            adjusted.replace(path)
    return paths


def encode(segments: list[Segment], narrations: list[Path], output: Path) -> None:
    command = [imageio_ffmpeg.get_ffmpeg_exe(), "-y"]
    for segment in segments:
        command += ["-i", str(segment.path)]
    for narration in narrations:
        command += ["-i", str(narration)]
    filters: list[str] = []
    video_labels: list[str] = []
    audio_labels: list[str] = []
    for index, segment in enumerate(segments):
        fade_out = max(0, segment.duration - 0.35)
        if segment.animated:
            filters.append(f"[{index}:v]fps={FPS},scale={WIDTH}:{HEIGHT},trim=duration={segment.duration},setpts=PTS-STARTPTS,fade=t=in:st=0:d=0.3,fade=t=out:st={fade_out}:d=0.35,setsar=1[v{index}]")
        else:
            frames = segment.duration * FPS
            filters.append(f"[{index}:v]zoompan=z='min(zoom+0.00004,1.018)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={frames}:s={WIDTH}x{HEIGHT}:fps={FPS},fade=t=in:st=0:d=0.3,fade=t=out:st={fade_out}:d=0.35,setsar=1[v{index}]")
        audio_index = len(segments) + index
        filters.append(f"[{audio_index}:a]apad,atrim=duration={segment.duration},asetpts=PTS-STARTPTS[a{index}]")
        video_labels.append(f"[v{index}]")
        audio_labels.append(f"[a{index}]")
    filters.append(f"{''.join(video_labels)}concat=n={len(segments)}:v=1:a=0[outv]")
    filters.append(f"{''.join(audio_labels)}concat=n={len(segments)}:v=0:a=1[outa]")
    command += [
        "-filter_complex", ";".join(filters), "-map", "[outv]", "-map", "[outa]",
        "-c:v", "libx264", "-preset", "medium", "-crf", "24", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "128k", "-t", "60", "-movflags", "+faststart", str(output),
    ]
    subprocess.run(command, check=True)


def main() -> None:
    OUTPUT.mkdir(parents=True, exist_ok=True)
    build_directory = OUTPUT / "video-build"
    narration_directory = build_directory / "narration"
    build_directory.mkdir(parents=True, exist_ok=True)
    narration_directory.mkdir(parents=True, exist_ok=True)
    static = make_static_segments(build_directory)
    method = make_method_animation(build_directory)
    results = make_results_animation(build_directory)
    segments = [static[0], static[1], static[2], method, results, static[3]]
    narrations = build_narration(narration_directory)
    shutil.copy2(static[0].path, OUTPUT / "npi-study-summary-poster.png")
    encode(segments, narrations, OUTPUT / "npi-study-summary.mp4")
    for path in [segment.path for segment in segments] + narrations:
        path.unlink(missing_ok=True)
    narration_directory.rmdir()
    build_directory.rmdir()


if __name__ == "__main__":
    main()
