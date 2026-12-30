/* Neon Serpent — procedural audio (WebAudio, no assets required)
   Designed, developed & built by Asad Rashid */
(function () {
  'use strict';

  const SNO = (window.SNO = window.SNO || {});

  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.enabled = true;
      this.ready = false;
    }

    init() {
      if (this.ctx) return;
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      try {
        this.ctx = new Ctx();
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -18;
        comp.knee.value = 24;
        comp.ratio.value = 8;
        comp.attack.value = 0.003;
        comp.release.value = 0.22;
        this.master = this.ctx.createGain();
        this.master.gain.value = this.enabled ? 0.5 : 0;
        this.master.connect(comp);
        comp.connect(this.ctx.destination);
        this.ready = true;
      } catch (err) {
        this.ready = false;
      }
    }

    unlock() {
      this.init();
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    setEnabled(on) {
      this.enabled = !!on;
      if (this.master && this.ctx) {
        const now = this.ctx.currentTime;
        this.master.gain.cancelScheduledValues(now);
        this.master.gain.setTargetAtTime(this.enabled ? 0.5 : 0, now, 0.03);
      }
    }

    tone(freq, dur, opts) {
      if (!this.ready || !this.enabled) return;
      const o = Object.assign({
        type: 'sine', gain: 0.2, slide: null, delay: 0, attack: 0.005, release: dur, pan: 0
      }, opts || {});
      try {
        const t0 = this.ctx.currentTime + o.delay;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const p = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
        osc.type = o.type;
        osc.frequency.setValueAtTime(freq, t0);
        if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.slide), t0 + dur);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(Math.max(0.0002, o.gain), t0 + o.attack);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.release);
        osc.connect(g);
        if (p) {
          p.pan.setValueAtTime(o.pan, t0);
          g.connect(p);
          p.connect(this.master);
        } else {
          g.connect(this.master);
        }
        osc.start(t0);
        osc.stop(t0 + o.release + 0.05);
      } catch (err) { /* ignore audio failures */ }
    }

    noise(dur, opts) {
      if (!this.ready || !this.enabled) return;
      const o = Object.assign({ gain: 0.12, delay: 0, filter: 1200, type: 'lowpass' }, opts || {});
      try {
        const t0 = this.ctx.currentTime + o.delay;
        const len = Math.floor(this.ctx.sampleRate * dur);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const filter = this.ctx.createBiquadFilter();
        filter.type = o.type;
        filter.frequency.value = o.filter;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(o.gain, t0);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        src.connect(filter);
        filter.connect(g);
        g.connect(this.master);
        src.start(t0);
      } catch (err) { /* ignore */ }
    }

    click() {
      this.tone(420, 0.05, { type: 'triangle', gain: 0.1, slide: 520 });
    }
    hover() {
      this.tone(900, 0.03, { type: 'sine', gain: 0.03 });
    }
    eat(combo) {
      const base = 440 * Math.pow(1.0595, Math.min(14, (combo - 1) * 2));
      this.tone(base, 0.09, { type: 'triangle', gain: 0.18, slide: base * 1.5 });
      this.tone(base * 2, 0.06, { type: 'sine', gain: 0.08, delay: 0.02 });
    }
    gold() {
      [660, 880, 1320].forEach((f, i) => this.tone(f, 0.16, { type: 'triangle', gain: 0.14, delay: i * 0.06 }));
    }
    power() {
      [520, 660, 880, 1100].forEach((f, i) => this.tone(f, 0.14, { type: 'sine', gain: 0.12, delay: i * 0.045, slide: f * 1.1 }));
    }
    damage() {
      this.tone(180, 0.3, { type: 'sawtooth', gain: 0.18, slide: 60 });
      this.noise(0.24, { gain: 0.16, filter: 700 });
    }
    death() {
      this.tone(220, 0.6, { type: 'sawtooth', gain: 0.18, slide: 40 });
      this.noise(0.5, { gain: 0.18, filter: 500 });
      [330, 247, 165].forEach((f, i) => this.tone(f, 0.35, { type: 'triangle', gain: 0.1, delay: 0.18 + i * 0.12 }));
    }
    complete() {
      [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.3, { type: 'triangle', gain: 0.14, delay: i * 0.085 }));
    }
    portal() {
      this.tone(320, 0.22, { type: 'sine', gain: 0.1, slide: 980 });
      this.tone(740, 0.18, { type: 'sine', gain: 0.06, delay: 0.05, slide: 220 });
    }
    star() {
      this.tone(1320, 0.16, { type: 'sine', gain: 0.12 });
      this.tone(1760, 0.2, { type: 'sine', gain: 0.08, delay: 0.06 });
    }
    pause() {
      this.tone(500, 0.08, { type: 'sine', gain: 0.09, slide: 360 });
    }
    resume() {
      this.tone(360, 0.08, { type: 'sine', gain: 0.09, slide: 560 });
    }
  }

  SNO.Audio = new AudioEngine();
})();
