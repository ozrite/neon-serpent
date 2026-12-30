/* Neon Serpent — configuration
   Designed, developed & built by Asad Rashid */
(function () {
  'use strict';

  const SNO = (window.SNO = window.SNO || {});

  SNO.VERSION = '1.0.0';
  SNO.AUTHOR = 'Asad Rashid';
  SNO.YEAR = 2026;
  SNO.STORAGE_KEY = 'neon-serpent-v1';

  SNO.DIFFICULTY = {
    chill: { label: 'Chill', speed: 0.86, desc: 'A relaxed cruise through the neon.' },
    normal: { label: 'Normal', speed: 1.0, desc: 'The intended experience.' },
    insane: { label: 'Insane', speed: 1.16, desc: 'Reflexes required. No mercy.' }
  };

  SNO.THEMES = [
    {
      id: 'neon', name: 'Neon Odyssey', short: 'Neon',
      swatch: ['#3dff9e', '#21c8ff', '#b45cff'],
      board: { top: '#0a1022', bottom: '#05070f', grid: 'rgba(110,150,255,.075)', wall: '#13224a', wallEdge: 'rgba(120,170,255,.45)', ice: 'rgba(110,230,255,.13)', iceEdge: 'rgba(140,240,255,.42)' },
      snake: ['#3dff9e', '#21c8ff'], food: '#ff4d6d', food2: '#ffd166', glow: '#3dff9e'
    },
    {
      id: 'retro', name: 'Retro Arcade', short: 'Retro',
      swatch: ['#ffd23f', '#ff6b35', '#ff2e88'],
      board: { top: '#190c28', bottom: '#0b0714', grid: 'rgba(255,170,80,.07)', wall: '#3a1b2f', wallEdge: 'rgba(255,170,90,.45)', ice: 'rgba(255,210,120,.13)', iceEdge: 'rgba(255,220,140,.4)' },
      snake: ['#ffd23f', '#ff6b35'], food: '#ff2e88', food2: '#ffe066', glow: '#ffd23f'
    },
    {
      id: 'aurora', name: 'Aurora Drift', short: 'Aurora',
      swatch: ['#4ff0d0', '#6ea8ff', '#b388ff'],
      board: { top: '#071c2c', bottom: '#04101a', grid: 'rgba(120,220,255,.07)', wall: '#0f3550', wallEdge: 'rgba(130,230,255,.42)', ice: 'rgba(150,240,255,.15)', iceEdge: 'rgba(180,250,255,.5)' },
      snake: ['#4ff0d0', '#6ea8ff'], food: '#ff6b8a', food2: '#ffe29a', glow: '#4ff0d0'
    },
    {
      id: 'candy', name: 'Candy Rush', short: 'Candy',
      swatch: ['#ff5fa2', '#7c6cff', '#ffc857'],
      board: { top: '#24103a', bottom: '#140a1f', grid: 'rgba(255,160,230,.07)', wall: '#3d1a56', wallEdge: 'rgba(255,170,235,.42)', ice: 'rgba(190,170,255,.14)', iceEdge: 'rgba(210,190,255,.46)' },
      snake: ['#ff5fa2', '#7c6cff'], food: '#7cffb8', food2: '#ffc857', glow: '#ff5fa2'
    }
  ];

  SNO.POWERUPS = {
    shield: { name: 'Shield', icon: 'i-shield', color: '#59a7ff', duration: 0, desc: 'Absorbs one fatal collision.' },
    slow: { name: 'Slow-Mo', icon: 'i-clock', color: '#7fe7ff', duration: 6000, desc: 'Time crawls for six seconds.' },
    magnet: { name: 'Magnet', icon: 'i-magnet', color: '#ff6fd8', duration: 8000, desc: 'Pulls fruit in from two cells away.' },
    double: { name: '2× Score', icon: 'i-bolt', color: '#ffd166', duration: 9000, desc: 'Every apple scores double.' },
    ghost: { name: 'Phase', icon: 'i-ghost', color: '#d9e6ff', duration: 6000, desc: 'Slip straight through your own body.' }
  };

  SNO.CHAPTERS = [
    {
      id: 1, key: 'genesis', name: 'Genesis Grid', icon: '🌱',
      color: '#3dff9e', color2: '#21c8ff',
      tagline: 'Where every legend begins',
      desc: 'A clean grid, a hungry serpent, and your very first taste of neon. Learn the rhythm — every legend starts with one apple.',
      objective: 'Eat 8 apples to complete the chapter.',
      mechanic: 'Classic', mechanicDesc: 'No walls, no hazards. Pure snake.',
      difficulty: 'Rookie',
      tags: ['Classic', 'Tutorial', 'No walls'],
      cols: 20, rows: 20, speed: 6.0, speedStep: 0.12, target: 8, lives: 1,
      obstacles: 0, wrap: false, hazard: 'none', ice: 0, portals: 0, poison: false,
      powerupChance: 0.20, tip: 'Corners are safe. Reversing into yourself is not.'
    },
    {
      id: 2, key: 'neon-alley', name: 'Neon Alley', icon: '🌆',
      color: '#21c8ff', color2: '#3dff9e',
      tagline: 'Mind the glowing blocks',
      desc: 'The alley is cluttered with holographic barriers. Thread the gaps, keep your combo alive, and don\'t kiss the walls.',
      objective: 'Eat 10 apples around 16 solid barriers.',
      mechanic: 'Walls', mechanicDesc: 'Static neon blocks block your path.',
      difficulty: 'Easy',
      tags: ['Walls', 'Combo', 'Tight lanes'],
      cols: 21, rows: 21, speed: 6.8, speedStep: 0.13, target: 10, lives: 1,
      obstacles: 16, wrap: false, hazard: 'none', ice: 0, portals: 0, poison: false,
      powerupChance: 0.24, tip: 'Plan two turns ahead — the alley punishes greed.'
    },
    {
      id: 3, key: 'toxic-garden', name: 'Toxic Garden', icon: '🧪',
      color: '#8dff5a', color2: '#25e6a8',
      tagline: 'Not every fruit is friendly',
      desc: 'Something went wrong in the greenhouse. Rotting pods bloom across the grid, and biting one will cost you points and length.',
      objective: 'Eat 12 apples while avoiding toxic pods.',
      mechanic: 'Toxic', mechanicDesc: 'Toxic pods spawn, then rot away. Avoid them.',
      difficulty: 'Tricky',
      tags: ['Hazards', 'Toxic pods', '2 lives'],
      cols: 22, rows: 22, speed: 7.4, speedStep: 0.14, target: 12, lives: 2,
      obstacles: 8, wrap: false, hazard: 'none', ice: 0, portals: 0, poison: true,
      powerupChance: 0.26, tip: 'Toxic pods fade on their own. Patience beats a bite.'
    },
    {
      id: 4, key: 'frozen-circuit', name: 'Frozen Circuit', icon: '❄️',
      color: '#8be9ff', color2: '#6ea8ff',
      tagline: 'Speed is a double-edged gift',
      desc: 'Frost patches supercharge your serpent for a heartbeat. Ride the ice for huge combo potential — or overshoot straight into yourself.',
      objective: 'Eat 14 apples through the frost.',
      mechanic: 'Frost Rush', mechanicDesc: 'Ice cells grant a short speed burst.',
      difficulty: 'Hard',
      tags: ['Ice patches', 'Speed burst', 'Tempo'],
      cols: 22, rows: 22, speed: 8.2, speedStep: 0.15, target: 14, lives: 2,
      obstacles: 0, wrap: false, hazard: 'none', ice: 18, portals: 0, poison: false,
      powerupChance: 0.28, tip: 'Frost Rush is a burst, not a brake. Aim before you hit the ice.'
    },
    {
      id: 5, key: 'volcano-core', name: 'Volcano Core', icon: '🌋',
      color: '#ff8a3d', color2: '#ff4d6d',
      tagline: 'The floor is lava. Literally.',
      desc: 'Two molten orbs patrol the core, bouncing off the walls with bad intentions. Barriers and lava make every apple a negotiation.',
      objective: 'Eat 16 apples while dodging roving lava.',
      mechanic: 'Lava', mechanicDesc: 'Two lava orbs patrol and bounce around the grid.',
      difficulty: 'Brutal',
      tags: ['Moving lava', 'Walls', '2 lives'],
      cols: 23, rows: 23, speed: 9.0, speedStep: 0.16, target: 16, lives: 2,
      obstacles: 10, wrap: false, hazard: 'lava', ice: 0, portals: 0, poison: false,
      powerupChance: 0.30, tip: 'Lava moves every other beat. Count the rhythm.'
    },
    {
      id: 6, key: 'quantum-void', name: 'Quantum Void', icon: '🌀',
      color: '#b45cff', color2: '#ff6fd8',
      tagline: 'Space is a suggestion',
      desc: 'Quantum portals stitch the arena together and the edges wrap around. Fold space, chain combos, and never lose your bearings.',
      objective: 'Eat 18 apples across a wrapping arena.',
      mechanic: 'Portals', mechanicDesc: 'Edges wrap and portals teleport you across.',
      difficulty: 'Elite',
      tags: ['Wrap edges', 'Portals', '3 lives'],
      cols: 24, rows: 24, speed: 9.6, speedStep: 0.17, target: 18, lives: 3,
      obstacles: 0, wrap: true, hazard: 'none', ice: 0, portals: 2, poison: false,
      powerupChance: 0.32, tip: 'Walls wrap, but your own tail is still solid.'
    },
    {
      id: 7, key: 'infinity-loop', name: 'Infinity Loop', icon: '♾️',
      color: '#ffd166', color2: '#ff7a3d',
      tagline: 'The endless test',
      desc: 'Everything at once, forever. Walls, pods, frost, lava and portals share the grid while the speed keeps climbing. Survive and chase the high score.',
      objective: 'Endless — survive and stack the highest score you can.',
      mechanic: 'Endless', mechanicDesc: 'All mechanics, ramping speed, no finish line.',
      difficulty: 'Legendary',
      tags: ['Everything', 'Endless', '3 lives'],
      cols: 25, rows: 25, speed: 10.2, speedStep: 0.06, target: 0, lives: 3,
      obstacles: 12, wrap: true, hazard: 'lava', ice: 10, portals: 2, poison: true,
      powerupChance: 0.34, tip: 'In the Loop there is no winning — only how long you last.'
    }
  ];

  SNO.chapterById = function (id) {
    return SNO.CHAPTERS.find((c) => c.id === Number(id)) || SNO.CHAPTERS[0];
  };

  SNO.MAX_STARS = SNO.CHAPTERS.length * 3;
  SNO.PU_TYPES = Object.keys(SNO.POWERUPS);

  // Shared palette lookup used by the renderer.
  SNO.themeById = function (id) {
    return SNO.THEMES.find((t) => t.id === id) || SNO.THEMES[0];
  };
})();
