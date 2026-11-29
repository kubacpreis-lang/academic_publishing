from __future__ import annotations

import collections
import pathlib
import pickletools
import sys


for raw_path in sys.argv[1:]:
    path = pathlib.Path(raw_path)
    data = path.read_bytes()
    op_counts: collections.Counter[str] = collections.Counter()
    globals_seen: list[str] = []
    strings: list[str] = []
    for opcode, arg, _position in pickletools.genops(data):
        op_counts[opcode.name] += 1
        if opcode.name in {"GLOBAL", "STACK_GLOBAL", "REDUCE", "BUILD", "NEWOBJ", "NEWOBJ_EX"}:
            globals_seen.append(f"{opcode.name}: {arg!r}")
        if opcode.name in {"SHORT_BINUNICODE", "BINUNICODE", "UNICODE"} and isinstance(arg, str):
            strings.append(arg)
    print(f"FILE: {path}")
    print(f"SIZE: {len(data)} bytes")
    print(f"PROTOCOL: {data[1] if data[:1] == bytes([0x80]) else 'legacy'}")
    print("EXECUTION-RELEVANT OPCODES:")
    for item in globals_seen[:80]:
        print(f"  {item}")
    print("LIKELY COLUMN / TYPE STRINGS:")
    for value in dict.fromkeys(strings):
        if len(value) <= 120 and ("Alloy" in value or "Temp" in value or "LIQUID" in value or "FCC" in value or "BCC" in value or "LAVES" in value or "SIGMA" in value or value.startswith("pandas") or value.startswith("numpy")):
            print(f"  {value}")
    print(f"OPCODE COUNTS: {dict(op_counts)}")
    print()
