#!/usr/bin/env python3
"""Dev helper: take a headless Chrome screenshot with a hard timeout.

Usage: python3 scripts/shoot.py <url> <out.png> [width] [height] [budget_ms]
"""
from __future__ import annotations

import subprocess
import sys
import tempfile
from pathlib import Path

CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"


def main() -> int:
    if len(sys.argv) < 3:
        print(__doc__)
        return 2
    url, out = sys.argv[1], sys.argv[2]
    width = sys.argv[3] if len(sys.argv) > 3 else "1440"
    height = sys.argv[4] if len(sys.argv) > 4 else "900"
    budget = sys.argv[5] if len(sys.argv) > 5 else "700"
    profile = tempfile.mkdtemp(prefix="neon-shot-")
    cmd = [
        CHROME,
        "--headless=new",
        "--disable-gpu",
        "--hide-scrollbars",
        "--no-first-run",
        "--no-default-browser-check",
        f"--user-data-dir={profile}",
        f"--window-size={width},{height}",
        f"--virtual-time-budget={budget}",
        f"--screenshot={out}",
        url,
    ]
    try:
        subprocess.run(cmd, timeout=30, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    except subprocess.TimeoutExpired:
        print(f"timeout while capturing {url}", file=sys.stderr)
        return 1
    p = Path(out)
    print(f"{p} ({p.stat().st_size / 1024:.0f} KB)" if p.exists() else "screenshot missing")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
