<div align="center">

<img src="build/icon.png" alt="Neon Serpent" width="112" />

# NEON SERPENT

### A neon-soaked, chapter-driven Snake odyssey

[![License: MIT](https://img.shields.io/badge/License-MIT-3dff9e?style=for-the-badge)](LICENSE)
[![Version](https://img.shields.io/badge/version-1.0.0-21c8ff?style=for-the-badge)](https://github.com/ozrite/neon-serpent/releases)
[![Platforms](https://img.shields.io/badge/platforms-macOS%20%7C%20Windows%20%7C%20Linux%20%7C%20Web-ff6fd8?style=for-the-badge)](#download)
[![Stars](https://img.shields.io/github/stars/ozrite/neon-serpent?style=for-the-badge&label=stars&color=ffd166)](https://github.com/ozrite/neon-serpent/stargazers)

**Seven hand-crafted chapters. Five power-ups. One insatiable legend.**

> Developed & Built by **Asad Rashid**

[⬇ Download the game](#download) · [▶ Play in browser (single HTML file)](https://github.com/ozrite/neon-serpent/releases/latest/download/NeonSerpent.html) · [📖 How to Play](#how-to-play)

![Neon Serpent main screen](screenshots/menu.png)

</div>

---

## Why you'll love it

This isn't the snake you played on a brick phone. **Neon Serpent** turns the classic formula into a full arcade campaign with glowing trails, risky mechanics and real progression:

- **7 distinct chapters** — each rewrites the rules: holographic walls, poison pods, frost speed bursts, patrolling lava orbs, quantum portals and an endless finale.
- **5 power-ups** — Shield, Slow-Mo, Magnet, 2× Score and Phase, all pulsing on the grid and expiring if you hesitate.
- **Combo scoring & star ratings** — chain apples quickly for up to ×6, earn 1–3 stars per chapter, and unlock the next stage only by clearing it.
- **Custom canvas graphics** — interpolated movement, glow sprites, particle bursts, floating score pops, vignette and four switchable colour themes.
- **Procedural WebAudio** — every chomp, power-up, hit and victory has its own synthesized sound. No audio files required.
- **One codebase, everywhere** — native macOS app, offline HTML, Windows/Linux portable packages, Electron installers, and a Python launcher all come from `app/`.
- **Made for mouse, keyboard and touch** — WASD/arrows, swipe gestures and an on-screen D-pad.

![Gameplay](screenshots/game.png)

---

## Download

Grab the ready-to-run build for your platform from the **[latest release](https://github.com/ozrite/neon-serpent/releases/latest)**:

| Platform | File | What it is |
| --- | --- | --- |
| **macOS** (Apple Silicon + Intel) | [`NeonSerpent-mac.zip`](https://github.com/ozrite/neon-serpent/releases/latest/download/NeonSerpent-mac.zip) | Native universal `.app` built with Swift + WKWebView. No Chrome or Node.js needed. |
| **Windows** | [`NeonSerpent-win.zip`](https://github.com/ozrite/neon-serpent/releases/latest/download/NeonSerpent-win.zip) | Single offline HTML file + `.bat` launcher. Zero install. |
| **Linux** | [`NeonSerpent-linux.tar.gz`](https://github.com/ozrite/neon-serpent/releases/latest/download/NeonSerpent-linux.tar.gz) | Single offline HTML file + `.sh` launcher. Zero install. |
| **Any browser** | [`NeonSerpent.html`](https://github.com/ozrite/neon-serpent/releases/latest/download/NeonSerpent.html) | One self-contained file. Double-click it, offline. |

Prefer the source? Clone this repo — [`Neon Serpent.app`](Neon%20Serpent.app) and the `dist/` packages are included right here too.

---

## Install & run on each platform

### macOS

1. Download `NeonSerpent-mac.zip` from the [latest release](https://github.com/ozrite/neon-serpent/releases/latest) and unzip it.
2. Drag **Neon Serpent.app** into `/Applications` (or double-click it in place).
3. On first launch, if Gatekeeper warns about an unsigned local build, **right-click → Open** → **Open** once. Local builds are ad-hoc signed, not notarized.

Runs natively on both Apple Silicon (`arm64`) and Intel (`x86_64`) Macs, macOS 11+. Requires no browser or runtime installation.

### Windows

1. Download `NeonSerpent-win.zip` and extract it anywhere.
2. Double-click **`NeonSerpent.bat`** — it opens `NeonSerpent.html` in your default browser.
3. No installer, no admin rights, no internet required after download.

> Optional: right-click `NeonSerpent.bat` → *Send to* → *Desktop (create shortcut)* for one-click launch.

### Linux

```bash
tar -xzf NeonSerpent-linux.tar.gz
cd NeonSerpent-linux   # or the folder you extracted into
./neon-serpent.sh
```

`neon-serpent.sh` calls `xdg-open` on `NeonSerpent.html`. If you're on a headless box, just open `NeonSerpent.html` in any modern browser.

### Any platform — Python launcher (app-mode window)

From a clone of this repo, with Python 3.8+:

```bash
python3 run.py                # local server + Chrome/Brave/Edge app window
python3 run.py --port 8123    # fixed port
python3 run.py --browser      # force the default browser
```

`run.py` opens the game in a clean borderless app window when Chromium is installed, and falls back to your default browser otherwise.

### Build native installers with Electron (Node.js 18+)

```bash
npm install
npm start                 # launch the Electron app
npm run dist:mac          # .dmg / .zip  (run on macOS)
npm run dist:win          # NSIS .exe installer (run on Windows)
npm run dist:linux        # AppImage / .deb (run on Linux)
```

Installers land in `dist/installers/`. Windows and Linux installers are best built on their own OS (an electron-builder requirement).

### Rebuild the included builds from source

```bash
python3 scripts/build_standalone.py   # → dist/NeonSerpent.html
python3 scripts/build_portable.py     # → Windows + Linux portable archives
bash scripts/build_mac_app.sh         # → universal native Neon Serpent.app
python3 scripts/smoke_test.py         # headless gameplay/UI checks
```

---

## How to play

| Action | Keys |
| --- | --- |
| Move | `↑ ↓ ← →` or `W A S D` |
| Pause / resume | `Space` |
| Restart chapter | `R` |
| Main menu | `Esc` |
| Chapters | `G` |
| How to play | `H` |
| Credits | `C` |
| Sound on/off | `M` |
| Touch | Swipe on the board, or use the on-screen D-pad |

**Goal:** steer the serpent around the grid, eat glowing apples and grow longer without hitting walls, obstacles or your own tail. In campaign chapters, eat the target number of apples to clear the stage. In **Infinity Loop**, there is no finish line — survive and stack the highest score.

**Scoring:** 10 points per apple, 50 for a rare golden apple. Eat again within 2.8 seconds to build a combo up to ×6; 2× Score doubles it. Damage costs a life and resets the combo.

**Stars & progression:** 1★ clear the chapter · 2★ finish with at most one hit · 3★ no damage. Only a cleared chapter unlocks the next one. A failed run keeps its best score but earns no stars. Progress is saved locally in your browser.

<details>
<summary><strong>Full chapter guide</strong></summary>

| # | Chapter | Mechanic |
| --- | --- | --- |
| 1 | Genesis Grid | Classic rules — learn the rhythm |
| 2 | Neon Alley | Solid holographic barriers block the lanes |
| 3 | Toxic Garden | Rotting pods cost points and length |
| 4 | Frozen Circuit | Frost patches grant risky speed bursts |
| 5 | Volcano Core | Two lava orbs patrol between barriers |
| 6 | Quantum Void | Wrapping edges plus paired teleport portals |
| 7 | Infinity Loop | Everything at once, forever — the endless test |

</details>

<details>
<summary><strong>Power-ups</strong></summary>

| Power-up | Effect |
| --- | --- |
| 🛡 Shield | Absorbs one fatal collision |
| ⏳ Slow-Mo | Time crawls for six seconds |
| 🧲 Magnet | Pulls fruit from two cells away |
| ⚡ 2× Score | Every apple scores double |
| 👻 Phase | Slip straight through your own body |

</details>

For the full in-game field manual, open **How to Play** from the toolbar.

![How to Play](screenshots/help.png)

---

## Screenshots

| Main menu | Chapter select |
| --- | --- |
| ![](screenshots/menu.png) | ![](screenshots/chapters.png) |

| Gameplay | Chapter briefing |
| --- | --- |
| ![](screenshots/game.png) | ![](screenshots/ready.png) |

| Credits | Settings |
| --- | --- |
| ![](screenshots/credits.png) | ![](screenshots/settings.png) |

| Mobile menu | Mobile gameplay |
| --- | --- |
| ![](screenshots/mobile-menu.png) | ![](screenshots/mobile-game.png) |

---

## Project structure

```text
neon-serpent/
├── app/                  # single codebase (HTML5 Canvas + WebAudio, no bundler)
│   ├── index.html        # toolbar, screens, SVG sprite
│   ├── styles.css        # 4 themes, responsive layout, animations
│   └── js/               # config, audio, store, menufx, renderer, game, ui, main
├── electron/             # Electron desktop shell (main + preload)
├── native/macos/         # native Swift/WKWebView macOS shell
├── build/                # icon sources + generated .icns / .ico / .png
├── scripts/              # standalone, portable, icons, macOS app, CDP smoke tests
├── dist/                 # built apps & portable packages
├── docs/                 # design notes & local showcase files
├── screenshots/
├── package.json          # Electron + electron-builder config
├── run.py                # cross-platform Python launcher
├── LICENSE               # MIT
└── README.md
```

**Tech notes:** No bundler, framework, or network calls at runtime. Classic `<script>` tags so everything works from `file://` as well as `http://`. Custom canvas 2D renderer, runtime-synthesized WebAudio, and `localStorage` persistence.

---

## Credits & license

**Neon Serpent** — concept, design, code, visuals and sound by **Asad Rashid**.

Released under the [MIT License](LICENSE). Free to download, play, modify and share, with attribution.

© 2026 Asad Rashid.
