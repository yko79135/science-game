/* Site-wide background music. Loops through SONGS on every host page and carries on where it was when the page changes.
   To add a song: put the mp3 in music/ and add a line here (and to the download list in intro.mjs).
   It steps aside while another page or player has its own music: race.html sets __ownMusic, pinball plays its own song. */
(function () {
  var SONGS = ['/music/site-1.mp3', '/music/site-2.mp3', '/music/site-3.mp3'];
  if (window.xmasMusic) return;
  // a page inside the overlay (quiz, photo) keeps the music of the page underneath
  var embedded = false; try { embedded = window.parent !== window && !!window.parent.document; } catch (e) {}
  var others = []; // pinball songs that have been started on this page
  var nat = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () { if (/pinball/.test(this.currentSrc || this.src || '') && others.indexOf(this) < 0) others.push(this); return nat.apply(this, arguments); };
  function ownBusy(w) { try { return !!w.__ownMusic || !!(w.__bgmBusy && w.__bgmBusy()); } catch (e) { return false; } }
  window.__bgmBusy = function () { return others.some(function (a) { return !a.paused && !a.ended; }); };
  if (embedded) return;
  function busy() { if (ownBusy(window)) return true; var f = document.querySelectorAll('iframe'); for (var i = 0; i < f.length; i++) if (ownBusy(f[i].contentWindow)) return true; return false; }
  function get(s, k) { try { return s.getItem(k); } catch (e) { return null; } }
  function set(s, k, v) { try { s.setItem(k, v); } catch (e) {} }
  var on = get(localStorage, 'xmasMusic') !== 'off', i = 0, a = new Audio(), blocked = false, gain = 0, pos = 0;
  try { var sv = JSON.parse(sessionStorage.getItem('xmasMusicPos')); if (sv && SONGS[sv.i]) { i = sv.i; pos = sv.t; } } catch (e) {}
  a.preload = 'auto'; a.loop = SONGS.length === 1; a.src = SONGS[i];
  if (pos) a.addEventListener('loadedmetadata', function () { if (pos < a.duration) a.currentTime = pos; pos = 0; }, {once: true});
  a.addEventListener('ended', function () { i = (i + 1) % SONGS.length; a.src = SONGS[i]; go(); });
  function level() { var v = get(localStorage, 'christmas-volume'); return 0.6 * (v === null ? 0.7 : Math.min(1, Math.max(0, Number(v) || 0))); }
  function go() { var p = a.play(); if (p) p.then(function () { blocked = false; }, function (e) { if (e && e.name === 'NotAllowedError') blocked = true; }); }
  // one small mixer: fades in and out, pauses when silent
  setInterval(function () {
    var want = on && !busy() ? 1 : 0; gain += Math.max(-0.12, Math.min(0.06, want - gain)); if (gain < 0.01) gain = 0;
    a.volume = Math.max(0, Math.min(1, gain * level()));
    if (want && a.paused && !blocked) go(); if (!want && !gain && !a.paused) a.pause();
  }, 80);
  function tap() { if (blocked) { blocked = false; if (on && !busy()) go(); } } // browsers want one tap or key before sound
  ['pointerdown', 'keydown', 'touchend'].forEach(function (e) { addEventListener(e, tap, true); });
  addEventListener('pagehide', function () { set(sessionStorage, 'xmasMusicPos', JSON.stringify({i: i, t: a.currentTime})); });
  function button() {
    var b = document.createElement('button'), st = document.getElementById('soundToggle'); b.id = 'musicToggle'; b.type = 'button';
    function lab() { b.textContent = on ? '🎵 음악' : '🔇 음악'; b.style.opacity = on ? 1 : 0.6; }
    b.onclick = function () { on = !on; set(localStorage, 'xmasMusic', on ? 'on' : 'off'); lab(); }; lab();
    if (st) { b.className = 'ghost'; st.parentNode.insertBefore(b, st); st.parentNode.insertBefore(document.createTextNode(' '), st); }
    else { b.style.cssText = 'position:fixed;left:10px;bottom:10px;z-index:50;width:auto;border:1px solid #fff6;background:#0008;color:#fff;border-radius:999px;padding:7px 13px;font:700 14px system-ui;cursor:pointer'; document.body.appendChild(b); }
  }
  if (document.body) button(); else addEventListener('DOMContentLoaded', button);
  window.xmasMusic = {audio: a, isOn: function () { return on; }};
})();
