# GitHub Launch Design — Neon Serpent

**Goal:** Publish the complete Neon Serpent codebase and built apps as a polished public GitHub repository under `ozrite/neon-serpent`, with a good-looking GitHub Pages landing page, clear per-platform download/install instructions, and an MIT license.

**Approach chosen:** Option 2 — polished repo + GitHub Pages showcase with a playable in-browser demo. Rejected: repo-only (less inviting), and CI release workflow (adds moving parts that cannot be fully verified locally).

**Constraints / decisions:**
- Public repo: `https://github.com/ozrite/neon-serpent`.
- License: MIT, copyright Asad Rashid (2026); `package.json` `"license": "MIT"`.
- Keep source (`app/`, `electron/`, `native/`, `scripts/`, `run.py`, `package.json`) and built apps (`Neon Serpent.app`, `dist/NeonSerpent.html`, `dist/NeonSerpent-win.zip`, `dist/NeonSerpent-linux.tar.gz`, plus a zipped macOS app for release download).
- Exclude generated Swift build intermediates (`build/macos/module-cache`, compiled objects), `.DS_Store`, `node_modules/`, `.profile/`, and the stray `Neon Serpent 2.app` copy. Do not delete excluded files; ignore them.
- GitHub Pages enabled from `docs/`, with `docs/index.html` as the landing page and `docs/play.html` as the offline game for instant play.
- Release `v1.0.0` with downloadable assets for all platforms.
- No external browsers or GUI terminals are opened; browser checks stay inside OpenCode/headless tooling.

**Result:** Anyone landing on the repo or Pages site can immediately play the game, see its features and screenshots, download the right build for their OS, and inspect or fork the MIT-licensed source.
