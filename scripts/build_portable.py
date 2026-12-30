#!/usr/bin/env python3
"""Build the zero-install Windows and Linux portable packages.

Output:
    dist/NeonSerpent-win.zip
    dist/NeonSerpent-linux.tar.gz

Both packages embed the same offline HTML build as the macOS app and include a
small native launcher that opens it in the platform's default browser.
"""
from __future__ import annotations

import sys
import tarfile
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_standalone import main as build_standalone  # noqa: E402


def write_launchers() -> None:
    DIST.mkdir(parents=True, exist_ok=True)
    (DIST / "NeonSerpent.bat").write_bytes(
        b'@echo off\r\n'
        b'rem Neon Serpent - Developed & Built by Asad Rashid\r\n'
        b'start "" "%~dp0NeonSerpent.html"\r\n'
    )

    script = DIST / "neon-serpent.sh"
    script.write_text(
        '#!/usr/bin/env bash\n'
        '# Neon Serpent — Developed & Built by Asad Rashid\n'
        'HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"\n'
        'URL="file://$HERE/NeonSerpent.html"\n'
        'if command -v xdg-open >/dev/null 2>&1; then\n'
        '  xdg-open "$URL"\n'
        'elif command -v open >/dev/null 2>&1; then\n'
        '  open "$URL"\n'
        'else\n'
        '  echo "Open $URL in your browser."\n'
        'fi\n',
        encoding="utf-8",
    )
    script.chmod(0o755)


def main() -> int:
    build_standalone()
    write_launchers()

    win = DIST / "NeonSerpent-win.zip"
    with zipfile.ZipFile(win, "w", zipfile.ZIP_DEFLATED) as archive:
        archive.write(DIST / "NeonSerpent.html", "NeonSerpent.html")
        archive.write(DIST / "NeonSerpent.bat", "NeonSerpent.bat")

    linux = DIST / "NeonSerpent-linux.tar.gz"
    with tarfile.open(linux, "w:gz") as archive:
        archive.add(DIST / "NeonSerpent.html", "NeonSerpent.html")
        archive.add(DIST / "neon-serpent.sh", "neon-serpent.sh")

    for path in (win, linux):
        print(f"Wrote {path} ({path.stat().st_size / 1024:.1f} KB)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
