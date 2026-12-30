#!/usr/bin/env bash
# Build all app icons from build/icon.html — macOS .icns, Windows .ico, PNG.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BUILD="$ROOT/build"
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

if [ ! -x "$CHROME" ]; then
  echo "Google Chrome not found; install Chrome or render build/icon.html manually." >&2
  exit 1
fi

echo "→ Rendering master icon (1024×1024)…"
"$CHROME" --headless=new --disable-gpu --hide-scrollbars \
  --default-background-color=00000000 --force-device-scale-factor=1 \
  --window-size=1024,1024 --virtual-time-budget=1500 \
  --screenshot="$BUILD/icon.png" \
  "file://$BUILD/icon.html" >/dev/null 2>&1

echo "→ Building macOS .icns…"
ICONSET="$BUILD/icon.iconset"
rm -rf "$ICONSET"
mkdir -p "$ICONSET"
for size in 16 32 64 128 256 512 1024; do
  sips -z "$size" "$size" "$BUILD/icon.png" --out "$BUILD/icon-$size.png" >/dev/null
done
cp "$BUILD/icon-16.png"   "$ICONSET/icon_16x16.png"
cp "$BUILD/icon-32.png"   "$ICONSET/icon_16x16@2x.png"
cp "$BUILD/icon-32.png"   "$ICONSET/icon_32x32.png"
cp "$BUILD/icon-64.png"   "$ICONSET/icon_32x32@2x.png"
cp "$BUILD/icon-128.png"  "$ICONSET/icon_128x128.png"
cp "$BUILD/icon-256.png"  "$ICONSET/icon_128x128@2x.png"
cp "$BUILD/icon-256.png"  "$ICONSET/icon_256x256.png"
cp "$BUILD/icon-512.png"  "$ICONSET/icon_256x256@2x.png"
cp "$BUILD/icon-512.png"  "$ICONSET/icon_512x512.png"
cp "$BUILD/icon-1024.png" "$ICONSET/icon_512x512@2x.png"
iconutil -c icns "$ICONSET" -o "$BUILD/icon.icns"
rm -rf "$ICONSET"

echo "→ Building Windows .ico…"
python3 "$ROOT/scripts/png_to_ico.py" "$BUILD/icon-256.png" "$BUILD/icon.ico"

rm -f "$BUILD/icon-16.png" "$BUILD/icon-32.png" "$BUILD/icon-64.png" \
      "$BUILD/icon-128.png" "$BUILD/icon-512.png" "$BUILD/icon-1024.png"

echo "✓ Icons ready: build/icon.png, build/icon.icns, build/icon.ico"
