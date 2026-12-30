#!/usr/bin/env bash
# Neon Serpent — Developed & Built by Asad Rashid
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
URL="file://$HERE/NeonSerpent.html"
if command -v xdg-open >/dev/null 2>&1; then
  xdg-open "$URL"
elif command -v open >/dev/null 2>&1; then
  open "$URL"
else
  echo "Open $URL in your browser."
fi
