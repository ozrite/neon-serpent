#!/usr/bin/env python3
"""Convert a square PNG into a Windows .ico (single 256px PNG payload).

Usage: python3 scripts/png_to_ico.py build/icon-256.png build/icon.ico
"""
from __future__ import annotations

import struct
import sys
from pathlib import Path


def main() -> int:
    if len(sys.argv) != 3:
        print(__doc__)
        return 2
    src = Path(sys.argv[1])
    dst = Path(sys.argv[2])
    png = src.read_bytes()
    if png[:8] != b"\x89PNG\r\n\x1a\n":
        raise SystemExit(f"{src} is not a PNG file")

    # ICONDIR: reserved, type=1 (icon), count=1
    header = struct.pack("<HHH", 0, 1, 1)
    # ICONDIRENTRY: width (0 = 256), height (0 = 256), colors, reserved, planes,
    # bitcount, bytes-in-resource, offset-to-data
    entry = struct.pack("<BBBBHHII", 0, 0, 0, 0, 1, 32, len(png), 22)
    dst.write_bytes(header + entry + png)
    print(f"Wrote {dst} ({dst.stat().st_size} bytes)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
