# GitHub Launch Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publish the complete Neon Serpent repo, MIT license, professional README, GitHub Pages showcase with playable demo, and downloadable platform releases.

**Architecture:** One codebase in `app/`; built apps in root and `dist/`; README renders the repo landing page; `docs/` hosts the GitHub Pages site and playable copy; GitHub Releases host downloadable assets.

**Tech Stack:** HTML/CSS/JS, Python build helpers, Swift/WKWebView macOS app, Electron config, `git`, `gh`.

**Spec:** `docs/superpowers/specs/2026-12-30-github-publish-design.md`

## Global Constraints
- Public repo `ozrite/neon-serpent`, MIT license, copyright Asad Rashid (2026).
- Never commit Swift module cache or other generated intermediates; ignore, do not delete.
- Credits "Developed & Built by Asad Rashid" remain intact in the game.
- No external browsers or GUI terminals; clean up helper processes after verification.

## Review Focus
- Huge generated cache accidentally staged → check `git status` and file sizes before commit.
- Broken download links on Pages → verify release asset URLs after release creation.
- Playable demo failing on Pages → load `docs/play.html` via a local HTTP server and smoke test.
- License mismatch in `package.json` → assert `"license": "MIT"`.
- Stray duplicate app (`Neon Serpent 2.app`) → ignore it, do not delete.

### Task 1: Repo hygiene and MIT license
- [ ] **Step 1:** Update `.gitignore` to exclude `build/macos/`, `build/*.o`, `Neon Serpent 2.app`, `node_modules/`, `.profile/`, `.DS_Store`, `dist/installers/`, `__pycache__/`.
- [ ] **Step 2:** Create `LICENSE` with full MIT text, `Copyright (c) 2026 Asad Rashid`.
- [ ] **Step 3:** Set `"license": "MIT"` in `package.json`; remove `"private": true` if present; assert valid JSON.

### Task 2: Professional README
- [ ] **Step 1:** Rewrite `README.md` with badges (MIT, version, platforms), hero screenshot, feature highlights, quick-play links to release downloads, per-platform install instructions (macOS app, Windows zip, Linux tar.gz, browser HTML, Python launcher, Electron build from source), controls, chapters, power-ups, build scripts, screenshots, credits, MIT license note.
- [ ] **Step 2:** Check that all relative paths and release links match the actual filenames.

### Task 3: GitHub Pages showcase
- [ ] **Step 1:** Create `docs/index.html` — responsive neon landing page with hero, play-now CTA, screenshots, feature cards, chapter list, platform download cards with install steps, credits to Asad Rashid, MIT footer. Use only local assets and system fonts.
- [ ] **Step 2:** Copy `dist/NeonSerpent.html` to `docs/play.html` and selected screenshots to `docs/assets/`.
- [ ] **Step 3:** Serve `docs/` locally and verify `index.html` and `play.html` load without errors; run smoke test against `docs/play.html`.

### Task 4: Publish repository, Pages, and Release
- [ ] **Step 1:** `git init`, configure branch `main`, stage only intended files, verify total staged size and no cache files, commit.
- [ ] **Step 2:** `gh repo create ozrite/neon-serpent --public --source=. --remote=origin --push`.
- [ ] **Step 3:** Enable Pages from `main:/docs` via `gh api`.
- [ ] **Step 4:** Zip `Neon Serpent.app` into `dist/NeonSerpent-mac.zip`, create release `v1.0.0` with all four platform assets + standalone HTML.
- [ ] **Step 5:** Verify repo URL, Pages URL, release asset URLs, and clean up any helper processes.
