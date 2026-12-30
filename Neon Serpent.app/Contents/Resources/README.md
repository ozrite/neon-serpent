# 🐍 Neon Serpent

A chapter-driven neon snake odyssey — seven hand-crafted chapters, five power-ups,
combo scoring, hazards, portals, and four colour themes.

**Developed & Built by Asad Rashid.**

![Menu](screenshots/menu.png)

---

## Play right now

| What | How |
| --- | --- |
| **Fastest** | Double-click `dist/NeonSerpent.html` (single file, works offline, no install) |
| **macOS app** | Double-click `dist/Neon Serpent.app` |
| **Windows portable** | Unzip `dist/NeonSerpent-win.zip`, double-click `NeonSerpent.bat` |
| **Linux portable** | Extract `dist/NeonSerpent-linux.tar.gz`, run `./neon-serpent.sh` |
| **Any platform** | `python3 run.py` → opens in a Chrome app-mode window |
| **Electron** | `npm install && npm start` |

The game runs on a plain HTML5 `<canvas>` + WebAudio, so it needs nothing but a
modern browser. There is **one codebase**; every platform target below builds
from the same `app/` folder.

---

## Controls

| Action | Keys |
| --- | --- |
| Move | `↑ ↓ ← →` or `W A S D` |
| Pause / resume | `Space` |
| Restart chapter | `R` |
| Back to menu | `Esc` |
| Sound on/off | `M` |
| Touch | Swipe on the board, or use the on-screen D-pad |

---

## The campaign

| # | Chapter | Mechanic |
| --- | --- | --- |
| 1 | Genesis Grid | Classic rules — learn the rhythm |
| 2 | Neon Alley | Solid holographic barriers block the lanes |
| 3 | Toxic Garden | Rotting pods cost points and length |
| 4 | Frozen Circuit | Frost patches grant risky speed bursts |
| 5 | Volcano Core | Two lava orbs patrol between barriers |
| 6 | Quantum Void | Wrapping edges plus paired teleport portals |
| 7 | Infinity Loop | Everything at once, forever — the endless test |

Each chapter has its own apple target, speed and lives. Finishing earns a star
rating: **1★** complete the chapter · **2★** finish with at most one hit ·
**3★** take no damage at all. Only a completed chapter unlocks the next one —
failed runs keep their best score but earn no stars, so the campaign is a real
progression. Finish the campaign to enter **Endless mode**, where difficulty
ramps forever.

### Power-ups

| Icon | Power-up | Effect |
| --- | --- | --- |
| 🛡 | Shield | Absorbs the next hit |
| ⏳ | Slow-Mo | Halves game speed for a few seconds |
| 🧲 | Magnet | Pulls nearby food toward you |
| ×2 | Double | Every apple is worth double points |
| 👻 | Phase | Pass straight through your own tail |

### Scoring

- Every apple is worth 10 points; gold apples are worth 50.
- **Combo**: eat apples quickly to raise the multiplier (up to ×6).
- Damage costs a life and resets the combo.
- Dying keeps your best score for the chapter but earns no stars.

---

## Project layout

```
SnakeGame/
├── app/                    # the single codebase (plain HTML/CSS/JS)
│   ├── index.html          # toolbar, menus, screens, SVG icon sprite
│   ├── styles.css          # 4 themes, responsive layout, animations
│   └── js/
│       ├── config.js       # themes, chapters, power-ups, difficulty
│       ├── audio.js        # procedural WebAudio sound effects
│       ├── store.js        # localStorage save data
│       ├── menufx.js       # animated menu background + preview board
│       ├── renderer.js     # canvas renderer
│       ├── game.js         # game engine & rules
│       ├── ui.js           # screens, HUD, modals, input
│       └── main.js         # bootstrap
├── electron/               # Electron shell (main + preload, native menu)
├── native/macos/            # Native Swift/WKWebView macOS shell
├── build/                  # icon sources & generated .icns/.ico/.png
├── scripts/                # build helpers (standalone, icons, mac app)
├── dist/                   # built artefacts
│   ├── NeonSerpent.html    # offline single-file build
│   ├── Neon Serpent.app    # macOS app bundle (ad-hoc signed)
│   ├── NeonSerpent-win.zip # Windows portable build
│   ├── NeonSerpent-linux.tar.gz  # Linux portable build
│   ├── NeonSerpent.bat     # Windows launcher
│   └── neon-serpent.sh     # Linux/macOS launcher
├── screenshots/
├── package.json            # Electron + electron-builder config
└── run.py                  # zero-dependency cross-platform launcher
```

---

## Building

### 1. Standalone single-file HTML (all platforms)

```bash
python3 scripts/build_standalone.py
# → dist/NeonSerpent.html
```

Inlines the CSS and every script into one portable file. No server, no assets,
no internet required.

### 2. macOS `.app`

```bash
bash scripts/make-icons.sh       # build/icon.icns + icon.ico + icon.png
bash scripts/build_mac_app.sh    # → dist/Neon Serpent.app
```

The build embeds the whole `app/` folder and compiles a **universal native
Swift/WKWebView executable** for Apple Silicon (`arm64`) and Intel (`x86_64`).
The resulting app runs the game in its own window with native macOS menus — no
browser, Node.js or runtime installation required. On machines without Swift,
the script falls back to a Chromium app-mode launcher. If macOS Gatekeeper warns
on first open, right-click → **Open**; local builds are ad-hoc signed, not
notarized.

### 3. Windows / Linux portable packages

```bash
python3 scripts/build_portable.py
# → dist/NeonSerpent-win.zip + dist/NeonSerpent-linux.tar.gz
```

These are zero-install browser packages around the same offline HTML build. The
Windows `.bat` and Linux `.sh` launchers open the game in the default browser.
They require no Python, Node.js or game assets once extracted.

### 4. Windows / Linux native binaries (Electron)

Electron gives you real native installers from the same codebase. On a machine
with Node.js ≥ 18:

```bash
npm install
npm start                 # run the Electron app
npm run dist:mac          # .dmg  (must be built on macOS)
npm run dist:win          # NSIS .exe installer
npm run dist:linux        # AppImage + .deb
```

Output lands in `dist/installers/`. Windows builds are best made on Windows (or Wine),
Linux builds on Linux — that is an electron-builder platform requirement, not a
limitation of the game code.

### 5. Python launcher (all platforms)

```bash
python3 run.py                # serve + open an app-mode window
python3 run.py --port 8123    # fixed port
python3 run.py --browser      # force the default browser
python3 run.py --no-browser   # serve only (then open the printed URL)
```

`run.py` starts a local HTTP server rooted at `app/` and launches Chrome,
Brave, Edge, Chromium or Vivaldi in `--app` mode, so you get a clean
window with no address bar.

---

## Tech notes

- **No bundler, no framework, no network calls.** Scripts are classic
  `<script>` tags so everything works from `file://` as well as `http://`.
- Rendering is a custom canvas 2D pipeline: interpolated snake movement, glow
  sprites, gradient trails, particles, screen shake and a vignette.
- Audio is generated at runtime with WebAudio oscillators and noise buffers —
  no sound files.
- Progress (best score, stars, unlocks, theme, sound, difficulty) is stored in
  `localStorage`.
- Every screen adapts from phone portrait to 4K desktop, with a touch D-pad and
  swipe controls on small displays.
- Four themes: **Neon Odyssey** (cyan/mint), **Retro Arcade** (amber/magenta),
  **Aurora Drift** (violet/teal) and **Candy Rush** (pink/lilac).

### Deep links (handy for testing)

| URL suffix | Effect |
| --- | --- |
| `?chapter=4` | open chapter 4 |
| `?chapter=4&start=1` | start it immediately |
| `?chapter=4&preview=1` | open any chapter, even locked ones |
| `?screen=chapters` | open chapter select |
| `?modal=help` / `credits` / `settings` | open a dialog |
| `?theme=retro` | force a theme |
| `?demo=1&still=1` | frozen showcase scene (screenshots) |

### Dev checks

```bash
python3 scripts/smoke_test.py     # headless gameplay / UI smoke test (CDP)
python3 scripts/build_standalone.py
```

`scripts/shoot.py` and `scripts/cdp_shot.py` capture screenshots (the latter at a
true phone viewport using Chrome DevTools device metrics).

---

## Screenshots

| Main menu | Chapter select |
| --- | --- |
| ![](screenshots/menu.png) | ![](screenshots/chapters.png) |

| Gameplay | How to play |
| --- | --- |
| ![](screenshots/game.png) | ![](screenshots/help.png) |

| Credits | Settings |
| --- | --- |
| ![](screenshots/credits.png) | ![](screenshots/settings.png) |

| Mobile menu | Mobile gameplay |
| --- | --- |
| ![](screenshots/mobile-menu.png) | ![](screenshots/mobile-game.png) |

---

## Credits

**Neon Serpent** — concept, design, code, art and sound by **Asad Rashid**.

Built with open web standards: HTML5 Canvas, CSS, WebAudio and vanilla
JavaScript. Packaged for the desktop with Electron and a native Swift/WKWebView macOS shell.

© 2026 Asad Rashid. All rights reserved.
