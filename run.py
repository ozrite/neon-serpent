#!/usr/bin/env python3
"""Neon Serpent — cross-platform launcher.

Runs the single-codebase game from a tiny local web server and opens it in a
Chromium app-mode window (Chrome / Brave / Edge / Chromium) when available,
or in the default browser otherwise.

Usage:
    python3 run.py                 # launch normally
    python3 run.py --no-browser    # just serve the game
    python3 run.py --port 8123     # fixed port
    python3 run.py --browser       # force the default browser (no app mode)

Developed & built by Asad Rashid.
"""
from __future__ import annotations

import argparse
import os
import shutil
import subprocess
import sys
import threading
import webbrowser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
APP = ROOT / "app"


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):  # noqa: A003 - silence request noise
        pass


def chromium_candidates() -> list[str]:
    home = Path.home()
    if sys.platform == "darwin":
        return [
            "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
            "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
            "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
            "/Applications/Chromium.app/Contents/MacOS/Chromium",
            "/Applications/Vivaldi.app/Contents/MacOS/Vivaldi",
            str(home / "Applications/Google Chrome.app/Contents/MacOS/Google Chrome"),
        ]
    if os.name == "nt":
        roots = [
            os.environ.get("ProgramFiles", r"C:\Program Files"),
            os.environ.get("ProgramFiles(x86)", r"C:\Program Files (x86)"),
            os.environ.get("LocalAppData", str(home / "AppData/Local")),
        ]
        rels = [
            r"Google\Chrome\Application\chrome.exe",
            r"BraveSoftware\Brave-Browser\Application\brave.exe",
            r"Microsoft\Edge\Application\msedge.exe",
            r"Chromium\Application\chrome.exe",
        ]
        out = []
        for base in roots:
            if base:
                for rel in rels:
                    out.append(os.path.join(base, rel))
        return out
    return [
        shutil.which("google-chrome") or "",
        shutil.which("google-chrome-stable") or "",
        shutil.which("chromium") or "",
        shutil.which("chromium-browser") or "",
        shutil.which("brave-browser") or "",
        shutil.which("microsoft-edge") or "",
    ]


def find_chromium() -> str | None:
    for path in chromium_candidates():
        if path and os.path.isfile(path) and os.access(path, os.X_OK):
            return path
    return None


def main() -> int:
    parser = argparse.ArgumentParser(description="Launch Neon Serpent")
    parser.add_argument("--port", type=int, default=0, help="port (0 = random free port)")
    parser.add_argument("--host", default="127.0.0.1", help="bind host")
    parser.add_argument("--no-browser", action="store_true", help="serve only")
    parser.add_argument("--browser", action="store_true", help="use the default browser")
    args = parser.parse_args()

    if not (APP / "index.html").exists():
        print(f"Could not find {APP / 'index.html'}", file=sys.stderr)
        return 1

    handler = partial(QuietHandler, directory=str(APP))
    server = ThreadingHTTPServer((args.host, args.port), handler)
    port = server.server_address[1]
    url = f"http://{args.host}:{port}/index.html"

    print("┌───────────────────────────────────────────────┐")
    print("│  NEON SERPENT · by Asad Rashid                │")
    print("└───────────────────────────────────────────────┘")
    print(f"  Serving : {APP}")
    print(f"  URL     : {url}")
    print("  Press Ctrl+C to quit.")
    print()

    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()

    proc = None
    if not args.no_browser:
        chrome = None if args.browser else find_chromium()
        if chrome:
            profile = ROOT / ".profile"
            profile.mkdir(exist_ok=True)
            cmd = [
                chrome,
                f"--app={url}",
                f"--user-data-dir={profile}",
                "--window-size=1360,900",
                "--no-first-run",
                "--no-default-browser-check",
                "--autoplay-policy=no-user-gesture-required",
                "--disable-features=Translate,MediaRouter",
            ]
            print(f"  Browser : {chrome} (app mode)")
            proc = subprocess.Popen(cmd)
        else:
            print("  Browser : default")
            webbrowser.open(url)

    try:
        if proc is not None:
            proc.wait()
        else:
            while True:
                threading.Event().wait(3600)
    except KeyboardInterrupt:
        pass
    finally:
        server.shutdown()
        server.server_close()
        if proc is not None and proc.poll() is None:
            proc.terminate()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
