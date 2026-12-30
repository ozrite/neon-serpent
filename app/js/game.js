/* Neon Serpent — game engine
   Designed, developed & built by Asad Rashid */
(function () {
  'use strict';

  const SNO = (window.SNO = window.SNO || {});
  const TAU = Math.PI * 2;
  const DIRS = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 }
  };
  const key = (x, y) => x + ',' + y;

  class Game {
    constructor(opts) {
      opts = opts || {};
      this.renderer = opts.renderer || null;
      this.onHud = opts.onHud || null;
      this.onStatus = opts.onStatus || null;
      this.onEvent = opts.onEvent || null;
      this.audio = opts.audio || SNO.Audio;

      this.chapter = SNO.CHAPTERS[0];
      this.cols = 20;
      this.rows = 20;
      this.status = 'idle';
      this.time = performance.now();
      this.lastTs = 0;
      this.tickAcc = 0;
      this.raf = 0;
      this.destroyed = false;
      this.runningLoop = false;

      this.snake = [];
      this.prevSnake = [];
      this.dir = { ...DIRS.right };
      this.dirQueue = [];
      this.food = null;
      this.powerupItems = [];
      this.poisonItems = [];
      this.hazardList = [];
      this.portals = [];
      this.obstacleSet = new Set();
      this.obstacleList = [];
      this.iceSet = new Set();
      this.iceList = [];
      this.particles = [];
      this.floats = [];
      this.active = { shield: false, slow: 0, magnet: 0, double: 0, ghost: 0 };
      this.score = 0;
      this.apples = 0;
      this.combo = 1;
      this.comboTimer = 0;
      this.lives = 1;
      this.damageTaken = 0;
      this.invincible = 0;
      this.iceBoost = 0;
      this.iceBurst = 0;
      this.shake = 0;
      this.baseSpeed = 6;
      this.target = 8;
      this.best = 0;
      this.recorded = false;
      this.hazardBeat = 0;
      this.poisonTimer = 0;
      this.lastEatAt = 0;
      this.elapsed = 0;
      this.startedAt = 0;

      this.loop = this.loop.bind(this);
    }

    // ---------- lifecycle ----------
    attach(renderer) {
      this.renderer = renderer;
      if (renderer) renderer.attach(this);
      this.startLoop();
    }

    startLoop() {
      if (this.runningLoop || this.destroyed) return;
      this.runningLoop = true;
      this.lastTs = 0;
      this.raf = requestAnimationFrame(this.loop);
    }

    stopLoop() {
      this.runningLoop = false;
      if (this.raf) cancelAnimationFrame(this.raf);
      this.raf = 0;
    }

    destroy() {
      this.destroyed = true;
      this.stopLoop();
    }

    loadChapter(chapterId) {
      const ch = SNO.chapterById(chapterId);
      const diff = SNO.Store.get('difficulty');
      const diffMult = (SNO.DIFFICULTY[diff] || SNO.DIFFICULTY.normal).speed;

      this.chapter = ch;
      this.cols = ch.cols;
      this.rows = ch.rows;
      this.baseSpeed = ch.speed * diffMult;
      this.target = ch.target;
      this.best = SNO.Store.bestFor(ch.id);
      this.status = 'ready';
      this.score = 0;
      this.apples = 0;
      this.combo = 1;
      this.comboTimer = 0;
      this.lives = ch.lives;
      this.damageTaken = 0;
      this.invincible = 0;
      this.iceBoost = 0;
      this.iceBurst = 0;
      this.shake = 0;
      this.tickAcc = 0;
      this.elapsed = 0;
      this.startedAt = 0;
      this.lastEatAt = 0;
      this.recorded = false;
      this.hazardBeat = 0;
      this.poisonTimer = 2200;
      this.active = { shield: false, slow: 0, magnet: 0, double: 0, ghost: 0 };
      this.particles = [];
      this.floats = [];
      this.dir = { ...DIRS.right };
      this.dirQueue = [];

      this.resetSnake();
      this.buildBoard();

      if (this.renderer) {
        this.renderer.setChapter(ch);
        this.renderer.resize(true);
      }
      if (this.onHud) this.onHud(this);
      if (this.onStatus) this.onStatus('ready', this.statusPayload());
      return this;
    }

    resetSnake() {
      const cx = Math.floor(this.cols / 2);
      const cy = Math.floor(this.rows / 2);
      const len = Math.min(4, this.cols - 2);
      const snake = [];
      for (let i = 0; i < len; i++) snake.push({ x: cx - i, y: cy });
      this.snake = snake;
      this.prevSnake = snake.map((s) => ({ ...s }));
      this.dir = { ...DIRS.right };
      this.dirQueue = [];
    }

    start() {
      if (this.status === 'gameover' || this.status === 'complete') return;
      this.status = 'running';
      this.startedAt = this.time;
      this.lastTs = 0;
      this.tickAcc = 0;
      this.audio.unlock();
      this.startLoop();
      if (this.onStatus) this.onStatus('running', this.statusPayload());
    }

    pause() {
      if (this.status !== 'running') return;
      this.status = 'paused';
      this.audio.pause();
      if (this.onStatus) this.onStatus('paused', this.statusPayload());
    }

    resume() {
      if (this.status !== 'paused') return;
      this.status = 'running';
      this.lastTs = 0;
      this.audio.resume();
      if (this.onStatus) this.onStatus('running', this.statusPayload());
    }

    togglePause() {
      if (this.status === 'running') this.pause();
      else if (this.status === 'paused') this.resume();
    }

    restart() {
      const id = this.chapter.id;
      this.loadChapter(id);
      this.start();
    }

    quit() {
      this.status = 'idle';
      this.stopLoop();
    }

    // ---------- board generation ----------
    buildBoard() {
      const ch = this.chapter;
      const cols = this.cols;
      const rows = this.rows;
      const cx = Math.floor(cols / 2);
      const cy = Math.floor(rows / 2);

      this.obstacleSet = new Set();
      this.obstacleList = [];
      this.iceSet = new Set();
      this.iceList = [];
      this.portals = [];
      this.hazardList = [];
      this.poisonItems = [];
      this.powerupItems = [];
      this.food = null;

      const blocked = new Set();
      const safeZone = (x, y) => {
        // protect the spawn corridor
        return Math.abs(y - cy) <= 2 && x >= cx - 7 && x <= cx + 3;
      };

      // Static obstacles
      let guard = 0;
      while (this.obstacleList.length < ch.obstacles && guard++ < 900) {
        const x = 1 + Math.floor(Math.random() * (cols - 2));
        const y = 1 + Math.floor(Math.random() * (rows - 2));
        const k = key(x, y);
        if (blocked.has(k) || safeZone(x, y)) continue;
        // avoid solid 2x2 clumps occasionally for navigability
        blocked.add(k);
        this.obstacleList.push({ x, y });
        this.obstacleSet.add(k);
      }

      // Ice patches
      guard = 0;
      while (this.iceList.length < ch.ice && guard++ < 900) {
        const x = 1 + Math.floor(Math.random() * (cols - 2));
        const y = 1 + Math.floor(Math.random() * (rows - 2));
        const k = key(x, y);
        if (blocked.has(k) || safeZone(x, y)) continue;
        blocked.add(k);
        this.iceList.push({ x, y });
        this.iceSet.add(k);
      }

      // Portals — two pairs, mirrored quadrants
      if (ch.portals > 0) {
        const spots = [];
        for (let p = 0; p < ch.portals; p++) {
          const a = { x: 2 + p * 2, y: 2 + p };
          const b = { x: cols - 3 - p * 2, y: rows - 3 - p };
          spots.push(a, b);
        }
        spots.forEach((s, i) => {
          const x = Math.max(0, Math.min(cols - 1, s.x));
          const y = Math.max(0, Math.min(rows - 1, s.y));
          this.obstacleSet.delete(key(x, y));
          this.portals.push({ x, y, pair: Math.floor(i / 2) });
        });
      }

      // Lava hazards
      if (ch.hazard === 'lava') {
        this.hazardList.push({ x: 2, y: 2, dx: 1, dy: 1 });
        this.hazardList.push({ x: cols - 3, y: rows - 3, dx: -1, dy: 1 });
      }

      // keep reserved spawn cells clear of blocks
      const reserved = new Set();
      this.portals.forEach((p) => reserved.add(key(p.x, p.y)));
      this.hazardList.forEach((h) => reserved.add(key(h.x, h.y)));
      if (reserved.size) {
        this.obstacleList = this.obstacleList.filter((o) => !reserved.has(key(o.x, o.y)));
        this.obstacleSet = new Set(this.obstacleList.map((o) => key(o.x, o.y)));
      }

      this.spawnFood();
      this.spawnPowerup(true);
    }

    isCellFree(x, y) {
      if (x < 0 || y < 0 || x >= this.cols || y >= this.rows) return false;
      const k = key(x, y);
      if (this.obstacleSet.has(k)) return false;
      if (this.snake.some((s) => s.x === x && s.y === y)) return false;
      if (this.food && this.food.x === x && this.food.y === y) return false;
      if (this.powerupItems.some((p) => p.x === x && p.y === y)) return false;
      if (this.poisonItems.some((p) => p.x === x && p.y === y)) return false;
      if (this.portals.some((p) => p.x === x && p.y === y)) return false;
      if (this.hazardList.some((h) => h.x === x && h.y === y)) return false;
      return true;
    }

    randomFreeCell(preferFarFromHead) {
      const head = this.snake[0] || { x: 0, y: 0 };
      for (let i = 0; i < 600; i++) {
        const x = Math.floor(Math.random() * this.cols);
        const y = Math.floor(Math.random() * this.rows);
        if (!this.isCellFree(x, y)) continue;
        if (preferFarFromHead) {
          const d = Math.abs(x - head.x) + Math.abs(y - head.y);
          if (d < 3 && i < 400) continue;
        }
        return { x, y };
      }
      for (let y = 0; y < this.rows; y++) {
        for (let x = 0; x < this.cols; x++) {
          if (this.isCellFree(x, y)) return { x, y };
        }
      }
      return { x: 1, y: 1 };
    }

    spawnFood() {
      const cell = this.randomFreeCell(true);
      const gold = Math.random() < 0.13;
      this.food = { x: cell.x, y: cell.y, type: gold ? 'gold' : 'apple', born: this.time };
    }

    spawnPowerup(initial) {
      const ch = this.chapter;
      if (this.powerupItems.length >= 2) return;
      const roll = initial ? 0.55 : ch.powerupChance;
      if (Math.random() > roll) return;
      const cell = this.randomFreeCell(true);
      const type = SNO.PU_TYPES[Math.floor(Math.random() * SNO.PU_TYPES.length)];
      this.powerupItems.push({ x: cell.x, y: cell.y, type, ttl: 12000, born: this.time });
    }

    spawnPoison() {
      if (!this.chapter.poison || this.poisonItems.length >= 3) return;
      const cell = this.randomFreeCell(true);
      this.poisonItems.push({ x: cell.x, y: cell.y, ttl: 8000, maxTtl: 8000 });
    }

    // ---------- loop ----------
    loop(ts) {
      if (this.destroyed) return;
      this.raf = requestAnimationFrame(this.loop);
      this.time = ts;
      if (!this.lastTs) this.lastTs = ts;
      let dt = ts - this.lastTs;
      this.lastTs = ts;
      if (dt > 90) dt = 90;
      if (dt < 0) dt = 0;

      if (this.status === 'running') {
        this.elapsed += dt;
        this.tickAcc += dt;
        let guard = 0;
        while (this.tickAcc >= this.stepMs && this.status === 'running' && guard++ < 6) {
          this.tickAcc -= this.stepMs;
          this.tick();
        }
        this.updateEffects(dt);
      }
      this.updateParticles(dt);
      this.shake = Math.max(0, this.shake - dt * 0.0038);

      if (this.renderer) {
        const alpha = this.status === 'running' ? Math.min(1, this.tickAcc / this.stepMs) : 1;
        this.renderer.render(alpha);
      }
      if (this.onHud) this.onHud(this);
    }

    get speed() {
      let s = this.baseSpeed + this.apples * this.chapter.speedStep;
      if (this.iceBoost > 0) s *= 1.4;
      return Math.min(26, s);
    }

    get stepMs() {
      let ms = 1000 / Math.max(1, this.speed);
      if (this.active.slow > 0) ms *= 1.85;
      return ms;
    }

    updateEffects(dt) {
      this.invincible = Math.max(0, this.invincible - dt);
      this.iceBoost = Math.max(0, this.iceBoost - dt);
      this.iceBurst = Math.max(0, this.iceBurst - dt * 0.0025);
      if (this.comboTimer > 0) {
        this.comboTimer -= dt;
        if (this.comboTimer <= 0) {
          this.comboTimer = 0;
          this.combo = 1;
        }
      }
      for (const k of ['slow', 'magnet', 'double', 'ghost']) {
        if (this.active[k] > 0) {
          this.active[k] = Math.max(0, this.active[k] - dt);
        }
      }

      // power-up expiry / poison expiry
      this.powerupItems = this.powerupItems.filter((p) => {
        p.ttl -= dt;
        return p.ttl > 0;
      });
      this.poisonItems = this.poisonItems.filter((p) => {
        p.ttl -= dt;
        return p.ttl > 0;
      });

      // poison spawning
      if (this.chapter.poison) {
        this.poisonTimer -= dt;
        if (this.poisonTimer <= 0) {
          this.spawnPoison();
          this.poisonTimer = 4200 + Math.random() * 2600;
        }
      }

      // hazard movement — every other beat
      if (this.hazardList.length) {
        this.hazardBeat += dt;
        if (this.hazardBeat >= this.stepMs * 2) {
          this.hazardBeat = 0;
          this.moveHazards();
        }
      }
    }

    moveHazards() {
      for (const h of this.hazardList) {
        let nx = h.x + h.dx;
        let ny = h.y + h.dy;
        let blocked = nx < 0 || ny < 0 || nx >= this.cols || ny >= this.rows || this.obstacleSet.has(key(nx, ny));
        if (blocked) {
          h.dx *= -1;
          h.dy *= -1;
          nx = h.x + h.dx;
          ny = h.y + h.dy;
          if (nx < 0 || ny < 0 || nx >= this.cols || ny >= this.rows || this.obstacleSet.has(key(nx, ny))) {
            nx = h.x;
            ny = h.y;
          }
        }
        h.x = nx;
        h.y = ny;
      }
      const head = this.snake[0];
      if (head && this.hazardList.some((h) => h.x === head.x && h.y === head.y)) {
        this.damage('lava');
      }
    }

    updateParticles(dt) {
      const step = dt * 0.001;
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * step;
        p.y += p.vy * step;
        p.vx *= 0.965;
        p.vy *= 0.965;
        p.vy += p.gravity * step;
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.floats.length - 1; i >= 0; i--) {
        const f = this.floats[i];
        f.life -= dt;
        if (f.life <= 0) this.floats.splice(i, 1);
      }
    }

    // ---------- input ----------
    input(action) {
      if (this.status !== 'running' && this.status !== 'ready') return;
      const nd = DIRS[action];
      if (!nd) return;
      if (this.status === 'ready') this.start();
      const last = this.dirQueue.length ? this.dirQueue[this.dirQueue.length - 1] : this.dir;
      if (nd.x === -last.x && nd.y === -last.y) return;
      if (nd.x === last.x && nd.y === last.y) return;
      if (this.dirQueue.length >= 2) this.dirQueue.shift();
      this.dirQueue.push({ x: nd.x, y: nd.y });
      this.audio.click();
    }

    // ---------- tick ----------
    tick() {
      if (this.status !== 'running') return;
      this.prevSnake = this.snake.map((s) => ({ ...s }));
      if (this.dirQueue.length) this.dir = this.dirQueue.shift();

      const head = this.snake[0];
      let nx = head.x + this.dir.x;
      let ny = head.y + this.dir.y;

      // bounds / wrap
      if (this.chapter.wrap) {
        nx = (nx + this.cols) % this.cols;
        ny = (ny + this.rows) % this.rows;
      } else if (nx < 0 || ny < 0 || nx >= this.cols || ny >= this.rows) {
        return this.damage('wall');
      }

      // obstacle
      if (this.obstacleSet.has(key(nx, ny))) return this.damage('wall');

      // hazard (current position before their move)
      if (this.hazardList.some((h) => h.x === nx && h.y === ny)) return this.damage('lava');

      // determine growth / poison
      const willGrow = this.food && nx === this.food.x && ny === this.food.y;
      const willPoison = this.poisonItems.some((p) => p.x === nx && p.y === ny);

      // self collision — tail vacates unless growing
      const body = willGrow ? this.snake : this.snake.slice(0, -1);
      if (body.some((s) => s.x === nx && s.y === ny)) {
        if (this.active.ghost > 0) {
          // phase straight through
        } else if (this.invincible > 0) {
          // grace period
        } else {
          return this.damage('self');
        }
      }

      // portal teleport
      const portal = this.portals.find((p) => p.x === nx && p.y === ny);
      if (portal) {
        const partner = this.portals.find((p) => p.pair === portal.pair && p !== portal);
        if (partner) {
          nx = partner.x;
          ny = partner.y;
          this.audio.portal();
          this.burst(partner.x, partner.y, this.chapter.color2, 14, 5);
          if (this.snake.some((s) => s.x === nx && s.y === ny) && this.active.ghost <= 0) {
            // landing on your own body is lethal
            return this.damage('portal');
          }
        }
      }

      // move
      this.snake.unshift({ x: nx, y: ny });

      if (willPoison) {
        this.consumePoison(nx, ny);
      }
      if (willGrow) {
        this.consumeFood();
      } else {
        this.snake.pop();
      }

      if (this.status !== 'running') return;

      // pickups
      this.checkPowerupPickup(nx, ny);

      // magnet assist
      if (this.active.magnet > 0 && this.food) {
        const d = Math.max(Math.abs(this.food.x - nx), Math.abs(this.food.y - ny));
        if (d <= 2 && d > 0) {
          this.audio.eat(this.combo);
          this.consumeFood(true);
        }
      }

      // ice burst
      if (this.iceSet.has(key(nx, ny))) {
        if (this.iceBoost <= 0) {
          this.float(nx, ny, 'FROST RUSH', this.chapter.color2);
        }
        this.iceBoost = 1100;
        this.iceBurst = 1;
        this.burst(nx, ny, this.chapter.color2, 8, 4);
        this.audio.portal();
      }

      // hazard collision after move
      if (this.hazardList.some((h) => h.x === nx && h.y === ny)) {
        this.damage('lava');
      }
    }

    consumeFood(silent) {
      if (!this.food) return;
      const gold = this.food.type === 'gold';
      this.apples += 1;

      if (this.time - this.lastEatAt < 2800) {
        this.combo = Math.min(6, this.combo + 1);
      } else {
        this.combo = 1;
      }
      this.lastEatAt = this.time;
      this.comboTimer = 2800;

      const base = gold ? 50 : 10;
      const mult = this.combo * (this.active.double > 0 ? 2 : 1);
      const gain = base * mult;
      this.score += gain;

      const fx = this.food.x;
      const fy = this.food.y;
      this.burst(fx, fy, gold ? '#ffd166' : this.chapter.color, gold ? 26 : 12, gold ? 7 : 4.5);
      this.float(fx, fy, '+' + gain, gold ? '#ffd166' : this.chapter.color);
      if (this.combo >= 3) this.float(fx, fy - 0.6, 'COMBO ×' + this.combo, '#ffd166');

      if (gold) this.audio.gold();
      else this.audio.eat(this.combo);
      if (this.onEvent) this.onEvent('eat', { gold, combo: this.combo, gain, x: fx, y: fy });

      this.spawnFood();
      if (Math.random() < this.chapter.powerupChance * 0.8) this.spawnPowerup(false);

      if (this.target > 0 && this.apples >= this.target) {
        this.complete();
      }
    }

    consumePoison(x, y) {
      this.poisonItems = this.poisonItems.filter((p) => !(p.x === x && p.y === y));
      this.score = Math.max(0, this.score - 20);
      this.combo = 1;
      this.comboTimer = 0;
      const drop = Math.min(2, Math.max(0, this.snake.length - 4));
      for (let i = 0; i < drop; i++) this.snake.pop();
      this.shake = 1;
      this.burst(x, y, '#8dff5a', 18, 5);
      this.float(x, y, 'TOXIC', '#8dff5a');
      this.audio.damage();
      if (this.onEvent) this.onEvent('poison', { x, y });
    }

    checkPowerupPickup(x, y) {
      const idx = this.powerupItems.findIndex((p) => p.x === x && p.y === y);
      if (idx < 0) return;
      const item = this.powerupItems[idx];
      this.powerupItems.splice(idx, 1);
      const def = SNO.POWERUPS[item.type];
      if (item.type === 'shield') {
        this.active.shield = true;
      } else {
        this.active[item.type] = def.duration;
      }
      this.score += 5;
      this.burst(x, y, def.color, 20, 5.5);
      this.float(x, y, def.name.toUpperCase(), def.color);
      this.audio.power();
      if (this.onEvent) this.onEvent('powerup', { type: item.type, name: def.name });
    }

    // ---------- damage / state changes ----------
    damage(reason) {
      if (this.status !== 'running') return;
      if (this.invincible > 0) return;
      if (reason === 'self' && this.active.ghost > 0) return;

      if (this.active.shield) {
        this.active.shield = false;
        this.invincible = 1500;
        this.shake = 1.2;
        const h = this.snake[0];
        this.burst(h.x, h.y, '#59a7ff', 24, 6);
        this.float(h.x, h.y, 'SHIELD SAVED', '#59a7ff');
        this.audio.damage();
        if (this.onEvent) this.onEvent('shield-break', { reason });
        return;
      }

      this.lives -= 1;
      this.damageTaken += 1;
      this.combo = 1;
      this.comboTimer = 0;
      this.shake = 1.6;
      this.iceBoost = 0;
      const h = this.snake[0] || { x: 0, y: 0 };
      this.burst(h.x, h.y, '#ff4d6d', 30, 8);
      this.audio.damage();
      if (this.onEvent) this.onEvent('damage', { reason, lives: this.lives });

      if (this.lives <= 0) {
        this.gameOver(reason);
        return;
      }
      this.respawn();
    }

    respawn() {
      const cx = Math.floor(this.cols / 2);
      const cy = Math.floor(this.rows / 2);
      const keep = Math.max(4, this.snake.length - 3);
      let len = Math.min(keep, this.cols - 2);
      let placed = false;
      const tryPlace = (x0, y0, l) => {
        for (let i = 0; i < l; i++) {
          const x = x0 - i;
          if (x < 0) return false;
          if (this.obstacleSet.has(key(x, y0))) return false;
        }
        return true;
      };
      const offsets = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5];
      for (const dy of offsets) {
        const y = Math.max(2, Math.min(this.rows - 3, cy + dy));
        for (const dx of [0, 1, -1, 2, -2, 3, -3]) {
          const x0 = Math.max(len, Math.min(this.cols - 1, cx + dx));
          if (tryPlace(x0, y, len)) {
            this.snake = [];
            for (let i = 0; i < len; i++) this.snake.push({ x: x0 - i, y });
            this.prevSnake = this.snake.map((s) => ({ ...s }));
            this.dir = { ...DIRS.right };
            this.dirQueue = [];
            this.tickAcc = 0;
            this.invincible = 2200;
            this.shake = 0.8;
            placed = true;
            break;
          }
        }
        if (placed) break;
      }
      if (!placed) {
        this.snake = [{ x: cx, y: cy }];
        this.prevSnake = [{ x: cx, y: cy }];
        this.dir = { ...DIRS.right };
        this.invincible = 2200;
      }
      this.burst(cx, cy, this.chapter.color, 24, 6);
      this.float(cx, cy, 'RESPAWN', this.chapter.color);
    }

    starsForRun() {
      if (this.damageTaken === 0) return 3;
      if (this.damageTaken === 1) return 2;
      return 1;
    }

    complete() {
      if (this.status !== 'running') return;
      const bonus = 100 + this.lives * 40 + (this.damageTaken === 0 ? 150 : 0);
      this.score += bonus;
      this.status = 'complete';
      this.recorded = true;
      const stars = this.starsForRun();
      SNO.Store.recordGame(this.chapter.id, this.score, stars, { unlock: true });
      this.best = SNO.Store.bestFor(this.chapter.id);
      this.audio.complete();
      this.confetti();
      this.onStatus && this.onStatus('complete', Object.assign(this.statusPayload(), { bonus, stars }));
    }

    gameOver(reason) {
      if (this.status === 'gameover') return;
      this.status = 'gameover';
      // A failed run keeps its best score but earns no stars and unlocks nothing.
      const stars = 0;
      if (!this.recorded) {
        this.recorded = true;
        SNO.Store.recordGame(this.chapter.id, this.score, stars);
      }
      this.best = SNO.Store.bestFor(this.chapter.id);
      this.audio.death();
      this.shake = 2.2;
      this.onStatus && this.onStatus('gameover', Object.assign(this.statusPayload(), { stars, reason }));
    }

    statusPayload() {
      return {
        chapter: this.chapter,
        score: this.score,
        best: this.best,
        apples: this.apples,
        target: this.target,
        lives: this.lives,
        stars: this.starsForRun(),
        elapsed: this.elapsed,
        damageTaken: this.damageTaken
      };
    }

    // ---------- fx ----------
    burst(x, y, color, count, speed) {
      const n = Math.round(count);
      for (let i = 0; i < n; i++) {
        const a = Math.random() * TAU;
        const v = (0.4 + Math.random()) * speed;
        this.particles.push({
          x: x + 0.5,
          y: y + 0.5,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          gravity: 1.6,
          life: 420 + Math.random() * 520,
          maxLife: 940,
          size: 0.05 + Math.random() * 0.11,
          color,
          alpha: 0.75 + Math.random() * 0.25
        });
      }
    }

    confetti() {
      const colors = [this.chapter.color, this.chapter.color2, '#ffd166', '#ffffff', '#ff6fd8'];
      for (let i = 0; i < 120; i++) {
        this.particles.push({
          x: Math.random() * this.cols,
          y: -1 - Math.random() * 3,
          vx: (Math.random() - 0.5) * 4,
          vy: 1 + Math.random() * 4,
          gravity: 2.4,
          life: 1600 + Math.random() * 1400,
          maxLife: 3000,
          size: 0.05 + Math.random() * 0.1,
          color: colors[Math.floor(Math.random() * colors.length)],
          alpha: 0.9
        });
      }
    }

    float(x, y, text, color) {
      this.floats.push({ x: x + 0.5, y: y + 0.3, text, color, life: 1100, maxLife: 1100 });
    }
  }

  SNO.Game = Game;
})();
