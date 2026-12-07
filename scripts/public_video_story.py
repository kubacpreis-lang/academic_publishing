"""Public-facing visual story, synchronized to the existing author recordings.

All cartoons are explicitly schematic. Original micrographs, scales, modeled
compositions and recorded speech stay separate from illustrative artwork.
"""
from __future__ import annotations

import json
import math
from pathlib import Path

from PIL import Image, ImageDraw

INK = "#17221f"
GREEN = "#176b57"
MUTED = "#66736e"
PAPER = "#fbfcfa"
RED = "#bc3f4d"
COPPER = "#c98b4b"
NICKEL = "#73aaa1"
INCONEL = "#536f82"
# Original image bars: direct x397..422 at y559; graded x240..254 at y761.
SCALE_100UM_PIXELS = {"direct": 26, "graded": 15}


class PublicStory:
    def __init__(self, backend):
        self.b = backend
        self.font = backend.font
        self.ease = backend.smoothstep
        self.direct = Image.open(backend.OUTPUT / "video-sources/islands_figure.png").convert("RGB")
        self.graded = Image.open(backend.OUTPUT / "video-sources/no_islands_figure.png").convert("RGB")
        self.oxide = Image.open(backend.FIGURES / "figure-10.png").convert("RGB")
        data = json.loads((backend.ROOT / "src/content/figure3-data.json").read_text())
        self.diagrams = {diagram["id"]: diagram for diagram in data["diagrams"]}
        self.maps = {key: backend.render_solidification_map(diagram, data["categories"], (430, 420)) for key, diagram in self.diagrams.items()}

    def label(self, draw, text, xy, size=36, fill=INK, anchor="mm", bold=True):
        draw.text(xy, text, font=self.font(size, bold), fill=fill, anchor=anchor)

    def base(self, index, title):
        headings = ["Featured research", "The problem", "Why it matters", "The approach", "The results", "Remaining limitations"]
        canvas, draw, _ = self.b.base_slide(headings[index], title, f"{index:02d}")
        return canvas, draw

    def badge(self, draw, text, box, fill=GREEN, size=30):
        draw.rounded_rectangle(box, 16, fill=fill)
        self.label(draw, text, ((box[0] + box[2]) / 2, (box[1] + box[3]) / 2), size, "white")

    def arrow(self, draw, start, end, color=GREEN, width=8, size=18):
        draw.line((start, end), fill=color, width=width)
        self.b.arrowhead(draw, start, end, color, size)

    def contain(self, canvas, image, box):
        plate = self.b.fit_contain(image, (box[2] - box[0], box[3] - box[1]))
        canvas.paste(plate, box[:2])

    def micrograph(self, canvas, image, box, crop=None):
        """Show full source context or an explicitly presented zoom; no pixel editing."""
        if crop is None:
            self.contain(canvas, image, box)
            return None
        crop = self.frame_crop(box, crop)
        view = image.transform((box[2] - box[0], box[3] - box[1]), Image.Transform.EXTENT, crop, Image.Resampling.BICUBIC, fillcolor="#f0f3f1")
        canvas.paste(view, box[:2])
        return crop

    @staticmethod
    def frame_crop(box, target):
        aspect = (box[2] - box[0]) / (box[3] - box[1])
        width, height = target[2] - target[0], target[3] - target[1]
        cx, cy = (target[0] + target[2]) / 2, (target[1] + target[3]) / 2
        width = max(width, height * aspect)
        height = width / aspect
        return (cx - width / 2, cy - height / 2, cx + width / 2, cy + height / 2)

    def zoom_crop(self, image, box, target, amount):
        target = self.frame_crop(box, target)
        aspect = (box[2] - box[0]) / (box[3] - box[1])
        height = max(image.height, image.width / aspect)
        width = height * aspect
        context = ((image.width - width) / 2, (image.height - height) / 2, (image.width + width) / 2, (image.height + height) / 2)
        return tuple(a + (b - a) * amount for a, b in zip(context, target))

    def outline(self, draw, source_box, crop, viewport):
        points = []
        for x, y in [(source_box[0], source_box[1]), (source_box[2], source_box[3])]:
            points.extend((viewport[0] + (x - crop[0]) / (crop[2] - crop[0]) * (viewport[2] - viewport[0]),
                           viewport[1] + (y - crop[1]) / (crop[3] - crop[1]) * (viewport[3] - viewport[1])))
        draw.ellipse(tuple(points), outline="#fff2b0", width=5)

    def scale_bar(self, draw, viewport, crop, sample):
        length = SCALE_100UM_PIXELS[sample] * (viewport[2] - viewport[0]) / (crop[2] - crop[0])
        plate_width = max(170, length + 38)
        x = viewport[2] - plate_width - 14
        y = viewport[3] - 100
        draw.rectangle((x, y, x + plate_width, y + 86), fill="white")
        center = x + plate_width / 2
        draw.line((center - length / 2, y + 19, center + length / 2, y + 19), fill="black", width=6)
        self.label(draw, "100 µm", (center, y + 59), 28, "black", bold=False)

    def intro(self, time, section):
        canvas, draw = self.base(0, "Can these rocket metals be joined?")
        join = self.ease(time / 2.8)
        gap = 58 * (1 - join)
        draw.rounded_rectangle((76, 465, 540 - gap, 640), 22, fill=INCONEL)
        draw.rounded_rectangle((540 + gap, 465, 1004, 640), 22, fill=COPPER)
        self.label(draw, "INCONEL 718", (300 - gap / 2, 550), 42, "white")
        self.label(draw, "GRCop42", (780 + gap / 2, 550), 46, "white")
        hero = (76, 755, 1004, 1670)
        crop = self.micrograph(canvas, self.direct, hero, (160, 295, 488, 628))
        self.label(draw, "ACTUAL JOINT MICROGRAPH", (540, 700), 28, MUTED)
        if time > 3.5:
            self.outline(draw, (229, 334, 450, 471), crop, hero)
        self.badge(draw, "THE CHALLENGE: THE INTERFACE", (76, 1735, 1004, 1835), RED, 32)
        return canvas

    def problem(self, time, section):
        canvas, draw = self.base(1, "Like oil and water")
        self.badge(draw, "AT CERTAIN COMPOSITIONS", (76, 370, 1004, 445), RED, 32)
        if time < 8.6:
            self.label(draw, "ILLUSTRATIVE ANALOGY", (540, 505), 27, MUTED)
            container = (205, 575, 875, 1395)
            draw.rounded_rectangle(container, 35, fill="#eef2f0", outline=INK, width=5)
            separation = self.ease((time - 3.5) / 3.5)
            for family, color in [(0, INCONEL), (1, COPPER)]:
                for i in range(32):
                    column, row = i % 8, i // 8
                    x = 250 + column * 79 + 9 * math.sin(time * .8 + i)
                    mixed_y = 650 + ((i * 137 + family * 113) % 650)
                    separated_y = 665 + row * 75 + family * 360
                    y = mixed_y + (separated_y - mixed_y) * separation + 5 * math.sin(time + i * .4)
                    radius = 26 + (i % 3) * 3
                    draw.ellipse((x - radius, y - radius, x + radius, y + radius), fill=color)
            self.label(draw, "Liquid separation", (540, 1515), 46)
            self.arrow(draw, (540, 1555), (540, 1640), RED, 8)
            self.label(draw, "Different regions form as it solidifies", (540, 1710), 34, RED)
        else:
            self.label(draw, "ACTUAL MICROGRAPH", (540, 505), 28, MUTED)
            viewport = (76, 555, 1004, 1625)
            crop = (186, 285, 488, 675.52)
            crop = self.micrograph(canvas, self.direct, viewport, crop)
            self.outline(draw, (229, 334, 450, 471), crop, viewport)
            self.label(draw, "Island formation", (540, 1685), 43, RED)
            if time >= section["cues"]["cracking"]:
                self.badge(draw, "CRACKING / BRITTLE-PHASE RISK", (76, 1760, 1004, 1845), RED, 30)
        return canvas

    @staticmethod
    def nozzle_x(y):
        points = [(560, 250), (800, 250), (1050, 380), (1160, 425), (1370, 345), (1610, 190)]
        for (ay, ax), (by, bx) in zip(points, points[1:]):
            if ay <= y <= by:
                return ax + (bx - ax) * (y - ay) / (by - ay)
        return 250

    def relevance(self, time, section):
        canvas, draw = self.base(2, "Two metals. Two useful roles.")
        cues = section["cues"]
        heat = time >= cues["thermalConductivity"]
        structure = time >= cues["highTemperatureStrength"]
        both = time >= cues["combinedProperties"]
        heading = "ROCKET EXHAUST NOZZLE" if time >= cues["rocketNozzles"] else "A POSSIBLE COMBINED COMPONENT"
        self.label(draw, heading, (540, 380), 32, GREEN)
        self.label(draw, "POTENTIAL APPLICATION / CONCEPT ILLUSTRATION", (540, 435), 23, MUTED)
        left = [(250, 560), (250, 800), (380, 1050), (425, 1160), (345, 1370), (190, 1610)]
        right = [(1080 - x, y) for x, y in left]
        draw.polygon(left + list(reversed(right)), fill="#ffe9cc")
        for profile, sign in [(left, 1), (right, -1)]:
            draw.line(profile, fill=INCONEL if structure else "#b6c5cd", width=92, joint="curve")
            inner = [(x + sign * 24, y) for x, y in profile]
            draw.line(inner, fill=COPPER if heat else "#dfc5a8", width=32, joint="curve")
            if structure and (both or time < cues["combinedProperties"]):
                draw.line([(x - sign * 28, y) for x, y in profile], fill="#35566a", width=7, joint="curve")
        # Moving central arrows indicate hot exhaust; no flow speed is encoded.
        for i in range(5):
            y = 600 + ((time * 110 + i * 190) % 900)
            self.arrow(draw, (540, y), (540, y + 65), "#e6a24d", 10, 22)
        self.label(draw, "HOT GAS", (540, 535), 26, "#985215")
        if heat and (both or not structure):
            for y in [760, 1010, 1430]:
                x = self.nozzle_x(y)
                self.arrow(draw, (x + 68, y), (x - 125, y), "#c47a2e", 8, 20)
                dot = (time * .55 + y / 200) % 1
                px = x + 68 - 193 * dot
                draw.ellipse((px - 9, y - 9, px + 9, y + 9), fill="#bb6d20")
        # Labels are outside the nozzle and are the only changing emphasis.
        self.badge(draw, "GRCop42: CARRIES HEAT AWAY", (76, 1695, 1004, 1760), COPPER if heat else MUTED, 29)
        self.badge(draw, "INCONEL 718: HOT STRENGTH", (76, 1780, 1004, 1845), INCONEL if structure else MUTED, 29)
        return canvas

    def material_tile(self, draw, box, label, color, detail=None):
        draw.rounded_rectangle(box, 20, fill=color)
        size = 36
        while draw.textlength(label, font=self.font(size, True)) > box[2] - box[0] - 18:
            size -= 1
        self.label(draw, label, ((box[0] + box[2]) / 2, (box[1] + box[3]) / 2 - (14 if detail else 0)), size, "white")
        if detail:
            self.label(draw, detail, ((box[0] + box[2]) / 2, (box[1] + box[3]) / 2 + 35), 25, "white", bold=False)

    def approach(self, time, section):
        cues = section["cues"]
        if time < cues["compositionMaps"]:
            canvas, draw = self.base(3, "Nickel and copper as helpers")
            for x, label, color in [(310, "Ni", NICKEL), (770, "Cu", COPPER)]:
                draw.ellipse((x - 105, 540, x + 105, 750), fill=color)
                self.label(draw, label, (x, 645), 76, "white")
                self.label(draw, "Pure nickel" if label == "Ni" else "Pure copper", (x, 810), 33)
                progress = (time * .32 + x / 1000) % 1
                px = x + (540 - x) * progress
                py = 865 + 180 * progress
                draw.ellipse((px - 12, py - 12, px + 12, py + 12), fill=color)
            self.material_tile(draw, (260, 1080, 820, 1260), "Transition mixtures", GREEN)
            self.arrow(draw, (310, 855), (430, 1040), NICKEL)
            self.arrow(draw, (770, 855), (650, 1040), COPPER)
            self.material_tile(draw, (76, 1400, 496, 1580), "Inconel 718", INCONEL)
            self.material_tile(draw, (584, 1400, 1004, 1580), "GRCop42", COPPER)
            self.label(draw, "DESIGN THE CONNECTION BETWEEN THEM", (540, 1740), 30, GREEN)
            return canvas
        if time < cues["modelAndExperiments"]:
            testing = time >= cues["experimentalResults"]
            canvas, draw = self.base(3, "Test the candidate mixtures" if testing else "Explore possible mixtures")
            boxes = [(85, 540, 515, 960), (565, 540, 995, 960)]
            for (key, image), box in zip(self.maps.items(), boxes):
                canvas.paste(image, box[:2])
                if testing:
                    diagram = self.diagrams[key]
                    for point in diagram["experimental"]:
                        x, y = self.b.composition_point(point["composition"], self.b.normalized_vertices(key), box)
                        color = {"green": "#248735", "yellow": "#edd638", "red": "#d94138"}[point["result"]]
                        draw.ellipse((x - 4, y - 4, x + 4, y + 4), fill=color, outline=INK)
            self.label(draw, "THERMODYNAMIC MAPS", (540, 465), 32, GREEN)
            self.label(draw, "Original composition data", (540, 1020), 27, MUTED)
            self.badge(draw, "COMPUTER MODEL", (110, 1160, 970, 1280), GREEN, 42)
            self.arrow(draw, (540, 1310), (540, 1380))
            self.badge(draw, "LABORATORY TESTS" if testing else "FIND CANDIDATE MIXTURES", (110, 1410, 970, 1530), INCONEL, 38)
            self.label(draw, "Screen for cracking and brittle phases", (540, 1670), 33)
            return canvas
        canvas, draw = self.base(3, "Build a gradual connection")
        self.badge(draw, "MODEL + EXPERIMENT", (76, 395, 1004, 485), GREEN, 38)
        names = ["Inconel 718", "Transition 1", "Transition 2", "GRCop42"]
        colors = [INCONEL, "#819a8a", "#b5a773", COPPER]
        centers = [184, 422, 660, 898]
        for x, name, color in zip(centers, names, colors):
            self.material_tile(draw, (x - 102, 650, x + 102, 815), name, color)
        stages = [(cues["pathStart"], cues["transitionOne"]), (cues["transitionOne"], cues["transitionTwo"]), (cues["transitionTwo"], cues["pathComplete"])]
        for index, (start, end) in enumerate(stages):
            self.b.draw_progress_line(draw, (centers[index], 875), (centers[index + 1], 875), self.ease((time - start) / (end - start)))
        self.label(draw, "DESIGNED COMPOSITION PATH", (540, 980), 31, GREEN)
        # Layer geometry is conceptual. Numeric compositions stay in provenance.
        layers = [(INCONEL, "Inconel 718"), (colors[1], "Transition 1"), (colors[2], "Transition 2"), (COPPER, "GRCop42")]
        revealed = 1 + sum(time >= end for _, end in stages)
        for index, (color, name) in enumerate(layers[:revealed]):
            y = 1570 - index * 125
            self.material_tile(draw, (225, y, 855, y + 110), name, color)
        self.label(draw, "ILLUSTRATIVE LAYERS / VERIFIED ROUTE", (540, 1750), 25, MUTED)
        return canvas

    def results(self, time, section):
        canvas, draw = self.base(4, "Compare the two joints")
        cues = section["cues"]
        graded_active = time >= cues["gradedJoint"]
        boxes = [(76, 595, 510, 1590), (570, 595, 1004, 1590)]
        labels = [("DIRECT JOINT", RED), ("GRADED JOINT", GREEN)]
        for index, ((title, color), box, image) in enumerate(zip(labels, boxes, [self.direct, self.graded])):
            self.badge(draw, title, (box[0], 445, box[2], 530), color, 32)
            self.label(draw, "Figure 8(a)" if index == 0 else "Figure 9(a)", ((box[0] + box[2]) / 2, 565), 24, MUTED)
            amount = 0.0
            if index == 0:
                amount = self.ease((time - cues["islandZoom"]) / 1.3)
                if time >= cues["gradedJoint"]:
                    amount *= 1 - self.ease((time - cues["gradedJoint"]) / 1.2)
            # View aspect and source scale bars are preserved; zoom is explicit.
            aspect = (box[2] - box[0]) / (box[3] - box[1])
            target_width = 288
            target_height = target_width / aspect
            target = (200, 120, 488, 120 + target_height)
            if index == 0:
                crop = self.zoom_crop(image, box, target, amount)
                self.micrograph(canvas, image, box, crop)
                if cues["islandOutline"] <= time < cues["gradedJoint"]:
                    self.outline(draw, (229, 334, 450, 471), crop, box)
                    self.badge(draw, "ZOOM", (box[0] + 12, box[1] + 12, box[0] + 125, box[1] + 62), RED, 23)
            else:
                self.micrograph(canvas, image, box)
            active = graded_active if index else not graded_active
            draw.rounded_rectangle((box[0] - 3, box[1] - 3, box[2] + 3, box[3] + 3), 8, outline=color if active else "#ccd5d0", width=7 if active else 2)
        self.label(draw, "Island formation", (293, 1650), 34, RED)
        self.label(draw, "No islands observed", (787, 1650), 33, GREEN)
        self.label(draw, "SCALE BARS RETAINED / ZOOM SHOWN EXPLICITLY", (540, 1730), 22, MUTED)
        if time > 19:
            self.badge(draw, "WHAT STILL NEEDS IMPROVEMENT?", (76, 1790, 1004, 1860), INCONEL, 29)
        return canvas

    def limitations(self, time, section):
        canvas, draw = self.base(5, "Pores and oxides remain")
        cues = section["cues"]
        self.badge(draw, "GRADED JOINT / REMAINING LIMITATIONS", (76, 385, 1004, 465), GREEN, 30)
        if time < cues["oxideEvidence"]:
            viewport = (76, 545, 1004, 1600)
            amount = self.ease((time - cues["poreZoom"]) / 1.7)
            aspect = (viewport[2] - viewport[0]) / (viewport[3] - viewport[1])
            target = (112, 445, 296, 445 + 184 / aspect)
            crop = self.zoom_crop(self.graded, viewport, target, amount)
            self.micrograph(canvas, self.graded, viewport, crop)
            self.label(draw, "ORIGINAL MICROGRAPH / FIGURE 9(a)", (540, 510), 26, MUTED)
            if time >= cues["porosity"]:
                for x, y, radius in [(197, 493, 23), (163, 542, 18), (198, 589, 20)]:
                    self.outline(draw, (x - radius, y - radius, x + radius, y + radius), crop, viewport)
            if amount > .02:
                self.scale_bar(draw, viewport, crop, "graded")
            self.label(draw, "Pores remain", (540, 1680), 44, GREEN)
        else:
            width, height = self.oxide.size
            self.label(draw, "NIOBIUM-OXIDE EVIDENCE / FIGURE 10(c)", (540, 520), 27, MUTED)
            cells = [self.oxide.crop((0, round(height * .69), round(width * .2), height)), self.oxide.crop((round(width * .605), round(height * .69), round(width * .802), height)), self.oxide.crop((round(width * .805), round(height * .69), width, height))]
            for cell, box in zip(cells, [(76, 595, 610, 1420), (630, 595, 1004, 1000), (630, 1025, 1004, 1430)]):
                self.contain(canvas, cell, box)
            self.label(draw, "Micrograph + Nb / O element maps", (540, 1535), 30)
        if time >= cues["parameterOptimization"] - .4:
            self.badge(draw, "NEXT: REDUCE PORES AND OXIDES", (76, 1760, 1004, 1855), GREEN, 34)
        return canvas


def build_public_story(backend, directory: Path, sections: list[dict]):
    story = PublicStory(backend)
    renderers = [story.intro, story.problem, story.relevance, story.approach, story.results, story.limitations]
    summaries = ["Visual question and actual interface evidence", "Animated liquid-separation analogy followed by actual island evidence", "Potential rocket-nozzle schematic with heat flow and structural role", "Ni/Cu helpers, brief source-map inset, and progressive transition layers", "Side-by-side original joints, explicit island zoom and retained scales", "Verified pore zoom, original Nb/O evidence and a concise next step"]
    segments = []
    for index, (render, section) in enumerate(zip(renderers, sections)):
        path = directory / f"{index:02d}-{section['id']}.mp4"
        backend.encode_animation(path, section["duration"], lambda time, render=render, section=section: render(time, section))
        segments.append(backend.Segment(path, section["duration"], True))
    poster = story.intro(1.5, sections[0])
    metadata = {"version": 2, "narrationChanged": False, "chapters": [{"id": section["id"], "visual": summary} for section, summary in zip(sections, summaries)], "schematics": "Nozzle, liquid separation and material layers are explanatory illustrations, not simulations or tested component designs.", "routeCompositionsWtPct": {"transition1": {"GRCop42": 20, "Cu": 40, "Ni": 40}, "transition2": {"GRCop42": 60, "Cu": 40}}, "scaleCalibration100umSourcePixels": SCALE_100UM_PIXELS, "evidence": ["Figure 3 source modeling data", "Figure 8(a) direct joint", "Figure 9(a) graded joint and verified pores", "Figure 10(c) SEM/Nb/O"]}
    return segments, poster, metadata
