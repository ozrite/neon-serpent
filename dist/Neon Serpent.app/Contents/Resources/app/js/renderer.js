/* Neon Serpent — canvas renderer
   Designed, developed & built by Asad Rashid */
(function () {
  'use strict';

  const SNO = (window.SNO = window.SNO || {});
  const TAU = Math.PI * 2;

  function hexToRgb(hex) {
    let h = String(hex || '#ffffff').replace('#', '').trim();
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    const n = parseInt(h, 16);
    if (Number.isNaN(n)) return { r: 255, g: 255, b: 255 };
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }
  function rgba(color, a) {
    const c = hexToRgb(color);
    return `rgba(${c.r},${c.g},${c.b},${a})`;
  }
  function mix(a, b, t) {
    const A = hexToRgb(a);
    const B = hexToRgb(b);
    const r = Math.round(A.r + (B.r - A.r) * t);
    const g = Math.round(A.g + (B.g - A.g) * t);
    const bl = Math.round(A.b + (B.b - A.b) * t);
    return `rgb(${r},${g},${bl})`;
  }
  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }
  function starPath(ctx, cx, cy, outer, inner, points, rot) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = (i / (points * 2)) * TAU - Math.PI / 2 + (rot || 0);
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.game = null;
      this.theme = SNO.THEMES[0];
      this.chapter = SNO.CHAPTERS[0];
      this.dpr = 1;
      this.w = 0;
      this.h = 0;
      this.cell = 20;
      this.ox = 0;
      this.oy = 0;
      this.glowA = null;
      this.glowB = null;
      this.resizeObserver = null;
      this.resize = this.resize.bind(this);
      window.addEventListener('resize', this.resize);
      if ('ResizeObserver' in window) {
        this.resizeObserver = new ResizeObserver(this.resize);
        this.resizeObserver.observe(canvas);
      }
    }

    attach(game) {
      this.game = game;
      this.setChapter(game.chapter);
      this.resize();
    }

    setChapter(chapter) {
      this.chapter = chapter;
      this.glowA = this.makeGlowSprite(chapter.color);
      this.glowB = this.makeGlowSprite(chapter.color2);
    }

    setTheme(theme) {
      this.theme = theme;
    }

    makeGlowSprite(color) {
      const size = 96;
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const g = c.getContext('2d');
      const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      grad.addColorStop(0, rgba(color, 0.95));
      grad.addColorStop(0.35, rgba(color, 0.4));
      grad.addColorStop(1, rgba(color, 0));
      g.fillStyle = grad;
      g.fillRect(0, 0, size, size);
      return c;
    }

    resize(force) {
      const rect = this.canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(80, Math.round(rect.width));
      const h = Math.max(80, Math.round(rect.height));
      if (!force && w === this.w && h === this.h && dpr === this.dpr) return;
      this.w = w;
      this.h = h;
      this.dpr = dpr;
      this.canvas.width = Math.floor(w * dpr);
      this.canvas.height = Math.floor(h * dpr);
      const ctx = this.ctx;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cols = this.game ? this.game.cols : 20;
      const rows = this.game ? this.game.rows : 20;
      const pad = Math.max(4, Math.min(12, Math.min(w, h) * 0.018));
      this.cell = Math.min((w - pad * 2) / cols, (h - pad * 2) / rows);
      this.boardW = cols * this.cell;
      this.boardH = rows * this.cell;
      this.ox = (w - this.boardW) / 2;
      this.oy = (h - this.boardH) / 2;
    }

    toPx(x, y) {
      return { x: this.ox + x * this.cell, y: this.oy + y * this.cell };
    }

    // ---------- main draw ----------
    render(alpha) {
      const g = this.game;
      if (!g) return;
      const { ctx, w, h, cell } = this;
      const time = g.time;
      ctx.clearRect(0, 0, w, h);

      // Keep the board steady during hits: random shake reads as flickering.
      ctx.save();
      this.drawBoard(time);
      this.drawIce(time);
      this.drawPortals(time);
      this.drawObstacles();
      this.drawHazards(time);
      this.drawFood(time);
      this.drawPowerups(time);
      this.drawSnake(alpha, time);
      this.drawParticles();
      this.drawFloats();
      this.drawOverlayTint(time);
      this.drawVignette();

      ctx.restore();
    }

    drawBoard(time) {
      const { ctx, w, h, ox, oy, boardW, boardH, cell, theme } = this;
      // outer canvas
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#04060d');
      bg.addColorStop(0.5, theme.board.bottom);
      bg.addColorStop(1, '#03040a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // board plate
      const plate = ctx.createLinearGradient(ox, oy, ox + boardW, oy + boardH);
      plate.addColorStop(0, theme.board.top);
      plate.addColorStop(0.5, mix(theme.board.top, theme.board.bottom, 0.5));
      plate.addColorStop(1, theme.board.bottom);
      ctx.fillStyle = plate;
      ctx.fillRect(ox, oy, boardW, boardH);

      // grid lines
      ctx.save();
      ctx.strokeStyle = theme.board.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= this.game.cols; x++) {
        const px = ox + x * cell;
        ctx.moveTo(px, oy);
        ctx.lineTo(px, oy + boardH);
      }
      for (let y = 0; y <= this.game.rows; y++) {
        const py = oy + y * cell;
        ctx.moveTo(ox, py);
        ctx.lineTo(ox + boardW, py);
      }
      ctx.stroke();

      // accent cross ticks
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = rgba(this.chapter.color, 0.35);
      for (let x = 0; x < this.game.cols; x += 5) {
        for (let y = 0; y < this.game.rows; y += 5) {
          ctx.fillRect(ox + x * cell + cell * 0.47, oy + y * cell + cell * 0.47, 2, 2);
        }
      }
      ctx.restore();

      // soft board inner sheen
      const sheen = ctx.createLinearGradient(ox, oy, ox, oy + boardH * 0.7);
      sheen.addColorStop(0, rgba(this.chapter.color, 0.05));
      sheen.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sheen;
      ctx.fillRect(ox, oy, boardW, boardH);
    }

    cellRect(x, y, inset, radiusFrac) {
      const { ox, oy, cell } = this;
      const insetPx = inset || 0;
      roundRect(this.ctx, ox + x * cell + insetPx, oy + y * cell + insetPx, cell - insetPx * 2, cell - insetPx * 2, cell * (radiusFrac || 0.2));
    }

    drawObstacles() {
      const { ctx, ox, oy, cell, theme } = this;
      const list = this.game.obstacleList;
      if (!list || !list.length) return;
      ctx.save();
      for (const o of list) {
        const x = ox + o.x * cell;
        const y = oy + o.y * cell;
        roundRect(ctx, x + 1.5, y + 1.5, cell - 3, cell - 3, cell * 0.18);
        ctx.fillStyle = theme.board.wall;
        ctx.fill();
        ctx.strokeStyle = theme.board.wallEdge;
        ctx.lineWidth = Math.max(1, cell * 0.045);
        ctx.stroke();
        roundRect(ctx, x + cell * 0.28, y + cell * 0.28, cell * 0.44, cell * 0.44, cell * 0.12);
        ctx.fillStyle = rgba(this.chapter.color2, 0.18);
        ctx.fill();
        ctx.fillStyle = rgba(this.chapter.color2, 0.55);
        ctx.fillRect(x + cell * 0.46, y + cell * 0.46, cell * 0.08, cell * 0.08);
      }
      ctx.restore();
    }

    drawIce(time) {
      const set = this.game.iceList;
      if (!set || !set.length) return;
      const { ctx, ox, oy, cell, theme } = this;
      ctx.save();
      for (const p of set) {
        const x = ox + p.x * cell;
        const y = oy + p.y * cell;
        roundRect(ctx, x + 1, y + 1, cell - 2, cell - 2, cell * 0.22);
        ctx.fillStyle = theme.board.ice;
        ctx.fill();
        ctx.strokeStyle = theme.board.iceEdge;
        ctx.globalAlpha = 0.5;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.globalAlpha = 0.75;
        ctx.strokeStyle = 'rgba(255,255,255,.5)';
        ctx.lineWidth = Math.max(1, cell * 0.03);
        const shimmer = 0.4 + 0.6 * Math.abs(Math.sin(time * 0.0016 + p.x + p.y));
        ctx.globalAlpha = shimmer * 0.6;
        ctx.beginPath();
        ctx.moveTo(x + cell * 0.3, y + cell * 0.7);
        ctx.lineTo(x + cell * 0.7, y + cell * 0.3);
        ctx.moveTo(x + cell * 0.58, y + cell * 0.3);
        ctx.lineTo(x + cell * 0.7, y + cell * 0.44);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawPortals(time) {
      const portals = this.game.portals;
      if (!portals || !portals.length) return;
      const { ctx, cell } = this;
      ctx.save();
      for (const p of portals) {
        const cx = this.ox + (p.x + 0.5) * cell;
        const cy = this.oy + (p.y + 0.5) * cell;
        const col = p.pair % 2 === 0 ? this.chapter.color : this.chapter.color2;
        const r = cell * 0.46;
        const rot = time * 0.001 * (p.pair % 2 === 0 ? 1 : -1);

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);
        ctx.strokeStyle = rgba(col, 0.8);
        ctx.lineWidth = Math.max(1.4, cell * 0.075);
        ctx.setLineDash([cell * 0.3, cell * 0.16]);
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 0.5;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.66, 0, TAU);
        ctx.stroke();
        ctx.restore();

        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        grad.addColorStop(0, rgba(col, 0.55));
        grad.addColorStop(0.5, rgba(col, 0.14));
        grad.addColorStop(1, rgba(col, 0));
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, TAU);
        ctx.fill();

        ctx.fillStyle = '#fff';
        ctx.globalAlpha = 0.8;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(1.4, cell * 0.08), 0, TAU);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }

    drawFood(time) {
      const f = this.game.food;
      if (!f) return;
      const { ctx, cell } = this;
      const cx = this.ox + (f.x + 0.5) * cell;
      const cy = this.oy + (f.y + 0.5) * cell;
      const pulse = 1 + Math.sin(time * 0.004) * 0.1;
      const gold = f.type === 'gold';

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const glow = this.makeSheetGlow(gold ? this.theme.food2 : this.theme.food);
      const gs = cell * (gold ? 3.6 : 3.0) * pulse;
      ctx.globalAlpha = gold ? 0.65 : 0.5;
      ctx.drawImage(glow, cx - gs / 2, cy - gs / 2, gs, gs);
      ctx.restore();

      if (gold) {
        const rot = time * 0.0012;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);
        ctx.fillStyle = this.theme.food2;
        ctx.shadowColor = this.theme.food2;
        ctx.shadowBlur = cell * 0.9;
        starPath(ctx, 0, 0, cell * 0.36 * pulse, cell * 0.16 * pulse, 5, 0);
        ctx.fill();
        ctx.restore();
        ctx.save();
        ctx.globalAlpha = 0.5;
        ctx.strokeStyle = this.theme.food2;
        ctx.lineWidth = Math.max(1, cell * 0.05);
        ctx.beginPath();
        ctx.arc(cx, cy, cell * 0.46, time * 0.001, time * 0.001 + Math.PI * 1.2);
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(pulse, pulse);
        const r = cell * 0.29;
        const grad = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
        grad.addColorStop(0, '#ff9fb0');
        grad.addColorStop(0.45, this.theme.food);
        grad.addColorStop(1, mix(this.theme.food, '#5b0011', 0.45));
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, TAU);
        ctx.fill();
        // leaf
        ctx.fillStyle = '#4dff9b';
        ctx.beginPath();
        ctx.ellipse(r * 0.34, -r * 0.92, r * 0.36, r * 0.17, -0.7, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.85)';
        ctx.lineWidth = Math.max(1, cell * 0.035);
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.92);
        ctx.lineTo(0, -r * 1.18);
        ctx.stroke();
        // highlight
        ctx.fillStyle = 'rgba(255,255,255,.55)';
        ctx.beginPath();
        ctx.ellipse(-r * 0.32, -r * 0.36, r * 0.2, r * 0.12, -0.7, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    }

    makeSheetGlow(color) {
      // cached glows keyed by colour — avoids allocating a canvas every frame
      if (!this._glowCache) this._glowCache = new Map();
      if (this._glowCache.has(color)) return this._glowCache.get(color);
      const sprite = this.makeGlowSprite(color);
      this._glowCache.set(color, sprite);
      return sprite;
    }

    drawPowerups(time) {
      const list = this.game.powerupItems;
      if (!list || !list.length) return;
      const { ctx, cell } = this;
      for (const p of list) {
        const def = SNO.POWERUPS[p.type];
        const cx = this.ox + (p.x + 0.5) * cell;
        const cy = this.oy + (p.y + 0.5) * cell;
        const bob = Math.sin(time * 0.003 + p.x) * cell * 0.06;
        const pulse = 1 + Math.sin(time * 0.005 + p.y) * 0.07;
        const r = cell * 0.36 * pulse;
        const color = def.color;

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.5;
        const gs = cell * 2.6;
        ctx.drawImage(this.makeSheetGlow(color), cx - gs / 2, cy + bob - gs / 2, gs, gs);
        ctx.restore();

        ctx.save();
        ctx.translate(cx, cy + bob);
        ctx.rotate(time * 0.0012);
        ctx.strokeStyle = rgba(color, 0.85);
        ctx.lineWidth = Math.max(1.2, cell * 0.06);
        ctx.setLineDash([cell * 0.16, cell * 0.12]);
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(6,10,20,.85)';
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.78, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = rgba(color, 0.5);
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.rotate(-time * 0.0012);
        this.drawPowerIcon(ctx, p.type, 0, 0, cell * 0.3, color);
        ctx.restore();
      }
    }

    drawPowerIcon(ctx, type, cx, cy, s, color) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = Math.max(1.3, s * 0.16);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (type === 'shield') {
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.8, -s * 0.6);
        ctx.lineTo(s * 0.8, s * 0.1);
        ctx.quadraticCurveTo(s * 0.75, s * 0.75, 0, s);
        ctx.quadraticCurveTo(-s * 0.75, s * 0.75, -s * 0.8, s * 0.1);
        ctx.lineTo(-s * 0.8, -s * 0.6);
        ctx.closePath();
        ctx.stroke();
      } else if (type === 'slow') {
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.82, 0, TAU);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, -s * 0.5);
        ctx.lineTo(0, 0);
        ctx.lineTo(s * 0.42, s * 0.22);
        ctx.stroke();
      } else if (type === 'magnet') {
        ctx.beginPath();
        ctx.moveTo(-s * 0.7, -s * 0.7);
        ctx.lineTo(-s * 0.7, s * 0.1);
        ctx.arc(0, s * 0.1, s * 0.7, Math.PI, 0, true);
        ctx.lineTo(s * 0.7, -s * 0.7);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-s * 0.7, -s * 0.25);
        ctx.lineTo(-s * 0.35, -s * 0.25);
        ctx.moveTo(s * 0.7, -s * 0.25);
        ctx.lineTo(s * 0.35, -s * 0.25);
        ctx.stroke();
      } else if (type === 'ghost') {
        ctx.beginPath();
        ctx.moveTo(-s * 0.7, s * 0.9);
        ctx.lineTo(-s * 0.7, 0);
        ctx.arc(0, 0, s * 0.7, Math.PI, 0, false);
        ctx.lineTo(s * 0.7, s * 0.9);
        ctx.lineTo(s * 0.35, s * 0.6);
        ctx.lineTo(0, s * 0.9);
        ctx.lineTo(-s * 0.35, s * 0.6);
        ctx.closePath();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(-s * 0.25, -s * 0.15, s * 0.09, 0, TAU);
        ctx.arc(s * 0.25, -s * 0.15, s * 0.09, 0, TAU);
        ctx.fill();
      } else {
        // 2x
        ctx.font = `800 ${Math.round(s * 1.7)}px "SF Pro Display", system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('2×', 0, s * 0.06);
      }
      ctx.restore();
    }

    drawHazards(time) {
      const list = this.game.hazardList;
      if (!list || !list.length) return;
      const { ctx, cell } = this;
      for (const hz of list) {
        const cx = this.ox + (hz.x + 0.5) * cell;
        const cy = this.oy + (hz.y + 0.5) * cell;
        const pulse = 1 + Math.sin(time * 0.008 + hz.x) * 0.09;
        const r = cell * 0.36 * pulse;

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.6;
        const gs = cell * 3.2;
        ctx.drawImage(this.makeSheetGlow('#ff5a2a'), cx - gs / 2, cy - gs / 2, gs, gs);
        ctx.restore();

        const grad = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
        grad.addColorStop(0, '#fff2b0');
        grad.addColorStop(0.35, '#ffb02e');
        grad.addColorStop(0.75, '#ff5a2a');
        grad.addColorStop(1, '#a3120b');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, TAU);
        ctx.fill();

        // embers
        ctx.fillStyle = 'rgba(255,210,120,.9)';
        for (let i = 0; i < 3; i++) {
          const a = time * 0.004 + (i * TAU) / 3;
          ctx.beginPath();
          ctx.arc(cx + Math.cos(a) * r * 0.62, cy + Math.sin(a) * r * 0.62, Math.max(1, cell * 0.046), 0, TAU);
          ctx.fill();
        }
      }
    }

    snakePoint(i, alpha) {
      const g = this.game;
      const cur = g.snake[i];
      if (!cur) return null;
      const prev = g.prevSnake.length ? g.prevSnake[Math.min(i, g.prevSnake.length - 1)] : cur;
      let x = cur.x;
      let y = cur.y;
      if (prev) {
        const dx = cur.x - prev.x;
        const dy = cur.y - prev.y;
        if (Math.abs(dx) <= 1 && Math.abs(dy) <= 1) {
          x = prev.x + dx * alpha;
          y = prev.y + dy * alpha;
        }
      }
      return { x, y, cur };
    }

    drawSnake(alpha, time) {
      const g = this.game;
      if (!g.snake.length) return;
      const { ctx, cell } = this;
      const len = g.snake.length;
      const colA = this.chapter.color;
      const colB = this.chapter.color2;
      const ghost = g.active.ghost > 0;

      const pts = [];
      for (let i = 0; i < len; i++) {
        const p = this.snakePoint(i, alpha);
        if (p) pts.push(p);
      }

      const toPx = (p) => ({ x: this.ox + (p.x + 0.5) * cell, y: this.oy + (p.y + 0.5) * cell });

      // aura / glows
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < pts.length; i++) {
        const p = toPx(pts[i]);
        const k = i / Math.max(1, pts.length - 1);
        ctx.globalAlpha = (0.22 - k * 0.12) * (ghost ? 0.5 : 1);
        const gs = cell * (2.4 - k * 0.7);
        ctx.drawImage(i % 2 ? this.glowB : this.glowA, p.x - gs / 2, p.y - gs / 2, gs, gs);
      }
      ctx.restore();

      // speed burst streaks on ice
      if (g.iceBurst > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = rgba(colB, 0.55 * g.iceBurst);
        ctx.lineWidth = Math.max(1, cell * 0.06);
        const head = toPx(pts[0]);
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * TAU + time * 0.004;
          ctx.beginPath();
          ctx.moveTo(head.x + Math.cos(a) * cell * 0.6, head.y + Math.sin(a) * cell * 0.6);
          ctx.lineTo(head.x + Math.cos(a) * cell * (1.4 + i * 0.08), head.y + Math.sin(a) * cell * (1.4 + i * 0.08));
          ctx.stroke();
        }
        ctx.restore();
      }

      // body
      for (let i = pts.length - 1; i >= 1; i--) {
        const p = toPx(pts[i]);
        const k = i / Math.max(1, pts.length - 1);
        const size = cell * (0.9 - k * 0.34);
        const color = mix(colA, colB, k);
        ctx.globalAlpha = ghost ? 0.55 : 1;
        roundRect(ctx, p.x - size / 2, p.y - size / 2, size, size, size * 0.33);
        ctx.fillStyle = color;
        ctx.fill();
        // glossy top
        ctx.globalAlpha = (ghost ? 0.2 : 0.32) * (1 - k * 0.5);
        ctx.fillStyle = '#ffffff';
        roundRect(ctx, p.x - size * 0.3, p.y - size * 0.38, size * 0.6, size * 0.28, size * 0.14);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // head
      const head = toPx(pts[0]);
      const hs = cell * 0.96;
      const headColor = mix(colB, '#ffffff', 0.18);
      ctx.save();
      ctx.shadowColor = colB;
      ctx.shadowBlur = cell * 0.9;
      roundRect(ctx, head.x - hs / 2, head.y - hs / 2, hs, hs, hs * 0.34);
      const hg = ctx.createLinearGradient(head.x - hs / 2, head.y - hs / 2, head.x + hs / 2, head.y + hs / 2);
      hg.addColorStop(0, headColor);
      hg.addColorStop(1, colB);
      ctx.fillStyle = hg;
      ctx.fill();
      ctx.restore();

      // eyes
      const dir = g.dir;
      const ex = dir.x;
      const ey = dir.y;
      const off = hs * 0.2;
      const eyeR = Math.max(1.6, cell * 0.1);
      let e1;
      let e2;
      if (ex !== 0) {
        e1 = { x: head.x + ex * off, y: head.y - off };
        e2 = { x: head.x + ex * off, y: head.y + off };
      } else {
        e1 = { x: head.x - off, y: head.y + ey * off };
        e2 = { x: head.x + off, y: head.y + ey * off };
      }
      for (const e of [e1, e2]) {
        ctx.fillStyle = '#04070f';
        ctx.beginPath();
        ctx.arc(e.x, e.y, eyeR * 1.5, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#eafff2';
        ctx.beginPath();
        ctx.arc(e.x, e.y, eyeR, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#0a0f18';
        ctx.beginPath();
        ctx.arc(e.x + ex * eyeR * 0.35, e.y + ey * eyeR * 0.35, eyeR * 0.55, 0, TAU);
        ctx.fill();
      }

      // tongue
      const cycle = (time % 1800) / 1800;
      if (cycle < 0.18) {
        const flick = Math.sin(cycle * Math.PI * 5) * 0.5 + 0.5;
        const tx = head.x + ex * hs * (0.55 + flick * 0.22);
        const ty = head.y + ey * hs * (0.55 + flick * 0.22);
        ctx.strokeStyle = '#ff5c8a';
        ctx.lineWidth = Math.max(1.2, cell * 0.055);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(head.x + ex * hs * 0.42, head.y + ey * hs * 0.42);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        const nx = -ey * hs * 0.12;
        const ny = ex * hs * 0.12;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(tx + nx, ty + ny);
        ctx.moveTo(tx, ty);
        ctx.lineTo(tx - nx, ty - ny);
        ctx.stroke();
      }

      // shield bubble
      if (g.active.shield) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = rgba('#59a7ff', 0.65);
        ctx.lineWidth = Math.max(1.4, cell * 0.07);
        ctx.setLineDash([cell * 0.34, cell * 0.18]);
        ctx.beginPath();
        ctx.arc(head.x, head.y, cell * 0.92, time * 0.002, time * 0.002 + TAU);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 0.14;
        ctx.fillStyle = '#59a7ff';
        ctx.beginPath();
        ctx.arc(head.x, head.y, cell * 0.92, 0, TAU);
        ctx.fill();
        ctx.restore();
      }

      // magnet pulse
      if (g.active.magnet > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = rgba('#ff6fd8', 0.3 + 0.15 * Math.sin(time * 0.008));
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 7]);
        ctx.beginPath();
        ctx.arc(head.x, head.y, cell * 2.1, 0, TAU);
        ctx.stroke();
        ctx.restore();
      }

      // double-score sparkles
      if (g.active.double > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 4; i++) {
          const a = time * 0.003 + (i * TAU) / 4;
          const x = head.x + Math.cos(a) * cell * 0.8;
          const y = head.y + Math.sin(a) * cell * 0.8;
          ctx.fillStyle = rgba('#ffd166', 0.8);
          starPath(ctx, x, y, cell * 0.09, cell * 0.035, 4, a);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    drawParticles() {
      const list = this.game.particles;
      if (!list.length) return;
      const { ctx, cell } = this;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const p of list) {
        const life = Math.max(0, p.life / p.maxLife);
        ctx.globalAlpha = life * p.alpha;
        ctx.fillStyle = p.color;
        const x = this.ox + p.x * cell;
        const y = this.oy + p.y * cell;
        const r = Math.max(0.6, p.size * cell * (0.4 + life * 0.9));
        ctx.beginPath();
        ctx.arc(x, y, r, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    drawFloats() {
      const list = this.game.floats;
      if (!list.length) return;
      const { ctx, cell } = this;
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `800 ${Math.max(11, Math.round(cell * 0.58))}px "SF Pro Display", system-ui, sans-serif`;
      for (const f of list) {
        const life = Math.max(0, f.life / f.maxLife);
        const x = this.ox + f.x * cell;
        const y = this.oy + f.y * cell - (1 - life) * cell * 1.6;
        ctx.globalAlpha = Math.min(1, life * 1.6);
        ctx.fillStyle = f.color;
        ctx.shadowColor = f.color;
        ctx.shadowBlur = 10;
        ctx.fillText(f.text, x, y);
      }
      ctx.restore();
    }

    drawOverlayTint(time) {
      const g = this.game;
      if (g.active.slow > 0) {
        const a = 0.05 + 0.02 * Math.sin(time * 0.006);
        this.ctx.save();
        this.ctx.fillStyle = `rgba(90,180,255,${a})`;
        this.ctx.fillRect(this.ox, this.oy, this.boardW, this.boardH);
        this.ctx.restore();
      }
    }

    drawVignette() {
      const { ctx, w, h } = this;
      const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.72);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(0,0,0,.58)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
  }

  SNO.Renderer = Renderer;
})();
