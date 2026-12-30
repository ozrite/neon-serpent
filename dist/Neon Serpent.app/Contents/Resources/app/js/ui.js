/* Neon Serpent — interface & app controller
   Designed, developed & built by Asad Rashid */
(function () {
  'use strict';

  const SNO = (window.SNO = window.SNO || {});
  const icon = (name, cls) => `<svg class="${cls || 'ico'}"><use href="#${name}"/></svg>`;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const fmt = (n) => Number(n || 0).toLocaleString('en-US');

  class UI {
    constructor() {
      this.screen = 'menu';
      this.overlayOpen = false;
      this.currentStatus = 'idle';
      this.modalOpen = false;
      this.hudCache = {};
      this.puSignature = '';
      this.lastHudSync = 0;

      this.el = {
        screens: $('#screens'),
        menu: $('#screen-menu'),
        chapters: $('#screen-chapters'),
        game: $('#screen-game'),
        chapterGrid: $('#chapter-grid'),
        stage: $('#stage'),
        canvas: $('#game-canvas'),
        overlay: $('#game-overlay'),
        hud: {
          icon: $('#hud-icon'),
          chapter: $('#hud-chapter'),
          mechanic: $('#hud-mechanic'),
          score: $('#hud-score'),
          best: $('#hud-best'),
          combo: $('#hud-combo'),
          lives: $('#hud-lives'),
          bar: $('#hud-bar'),
          barGlow: $('#hud-bar-glow'),
          progressText: $('#hud-progress-text'),
          pauseIcon: $('#pause-icon'),
          powerups: $('#powerup-strip')
        },
        modalRoot: $('#modal-root'),
        toastRoot: $('#toast-root'),
        flash: $('#screen-flash'),
        themeLabel: $('#theme-label'),
        soundIcon: $('#sound-icon')
      };

      this.audio = SNO.Audio;
      this.audio.setEnabled(SNO.Store.get('sound') !== false);

      this.renderer = new SNO.Renderer(this.el.canvas);
      this.game = new SNO.Game({
        renderer: this.renderer,
        audio: this.audio,
        onHud: (g) => this.syncHud(g),
        onStatus: (s, d) => this.onStatus(s, d),
        onEvent: (t, d) => this.onEvent(t, d)
      });

      this.bgfx = new SNO.BackgroundFX($('#fx-canvas'));
      this.mini = new SNO.MiniPreview($('#mini-canvas'));
    }

    init() {
      this.applyTheme(SNO.Store.get('theme') || 'neon', true);
      this.updateSoundIcon();
      this.renderChapters();
      this.bind();
      this.game.attach(this.renderer);
      this.game.loadChapter(SNO.Store.lastPlayableChapter());
      this.game.stopLoop();
      this.showScreen('menu', true);
      this.bgfx.start();
      this.refreshMenu();
      this.syncHud(this.game);
      this.syncOverlayForStatus('ready');
    }

    // ---------- navigation ----------
    showScreen(name, instant) {
      if (!['menu', 'chapters', 'game'].includes(name)) return;
      if (name === 'game' && this.screen !== 'game') {
        this.renderer.resize(true);
      }
      if (name !== 'game' && this.screen === 'game' && this.game.status === 'running') {
        this.game.pause();
      }
      this.screen = name;
      $$('.screen').forEach((s) => {
        s.classList.toggle('is-active', s.dataset.screen === name);
      });
      $$('.nav-btn').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.go === name || (name === 'game' && b.dataset.go === 'menu'));
      });
      if (name === 'chapters') this.renderChapters();
      if (name === 'menu') {
        this.refreshMenu();
        this.bgfx.start();
        this.mini.start();
      } else if (name === 'game') {
        this.bgfx.stop();
        this.mini.stop();
        this.fitStage();
        this.game.startLoop();
        requestAnimationFrame(() => {
          this.fitStage();
          this.renderer.resize();
          this.renderer.render(1);
        });
      } else {
        this.bgfx.start();
      }
      if (instant) {
        $$('.screen').forEach((s) => s.classList.toggle('is-active', s.dataset.screen === name));
      }
      $('.screen.is-active') && ($('.screen.is-active').scrollTop = 0);
    }

    fitStage() {
      const wrap = this.el.stage && this.el.stage.parentElement;
      if (!wrap) return;
      const r = wrap.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const side = Math.max(120, Math.floor(Math.min(r.width, r.height)) - 2);
      this.el.stage.style.width = side + 'px';
      this.el.stage.style.height = side + 'px';
    }

    go(id) {
      this.audio.unlock();
      this.audio.click();
      if (id === 'menu' || id === 'chapters') {
        this.showScreen(id);
      } else if (id === 'game') {
        this.playOrResume();
      }
    }

    playOrResume() {
      if (this.game.status === 'paused' || this.game.status === 'running') {
        this.showScreen('game');
        if (this.game.status === 'paused') this.game.resume();
        return;
      }
      this.startChapter(SNO.Store.lastPlayableChapter());
    }

    startChapter(id) {
      const chapter = SNO.chapterById(id);
      if (!SNO.Store.isUnlocked(chapter.id)) {
        this.toast(`Chapter ${chapter.id} is locked — finish chapter ${chapter.id - 1} first.`, 'danger', 'i-lock');
        return;
      }
      SNO.Store.set('lastChapter', chapter.id);
      this.el.game.style.setProperty('--chapter-accent', chapter.color);
      this.game.loadChapter(chapter.id);
      this.showScreen('game');
      this.refreshMenu();
      this.audio.unlock();
    }

    // ---------- theming / sound ----------
    applyTheme(id, silent) {
      const theme = SNO.themeById(id);
      document.documentElement.dataset.theme = theme.id;
      SNO.Store.set('theme', theme.id);
      this.renderer.setTheme(theme);
      if (this.bgfx) this.bgfx.setTheme();
      if (this.mini) this.mini.setTheme();
      if (this.el.themeLabel) this.el.themeLabel.textContent = theme.short;
      if (!silent) {
        this.toast(`${theme.name} theme applied.`, 'default', 'i-palette');
        this.audio.click();
      }
    }

    cycleTheme() {
      const idx = SNO.THEMES.findIndex((t) => t.id === SNO.Store.get('theme'));
      const next = SNO.THEMES[(idx + 1) % SNO.THEMES.length];
      this.applyTheme(next.id);
      this.refreshMenu();
    }

    setSound(on, silent) {
      SNO.Store.set('sound', !!on);
      this.audio.setEnabled(!!on);
      this.updateSoundIcon();
      if (!silent) {
        if (on) {
          this.audio.unlock();
          this.audio.power();
        }
        this.toast(on ? 'Sound on' : 'Sound muted', on ? 'default' : 'default', on ? 'i-sound' : 'i-mute');
      }
      this.syncSettingsModal();
    }

    updateSoundIcon() {
      const on = SNO.Store.get('sound') !== false;
      this.el.soundIcon.innerHTML = `<use href="#${on ? 'i-sound' : 'i-mute'}"/>`;
      $('#btn-sound').classList.toggle('is-off', !on);
    }

    toggleFullscreen() {
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      } else {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    }

    // ---------- menu ----------
    refreshMenu() {
      const chapter = SNO.chapterById(SNO.Store.lastPlayableChapter());
      const best = SNO.Store.globalBest();
      const stars = SNO.Store.totalStars();
      const unlocked = SNO.Store.unlockedCount();

      $('#menu-chapter-tag').textContent = `CH. ${String(chapter.id).padStart(2, '0')}`;
      $('#menu-chapter-name').textContent = chapter.name;
      $('#menu-chapter-desc').textContent = chapter.desc;
      $('#menu-chapter-mechanic').textContent = chapter.mechanic;
      $('#stat-best').textContent = fmt(best);
      $('#stat-chapters').textContent = `${unlocked} / ${SNO.CHAPTERS.length}`;
      $('#stat-target').textContent = chapter.target > 0 ? chapter.target : '∞';
      $('#meta-best').textContent = fmt(best);
      $('#meta-stars').textContent = fmt(stars);
      $('#play-label').textContent = `Play Chapter ${chapter.id}`;
      $('#btn-continue').innerHTML = `<span>${chapter.target > 0 ? 'Continue campaign' : 'Enter the endless loop'}</span>${icon('i-arrow')}`;
      this.mini.setChapter(chapter);
    }

    // ---------- demo scene (used for screenshots / ?demo=1) ----------
    demoScene() {
      const params = new URLSearchParams(location.search);
      const id = Number(params.get('chapter')) || 4;
      const prevLocks = SNO.Store.get('skipLocks');
      SNO.Store.set('skipLocks', true);
      this.startChapter(id);
      SNO.Store.set('skipLocks', prevLocks);
      const g = this.game;
      const pts = [];
      for (let i = 0; i < 8; i++) pts.push({ x: 12 - i, y: 6 });
      for (let i = 1; i <= 4; i++) pts.push({ x: 5, y: 6 + i });
      for (let i = 1; i <= 5; i++) pts.push({ x: 5 + i, y: 10 });
      for (let i = 1; i <= 3; i++) pts.push({ x: 10, y: 10 + i });

      g.snake = pts;
      g.prevSnake = pts.map((p) => ({ ...p }));
      g.dir = { x: 1, y: 0 };
      g.dirQueue = [];
      g.status = 'paused';
      g.apples = Math.max(2, Math.floor(g.target * 0.65));
      g.score = 1840;
      g.combo = 4;
      g.comboTimer = 2400;
      g.lives = Math.max(1, g.chapter.lives - 1);
      g.best = 3480;
      g.damageTaken = 1;
      g.invincible = 0;
      g.active = { shield: true, slow: 0, magnet: 4800, double: 7200, ghost: 0 };
      g.food = { x: 16, y: 8, type: 'gold', born: g.time };
      g.powerupItems = [
        { x: 6, y: 14, type: 'magnet', ttl: 9000, born: g.time },
        { x: 16, y: 16, type: 'shield', ttl: 9000, born: g.time }
      ];
      g.particles = [];
      g.floats = [];
      g.tickAcc = 0;
      g.baseSpeed = g.chapter.speed;
      this.hideOverlay();
      this.syncHud(g);
      this.lastHudSync = 0;
      this.syncHud(g);
      this.fitStage();
      this.renderer.resize(true);
      this.renderer.render(1);
    }

    // ---------- chapters ----------
    renderChapters() {
      const grid = this.el.chapterGrid;
      const unlocked = SNO.Store.unlockedCount();
      grid.innerHTML = '';
      let totalStars = 0;
      SNO.CHAPTERS.forEach((ch, i) => {
        const isLocked = !SNO.Store.isUnlocked(ch.id);
        const stars = SNO.Store.starsFor(ch.id);
        const best = SNO.Store.bestFor(ch.id);
        totalStars += stars;

        const card = document.createElement('article');
        card.className = 'chapter-card' + (isLocked ? ' locked' : '');
        card.style.setProperty('--card-accent', ch.color);
        card.style.animationDelay = `${i * 45}ms`;
        card.dataset.chapter = String(ch.id);
        card.innerHTML = `
          <div class="chapter-top">
            <span class="chapter-icon">${ch.icon}</span>
            <span class="chapter-num">CHAPTER<b>${String(ch.id).padStart(2, '0')}</b></span>
          </div>
          <h3>${ch.name}</h3>
          <p class="chapter-desc">${ch.desc}</p>
          <div class="chapter-tags">
            <span class="tag accent">${ch.mechanic}</span>
            ${ch.tags.slice(0, 2).map((t) => `<span class="tag">${t}</span>`).join('')}
          </div>
          <div class="chapter-meta">
            <div><b>${ch.target > 0 ? ch.target : '∞'}</b><span>${ch.target > 0 ? 'Apples' : 'Endless'}</span></div>
            <div><b>${ch.speed.toFixed(1)}</b><span>Cells / s</span></div>
            <div><b>${ch.lives}</b><span>${ch.lives === 1 ? 'Life' : 'Lives'}</span></div>
          </div>
          <div class="chapter-foot">
            <span class="stars">${[1, 2, 3].map((s) => `${icon('i-star', s <= stars ? 'ico on' : 'ico')}`).join('')}</span>
            <span class="chapter-best">BEST<b>${fmt(best)}</b></span>
          </div>
          <button class="btn ${isLocked ? 'btn-ghost' : 'btn-soft'}" ${isLocked ? 'data-locked="1"' : `data-play="${ch.id}"`}>
            ${isLocked ? `${icon('i-lock')}<span>Complete ch. ${ch.id - 1}</span>` : `${icon('i-play')}<span>${ch.id === 1 && stars === 0 ? 'Start chapter' : 'Play again'}</span>`}
          </button>
          ${isLocked ? `<div class="lock-overlay"><span>${icon('i-lock')} Locked</span></div>` : ''}
        `;
        grid.appendChild(card);
      });

      const pct = Math.round((totalStars / SNO.MAX_STARS) * 100);
      $('#campaign-pct').textContent = pct + '%';
      const ring = $('#campaign-ring');
      if (ring) ring.style.strokeDashoffset = String(113.1 * (1 - pct / 100));
      grid.style.pointerEvents = 'auto';
    }

    // ---------- HUD ----------
    syncHud(g) {
      const now = performance.now();
      if (now - this.lastHudSync < 60) return;
      this.lastHudSync = now;
      const h = this.el.hud;
      const ch = g.chapter;
      const set = (el, val, key) => {
        if (!el) return;
        if (this.hudCache[key] === val) return;
        this.hudCache[key] = val;
        el.textContent = val;
      };
      set(h.chapter, ch.name, 'chapter');
      set(h.mechanic, ch.mechanic, 'mechanic');
      if (this.hudCache.icon !== ch.icon) {
        this.hudCache.icon = ch.icon;
        h.icon.textContent = ch.icon;
      }
      set(h.score, fmt(g.score), 'score');
      set(h.best, fmt(g.best), 'best');
      set(h.combo, '×' + g.combo, 'combo');
      h.combo.style.color = g.combo > 1 ? ch.color : '';
      const hearts = '♥'.repeat(Math.max(0, g.lives)) + '♡'.repeat(Math.max(0, ch.lives - g.lives));
      set(h.lives, hearts, 'lives');
      h.lives.style.color = g.lives <= 1 ? '#ff4d6d' : '';

      const target = g.target;
      const pct = target > 0 ? Math.min(100, (g.apples / target) * 100) : 100;
      h.bar.style.width = pct + '%';
      h.barGlow.style.width = pct + '%';
      set(h.progressText, target > 0 ? `${g.apples} / ${target} apples` : `${g.apples} apples · endless`, 'progress');

      const chips = [];
      if (g.active.shield) chips.push({ type: 'shield', name: 'Shield', time: null });
      ['slow', 'magnet', 'double', 'ghost'].forEach((k) => {
        if (g.active[k] > 0) {
          const def = SNO.POWERUPS[k];
          chips.push({ type: k, name: def.name, time: Math.ceil(g.active[k] / 1000) });
        }
      });
      const sig = chips.map((c) => c.type + (c.time || '')).join('|');
      if (sig !== this.puSignature) {
        this.puSignature = sig;
        h.powerups.classList.toggle('has-items', chips.length > 0);
        h.powerups.innerHTML = chips.map((c) => {
          const def = SNO.POWERUPS[c.type];
          return `<span class="pu-chip" style="--pu-color:${def.color}">
            <span class="pu-ico">${icon(def.icon)}</span>
            <span>${c.name}</span>
            ${c.time != null ? `<span class="pu-time">${c.time}s</span>` : '<span class="pu-time">ready</span>'}
          </span>`;
        }).join('');
      }
    }

    // ---------- overlays ----------
    hideOverlay() {
      this.overlayOpen = false;
      this.el.overlay.classList.remove('is-open');
      this.el.overlay.innerHTML = '';
    }

    showOverlay(html) {
      this.overlayOpen = true;
      this.el.overlay.innerHTML = html;
      this.el.overlay.classList.add('is-open');
    }

    onStatus(status, data) {
      this.currentStatus = status;
      // Restart / retry emits ready: remove all transient hit feedback first.
      if (status === 'ready') this.clearTransientEffects();
      if (status === 'running') {
        this.hideOverlay();
        this.el.hud.pauseIcon.innerHTML = '<use href="#i-pause"/>';
        $('#btn-pause').classList.remove('is-active');
        return;
      }
      if (status === 'paused') {
        this.el.hud.pauseIcon.innerHTML = '<use href="#i-play"/>';
        $('#btn-pause').classList.add('is-active');
      }
      this.syncOverlayForStatus(status, data);
    }

    syncOverlayForStatus(status, data) {
      const g = this.game;
      const ch = g.chapter;
      if (status === 'ready') {
        this.showOverlay(`
          <div class="overlay-card">
            <div class="overlay-icon">${ch.icon}</div>
            <div class="overlay-kicker">Chapter ${String(ch.id).padStart(2, '0')} · ${ch.difficulty}</div>
            <h2 class="grad">${ch.name}</h2>
            <p>${ch.desc}</p>
            <div class="overlay-stats">
              <div><b>${ch.target > 0 ? ch.target : '∞'}</b><span>${ch.target > 0 ? 'Apples' : 'Endless'}</span></div>
              <div><b>${g.baseSpeed.toFixed(1)}</b><span>Cells / s</span></div>
              <div><b>${ch.lives}</b><span>${ch.lives === 1 ? 'Life' : 'Lives'}</span></div>
            </div>
            <div class="overlay-actions">
              <button class="btn btn-primary btn-block" data-act="start">${icon('i-play')}<span>Start slithering</span></button>
              <div class="row">
                <button class="btn btn-ghost" data-act="chapters">Chapters</button>
                <button class="btn btn-ghost" data-act="menu">Main menu</button>
              </div>
            </div>
            <div class="overlay-tip">${icon('i-spark')}<span>${ch.tip}</span></div>
          </div>
        `);
        return;
      }
      if (status === 'paused') {
        this.showOverlay(`
          <div class="overlay-card">
            <div class="overlay-icon">⏸️</div>
            <div class="overlay-kicker">Paused</div>
            <h2>Catch your breath</h2>
            <p>${ch.name} · ${ch.mechanic}</p>
            <div class="overlay-stats">
              <div><b>${fmt(g.score)}</b><span>Score</span></div>
              <div><b>${g.apples}</b><span>Apples</span></div>
              <div><b>${g.lives}</b><span>Lives</span></div>
            </div>
            <div class="overlay-actions">
              <button class="btn btn-primary btn-block" data-act="resume">${icon('i-play')}<span>Resume run</span></button>
              <div class="row">
                <button class="btn btn-ghost" data-act="restart">${icon('i-restart')}<span>Restart</span></button>
                <button class="btn btn-ghost" data-act="settings">${icon('i-palette')}<span>Settings</span></button>
              </div>
              <div class="row">
                <button class="btn btn-ghost" data-act="chapters">Chapters</button>
                <button class="btn btn-ghost" data-act="menu">Main menu</button>
              </div>
            </div>
            <div class="overlay-tip">${icon('i-info')}<span>Press Space to resume · R to restart</span></div>
          </div>
        `);
        return;
      }
      if (status === 'complete') {
        const stars = data.stars || 3;
        const next = SNO.Store.nextChapterId(ch.id);
        const isLast = !next;
        this.showOverlay(`
          <div class="overlay-card">
            <div class="overlay-icon">🏆</div>
            <div class="overlay-kicker">Chapter ${String(ch.id).padStart(2, '0')} complete</div>
            <h2 class="grad">${isLast ? 'Campaign cleared' : 'Grid conquered'}</h2>
            <p>${isLast ? 'You survived every chapter. The loop belongs to you now.' : 'A flawless trail of light. The next chapter is waiting.'}</p>
            <div class="overlay-stars">${[1, 2, 3].map((s) => icon('i-star', s <= stars ? 'ico on' : 'ico')).join('')}</div>
            <div class="overlay-stats">
              <div><b>${fmt(g.score)}</b><span>Score</span></div>
              <div><b>+${fmt(data.bonus || 0)}</b><span>Bonus</span></div>
              <div><b>${g.apples}</b><span>Apples</span></div>
            </div>
            <div class="overlay-actions">
              ${next ? `<button class="btn btn-primary btn-block" data-act="next">${icon('i-arrow')}<span>Next chapter · ${SNO.chapterById(next).name}</span></button>` : `<button class="btn btn-primary btn-block" data-act="menu">${icon('i-home')}<span>Back to the menu</span></button>`}
              <div class="row">
                <button class="btn btn-ghost" data-act="replay">${icon('i-restart')}<span>Replay</span></button>
                <button class="btn btn-ghost" data-act="chapters">Chapters</button>
              </div>
            </div>
            <div class="overlay-tip">${icon('i-star')}<span>${stars === 3 ? 'Perfect run — no damage taken!' : 'Take no damage for a three-star run.'}</span></div>
          </div>
        `);
        this.audio.star();
        this.refreshMenu();
        this.renderChapters();
        return;
      }
      if (status === 'gameover') {
        const isEndless = ch.target === 0;
        const best = SNO.Store.bestFor(ch.id);
        const isRecord = g.score >= best && g.score > 0;
        this.showOverlay(`
          <div class="overlay-card">
            <div class="overlay-icon">${isEndless ? '♾️' : '💥'}</div>
            <div class="overlay-kicker">${isEndless ? 'Run ended' : 'Chapter failed'}</div>
            <h2>${isRecord ? 'New personal best' : 'The grid bites back'}</h2>
            <p>${isEndless ? 'The loop always wins in the end. The only question is how brightly you burned.' : `${ch.name} · ${g.apples} of ${ch.target} apples eaten.`}</p>
            <div class="overlay-stars">${[1, 2, 3].map((s) => icon('i-star', s <= (data.stars || 0) ? 'ico on' : 'ico')).join('')}</div>
            <div class="overlay-stats">
              <div><b>${fmt(g.score)}</b><span>Score</span></div>
              <div><b>${fmt(best)}</b><span>Best</span></div>
              <div><b>${g.apples}</b><span>Apples</span></div>
            </div>
            <div class="overlay-actions">
              <button class="btn btn-primary btn-block" data-act="retry">${icon('i-restart')}<span>Try again</span></button>
              <div class="row">
                <button class="btn btn-ghost" data-act="chapters">Chapters</button>
                <button class="btn btn-ghost" data-act="menu">Main menu</button>
              </div>
            </div>
            <div class="overlay-tip">${icon('i-info')}<span>${ch.tip}</span></div>
          </div>
        `);
        this.refreshMenu();
        return;
      }
      this.hideOverlay();
    }

    // ---------- events ----------
    onEvent(type, data) {
      if (type === 'damage') {
        this.flash('#ff2d55', 0.1);
      } else if (type === 'shield-break') {
        this.flash('#59a7ff', 0.1);
      } else if (type === 'poison') {
        this.flash('#8dff5a', 0.08);
      } else if (type === 'powerup') {
        this.toast(`${data.name} activated`, 'default', 'i-spark');
      } else if (type === 'eat' && data.gold) {
        this.toast(`Golden apple · +${data.gain}`, 'gold', 'i-star');
      }
    }

    clearTransientEffects() {
      clearTimeout(this.flashTimer);
      this.flashTimer = 0;
      const el = this.el.flash;
      el.classList.remove('go');
      el.style.removeProperty('--flash-color');
      el.style.removeProperty('--flash-alpha');
      el.style.opacity = '';
    }

    flash(color, alpha) {
      this.clearTransientEffects();
      const el = this.el.flash;
      el.style.setProperty('--flash-color', color);
      el.style.setProperty('--flash-alpha', String(Math.min(0.12, alpha)));
      // Restart the subtle board-local fade, then always restore opacity: 0.
      void el.offsetWidth;
      el.classList.add('go');
      this.flashTimer = setTimeout(() => this.clearTransientEffects(), 300);
    }

    toast(message, kind, iconName) {
      const el = document.createElement('div');
      el.className = 'toast' + (kind === 'gold' ? ' is-gold' : kind === 'danger' ? ' is-danger' : '');
      el.innerHTML = `${icon(iconName || 'i-info')}<span>${message}</span>`;
      this.el.toastRoot.appendChild(el);
      setTimeout(() => el.remove(), 2800);
      while (this.el.toastRoot.children.length > 3) {
        this.el.toastRoot.firstElementChild.remove();
      }
    }

    // ---------- modals ----------
    openModal(html, opts) {
      opts = opts || {};
      this.modalOpen = true;
      const root = this.el.modalRoot;
      root.innerHTML = `<div class="modal ${opts.small ? 'modal-sm' : ''}" role="dialog" aria-modal="true">
        <div class="modal-head">
          <div>
            ${opts.eyebrow ? `<div class="eyebrow">${opts.eyebrow}</div>` : ''}
            <h2>${opts.title || ''}</h2>
            ${opts.sub ? `<p>${opts.sub}</p>` : ''}
          </div>
          <button class="modal-close" data-close="1" aria-label="Close">${icon('i-close')}</button>
        </div>
        <div class="modal-body">${html}</div>
        ${opts.footer ? `<div class="modal-foot">${opts.footer}</div>` : ''}
      </div>`;
      root.classList.add('is-open');
      root.setAttribute('aria-hidden', 'false');
      root.onclick = (e) => {
        if (e.target === root) this.closeModal();
      };
      $$('[data-close]', root).forEach((b) => b.addEventListener('click', () => this.closeModal()));
      const closeBtn = $('[data-close]', root);
      if (closeBtn) closeBtn.focus();
      if (opts.onMount) opts.onMount(root);
    }

    closeModal() {
      this.modalOpen = false;
      const root = this.el.modalRoot;
      root.classList.remove('is-open');
      root.setAttribute('aria-hidden', 'true');
      setTimeout(() => {
        if (!this.modalOpen) root.innerHTML = '';
      }, 280);
    }

    openHelp() {
      const controls = [
        ['Move', '<span class="keyset"><kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd></span> or <span class="keyset"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span>'],
        ['Pause / resume', '<span class="keyset"><kbd>Space</kbd></span>'],
        ['Restart chapter', '<span class="keyset"><kbd>R</kbd></span>'],
        ['Main menu', '<span class="keyset"><kbd>Esc</kbd></span>'],
        ['Chapters', '<span class="keyset"><kbd>G</kbd></span>'],
        ['How to play', '<span class="keyset"><kbd>H</kbd></span>'],
        ['Credits', '<span class="keyset"><kbd>C</kbd></span>'],
        ['Sound on/off', '<span class="keyset"><kbd>M</kbd></span>'],
        ['Touch', 'Swipe the board or use the D-pad']
      ];
      const powerups = Object.keys(SNO.POWERUPS).map((k) => {
        const p = SNO.POWERUPS[k];
        return `<div class="help-item"><span class="pu-ico" style="background:${p.color}22;color:${p.color};border:1px solid ${p.color}55">${icon(p.icon)}</span><div><b>${p.name}</b><small>${p.desc}</small></div></div>`;
      }).join('');
      const chapters = SNO.CHAPTERS.map((c) => `
        <div class="chapter-list-item">
          <span class="ci" style="--ci-bg:${c.color}22">${c.icon}</span>
          <div><b>${String(c.id).padStart(2, '0')} · ${c.name}</b><small>${c.mechanic} — ${c.mechanicDesc}</small></div>
          <span class="tag accent" style="--card-accent:${c.color}">${c.target > 0 ? c.target + ' apples' : 'Endless'}</span>
        </div>
      `).join('');

      this.openModal(`
        <div class="help-section">
          <h3>${icon('i-spark')} The goal</h3>
          <p>Steer the serpent around the grid, eat glowing apples and grow longer. Every apple scores points and nudges the speed up. In campaign chapters, eat the target number of apples to clear the chapter. In <strong>Infinity Loop</strong> there is no finish line — survive and stack the highest score you can.</p>
          <p>Walls end your run, and so does biting your own tail. <strong>Combo</strong> builds when you eat again within 2.8 seconds, up to ×6. Golden apples are worth 50 points instead of 10 — and they stack with your combo and any 2× power-up.</p>
        </div>
        <div class="help-section">
          <h3>${icon('i-grid')} Controls</h3>
          <div class="help-grid">
            ${controls.map(([k, v]) => `<div class="help-item"><span>${k}</span><b>${v}</b></div>`).join('')}
          </div>
        </div>
        <div class="help-section">
          <h3>${icon('i-bolt')} Power-ups</h3>
          <div class="pu-legend">${powerups}</div>
          <p style="margin-top:10px">Power-ups appear on the grid, pulse gently, and expire if you leave them too long. Grab them before they fade.</p>
        </div>
        <div class="help-section">
          <h3>${icon('i-star')} Stars &amp; progression</h3>
          <p>Finish a chapter without taking a single hit to earn <strong>3 stars</strong>. One hit earns 2 stars, and surviving with more damage earns 1. Only completed runs earn stars — a failed run keeps its best score but no stars. Stars are saved per chapter, and clearing a chapter unlocks the next one. You can turn chapter locks off in <strong>Settings</strong> if you want to explore freely.</p>
        </div>
        <div class="help-section">
          <h3>${icon('i-trophy')} Chapter guide</h3>
          <div class="chapter-list">${chapters}</div>
        </div>
        <div class="help-section">
          <h3>${icon('i-code')} About</h3>
          <p><strong>Developed &amp; Built by Asad Rashid.</strong></p>
          <p><strong>Neon Serpent</strong> is a single-codebase, cross-platform arcade game designed, developed and built end-to-end by <strong>Asad Rashid</strong>. The same HTML5 canvas engine powers the native macOS app, the Electron desktop builds and the standalone web build.</p>
        </div>
      `, { title: 'How to Play', eyebrow: 'Field manual', sub: 'Everything you need to know before you slither.' });
    }

    openCredits() {
      this.openModal(`
        <div class="credit-hero">
          <div class="credit-avatar">AR</div>
          <h3>Asad Rashid</h3>
          <div class="role">Developer · Designer · Creator</div>
          <p><strong>Developed &amp; Built by Asad Rashid.</strong></p><p>Neon Serpent was designed, developed and built end-to-end by Asad Rashid — from the canvas engine and chapter design to the neon interface and the build pipeline for every platform.</p>
        </div>
        <div class="credit-list">
          <div class="credit-item"><span>Game design</span><b>Asad Rashid</b></div>
          <div class="credit-item"><span>Programming</span><b>Asad Rashid</b></div>
          <div class="credit-item"><span>Visual design</span><b>Asad Rashid</b></div>
          <div class="credit-item"><span>Sound design</span><b>Asad Rashid</b></div>
          <div class="credit-item"><span>Engine</span><b>HTML5 Canvas · WebAudio</b></div>
          <div class="credit-item"><span>Desktop shells</span><b>Electron · WKWebView</b></div>
          <div class="credit-item"><span>Version</span><b>${SNO.VERSION}</b></div>
          <div class="credit-item"><span>Year</span><b>${SNO.YEAR}</b></div>
        </div>
        <div class="credit-thanks">
          <p>Developed &amp; Built by <strong>Asad Rashid</strong>.</p>
          <p style="margin-top:4px">© ${SNO.YEAR} Asad Rashid. Made with <span style="color:#ff4d6d">♥</span> and far too much neon.</p>
        </div>
      `, { title: 'Credits', eyebrow: 'The human behind the serpent', sub: 'Every pixel, line of code and apple in this game.', small: true });
    }

    openSettings() {
      const themes = SNO.THEMES.map((t) => `
        <button class="theme-swatch ${t.id === SNO.Store.get('theme') ? 'on' : ''}" data-theme-id="${t.id}" style="--sw1:${t.swatch[0]};--sw2:${t.swatch[1]};--sw3:${t.swatch[2]}">
          <span class="sw-dots"><i></i><i></i><i></i></span>
          <span class="sw-name">${t.name}</span>
          ${t.id === SNO.Store.get('theme') ? '<span class="sw-check">✓</span>' : ''}
        </button>
      `).join('');

      const diff = SNO.Store.get('difficulty');
      const diffs = Object.keys(SNO.DIFFICULTY).map((k) => `<button data-diff="${k}" class="${k === diff ? 'on' : ''}">${SNO.DIFFICULTY[k].label}</button>`).join('');

      this.openModal(`
        <div class="settings-block">
          <div class="setting-title">Appearance</div>
          <div class="theme-grid">${themes}</div>
        </div>
        <div class="settings-block">
          <div class="setting-title">Audio</div>
          <div class="setting-row">
            <div class="setting-label"><b>Sound effects</b><small>Procedural blips, chomps and explosions.</small></div>
            <button class="switch ${SNO.Store.get('sound') !== false ? 'on' : ''}" data-toggle-sound="1" aria-label="Toggle sound"></button>
          </div>
        </div>
        <div class="settings-block">
          <div class="setting-title">Difficulty</div>
          <div class="setting-row">
            <div class="setting-label"><b>Snake speed</b><small>Changes the base speed of every chapter.</small></div>
            <div class="seg" id="diff-seg">${diffs}</div>
          </div>
          <div class="setting-row">
            <div class="setting-label"><b>Unlock all chapters</b><small>Skip progression and play any chapter instantly.</small></div>
            <button class="switch ${SNO.Store.get('skipLocks') ? 'on' : ''}" data-toggle-locks="1" aria-label="Toggle chapter locks"></button>
          </div>
        </div>
        <div class="settings-block">
          <div class="setting-title">Data</div>
          <div class="setting-row">
            <div class="setting-label"><b>Reset progress</b><small>Erases scores, stars and unlocks. This cannot be undone.</small></div>
            <button class="btn btn-danger btn-sm" data-reset-progress="1">Reset</button>
          </div>
        </div>
        <div class="settings-foot">Neon Serpent v${SNO.VERSION} · Developed &amp; Built by <strong>Asad Rashid</strong></div>
      `, {
        title: 'Settings',
        eyebrow: 'Tune the neon',
        sub: 'Appearance, audio, difficulty and save data.',
        onMount: (root) => this.bindSettings(root)
      });
    }

    bindSettings(root) {
      $$('.theme-swatch', root).forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.unlock();
          this.audio.click();
          this.applyTheme(btn.dataset.themeId, true);
          $$('.theme-swatch', root).forEach((b) => {
            b.classList.toggle('on', b.dataset.themeId === btn.dataset.themeId);
            const check = $('.sw-check', b);
            if (b.classList.contains('on') && !check) b.insertAdjacentHTML('beforeend', '<span class="sw-check">✓</span>');
            if (!b.classList.contains('on') && check) check.remove();
          });
          this.toast(`${SNO.themeById(btn.dataset.themeId).name} theme applied.`, 'default', 'i-palette');
        });
      });

      const soundSwitch = $('[data-toggle-sound]', root);
      if (soundSwitch) {
        soundSwitch.addEventListener('click', () => {
          const on = SNO.Store.get('sound') === false;
          soundSwitch.classList.toggle('on', on);
          this.setSound(on, true);
          this.audio.unlock();
          if (on) this.audio.power();
        });
      }

      $$('[data-diff]', root).forEach((btn) => {
        btn.addEventListener('click', () => {
          SNO.Store.set('difficulty', btn.dataset.diff);
          $$('[data-diff]', root).forEach((b) => b.classList.toggle('on', b === btn));
          const d = SNO.DIFFICULTY[btn.dataset.diff];
          this.toast(`${d.label} difficulty · ${d.desc}`, 'default', 'i-bolt');
          if (this.game.status === 'ready') {
            this.game.loadChapter(this.game.chapter.id);
            this.syncOverlayForStatus('ready');
          }
          this.audio.click();
        });
      });

      const lockSwitch = $('[data-toggle-locks]', root);
      if (lockSwitch) {
        lockSwitch.addEventListener('click', () => {
          const on = !SNO.Store.get('skipLocks');
          SNO.Store.set('skipLocks', on);
          lockSwitch.classList.toggle('on', on);
          this.renderChapters();
          this.refreshMenu();
          this.toast(on ? 'All chapters unlocked.' : 'Chapter progression restored.', 'default', on ? 'i-lock' : 'i-grid');
        });
      }

      const reset = $('[data-reset-progress]', root);
      if (reset) {
        reset.addEventListener('click', () => this.confirmReset());
      }
    }

    confirmReset() {
      this.openModal(`
        <p style="font-size:12.5px;line-height:1.65;color:var(--muted);margin-bottom:4px">This clears every high score, star and unlocked chapter. Your theme, sound and difficulty settings will be kept.</p>
      `, {
        title: 'Reset all progress?',
        eyebrow: 'Point of no return',
        small: true,
        footer: `
          <button class="btn btn-ghost btn-sm" data-close="1">Cancel</button>
          <button class="btn btn-danger btn-sm" data-confirm-reset="1">Yes, reset everything</button>
        `,
        onMount: (root) => {
          $('[data-confirm-reset]', root).addEventListener('click', () => {
            const theme = SNO.Store.get('theme');
            const sound = SNO.Store.get('sound');
            const difficulty = SNO.Store.get('difficulty');
            SNO.Store.reset();
            SNO.Store.merge({ theme, sound, difficulty });
            this.closeModal();
            this.renderChapters();
            this.refreshMenu();
            this.game.loadChapter(1);
            this.syncOverlayForStatus('ready');
            this.toast('Progress reset. A clean slate.', 'default', 'i-restart');
          });
        }
      });
    }

    syncSettingsModal() {
      if (!this.modalOpen) return;
      const root = this.el.modalRoot;
      const sw = $('[data-toggle-sound]', root);
      if (sw) sw.classList.toggle('on', SNO.Store.get('sound') !== false);
    }

    // ---------- input ----------
    bind() {
      document.addEventListener('click', (e) => {
        const goBtn = e.target.closest('[data-go]');
        if (goBtn) {
          this.go(goBtn.dataset.go);
          return;
        }
        const modalBtn = e.target.closest('[data-modal]');
        if (modalBtn) {
          this.audio.unlock();
          this.audio.click();
          if (modalBtn.dataset.modal === 'help') this.openHelp();
          return;
        }
        const playBtn = e.target.closest('[data-play]');
        if (playBtn) {
          this.audio.click();
          this.startChapter(Number(playBtn.dataset.play));
          return;
        }
        const locked = e.target.closest('[data-locked]');
        if (locked) {
          this.toast('That chapter is still locked. Clear the previous one first.', 'danger', 'i-lock');
          this.audio.click();
          return;
        }
        const act = e.target.closest('[data-act]');
        if (act) {
          this.handleOverlayAction(act.dataset.act);
          return;
        }
        const dir = e.target.closest('[data-dir]');
        if (dir) {
          this.game.input(dir.dataset.dir);
          this.audio.unlock();
          return;
        }
      });

      $('#btn-play').addEventListener('click', () => this.playOrResume());
      $('#btn-continue').addEventListener('click', () => this.playOrResume());
      $('#btn-theme').addEventListener('click', () => {
        this.audio.unlock();
        this.openSettings();
      });
      $('#btn-sound').addEventListener('click', () => {
        this.audio.unlock();
        this.setSound(SNO.Store.get('sound') === false);
      });
      $('#btn-fullscreen').addEventListener('click', () => this.toggleFullscreen());
      $('#btn-credits').addEventListener('click', () => {
        this.audio.click();
        this.openCredits();
      });
      $('#btn-reset-progress').addEventListener('click', () => this.confirmReset());

      $('#btn-pause').addEventListener('click', () => {
        if (this.game.status === 'ready') this.game.start();
        else this.game.togglePause();
      });
      $('#btn-restart').addEventListener('click', () => this.game.restart());
      $('#btn-game-menu').addEventListener('click', () => this.showScreen('menu'));

      $$('.dpad-btn').forEach((b) => {
        b.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          this.audio.unlock();
          this.game.input(b.dataset.dir);
        });
      });

      // swipe on stage
      let sx = 0;
      let sy = 0;
      let tracking = false;
      const stage = this.el.stage;
      stage.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        tracking = true;
        sx = e.clientX;
        sy = e.clientY;
      });
      stage.addEventListener('pointerup', (e) => {
        if (!tracking) return;
        tracking = false;
        const dx = e.clientX - sx;
        const dy = e.clientY - sy;
        if (Math.hypot(dx, dy) < 24) return;
        if (Math.abs(dx) > Math.abs(dy)) this.game.input(dx > 0 ? 'right' : 'left');
        else this.game.input(dy > 0 ? 'down' : 'up');
      });
      stage.addEventListener('pointercancel', () => { tracking = false; });

      window.addEventListener('keydown', (e) => this.onKey(e));
      window.addEventListener('resize', () => this.fitStage());
      if ('ResizeObserver' in window) {
        const wrap = this.el.stage && this.el.stage.parentElement;
        if (wrap) new ResizeObserver(() => this.fitStage()).observe(wrap);
      }
      window.addEventListener('blur', () => {
        if (this.game.status === 'running' && this.screen === 'game') this.game.pause();
      });
      document.addEventListener('visibilitychange', () => {
        if (document.hidden && this.game.status === 'running' && this.screen === 'game') this.game.pause();
      });

      document.addEventListener('fullscreenchange', () => {
        setTimeout(() => this.renderer.resize(true), 120);
      });

      // Electron native menu bridge
      if (window.desktop && window.desktop.onMenuAction) {
        window.desktop.onMenuAction((action) => this.handleMenuAction(action));
      }
    }

    handleMenuAction(action) {
      switch (action) {
        case 'new-game': this.playOrResume(); break;
        case 'pause': this.game.togglePause(); break;
        case 'restart': if (this.screen === 'game') this.game.restart(); break;
        case 'chapters': this.showScreen('chapters'); break;
        case 'menu': this.showScreen('menu'); break;
        case 'help': this.openHelp(); break;
        case 'help-powerups': this.openHelp(); break;
        case 'credits':
        case 'about': this.openCredits(); break;
        case 'toggle-toolbar': $('#toolbar').classList.toggle('is-hidden'); break;
        default: break;
      }
    }

    handleOverlayAction(act) {
      this.audio.unlock();
      this.audio.click();
      switch (act) {
        case 'start': this.game.start(); break;
        case 'resume': this.game.resume(); break;
        case 'restart':
        case 'retry':
        case 'replay': this.game.restart(); break;
        case 'next': {
          const next = SNO.Store.nextChapterId(this.game.chapter.id);
          if (next) this.startChapter(next);
          break;
        }
        case 'chapters': this.showScreen('chapters'); break;
        case 'menu': this.showScreen('menu'); break;
        case 'settings': this.openSettings(); break;
        default: break;
      }
    }

    onKey(e) {
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === 'Escape') {
        if (this.modalOpen) {
          this.closeModal();
          e.preventDefault();
          return;
        }
        if (this.screen === 'game') {
          if (this.game.status === 'running') this.game.pause();
          else if (this.game.status === 'paused') this.showScreen('menu');
          else this.showScreen('menu');
          e.preventDefault();
        } else if (this.screen === 'chapters') {
          this.showScreen('menu');
          e.preventDefault();
        }
        return;
      }

      if (this.modalOpen) return;

      if (e.key === 'm' || e.key === 'M') {
        const on = SNO.Store.get('sound') !== false;
        this.setSound(!on);
        return;
      }

      const map = {
        ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
        w: 'up', s: 'down', a: 'left', d: 'right',
        W: 'up', S: 'down', A: 'left', D: 'right'
      };

      if (this.screen === 'game') {
        if (map[e.key]) {
          e.preventDefault();
          this.audio.unlock();
          this.game.input(map[e.key]);
          return;
        }
        if (e.key === ' ') {
          e.preventDefault();
          if (this.game.status === 'ready') this.game.start();
          else this.game.togglePause();
          return;
        }
        if (e.key === 'r' || e.key === 'R') {
          this.game.restart();
          return;
        }
        if (e.key === 'g' || e.key === 'G') {
          this.showScreen('chapters');
          return;
        }
        return;
      }

      if (e.key === 'h' || e.key === 'H' || e.key === 'F1') {
        e.preventDefault();
        this.openHelp();
      } else if (e.key === 'c' || e.key === 'C') {
        this.openCredits();
      } else if (e.key === 'g' || e.key === 'G') {
        this.showScreen('chapters');
      } else if (e.key === 'Enter' && this.screen === 'menu') {
        this.playOrResume();
      }
    }
  }

  SNO.UI = UI;
})();
