#!/usr/bin/env python3
"""Headless functional smoke test for Neon Serpent (via Chrome DevTools Protocol).

Usage: python3 scripts/smoke_test.py [path/to/index.html]
"""
from __future__ import annotations

import json
import shutil
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from cdp_shot import launch, WS  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
URL = (ROOT / "app" / "index.html").as_uri()
if len(sys.argv) > 1:
    URL = Path(sys.argv[1]).resolve().as_uri()

SCRIPT = r"""
(async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const ui = window.neonSerpent;
  const out = { errors: [] };
  window.addEventListener('error', (e) => out.errors.push(String(e.message)));

  out.boot = {
    ready: !!ui,
    screen: ui && ui.screen,
    theme: document.documentElement.dataset.theme,
    renderer: !!(ui && ui.renderer && ui.renderer.w > 0),
    chapters: window.SNO.CHAPTERS.length,
    creditsVisible: document.body.innerText.includes('Asad Rashid'),
    developedCredit: document.body.innerText.includes('Developed & Built by Asad Rashid')
  };

  // --- launch chapter 1 from the menu ---
  document.querySelector('#btn-play').click();
  await wait(350);
  out.readyScreen = {
    screen: ui.screen,
    status: ui.game.status,
    overlay: !!document.querySelector('#game-overlay .overlay-card'),
    chapter: ui.game.chapter.id
  };

  document.querySelector('[data-act="start"]').click();
  await wait(900);
  out.running = {
    status: ui.game.status,
    moved: ui.game.elapsed > 0,
    snake: ui.game.snake.length,
    hudScore: document.querySelector('#hud-score').textContent
  };

  // --- steer up ---
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
  await wait(500);
  out.steer = { dir: ui.game.dir, status: ui.game.status };

  // --- pause / resume ---
  window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
  await wait(250);
  out.pause = {
    status: ui.game.status,
    overlay: (document.querySelector('#game-overlay') || {}).innerText || ''
  };
  window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
  await wait(250);
  out.resume = ui.game.status;

  // --- eat an apple placed directly ahead ---
  const before = ui.game.score;
  const h = ui.game.snake[0];
  ui.game.food = { x: h.x + ui.game.dir.x, y: h.y + ui.game.dir.y, type: 'gold', born: ui.game.time };
  await wait(900);
  out.eat = { gained: ui.game.score > before, score: ui.game.score, apples: ui.game.apples };

  // park the run while we poke at dialogs
  window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
  await wait(200);

  // --- theme cycle ---
  const t0 = document.documentElement.dataset.theme;
  ui.cycleTheme();
  await wait(150);
  out.theme = { from: t0, to: document.documentElement.dataset.theme };

  // --- sound toggle (M) ---
  const s0 = window.SNO.Store.get('sound') !== false;
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'm', bubbles: true }));
  await wait(120);
  out.sound = { before: s0, after: window.SNO.Store.get('sound') !== false };
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'm', bubbles: true }));
  await wait(120);

  // --- help modal open + close ---
  document.querySelector('[data-modal="help"]').click();
  await wait(250);
  out.help = {
    open: document.querySelector('#modal-root').classList.contains('is-open'),
    hasCredit: document.querySelector('#modal-root').innerText.includes('Asad Rashid'),
    developedCredit: document.querySelector('#modal-root').innerText.includes('Developed & Built by Asad Rashid')
  };
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  await wait(250);
  out.helpClosed = !document.querySelector('#modal-root').classList.contains('is-open');

  // --- credits modal ---
  document.querySelector('#btn-credits').click();
  await wait(250);
  out.credits = {
    open: document.querySelector('#modal-root').classList.contains('is-open'),
    text: (document.querySelector('#modal-root').innerText || '').slice(0, 400)
  };
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  await wait(200);

  // --- hit effects stay board-local, stop blinking, and clear on restart ---
  const flashEl = document.querySelector('#screen-flash');
  const g = ui.game;
  ui.startChapter(1);
  await wait(250);
  g.restart();
  g.damage('wall');
  await wait(60);
  out.hitFeedback = {
    boardLocal: flashEl.parentElement === ui.el.stage,
    active: flashEl.classList.contains('go'),
    inlineOpacity: flashEl.style.opacity,
    noInvinciblePulse: !ui.renderer.drawOverlayTint.toString().includes('invincible'),
    noRandomShake: !ui.shakeStage && !ui.renderer.render.toString().includes('Math.random() - 0.5')
  };
  g.restart();
  await wait(50);
  out.restartFeedback = {
    clear: getComputedStyle(flashEl).opacity === '0',
    notAnimating: !flashEl.classList.contains('go'),
    inlineOpacity: flashEl.style.opacity
  };
  await wait(400);
  out.expiredFeedback = {
    clear: getComputedStyle(flashEl).opacity === '0',
    notAnimating: !flashEl.classList.contains('go'),
    inlineOpacity: flashEl.style.opacity
  };

  // --- a failed run must not unlock the next chapter or earn stars ---
  ui.startChapter(1);
  await wait(250);
  g.restart();
  g.score = 123;
  g.gameOver('test');
  await wait(150);
  out.failure = {
    status: g.status,
    unlocked2: window.SNO.Store.isUnlocked(2),
    stars: window.SNO.Store.starsFor(1),
    best: window.SNO.Store.bestFor(1)
  };

  // --- complete chapter 1: target - 1 apples then eat the last one ---
  ui.startChapter(1);
  await wait(250);
  g.restart();
  g.apples = g.chapter.target - 1;
  g.score = 420;
  g.damageTaken = 0;
  g.consumeFood();
  await wait(400);
  out.complete = {
    status: g.status,
    stars: window.SNO.Store.starsFor(1),
    unlocked2: window.SNO.Store.isUnlocked(2),
    best: window.SNO.Store.bestFor(1),
    overlay: (document.querySelector('#game-overlay') || {}).innerText || ''
  };
  out.completeActions = Array.from(document.querySelectorAll('#game-overlay [data-act]')).map((b) => b.dataset.act);

  // --- locked chapter guard ---
  window.SNO.Store.set('skipLocks', false);
  ui.startChapter(7);
  await wait(200);
  out.locked = { screen: ui.screen, chapter: ui.game.chapter.id, unlocked: window.SNO.Store.unlockedCount() };

  // --- settings modal + theme swatches ---
  ui.showScreen('menu');
  await wait(200);
  ui.openSettings();
  await wait(300);
  out.settings = {
    open: document.querySelector('#modal-root').classList.contains('is-open'),
    swatches: document.querySelectorAll('.theme-swatch').length
  };
  const sw = document.querySelectorAll('.theme-swatch')[3];
  if (sw) sw.click();
  await wait(200);
  out.settingsTheme = document.documentElement.dataset.theme;
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

  // --- chapters screen ---
  ui.showScreen('chapters');
  await wait(300);
  out.chaptersScreen = {
    screen: ui.screen,
    cards: document.querySelectorAll('.chapter-card').length,
    lockedBadges: document.querySelectorAll('[data-locked]').length
  };

  return out;
})()
"""


def main() -> int:
    proc, ws_url, profile = launch()
    try:
        ws = WS(ws_url)
        ws.call("Page.enable")
        ws.call("Runtime.enable")
        ws.call(
            "Emulation.setDeviceMetricsOverride",
            {"width": 1440, "height": 900, "deviceScaleFactor": 1, "mobile": False},
        )
        ws.call("Page.navigate", {"url": URL})
        import time

        deadline = time.time() + 15
        while time.time() < deadline:
            state = ws.call(
                "Runtime.evaluate",
                {"expression": "document.readyState", "returnByValue": True},
            )
            if state["result"].get("value") == "complete":
                break
            time.sleep(0.1)

        result = ws.call(
            "Runtime.evaluate",
            {"expression": SCRIPT, "awaitPromise": True, "returnByValue": True},
            )
        if "exceptionDetails" in result:
            print("SCRIPT EXCEPTION:", json.dumps(result["exceptionDetails"], indent=2)[:3000])
            return 1
        value = result["result"].get("value")
        print(json.dumps(value, indent=2))
        ok = True
        checks = [
            value["boot"]["ready"],
            value["boot"]["developedCredit"],
            value["boot"]["renderer"],
            value["boot"]["chapters"] == 7,
            value["readyScreen"]["overlay"],
            value["running"]["status"] == "running",
            value["pause"]["status"] == "paused",
            value["resume"] == "running",
            value["eat"]["gained"],
            value["sound"]["before"] != value["sound"]["after"],
            value["help"]["open"] and value["help"]["hasCredit"] and value["help"]["developedCredit"],
            value["helpClosed"],
            value["credits"]["open"] and "Asad Rashid" in value["credits"]["text"],
            value["hitFeedback"]["boardLocal"],
            value["hitFeedback"]["active"],
            value["hitFeedback"]["inlineOpacity"] == "",
            value["hitFeedback"]["noInvinciblePulse"],
            value["hitFeedback"]["noRandomShake"],
            value["restartFeedback"]["clear"],
            value["restartFeedback"]["notAnimating"],
            value["restartFeedback"]["inlineOpacity"] == "",
            value["expiredFeedback"]["clear"],
            value["expiredFeedback"]["notAnimating"],
            value["failure"]["status"] == "gameover",
            not value["failure"]["unlocked2"],
            value["failure"]["stars"] == 0,
            value["complete"]["status"] == "complete",
            value["complete"]["unlocked2"],
            value["complete"]["stars"] == 3,
            value["complete"]["best"] >= 420,
            value["theme"]["to"] != value["theme"]["from"],
            value["settings"]["swatches"] == 4,
            value["chaptersScreen"]["cards"] == 7,
            not value["errors"],
        ]
        ok = all(checks)
        print("\nSMOKE TEST:", "PASS" if ok else "FAIL")
        if not ok:
            print("checks:", checks)
        return 0 if ok else 1
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except Exception:
            proc.kill()
        shutil.rmtree(profile, ignore_errors=True)


if __name__ == "__main__":
    raise SystemExit(main())
