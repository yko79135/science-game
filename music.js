/* Site-wide background music. Loops through SONGS on every host page and carries on where it was when the page changes.
   To add a song: put the mp3 in music/ and add a line here (and to the download list in intro.mjs).
   The opening plays SONGS[0] (intro.js fires xmasintrostart / xmasintroend). The roulette itself is silent (user, 12/24): on that page music plays only
   during the opening; the pages opened on top of it (game.js) are silent too, see SILENT. ROULETTE_MUSIC = true brings it back.
   It steps aside while another page or player has its own music: race.html sets __ownMusic, pinball plays its own song. */
(function () {
  var SONGS = ['/music/opening.mp3', '/music/site-1.mp3', '/music/site-2.mp3', '/music/site-3.mp3'];
  var ROULETTE_MUSIC = false;
  var SILENT = /^\/(vote|typing|stack|pinball|quiz|photo)(\.html)?$/; // no site songs here (user, 12/24), opened alone or on top of the roulette; pinball plays its own song during a draw
  if (window.xmasMusic) return;
  // a page inside the overlay (game.js: quiz, photo) keeps the music of the page underneath
  var host = null; try { if (window.parent !== window && window.parent.document) host = window.parent; } catch (e) {}
  var others = []; // pinball songs that have been started on this page
  var nat = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () { if (/pinball/.test(this.currentSrc || this.src || '') && others.indexOf(this) < 0) others.push(this); return nat.apply(this, arguments); };
  function ownBusy(w) { try { return !!w.__ownMusic || !!(w.__bgmBusy && w.__bgmBusy()); } catch (e) { return false; } }
  window.__bgmBusy = function () { return others.some(function (a) { return !a.paused && !a.ended; }); };

  function button(m) {
    if (document.getElementById('musicToggle')) return;
    var b = document.createElement('button'), st = document.getElementById('soundToggle'); b.id = 'musicToggle'; b.type = 'button';
    function lab() { b.textContent = m.isOn() ? '🎵 게임 음악' : '🔇 게임 음악'; b.style.opacity = m.isOn() ? 1 : 0.6; }
    b.onclick = function () { m.toggle(); }; m.onchange(lab); lab();
    if (st) { b.className = 'ghost'; st.parentNode.insertBefore(b, st); st.parentNode.insertBefore(document.createTextNode(' '), st); }
    else { b.style.cssText = 'position:fixed;left:10px;bottom:10px;z-index:50;width:auto;border:1px solid #fff6;background:#0008;color:#fff;border-radius:999px;padding:7px 13px;font:700 14px system-ui;cursor:pointer'; document.body.appendChild(b); }
  }
  function ready(f) { if (document.body) f(); else addEventListener('DOMContentLoaded', f); }

  if (host) {
    if (/pinball|vote/.test(location.pathname)) ready(function () {
      // "← 룰렛으로" closes the overlay instead of loading the roulette in it
      document.querySelectorAll('button[onclick]').forEach(function (b) { if (/location\.href\s*=\s*'\/'/.test(b.getAttribute('onclick'))) b.onclick = function () { host.postMessage('xmasRaceClose', location.origin); }; });
    });
    ['pointerdown', 'keydown', 'touchend'].forEach(function (e) { addEventListener(e, function () { try { host.xmasMusic.tap(); } catch (x) {} }, true); });
    return;
  }

  var roulette = /^\/(index(\.html)?|admin(\.html)?)?$/.test(location.pathname), opening = false;
  function quiet() { return roulette && !ROULETTE_MUSIC && !opening && !document.getElementById('xgOv'); }
  function silent(u) { try { return SILENT.test(new URL(u, location.href).pathname); } catch (e) { return false; } }
  function busy() { if (quiet() || silent(location.href) || ownBusy(window)) return true; var f = document.querySelectorAll('iframe'); for (var i = 0; i < f.length; i++) if (silent(f[i].src) || ownBusy(f[i].contentWindow)) return true; return false; }
  // true where the site has no music at the moment and nothing else is playing: yt-bgm.js plays there
  function free() { if (opening || document.querySelector('#xi:not(.xwait)') || /* the waiting screen of the opening has the playlist */ !(quiet() || silent(location.href) || overlay())) return false; if (ownBusy(window)) return false; var f = document.querySelectorAll('iframe'); for (var i = 0; i < f.length; i++) if (ownBusy(f[i].contentWindow)) return false; return true; }
  function overlay() { var f = document.querySelector('#xgOv iframe'); return !!f && silent(f.src); }
  function get(s, k) { try { return s.getItem(k); } catch (e) { return null; } }
  function set(s, k, v) { try { s.setItem(k, v); } catch (e) {} }
  var on = get(localStorage, 'xmasMusic') !== 'off', watchers = [], blocked = false, gain = 0;
  // two players: `cur` is heard, `old` fades out after a change and then gets the following song ready
  function player() { var a = new Audio(); a.preload = 'auto'; return {a: a, i: -1, mix: 0, bad: 0}; }
  var cur = player(), old = player();
  function load(p, i, pos) {
    p.i = i; p.bad = 0; p.a.src = SONGS[i];
    if (pos) p.a.addEventListener('loadedmetadata', function () { if (pos < p.a.duration - 1) p.a.currentTime = pos; }, {once: true});
  }
  function start(p) {
    var r = p.a.play();
    if (r) r.then(function () { blocked = false; }, function (e) { if (e && e.name === 'NotAllowedError') blocked = true; });
  }
  function nextOf(i) { return (i + 1) % SONGS.length; }
  function change(i, cut) { // go to song i; cut = no crossfade (the last song has just finished)
    var p = old; old = cur; cur = p;
    if (cur.i !== i || cur.bad) load(cur, i); else try { cur.a.currentTime = 0; } catch (e) {}
    cur.mix = cut || old.a.paused ? 1 : 0;
    if (on && !busy()) start(cur);
  }
  [cur, old].forEach(function (p) {
    p.a.addEventListener('ended', function () { if (p === cur) change(nextOf(p.i), true); });
    p.a.addEventListener('error', function () { p.bad = Date.now(); }); // a network hiccup: the mixer below tries again
  });
  var sv = null; try { sv = JSON.parse(sessionStorage.getItem('xmasMusicPos')); } catch (e) {}
  if (sv && SONGS[sv.i]) load(cur, sv.i, sv.t); else load(cur, 0);
  cur.mix = 1;
  function level() { var v = get(localStorage, 'christmas-volume'); return 0.6 * (v === null ? 0.7 : Math.min(1, Math.max(0, Number(v) || 0))); }
  var duck = 1; // the opening asks for a quieter song during 짜라란~ (__xmasDuck = until when, intro.js)
  function vol(p) { p.a.volume = Math.max(0, Math.min(1, duck * gain * level() * Math.sin(p.mix * Math.PI / 2))); }
  // one small mixer: fades in and out, crossfades, pauses what is silent, restarts what stopped. Timed by the clock, because browsers slow timers in a hidden tab
  var last = performance.now(), FADE = 3;
  setInterval(function () {
    var now = performance.now(), dt = Math.min(1.5, (now - last) / 1000); last = now;
    var want = on && !busy() ? 1 : 0;
    gain = want ? Math.min(1, gain + dt * 0.75) : Math.max(0, gain - dt * 1.5);
    if (!cur.a.paused && cur.a.readyState > 2) cur.mix = Math.min(1, cur.mix + dt / FADE); // the old song holds until the new one really sounds
    if (cur.a.paused || cur.a.readyState > 2) old.mix = Math.max(0, Math.min(old.mix, 1 - cur.mix));
    duck = now < (window.__xmasDuck || 0) ? Math.max(0.15, duck - dt * 4) : Math.min(1, duck + dt * 1.2);
    vol(cur); vol(old);
    if (cur.bad && now && Date.now() - cur.bad > 1500) change(nextOf(cur.i), true);
    else if (want && cur.a.paused && !blocked && !cur.bad) start(cur);
    if (!gain && !cur.a.paused) cur.a.pause();
    if (!gain && cur.i === 0 && quiet() && !document.getElementById('xi')) change(1, true); // the opening song is only for the opening
    if (!old.a.paused && (!gain || !old.mix)) old.a.pause();
    if (old.a.paused && !old.mix && old.i !== nextOf(cur.i) && cur.a.duration - cur.a.currentTime < 30) load(old, nextOf(cur.i)); // no gap between songs
  }, 80);
  function tap() { if (blocked) { blocked = false; if (on && !busy()) start(cur); } } // browsers want one tap or key before sound
  ['pointerdown', 'keydown', 'touchend', 'click'].forEach(function (e) { addEventListener(e, tap, true); });
  function save() { set(sessionStorage, 'xmasMusicPos', JSON.stringify({i: cur.i, t: cur.a.currentTime})); }
  addEventListener('pagehide', save);
  // back from another browser tab or window, or from the back button: try again even if the browser had refused
  function wake() { if (!document.hidden) { blocked = false; last = performance.now(); } }
  document.addEventListener('visibilitychange', wake); addEventListener('pageshow', wake); addEventListener('focus', wake);
  // the opening has the first song, the roulette page the next one
  addEventListener('xmasintrowait', function () { if (cur.i !== 0) change(0); }); // waiting screen: get the opening song ready, unheard
  addEventListener('xmasintrostart', function () { opening = true; if (cur.i !== 0) change(0); });
  addEventListener('xmasintroend', function () { opening = false; if (!quiet()) change(nextOf(cur.i)); }); // on the silent roulette the song just fades out
  window.xmasMusic = {
    get audio() { return cur.a; }, get other() { return old.a; }, isOn: function () { return on; }, tap: tap, free: free,
    toggle: function () { on = !on; set(localStorage, 'xmasMusic', on ? 'on' : 'off'); blocked = false; watchers.forEach(function (f) { try { f(); } catch (e) {} }); },
    onchange: function (f) { watchers.push(f); }
  };
  if (!silent(location.href)) ready(function () { button(window.xmasMusic); });
})();
