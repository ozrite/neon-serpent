/* Neon Serpent — persistence
   Designed, developed & built by Asad Rashid */
(function () {
  'use strict';

  const SNO = (window.SNO = window.SNO || {});
  const KEY = SNO.STORAGE_KEY;

  const DEFAULTS = {
    version: 1,
    theme: 'neon',
    sound: true,
    difficulty: 'normal',
    unlocked: 1,
    stars: {},
    best: {},
    plays: 0,
    lastChapter: 1,
    toolbar: true,
    skipLocks: false
  };

  let memory = null;

  function safeParse(raw) {
    try {
      return JSON.parse(raw);
    } catch (err) {
      return null;
    }
  }

  function read() {
    if (memory) return memory;
    let raw = null;
    try {
      raw = window.localStorage.getItem(KEY);
    } catch (err) {
      raw = null;
    }
    const parsed = raw ? safeParse(raw) : null;
    memory = Object.assign({}, DEFAULTS, parsed || {});
    memory.stars = Object.assign({}, (parsed && parsed.stars) || {});
    memory.best = Object.assign({}, (parsed && parsed.best) || {});
    return memory;
  }

  function persist() {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(memory));
    } catch (err) {
      /* Storage can be blocked on file:// — memory keeps the session alive. */
    }
  }

  const Store = {
    get data() {
      return read();
    },
    get(key) {
      return read()[key];
    },
    set(key, value) {
      read()[key] = value;
      persist();
    },
    merge(patch) {
      Object.assign(read(), patch);
      persist();
    },
    reset() {
      memory = Object.assign({}, DEFAULTS, { stars: {}, best: {} });
      persist();
    },

    bestFor(chapterId) {
      return Number(read().best[chapterId] || 0);
    },
    starsFor(chapterId) {
      return Number(read().stars[chapterId] || 0);
    },
    totalStars() {
      const d = read();
      return Object.keys(d.stars).reduce((sum, k) => sum + Number(d.stars[k] || 0), 0);
    },
    globalBest() {
      const d = read();
      return Object.keys(d.best).reduce((max, k) => Math.max(max, Number(d.best[k] || 0)), 0);
    },
    unlockedCount() {
      return Math.min(SNO.CHAPTERS.length, Math.max(1, Number(read().unlocked || 1)));
    },
    isUnlocked(chapterId) {
      const d = read();
      return d.skipLocks || Number(chapterId) <= d.unlocked;
    },
    recordGame(chapterId, score, stars, opts = {}) {
      const d = read();
      d.plays = Number(d.plays || 0) + 1;
      d.lastChapter = chapterId;
      d.best[chapterId] = Math.max(Number(d.best[chapterId] || 0), score);
      d.stars[chapterId] = Math.max(Number(d.stars[chapterId] || 0), stars);
      // Only a completed chapter unlocks the next one — dying earns no stars.
      if (opts.unlock && chapterId >= d.unlocked && chapterId < SNO.CHAPTERS.length) {
        d.unlocked = chapterId + 1;
      }
      persist();
    },
    lastPlayableChapter() {
      const d = read();
      const n = Math.min(SNO.CHAPTERS.length, Math.max(1, Number(d.lastChapter || 1)));
      return this.isUnlocked(n) ? n : Math.min(n, this.unlockedCount());
    },
    nextChapterId(chapterId) {
      return Number(chapterId) < SNO.CHAPTERS.length ? Number(chapterId) + 1 : null;
    }
  };

  SNO.Store = Store;
})();
