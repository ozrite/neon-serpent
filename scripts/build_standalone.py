#!/usr/bin/env python3
"""Build a single-file standalone HTML version of Neon Serpent.

Usage: python3 scripts/build_standalone.py
Output: dist/NeonSerpent.html
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
APP = ROOT / "app"
OUT = ROOT / "dist" / "NeonSerpent.html"


def main() -> int:
    html = (APP / "index.html").read_text(encoding="utf-8")

    def inline_script(match: re.Match) -> str:
        src = match.group(1)
        path = APP / src
        if not path.exists():
            raise FileNotFoundError(path)
        code = path.read_text(encoding="utf-8")
        code = code.replace("</script>", "<\\/script>")
        return f"<script>\n{code}\n</script>"

    html = re.sub(
        r'<link rel="stylesheet" href="styles\.css"\s*/?>',
        lambda _m: "<style>\n" + (APP / "styles.css").read_text(encoding="utf-8") + "\n</style>",
        html,
    )
    html = re.sub(r'<script src="(js/[^"]+\.js)"></script>', inline_script, html)

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(html, encoding="utf-8")

    size = OUT.stat().st_size
    print(f"Wrote {OUT} ({size / 1024:.1f} KB)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
