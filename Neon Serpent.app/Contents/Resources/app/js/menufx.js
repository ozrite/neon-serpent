/* Neon Serpent — ambient background + menu preview
   Designed, developed & built by Asad Rashid */
(function () {
  'use strict';

  const SNO = (window.SNO = window.SNO || {});
  const TAU = Math.PI * 2;

  function themeColors() {
    const cs = getComputedStyle(document.documentElement);
    return {
      accent: (cs.getPropertyValue('--accent') || '#3dff9e').trim(),
      accent2: (cs.getPropertyValue('--accent-2') || '#21c8ff').trim(),
      accent3: (cs.getPropertyValue('--accent-3') || '#b45cff').trim(),
      bg: (cs.getPropertyValue('--bg-0') || '#05070f').trim(),
      text: (cs.getPropertyValue('--text') || '#eaf1ff').trim()
    };
  }

  class BackgroundFX {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.colors = themeColors();
      this.dots = [];
      this.running = false;
      this.t0 = performance.now();
      this.dpr = 1;
      this.w = 0;
      this.h = 0;
      this._frame = this._frame.bind(this);
      this.resize = this.resize.bind(this);
      window.addEventListener('resize', this.resize);
      this.resize();
      this.seed();
    }

    resize() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      this.dpr = dpr;
      this.w = window.innerWidth;
      this.h = window.innerHeight;
      this.canvas.width = Math.floor(this.w * dpr);
      this.canvas.height = Math.floor(this.h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.seed();
    }

    seed() {
      const count = Math.round((this.w * this.h) / 22000);
      this.dots = [];
      for (let i = 0; i < count; i++) {
        this.dots.push({
          x: Math.random() * this.w,
          y: Math.random() * this.h,
          r: 0.6 + Math.random() * 1.9,
          vy: -(0.06 + Math.random() * 0.28),
          vx: (Math.random() - 0.5) * 0.14,
          a: 0.15 + Math.random() * 0.55,
          ph: Math.random() * TAU,
          sp: 0.4 + Math.random() * 1.4,
          hue: Math.random()
        });
      }
    }

    setTheme() {
      this.colors = themeColors();
    }

    start() {
      if (this.running) return;
      this.running = true;
      this.last = performance.now();
      requestAnimationFrame(this._frame);
    }

    stop() {
      this.running = false;
    }

    _frame(ts) {
      if (!this.running) return;
      const dt = Math.min(48, ts - this.last);
      this.last = ts;
      this.draw(ts, dt);
      requestAnimationFrame(this._frame);
    }

    draw(ts, dt) {
      const { ctx, w, h, colors } = this;
      ctx.clearRect(0, 0, w, h);

      // deep gradient wash
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, colors.bg);
      g.addColorStop(0.55, '#070b18');
      g.addColorStop(1, '#03040a');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // perspective dot grid
      ctx.save();
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = colors.accent2;
      const gap = 46;
      const drift = (ts * 0.006) % gap;
      for (let x = -gap; x < w + gap; x += gap) {
        for (let y = -gap; y < h + gap; y += gap) {
          const fade = 0.35 + 0.65 * Math.sin((x + y) * 0.004 + ts * 0.0006);
          ctx.globalAlpha = 0.05 + fade * 0.07;
          ctx.fillRect(x + drift, y, 1.5, 1.5);
        }
      }
      ctx.restore();

      // serpent ribbons
      this.drawSerpent(ts, 0.36, 0.5, colors.accent, colors.accent2, 1.0);
      this.drawSerpent(ts + 4200, 0.7, 0.36, colors.accent2, colors.accent3, 0.72);

      // particles
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const d of this.dots) {
        d.y += d.vy * dt * 0.06;
        d.x += d.vx * dt * 0.06;
        if (d.y < -10) {
          d.y = h + 10;
          d.x = Math.random() * w;
        }
        if (d.x < -10) d.x = w + 10;
        if (d.x > w + 10) d.x = -10;
        const tw = 0.45 + 0.55 * Math.sin(ts * 0.0011 * d.sp + d.ph);
        const col = d.hue > 0.66 ? colors.accent2 : d.hue > 0.33 ? colors.accent : '#ffffff';
        ctx.globalAlpha = d.a * tw * 0.7;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    drawSerpent(ts, yFrac, ampFrac, c1, c2, alpha) {
      const { ctx, w, h } = this;
      const t = ts * 0.00016;
      const n = 46;
      const baseY = h * yFrac;
      const amp = h * 0.09 * ampFrac + 20;
      const pts = [];
      for (let i = 0; i < n; i++) {
        const p = i / (n - 1);
        const x = -0.08 * w + p * 1.16 * w + Math.sin(t * 4 + p * 5) * 26;
        const y = baseY + Math.sin(p * 4.1 + t * 6) * amp + Math.cos(p * 9 + t * 3) * 8;
        pts.push({ x, y, s: 1 - p * 0.55 });
      }

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // glow pass
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, c1);
      grad.addColorStop(0.55, c2);
      grad.addColorStop(1, c1);

      ctx.globalAlpha = 0.10 * alpha;
      ctx.strokeStyle = grad;
      ctx.lineWidth = 34;
      ctx.shadowColor = c1;
      ctx.shadowBlur = 40;
      ctx.beginPath();
      pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.stroke();

      // core beads
      for (let i = 0; i < n; i++) {
        const p = pts[i];
        const pulse = 0.6 + 0.4 * Math.sin(ts * 0.002 + i * 0.5);
        ctx.globalAlpha = (0.05 + 0.16 * pulse) * alpha * (i / n);
        ctx.fillStyle = i % 2 ? c1 : c2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 6 * p.s + 2, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  class MiniPreview {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.w = canvas.width;
      this.h = canvas.height;
      this.chapter = SNO.CHAPTERS[0];
      this.colors = themeColors();
      this.theme = SNO.themeById(SNO.Store.get('theme'));
      this.running = false;
      this.path = [];
      this.buildPath();
      this._frame = this._frame.bind(this);
      this.start();
    }

    setTheme() {
      this.colors = themeColors();
      this.theme = SNO.themeById(SNO.Store.get('theme'));
    }

    setChapter(chapter) {
      this.chapter = chapter;
      this.buildPath();
    }

    buildPath() {
      const cols = 13;
      const rows = 8;
      const path = [];
      for (let x = 1; x < cols - 1; x++) path.push([x, 1]);
      for (let y = 1; y < rows - 1; y++) path.push([cols - 2, y]);
      for (let x = cols - 2; x > 0; x--) path.push([x, rows - 2]);
      for (let y = rows - 2; y > 1; y--) path.push([0 + 1, y]);
      this.path = path;
    }

    start() {
      if (this.running) return;
      this.running = true;
      this.t0 = performance.now();
      requestAnimationFrame(this._frame);
    }

    stop() {
      this.running = false;
    }

    _frame(ts) {
      if (!this.running) return;
      this.draw(ts);
      requestAnimationFrame(this._frame);
    }

    draw(ts) {
      const { ctx, w, h } = this;
      const ch = this.chapter;
      const accent = ch.color;
      const accent2 = ch.color2;
      const t = (ts - this.t0) * 0.001;
      ctx.clearRect(0, 0, w, h);

      const pad = 26;
      const cols = 13;
      const rows = 8;
      const cell = Math.min((w - pad * 2) / cols, (h - pad * 2) / rows);
      const ox = (w - cols * cell) / 2;
      const oy = (h - rows * cell) / 2;

      // board wash
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, this.theme.board.top);
      bg.addColorStop(1, this.theme.board.bottom);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // grid
      ctx.strokeStyle = this.theme.board.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= cols; x++) {
        ctx.moveTo(ox + x * cell, oy);
        ctx.lineTo(ox + x * cell, oy + rows * cell);
      }
      for (let y = 0; y <= rows; y++) {
        ctx.moveTo(ox, oy + y * cell);
        ctx.lineTo(ox + cols * cell, oy + y * cell);
      }
      ctx.stroke();

      // obstacles hint
      if (ch.obstacles > 0) {
        ctx.fillStyle = this.theme.board.wall;
        ctx.strokeStyle = this.theme.board.wallEdge;
        const blocks = [[3, 4], [9, 2], [7, 5], [4, 6], [10, 4]];
        for (let i = 0; i < Math.min(blocks.length, Math.ceil(ch.obstacles / 4)); i++) {
          const [bx, by] = blocks[i];
          this.roundRect(ox + bx * cell + 2, oy + by * cell + 2, cell - 4, cell - 4, 4);
          ctx.fill();
          ctx.stroke();
        }
      }

      // food
      const foodCell = [10, 6];
      const pulse = 1 + Math.sin(t * 2.4) * 0.12;
      const fx = ox + (foodCell[0] + 0.5) * cell;
      const fy = oy + (foodCell[1] + 0.5) * cell;
      ctx.save();
      ctx.shadowColor = this.theme.food;
      ctx.shadowBlur = 16;
      ctx.fillStyle = this.theme.food;
      ctx.beginPath();
      ctx.arc(fx, fy, cell * 0.27 * pulse, 0, TAU);
      ctx.fill();
      ctx.restore();

      // snake along loop
      const len = 9;
      const speed = 8;
      const headIdx = Math.floor(t * speed) % this.path.length;
      const pts = [];
      for (let i = 0; i < len; i++) {
        const idx = (headIdx - i + this.path.length * 4) % this.path.length;
        const [px, py] = this.path[idx];
        pts.push([ox + (px + 0.5) * cell, oy + (py + 0.5) * cell]);
      }

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = accent;
      ctx.shadowColor = accent;
      ctx.shadowBlur = 18;
      ctx.lineWidth = cell * 0.62;
      ctx.globalAlpha = 0.28;
      ctx.beginPath();
      for (let i = pts.length - 1; i >= 0; i--) {
        const [x, y] = pts[i];
        if (i === pts.length - 1) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();

      for (let i = pts.length - 1; i >= 0; i--) {
        const [x, y] = pts[i];
        const k = i / pts.length;
        const size = cell * (0.64 - k * 0.22);
        ctx.fillStyle = i === 0 ? accent2 : i % 2 ? accent : accent2;
        ctx.globalAlpha = 1 - k * 0.35;
        this.roundRect(x - size / 2, y - size / 2, size, size, size * 0.34);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // head glow + eye
      const [hx, hy] = pts[0];
      ctx.save();
      ctx.shadowColor = accent2;
      ctx.shadowBlur = 20;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(hx, hy, cell * 0.07, 0, TAU);
      ctx.fill();
      ctx.restore();

      // scanline sheen
      const sheen = ctx.createLinearGradient(0, 0, 0, h);
      sheen.addColorStop(0, 'rgba(255,255,255,.05)');
      sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
      sheen.addColorStop(1, 'rgba(0,0,0,.18)');
      ctx.fillStyle = sheen;
      ctx.fillRect(0, 0, w, h);
    }

    roundRect(x, y, w, h, r) {
      const ctx = this.ctx;
      const rr = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    }
  }

  SNO.BackgroundFX = BackgroundFX;
  SNO.MiniPreview = MiniPreview;
})();
