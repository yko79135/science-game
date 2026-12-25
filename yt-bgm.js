/* Background music from YouTube on the roulette page and the pages opened on top of it, wherever the site has no music of its own (user, 12/25).
   It is a live station, played in YouTube's own player: small, top left on the roulette page. It goes silent for the opening, 랜덤게임, a running pinball draw and 영상
   (music.js: xmasMusic.free()) and keeps running meanwhile, so nothing restarts. The tab at the right edge turns it on and off and sets the volume; key M does the same as the on/off button.
   Signed-in player first (www.youtube.com, so a Premium account has no ads); if YouTube refuses that, the same player without cookies. Not on phones and not on admin.html. */
(function () {
  if (window.parent !== window || !/^\/(index(\.html)?)?$/.test(location.pathname) || window.__xmasTest || Math.min(innerWidth, screen.width) < 900) return;
  var VIDEO = '2rzbIrh5eJw', START_VOL = 25, SIGNED = 'https://www.youtube.com', PLAIN = 'https://www.youtube-nocookie.com';
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  var on = get('xmasYt') !== 'off', vol = get('xmasYtVol') === null ? START_VOL : Math.max(0, Math.min(100, +get('xmasYtVol') || 0));
  var host = Date.now() - (+get('xmasYtPlain') || 0) < 432e5 ? PLAIN : SIGNED; // a refusal is remembered for 12 hours
  var p = null, ready = false, born = 0, okAt = 0, playAt = 0, fails = 0, again = 0, level = 0, sent = -1, paused = false, asked = 0;

  var css = document.createElement('style');
  css.textContent = '#ytBox{position:fixed;left:8px;top:54px;width:200px;height:200px;z-index:5;border-radius:12px;overflow:hidden;background:#000;box-shadow:0 4px 18px #0008}#ytBox.away{visibility:hidden}#ytBox iframe{width:100%;height:100%;border:0;display:block}' +
    '#ytTab{position:fixed;right:0;top:50%;transform:translateY(-50%);z-index:99996;display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:12px 0 0 12px;background:#0b241bcc;color:#fff7df;font:700 15px system-ui,sans-serif;opacity:.45;transition:opacity .2s}' +
    '#ytTab:hover,#ytTab.open,#ytTab.bad{opacity:1}#ytTab[hidden]{display:none}#ytTab button{all:unset;cursor:pointer;font-size:20px;line-height:1}#ytTab .more{display:none;align-items:center;gap:8px;white-space:nowrap}#ytTab:hover .more,#ytTab.open .more{display:flex}#ytTab input{width:130px;margin:0;accent-color:#e8c47c}';
  document.head.appendChild(css);
  var box = document.createElement('div'); box.id = 'ytBox'; box.className = 'away';
  var tab = document.createElement('div'); tab.id = 'ytTab'; tab.hidden = true;
  tab.innerHTML = '<button type="button"></button><span class="more"><span></span><input type="range" min="0" max="100" aria-label="배경음악 음량"></span>';
  var btn = tab.firstChild, word = tab.querySelector('.more span'), bar = tab.querySelector('input'), openT = 0; bar.value = vol;
  function flash() { tab.classList.add('open'); clearTimeout(openT); openT = setTimeout(function () { tab.classList.remove('open'); }, 1800); }
  function toggle() { on = !on; set('xmasYt', on ? 'on' : 'off'); fails = again = 0; flash(); tick(); }
  btn.onclick = function () { btn.blur(); toggle(); };
  bar.oninput = function () { vol = +bar.value; set('xmasYtVol', vol); }; bar.onchange = function () { bar.blur(); };
  function key(e) { if (/^(m|M|ㅡ)$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || '') && !tab.hidden) toggle(); }
  document.addEventListener('keydown', key);
  document.addEventListener('load', function (e) { // the pages on top (game.js): M works there too, and a click there lets the sound start
    if (e.target.tagName !== 'IFRAME') return; try { var d = e.target.contentWindow; d.addEventListener('keydown', key); d.addEventListener('pointerdown', tap, true); } catch (x) {}
  }, true);
  function tap() { asked = 0; }
  addEventListener('pointerdown', tap, true); addEventListener('keydown', tap, true);

  function drop() { ready = false; sent = -1; if (p) try { p.destroy(); } catch (e) {} p = null; box.innerHTML = ''; box.classList.add('away'); }
  function failed(refused) { // no error screen: the player goes away and comes back by itself
    drop();
    if (refused && host === SIGNED) { host = PLAIN; set('xmasYtPlain', Date.now()); again = 0; return; }
    fails++; again = Date.now() + Math.min(60, 5 * fails) * 1000;
  }
  function make() {
    if (!window.YT || !YT.Player) {
      if (!document.getElementById('ytApi')) { var s = document.createElement('script'); s.id = 'ytApi'; s.src = 'https://www.youtube.com/iframe_api'; s.onerror = function () { s.remove(); fails++; again = Date.now() + 10000; }; document.head.appendChild(s); }
      return;
    }
    var d = document.createElement('div'); box.innerHTML = ''; box.appendChild(d); born = okAt = Date.now(); playAt = 0; asked = 0; sent = -1; level = 0;
    var me = p = new YT.Player(d, {host: host, width: 200, height: 200, videoId: VIDEO, playerVars: {playsinline: 1, rel: 0, autoplay: 0, fs: 0, origin: location.origin}, events: {
      onReady: function () { if (p !== me) return; ready = true; p.setVolume(0); },
      onError: function () { if (p === me) failed(true); }
    }});
  }
  function free() { return !!(window.xmasMusic && window.xmasMusic.free && window.xmasMusic.free()); }
  function tick() {
    var now = Date.now(), want = on && free(), st = -1;
    if (on && !p && now >= again && (want || window.YT)) make();
    if (!want) okAt = now;
    if (ready) {
      try { st = p.getPlayerState(); } catch (e) {}
      if (on) {
        if (paused) { paused = false; okAt = now; asked = now; try { p.seekTo(p.getDuration(), true); p.playVideo(); } catch (e) {} } // live: back to now
        if (st === 1) { okAt = now; fails = 0; if (!playAt) playAt = now; }
        else if (want && now - asked > 4000) { asked = now; try { p.playVideo(); } catch (e) {} } // paused, or the browser waited for a click
        if ((st === 0 && now - okAt > 10000) || (st === 3 && now - okAt > 20000)) failed(false); // ended (also shown for a moment while connecting), or stuck
      } else if (!paused) { paused = true; }
    } else if (p && now - born > 25000) failed(false);
    if (p && ready) {
      var goal = want && st === 1 && (host === PLAIN || now - playAt > 5000) ? vol : 0; // a refused signed-in player stops within seconds: not heard until then
      level += Math.max(-8, Math.min(4, goal - level)); var v = Math.round(level);
      if (v !== sent) { sent = v; p.setVolume(v); if (v) p.unMute(); }
      if (!on && !v && st === 1) p.pauseVideo();
      box.classList.toggle('away', !on || (st !== 1 && st !== 3 && st !== 2 && !playAt));
    }
    var bad = on && (fails > 1 || (ready && want && st !== 1 && now - okAt > 12000));
    tab.hidden = !free(); tab.classList.toggle('bad', bad);
    var t = !on ? '🔇' : bad ? '⚠️' : '🎵', w = !on ? '배경음악 꺼짐 (M)' : bad ? '음악이 멈췄어요. 다시 연결 중' : '배경음악 (M)';
    if (btn.textContent !== t) btn.textContent = t; if (word.textContent !== w) word.textContent = w;
  }
  function boot() { document.body.append(box, tab); setInterval(tick, 120); }
  if (document.body) boot(); else addEventListener('DOMContentLoaded', boot);
  window.__ytBgm = {state: function () { return {host: host, ready: ready, st: ready ? p.getPlayerState() : null, vol: ready ? p.getVolume() : null, muted: ready ? p.isMuted() : null, level: level, fails: fails, on: on, free: free()}; }, drop: function () { failed(false); }};
})();
