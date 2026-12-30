#!/usr/bin/env bash
# Build the double-clickable macOS app bundle for Neon Serpent.
# Preferred: a universal native Swift/WKWebView executable around the shared
# HTML5 game. Fallback: a Chromium app-mode launcher when Swift is unavailable.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
APP="$ROOT/dist/Neon Serpent.app"
RES="$APP/Contents/Resources"
MACOS="$APP/Contents/MacOS"
SWIFT_SOURCE="$ROOT/native/macos/NeonSerpentApp.swift"
BIN_NAME="NeonSerpent"

if [ ! -f "$ROOT/build/icon.icns" ]; then
  echo "→ icon.icns missing, generating icons…"
  bash "$ROOT/scripts/make-icons.sh"
fi

echo "→ Building standalone HTML…"
python3 "$ROOT/scripts/build_standalone.py"

echo "→ Assembling $APP"
rm -rf "$APP"
mkdir -p "$RES" "$MACOS"

cp -R "$ROOT/app" "$RES/app"
cp "$ROOT/build/icon.icns" "$RES/AppIcon.icns"
cp "$ROOT/dist/NeonSerpent.html" "$RES/NeonSerpent.html"
cp "$ROOT/README.md" "$RES/README.md" 2>/dev/null || true

SWIFTC="$(xcrun --find swiftc 2>/dev/null || true)"
if [ -n "$SWIFTC" ] && [ -f "$SWIFT_SOURCE" ] && command -v lipo >/dev/null 2>&1; then
  NATIVE_BUILD="$ROOT/build/macos"
  SDK="$(xcrun --sdk macosx --show-sdk-path)"
  rm -rf "$NATIVE_BUILD"
  mkdir -p "$NATIVE_BUILD/module-cache"

  echo "→ Compiling universal Swift/WKWebView executable (arm64 + x86_64)…"
  for ARCH in arm64 x86_64; do
    "$SWIFTC" "$SWIFT_SOURCE" \
      -O \
      -framework AppKit \
      -framework WebKit \
      -sdk "$SDK" \
      -target "${ARCH}-apple-macosx11.0" \
      -module-cache-path "$NATIVE_BUILD/module-cache" \
      -o "$NATIVE_BUILD/NeonSerpent-$ARCH"
  done
  lipo -create \
    "$NATIVE_BUILD/NeonSerpent-arm64" \
    "$NATIVE_BUILD/NeonSerpent-x86_64" \
    -output "$MACOS/$BIN_NAME"
  chmod +x "$MACOS/$BIN_NAME"
else
  echo "→ Swift unavailable; using the Chromium app-mode fallback launcher."
  BIN_NAME="launcher"
  cat > "$RES/launcher.sh" <<'LAUNCHER'
#!/bin/bash
# Neon Serpent launcher — Developed & built by Asad Rashid
set -e
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
GAME="$HERE/app/index.html"
URL="file://$GAME"
PROFILE="$HOME/Library/Application Support/Neon Serpent/ChromeProfile"

CANDIDATES=(
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
  "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser"
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge"
  "/Applications/Chromium.app/Contents/MacOS/Chromium"
  "/Applications/Vivaldi.app/Contents/MacOS/Vivaldi"
  "$HOME/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
)

for BROWSER in "${CANDIDATES[@]}"; do
  if [ -x "$BROWSER" ]; then
    if [ "${NEON_DRYRUN:-}" = "1" ]; then
      echo "BROWSER=$BROWSER"
      echo "URL=$URL"
      exit 0
    fi
    exec "$BROWSER" \
      --app="$URL" \
      --user-data-dir="$PROFILE" \
      --window-size=1360,900 \
      --no-first-run \
      --no-default-browser-check \
      --disable-features=Translate,MediaRouter \
      --autoplay-policy=no-user-gesture-required
  fi
done
open "$URL"
LAUNCHER

  cat > "$MACOS/launcher" <<'STUB'
#!/bin/bash
HERE="$(cd "$(dirname "$0")/.." && pwd)"
exec "$HERE/Resources/launcher.sh" "$@"
STUB
  chmod +x "$RES/launcher.sh" "$MACOS/launcher"
fi

cat > "$APP/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleName</key><string>Neon Serpent</string>
  <key>CFBundleDisplayName</key><string>Neon Serpent</string>
  <key>CFBundleIdentifier</key><string>com.asadrashid.neonserpent</string>
  <key>CFBundleVersion</key><string>1.0.0</string>
  <key>CFBundleShortVersionString</key><string>1.0.0</string>
  <key>CFBundleExecutable</key><string>$BIN_NAME</string>
  <key>CFBundleIconFile</key><string>AppIcon</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleInfoDictionaryVersion</key><string>6.0</string>
  <key>LSApplicationCategoryType</key><string>public.app-category.games</string>
  <key>LSMinimumSystemVersion</key><string>11.0</string>
  <key>NSHighResolutionCapable</key><true/>
  <key>NSRequiresAquaSystemAppearance</key><false/>
  <key>NSHumanReadableCopyright</key><string>Copyright © 2026 Asad Rashid. All rights reserved.</string>
</dict>
</plist>
PLIST

# Refresh Finder / LaunchServices metadata and ad-hoc sign the bundle.
dot_clean "$APP" >/dev/null 2>&1 || true
xattr -d com.apple.FinderInfo "$APP" >/dev/null 2>&1 || true
if command -v codesign >/dev/null 2>&1; then
  codesign --force --deep --sign - "$APP" >/dev/null 2>&1 && echo "  Ad-hoc signed (runs locally; not notarized)." || true
fi

# Signing and LaunchServices may attach Finder metadata; strict verification
# rejects it, so always perform the final cleanup after all other writes.
refresh_bundle() {
  dot_clean "$1" >/dev/null 2>&1 || true
  find "$1" -name ".DS_Store" -delete
  xattr -c "$1" >/dev/null 2>&1 || true
  xattr -d com.apple.FinderInfo "$1" >/dev/null 2>&1 || true
  if command -v codesign >/dev/null 2>&1; then
    codesign --force --deep --sign - "$1" >/dev/null 2>&1
    codesign --verify --deep --strict "$1"
  fi
}

refresh_bundle "$APP"

# Keep the convenience copy in the project root in sync with the real build.
ROOT_APP="$PWD/Neon Serpent.app"
if [ -d "$ROOT_APP" ]; then
  rm -rf "$ROOT_APP"
fi
cp -R "$APP" "$ROOT_APP"
refresh_bundle "$ROOT_APP"
if command -v lipo >/dev/null 2>&1; then
  lipo -info "$ROOT_APP/Contents/MacOS/NeonSerpent"
fi

echo "✓ Built: $APP"
echo "✓ Updated: $ROOT_APP"
if [ "$BIN_NAME" = "NeonSerpent" ]; then
  echo "  Native universal WKWebView app; no browser or Node.js required."
else
  echo "  Browser launcher app; Chrome/Chromium recommended."
fi
echo "  Double-click it in Finder. (If Gatekeeper complains, right-click → Open.)"
