#!/usr/bin/env python3
"""Dev helper: screenshot a URL at an exact device viewport via Chrome DevTools Protocol.

Chrome's --window-size cannot go below 500px wide in new headless on macOS, so this
uses CDP device metrics instead.

Usage:
    python3 scripts/cdp_shot.py <url> <out.png> [width] [height] [scale] [wait_ms]
    python3 scripts/cdp_shot.py <url> <out.png> --eval "JS expression"
"""
from __future__ import annotations

import base64
import json
import os
import shutil
import socket
import struct
import subprocess
import sys
import tempfile
import time
import urllib.request
from pathlib import Path

CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
PORT = 9333


def http_json(path: str):
    with urllib.request.urlopen(f"http://127.0.0.1:{PORT}{path}", timeout=5) as r:
        return json.loads(r.read().decode())


class WS:
    def __init__(self, url: str):
        assert url.startswith("ws://")
        hostport, _, self.path = url[5:].partition("/")
        host, _, port = hostport.partition(":")
        self.sock = socket.create_connection((host, int(port or 80)), timeout=30)
        key = base64.b64encode(os.urandom(16)).decode()
        req = (
            f"GET /{self.path} HTTP/1.1\r\nHost: {hostport}\r\n"
            "Upgrade: websocket\r\nConnection: Upgrade\r\n"
            f"Sec-WebSocket-Key: {key}\r\nSec-WebSocket-Version: 13\r\n\r\n"
        )
        self.sock.sendall(req.encode())
        buf = b""
        while b"\r\n\r\n" not in buf:
            chunk = self.sock.recv(4096)
            if not chunk:
                raise RuntimeError("websocket handshake failed")
            buf += chunk
        self.buf = buf.split(b"\r\n\r\n", 1)[1]
        self.next_id = 0

    def _send(self, payload: bytes, opcode: int = 0x1):
        mask = os.urandom(4)
        n = len(payload)
        header = bytearray([0x80 | opcode])
        if n < 126:
            header.append(0x80 | n)
        elif n < 65536:
            header.append(0x80 | 126)
            header += struct.pack(">H", n)
        else:
            header.append(0x80 | 127)
            header += struct.pack(">Q", n)
        header += mask
        masked = bytes(b ^ mask[i % 4] for i, b in enumerate(payload))
        self.sock.sendall(bytes(header) + masked)

    def _recv_exact(self, n: int) -> bytes:
        while len(self.buf) < n:
            chunk = self.sock.recv(65536)
            if not chunk:
                raise RuntimeError("socket closed")
            self.buf += chunk
        out, self.buf = self.buf[:n], self.buf[n:]
        return out

    def recv_message(self) -> dict:
        payload = b""
        while True:
            b1, b2 = self._recv_exact(2)
            fin = b1 & 0x80
            opcode = b1 & 0x0F
            n = b2 & 0x7F
            if n == 126:
                n = struct.unpack(">H", self._recv_exact(2))[0]
            elif n == 127:
                n = struct.unpack(">Q", self._recv_exact(8))[0]
            if b2 & 0x80:
                mask = self._recv_exact(4)
                data = bytes(b ^ mask[i % 4] for i, b in enumerate(self._recv_exact(n)))
            else:
                data = self._recv_exact(n)
            if opcode == 0x9:  # ping
                self._send(data, opcode=0xA)
                continue
            if opcode == 0x8:
                raise RuntimeError("websocket closed")
            if opcode in (0x0, 0x1):
                payload += data
            if fin and opcode in (0x0, 0x1):
                return json.loads(payload.decode())

    def call(self, method: str, params: dict | None = None) -> dict:
        self.next_id += 1
        mid = self.next_id
        self._send(json.dumps({"id": mid, "method": method, "params": params or {}}).encode())
        while True:
            msg = self.recv_message()
            if msg.get("id") == mid:
                if "error" in msg:
                    raise RuntimeError(f"{method}: {msg['error']}")
                return msg.get("result", {})

    def close(self):
        try:
            self._send(b"", opcode=0x8)
        except Exception:
            pass
        self.sock.close()


def launch() -> subprocess.Popen:
    profile = tempfile.mkdtemp(prefix="neon-cdp-")
    proc = subprocess.Popen(
        [
            CHROME,
            "--headless=new",
            "--disable-gpu",
            "--hide-scrollbars",
            "--no-first-run",
            "--no-default-browser-check",
            "--disable-background-networking",
            f"--user-data-dir={profile}",
            f"--remote-debugging-port={PORT}",
            "about:blank",
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    for _ in range(100):
        try:
            targets = http_json("/json/list")
            for t in targets:
                if t.get("type") == "page":
                    return proc, t["webSocketDebuggerUrl"], profile
        except Exception:
            pass
        time.sleep(0.1)
    proc.kill()
    raise RuntimeError("Chrome DevTools endpoint never came up")


def main() -> int:
    if len(sys.argv) < 3:
        print(__doc__)
        return 2
    url, out = sys.argv[1], sys.argv[2]
    width = int(sys.argv[3]) if len(sys.argv) > 3 else 390
    height = int(sys.argv[4]) if len(sys.argv) > 4 else 844
    scale = float(sys.argv[5]) if len(sys.argv) > 5 else 2
    wait_ms = int(sys.argv[6]) if len(sys.argv) > 6 else 700
    expr = None
    if "--eval" in sys.argv:
        expr = sys.argv[sys.argv.index("--eval") + 1]

    proc, ws_url, profile = launch()
    shot_path = Path(out)
    try:
        ws = WS(ws_url)
        ws.call("Page.enable")
        ws.call("Runtime.enable")
        ws.call(
            "Emulation.setDeviceMetricsOverride",
            {
                "width": width,
                "height": height,
                "deviceScaleFactor": scale,
                "mobile": True,
                "screenWidth": width,
                "screenHeight": height,
            },
        )
        ws.call("Page.navigate", {"url": url})
        deadline = time.time() + 15
        while time.time() < deadline:
            state = ws.call(
                "Runtime.evaluate",
                {"expression": "document.readyState", "returnByValue": True},
            )
            if state.get("result", {}).get("value") == "complete":
                break
            time.sleep(0.15)
        if expr:
            ws.call(
                "Runtime.evaluate",
                {"expression": expr, "awaitPromise": True, "returnByValue": True},
            )
        ws.call(
            "Runtime.evaluate",
            {
                "expression": f"new Promise(r => setTimeout(r, {wait_ms}))",
                "awaitPromise": True,
            },
        )
        data = ws.call(
            "Page.captureScreenshot",
            {"format": "png", "fromSurface": True, "captureBeyondViewport": False},
        )
        shot_path.parent.mkdir(parents=True, exist_ok=True)
        shot_path.write_bytes(base64.b64decode(data["data"]))
        print(f"{shot_path} ({shot_path.stat().st_size / 1024:.0f} KB, {width}x{height} @{scale}x)")
        ws.close()
        return 0
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            proc.kill()
        shutil.rmtree(profile, ignore_errors=True)


if __name__ == "__main__":
    raise SystemExit(main())
