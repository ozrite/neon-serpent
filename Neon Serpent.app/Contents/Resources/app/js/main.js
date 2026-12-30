/* Neon Serpent — bootstrap
   Designed, developed & built by Asad Rashid */
(function () {
  'use strict';

  function boot() {
    if (!window.SNO || !window.SNO.UI) {
      console.error('Neon Serpent failed to load its modules.');
      return;
    }

    const ui = new SNO.UI();
    window.neonSerpent = ui;
    ui.init();

    document.body.classList.add('is-ready');
    document.documentElement.dataset.platform =
      window.desktop && window.desktop.isElectron ? 'electron' : 'web';

    // Deep links / screenshot helpers:
    //   ?chapter=4          open a chapter (ready screen)
    //   ?chapter=4&start=1  start immediately
    //   ?chapter=4&preview=1  open a locked chapter for docs/testing
    //   ?demo=1             frozen showcase scene
    //   ?screen=chapters    open the chapter select
    //   ?modal=help|credits|settings
    //   ?theme=neon|retro|aurora|candy
    const params = new URLSearchParams(window.location.search);
    if (params.get('still') === '1') document.documentElement.classList.add('no-anim');
    const theme = params.get('theme');
    if (theme) ui.applyTheme(theme, true);

    const chapter = Number(params.get('chapter'));
    if (chapter) {
      // ?preview=1 lets docs / screenshots open any chapter without touching saves.
      const preview = params.get('preview') === '1';
      const prevLocks = SNO.Store.get('skipLocks');
      if (preview) SNO.Store.set('skipLocks', true);
      ui.startChapter(chapter);
      if (preview) SNO.Store.set('skipLocks', prevLocks);
      if (params.get('start') === '1') ui.game.start();
    }

    if (params.get('screen') === 'chapters') ui.showScreen('chapters');

    if (params.get('demo') === '1') {
      setTimeout(() => ui.demoScene(), 60);
    }

    const modal = params.get('modal');
    if (modal) {
      setTimeout(() => {
        if (modal === 'help') ui.openHelp();
        else if (modal === 'credits') ui.openCredits();
        else if (modal === 'settings') ui.openSettings();
      }, 140);
    }

    // Keep audio honest if the tab is hidden for a long time.
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) SNO.Audio.unlock();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
