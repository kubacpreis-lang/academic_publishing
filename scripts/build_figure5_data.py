"""Build Figure 5 from the author's measured hardness tables.

Run with --source pointing to Figures_scripts_and_excel. The HTML artifact uses
linear interpolation on the measured Delaunay triangles, the same geometry
underlying matplotlib's tricontourf. No values are generated outside their
convex hull. Six Inconel 718 rows total 100.25 or 101 wt.% in the source;
those coordinates are proportionally normalized for plotting only.
"""

import argparse
import csv
import json
from pathlib import Path
from zipfile import ZipFile
import xml.etree.ElementTree as ET

import matplotlib.tri as mtri
from matplotlib import colormaps
from matplotlib.colors import to_hex
import numpy as np


ROOT = Path(__file__).resolve().parents[1]
SOURCE = Path(r"G:\My Drive\Oregon_state_transfer\Sophalloy_paper\Figures_scripts_and_excel")
OUTPUT = ROOT / "src/content/figure5-data.json"
NS = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
REL = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"


def workbook_rows(path, sheet_name):
    """Read a simple four-column XLSX sheet without an optional Excel library."""
    with ZipFile(path) as archive:
        workbook = ET.fromstring(archive.read("xl/workbook.xml"))
        relation_id = next(sheet.attrib[REL] for sheet in workbook.findall("m:sheets/m:sheet", NS) if sheet.attrib["name"] == sheet_name)
        relationships = ET.fromstring(archive.read("xl/_rels/workbook.xml.rels"))
        target = next(item.attrib["Target"] for item in relationships if item.attrib["Id"] == relation_id)
        sheet_path = "xl/" + target.lstrip("/")
        strings = []
        if "xl/sharedStrings.xml" in archive.namelist():
            shared = ET.fromstring(archive.read("xl/sharedStrings.xml"))
            strings = ["".join(node.itertext()) for node in shared.findall("m:si", NS)]
        sheet = ET.fromstring(archive.read(sheet_path))
        rows = []
        for row in sheet.findall("m:sheetData/m:row", NS):
            values = []
            for cell in row.findall("m:c", NS):
                value = cell.find("m:v", NS)
                if value is None:
                    values.append(None)
                elif cell.attrib.get("t") == "s":
                    values.append(strings[int(value.text)])
                else:
                    values.append(float(value.text))
            if values and any(value is not None for value in values):
                rows.append(values)
        return rows


def load_points(source, filename, workbook_sheet, field_order, vertices):
    with (source / filename).open(encoding="utf-8-sig", newline="") as handle:
        records = list(csv.DictReader(handle))
    workbook = workbook_rows(source / "Microhardness_graph.xlsx", workbook_sheet)
    workbook_numeric = [row[:4] for row in workbook if len(row) >= 4 and all(isinstance(item, float) for item in row[:4])]
    assert len(workbook_numeric) == len(records), (workbook_sheet, len(workbook_numeric), len(records))
    points = []
    adjusted = []
    for index, record in enumerate(records):
        raw = [float(record[name]) for name in field_order]
        hardness = float(record["Hardness"])
        workbook_row = workbook_numeric[index]
        # Workbook columns follow the original CSV order, whereas field_order
        # follows the left/right/top order used by the interactive triangle.
        csv_order = [float(value) for key, value in record.items() if key != "Hardness"] + [hardness]
        assert all(abs(a - b) < .0001 for a, b in zip(csv_order, workbook_row)), (filename, index, csv_order, workbook_row)
        total = sum(raw)
        assert 99.5 <= total <= 101.01, (filename, index, total)
        composition = [value * 100 / total for value in raw]
        if abs(total - 100) > .0001:
            adjusted.append({"row": index + 2, "sourceTotal": round(total, 4)})
        # The left ternary points up; Figure 5's right ternary points down.
        x = sum(composition[component] * vertices[component][0] for component in range(3)) / 100
        y = sum(composition[component] * vertices[component][1] for component in range(3)) / 100
        points.append({"composition": [round(value, 6) for value in composition],
                       "rawComposition": raw, "sourceTotal": round(total, 4),
                       "hardness": round(hardness, 8), "xy": [round(x, 8), round(y, 8)]})
    assert len({tuple(point["composition"]) for point in points}) == len(points)
    return points, adjusted


def clip(polygon, threshold, keep_above):
    if not polygon:
        return []
    result = []
    for start, end in zip(polygon, polygon[1:] + polygon[:1]):
        start_inside = start[2] >= threshold if keep_above else start[2] <= threshold
        end_inside = end[2] >= threshold if keep_above else end[2] <= threshold
        if start_inside != end_inside:
            fraction = (threshold - start[2]) / (end[2] - start[2])
            result.append([start[0] + fraction * (end[0] - start[0]), start[1] + fraction * (end[1] - start[1]), threshold])
        if end_inside:
            result.append(end)
    return result


def area(polygon):
    return abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(polygon, polygon[1:] + polygon[:1]))) / 2


def build_dataset(source, definition, levels):
    points, adjusted = load_points(source, definition["csv"], definition["sheet"], definition["fields"], definition["vertices"])
    triangulation = mtri.Triangulation([point["xy"][0] for point in points], [point["xy"][1] for point in points])
    triangles = [[int(value) for value in triangle] for triangle in triangulation.triangles]
    bands = []
    for triangle in triangles:
        vertices = [[*points[index]["xy"], points[index]["hardness"]] for index in triangle]
        for band in range(len(levels) - 1):
            polygon = clip(vertices, levels[band], True)
            if band < len(levels) - 2:
                polygon = clip(polygon, levels[band + 1], False)
            if len(polygon) < 3 or area(polygon) < 1e-10:
                continue
            bands.append([band, [[round(x, 7), round(y, 7)] for x, y, _ in polygon]])
    return {
        "id": definition["id"], "title": definition["title"], "components": definition["components"], "vertices": definition["vertices"],
        "sourceCsv": definition["csv"], "sourceScript": definition["script"],
        "sourceWorkbookSheet": definition["sheet"], "adjustedRows": adjusted,
        "measurements": points, "triangles": triangles, "bands": bands,
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", type=Path, default=SOURCE)
    parser.add_argument("--output", type=Path, default=OUTPUT)
    args = parser.parse_args()
    levels = np.linspace(49, 215, 15).tolist()
    palette = [to_hex(colormaps["viridis"]((index + .5) / 14)) for index in range(14)]
    definitions = [
        {"id": "grcop42-cu-ni", "title": "GRCop42 · Cu · Ni", "components": ["GRCop42", "Cu", "Ni"],
         "csv": "Microhardness_graph_Cu_Ni_GRC.csv", "script": "Ni_GRC_Cu_microhardness.py",
         "sheet": "GRC_Ni_Cu", "fields": ["GRC", "Cu", "Pure_Ni"], "vertices": [[.5, 0], [0, 1], [1, 1]]},
        {"id": "grcop42-in718-ni", "title": "GRCop42 · Inconel 718 · Ni", "components": ["GRCop42", "Inconel 718", "Ni"],
         "csv": "Microhardness_graph_inconel_718.csv", "script": "microhardness_graphing.py",
         "sheet": "Inconel_718", "fields": ["GRCop42", "Inconel 718", "Pure_Ni"], "vertices": [[0, 0], [1, 0], [.5, 1]]},
    ]
    datasets = [build_dataset(args.source, definition, levels) for definition in definitions]
    output = {"schemaVersion": 1, "valueRange": [49, 215], "levels": [round(level, 5) for level in levels],
              "palette": palette, "interpolation": "Delaunay triangulation with linear barycentric interpolation within measured convex hull",
              "datasets": datasets}
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(output, separators=(",", ":")), encoding="utf-8")
    print([(item["id"], len(item["measurements"]), len(item["triangles"]), len(item["bands"]), item["adjustedRows"]) for item in datasets])
    print("Wrote", args.output, args.output.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
