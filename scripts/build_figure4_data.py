"""Build Figure 4 chart data from the paper's verified CALPHAD source tables.

Usage: python scripts/build_figure4_data.py --source "G:/.../Figures_scripts_and_excel"
The 80% plotting script has a stale comp_input=40; its CSV matches Comp=80.
"""

import argparse
import json
from pathlib import Path

import pandas as pd


PHASES = {
    "BCC_B2": ("BCC_B2", "#0000ff"),
    "NbNi3": ("NbNi3 (δ)", "#cd853f"),
    "Cu_dep_FCC": ("Cu-deprived FCC", "#b0c4de"),
    "Cu_rich_FCC": ("Cu-rich FCC", "#ffd700"),
    "Cu_dep_liquid": ("Cu-deprived liquid", "#808080"),
    "Cu_rich_liquid": ("Cu-rich liquid", "#d3d3d3"),
}


def samples(frame, columns):
    result = []
    for _, row in frame.iterrows():
        result.append([round(float(row["Temp"] - 273.15), 2)] + [round(float(row[col]), 7) for col in columns])
    return result


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", type=Path, required=True)
    parser.add_argument("--output", type=Path, default=Path("src/content/figure4-data.json"))
    args = parser.parse_args()
    source = args.source

    binary = pd.read_pickle(source / "Inconel718_GRCop42_TCCU5.pk1")
    ternary = pd.read_pickle(source / "Inconel718_Ni_GRCop42_Ternary_HT_TCCU5.pk1")
    chart_data = []

    # Figure 3's source mapping: Alloy_1=Ni, Alloy_2=Inconel 718, Alloy_3=GRCop42.
    path_a = ternary[(ternary.Alloy_1 == 60) & (ternary.Alloy_2 == 20) & (ternary.Alloy_3 == 20)]
    path_a = path_a[(path_a.Temp > 1173) & (path_a.Temp < 2373)].sort_values("Temp")
    a_columns = ["FCC_L12#2", "LIQUID#1"]
    a_frame = path_a[["Temp"] + a_columns].fillna(0)
    assert len(a_frame) == 120
    assert ((a_frame[a_columns].sum(axis=1) - 1).abs() < .01).all()
    chart_data.append({"id": "A", "panel": "a", "composition": "60 wt.% Ni + 20 wt.% GRCop42 + 20 wt.% Inconel 718", "source": "Inconel718_Ni_GRCop42_Ternary_HT_TCCU5.pk1", "phases": [PHASES["Cu_dep_FCC"], PHASES["Cu_dep_liquid"]], "samples": samples(a_frame, a_columns)})

    source_columns = {
        "B": (40, "40_GRC_60_718.csv"),
        "C": (80, "80_GRC_20_718.csv"),
    }
    for path_id, (composition, csv_name) in source_columns.items():
        frame = pd.read_csv(source / csv_name)
        temperatures = binary[(binary.Comp == composition) & (binary.Temp > 1173) & (binary.Temp < 2373)].sort_values("Temp")["Temp"].to_numpy()
        assert len(frame) == len(temperatures) == 120, (csv_name, len(frame), len(temperatures))
        assert ((frame.sum(axis=1) - 1).abs() < .01).all(), csv_name
        frame.insert(0, "Temp", temperatures)
        phase_keys = [name.replace("Cu_Dep_FCC", "Cu_dep_FCC") for name in frame.columns if name != "Temp"]
        assert all(key in PHASES for key in phase_keys)
        # The first CSV row at 1180 K agrees with the binary database, confirming
        # that the filename (80%) is correct and the plotting script's 40 is stale.
        first = binary[(binary.Comp == composition) & (binary.Temp == 1180)].iloc[0]
        assert abs(frame.iloc[0]["NbNi3"] - first["NBNI3#1"]) < 1e-6
        chart_data.append({
            "id": path_id,
            "panel": "c" if path_id == "B" else "e",
            "composition": f"{composition} wt.% GRCop42 + {100-composition} wt.% Inconel 718",
            "source": csv_name,
            "phases": [PHASES[key] for key in phase_keys],
            "samples": samples(frame, list(frame.columns[1:])),
        })

    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps({"schemaVersion": 1, "paths": chart_data}, separators=(",", ":")), encoding="utf-8")
    print([(path["id"], len(path["samples"]), path["source"]) for path in chart_data])


if __name__ == "__main__":
    main()
