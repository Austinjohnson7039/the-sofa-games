'use strict';
/* Putting the game on a home screen. Chrome, Edge and Samsung Internet hand us their own install prompt.
   iPhones and Firefox only allow it from the browser's menu, so there we show where to tap. */
const Install = {
  prompt: null, open: false, late: null, ios: /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), phone: /Android/.test(navigator.userAgent),
  get later() { return this.late ??= LS.get('later', false); },
  get running() { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; },
  get can() { return window.isSecureContext && !window.claude && !this.running && !this.done && !!(this.prompt || this.ios || this.phone); },
  steps() {
    const share = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3m0 0L8 7m4-4 4 4M7 11H5v10h14V11h-2"/></svg>';
    return this.ios ? [`Tap the Share button ${share} in your browser. If you cannot see it, tap the ··· button first.`, 'Scroll down and choose <b>Add to Home Screen</b>.', 'Tap <b>Add</b>. The two cushions are now on your home screen.']
      : ['Open your browser\'s menu, the ⋮ button.', 'Choose <b>Install app</b> or <b>Add to Home screen</b>.', 'If you came here from a chat app, open this page in Chrome first.'];
  },
  html() { return `<section class="band inst" id="inst" hidden></section>`; },
  paint() {
    const el = $('#inst'); if (!el) return; el.hidden = !this.can; if (el.hidden) return;
    el.innerHTML = `<div class="in"><img src="icons/icon-192.png" alt="" width="84" height="84"><div><h2>Put it on your ${this.ios || this.phone ? 'phone' : 'device'}</h2><p>It opens full screen like an app, and same-sofa events work without internet.</p>${this.open && !this.prompt ? `<ol>${this.steps().map(s => `<li>${s}</li>`).join('')}</ol>` : ''}</div><div class="go">${this.open && !this.prompt ? '' : `<button class="btn" type="button" id="inGo">${this.prompt ? 'Install' : 'Show me how'}</button>`}${this.later ? '' : '<button class="link" type="button" id="inNo">Not now</button>'}</div></div>`;
  },
  async go() {
    if (!this.prompt) { this.open = true; return this.paint(); }
    const p = this.prompt; this.prompt = null; try { await p.prompt(); if ((await p.userChoice).outcome === 'accepted') this.done = true; } catch { } this.paint();
  },
  /* "Not now" only moves it to the bottom of the page, so it can still be found. */
  notNow() { this.late = true; LS.set('later', true); lobbyKey = ''; lobby(); },

  /* In an installed app on Android a swipe from the edge means "back". One stray swipe should not end a game. */
  held: false, backAt: 0,
  guard() { if (this.running && App.meta.scr !== 'lobby' && !this.held) { this.held = true; history.pushState({ sofa: 1 }, ''); } },
  back() {
    if (!this.held) return; this.held = false; if (App.meta.scr === 'lobby') return;
    if (Date.now() - this.backAt < 3000) return goHome(); this.backAt = Date.now(); toast('Go back once more to leave this event.'); this.guard();
  }
};
addEventListener('beforeinstallprompt', e => { e.preventDefault(); Install.prompt = e; Install.paint(); });
addEventListener('appinstalled', () => { Install.done = true; Install.prompt = null; Install.paint(); toast('Installed. Look for the two cushions among your apps.'); });
/* Opening a Play apart link also counts as a step in the history, but not as going back. */
addEventListener('popstate', () => { if (!location.hash.startsWith('#go=')) Install.back(); });
if (window.isSecureContext && !window.claude && 'serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }));
