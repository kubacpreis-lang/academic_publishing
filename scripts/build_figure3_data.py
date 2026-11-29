"""Build the browser-safe Figure 3 dataset from the two author-supplied CALPHAD pickles.

The source files are trusted research artifacts supplied by the project owner. Pickle
opcodes must be reviewed with inspect_pickle_safely.py before this script is run.
The generated JSON is static; the web application never loads or executes a pickle.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np
import pandas as pd


CATEGORIES = [
    {"id": "fcc", "group": "A", "color": "#b8e3a7", "label": "Cu–Ni FCC phase"},
    {"id": "fcc-nbni3", "group": "A", "color": "#f2a27d", "label": "Cu-deprived FCC + NbNi3 (δ)"},
    {"id": "fcc-c15", "group": "A", "color": "#123f56", "label": "Cu-rich FCC + C15 Laves"},
    {"id": "two-fcc-nbni3", "group": "B", "color": "#d98bd2", "label": "Cu-deprived FCC + Cu-rich FCC + NbNi3 (δ)"},
    {"id": "two-fcc", "group": "B", "color": "#75cee5", "label": "Cu-deprived FCC + Cu-rich FCC"},
    {"id": "two-fcc-nbni3-bcc", "group": "C", "color": "#bcbcbc", "label": "Cu-deprived FCC + Cu-rich FCC + NbNi3 (δ) + BCC_B2"},
    {"id": "fcc-nbni3-bcc", "group": "C", "color": "#c9500b", "label": "Cu-rich FCC + NbNi3 + BCC_B2"},
    {"id": "fcc-nbni3-bcc-c15", "group": "C", "color": "#337e1c", "label": "Cu-rich FCC + NbNi3 + BCC_B2 + C15 Laves"},
    {"id": "fcc-nbni3-rich", "group": "C", "color": "#83cf3c", "label": "Cu-rich FCC + NbNi3 (δ)"},
]
CATEGORY_INDEX = {category["id"]: index for index, category in enumerate(CATEGORIES)}


def classify(row: pd.Series, max_liquids: int) -> int:
    present = {column for column, value in row.items() if pd.notna(value) and float(value) > 1e-6}
    fcc = {column for column in present if column.startswith("FCC_")}
    has_nbni3 = any(column.startswith("NBNI3") for column in present)
    has_bcc = any(column.startswith("BCC_B2") for column in present)
    has_c15 = any(column.startswith("C15_LAVES") for column in present)

    if has_c15 and has_bcc and has_nbni3:
        category = "fcc-nbni3-bcc-c15"
    elif has_bcc and has_nbni3 and len(fcc) >= 2:
        category = "two-fcc-nbni3-bcc"
    elif has_bcc and has_nbni3:
        category = "fcc-nbni3-bcc"
    elif max_liquids >= 2 and len(fcc) >= 2 and has_nbni3:
        category = "two-fcc-nbni3"
    elif max_liquids >= 2 and len(fcc) >= 2:
        category = "two-fcc"
    elif has_c15:
        category = "fcc-c15"
    elif has_nbni3:
        only_fcc2 = bool(fcc) and all("#2" in column or "#3" in column for column in fcc)
        category = "fcc-nbni3" if only_fcc2 and max_liquids < 2 else "fcc-nbni3-rich"
    else:
        category = "fcc"
    return CATEGORY_INDEX[category]


def extract_map(path: Path, mapping: tuple[str, str, str], diagram_id: str, title: str, components: list[str]) -> dict:
    frame = pd.read_pickle(path)
    required = {"Temp", "Alloy_1", "Alloy_2", "Alloy_3"}
    if not required.issubset(frame.columns):
        raise ValueError(f"{path} does not have the expected CALPHAD DataFrame schema")
    phase_columns = [column for column in frame.columns if column not in required]
    liquid_columns = [column for column in phase_columns if "LIQUID" in column]
    solid_columns = [column for column in phase_columns if column not in liquid_columns]
    points: list[list[int]] = []
    category_counts = [0] * len(CATEGORIES)

    grouped = frame.groupby(["Alloy_1", "Alloy_2", "Alloy_3"], sort=False)
    for composition, group in grouped:
        ordered = group.sort_values("Temp")
        liquid_values = ordered[liquid_columns].fillna(0)
        liquid_sum = liquid_values.sum(axis=1)
        liquid_rows = np.flatnonzero(liquid_sum.to_numpy() > 0.001)
        solidus_position = max(0, int(liquid_rows[0]) - 1) if len(liquid_rows) else len(ordered) - 1
        solidus_row = ordered.iloc[solidus_position][solid_columns]
        max_liquids = int((liquid_values.to_numpy() > 0.01).sum(axis=1).max())
        category = classify(solidus_row, max_liquids)
        source = {"Alloy_1": int(composition[0]), "Alloy_2": int(composition[1]), "Alloy_3": int(composition[2])}
        point = [source[mapping[0]], source[mapping[1]], source[mapping[2]], category]
        points.append(point)
        category_counts[category] += 1

    return {
        "id": diagram_id,
        "title": title,
        "components": components,
        "points": points,
        "categoryCounts": category_counts,
        "sourceColumns": list(frame.columns),
    }


def markers(compositions: list[list[int]], colors: list[str]) -> list[dict]:
    status = {
        "green": "No cracking / brittle phases",
        "yellow": "Cracking",
        "red": "Brittle phases (islands)",
    }
    return [{"composition": composition, "result": color, "label": status[color]} for composition, color in zip(compositions, colors, strict=True)]


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--cu", type=Path, required=True)
    parser.add_argument("--in718", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()

    cu_map = extract_map(args.cu, ("Alloy_3", "Alloy_2", "Alloy_1"), "grcop42-cu-ni", "GRCop42–Cu–Ni", ["GRCop42", "Cu", "Ni"])
    in718_map = extract_map(args.in718, ("Alloy_3", "Alloy_2", "Alloy_1"), "grcop42-in718-ni", "GRCop42–Inconel 718–Ni", ["GRCop42", "Inconel 718", "Ni"])

    cu_map["experimental"] = markers(
        [[20, 20, 60], [10, 40, 50], [10, 70, 20], [20, 60, 20], [30, 60, 10], [25, 40, 35], [40, 50, 10], [40, 40, 20], [40, 20, 40], [60, 40, 0], [60, 30, 10], [60, 20, 20], [80, 20, 0], [80, 10, 10], [90, 5, 5]],
        ["green"] * 10 + ["red", "red", "green", "red", "red"],
    )
    in718_map["experimental"] = markers(
        [[15, 0, 85], [30, 0, 70], [45, 0, 55], [50, 0, 50], [55, 0, 45], [60, 0, 40], [70, 0, 30], [80, 0, 20], [90, 0, 10], [85, 0, 15], [44, 6, 50], [50, 6, 44], [56, 6, 38], [38, 18, 44], [44, 18, 38], [50, 19, 31], [31, 31, 38], [38, 31, 31], [44, 31, 25], [25, 56, 19], [19, 68, 13], [20, 80, 0], [40, 60, 0], [60, 40, 0], [80, 20, 0], [30, 20, 50], [20, 20, 60], [20, 30, 50], [20, 50, 30]],
        ["green", "green", "green", "green", "green", "yellow", "red", "red", "red", "red", "green", "green", "green", "green", "yellow", "yellow", "yellow", "yellow", "yellow", "yellow", "green", "green", "yellow", "red", "red", "green", "green", "green", "green"],
    )
    cu_map["gradient"] = {
        "paths": [[[20, 40, 40], [60, 40, 0], [100, 0, 0]]],
        "stars": [
            {"id": "1", "composition": [20, 40, 40], "label": "40 wt.% Cu, 20 wt.% GRCop42, 40 wt.% Ni — Transition 1"},
            {"id": "2", "composition": [60, 40, 0], "label": "40 wt.% Cu, 60 wt.% GRCop42 — Transition 2"},
        ],
    }
    in718_map["gradient"] = {
        "paths": [[[0, 100, 0], [60, 0, 40]]],
        "stars": [
            {"id": "1", "composition": [60, 0, 40], "label": "60 wt.% GRCop42, 40 wt.% Ni — approximation of Transition 1"},
        ],
    }

    output = {
        "schemaVersion": 1,
        "basis": "Equilibrium phases in the last fully solid calculation row before liquid first appears while heating; liquid miscibility is detected from simultaneous liquid phase fractions above 0.01.",
        "categories": CATEGORIES,
        "diagrams": [cu_map, in718_map],
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(output, separators=(",", ":"), ensure_ascii=False), encoding="utf-8")
    print(json.dumps({diagram["id"]: diagram["categoryCounts"] for diagram in output["diagrams"]}, indent=2))


if __name__ == "__main__":
    main()
