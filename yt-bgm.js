/* Background music from YouTube on the roulette page and the pages opened on top of it, wherever the site has no music of its own (user, 12/25).
   The player itself is in a small window (bgm.html), so nothing but the small tab at the right edge is seen here. This file opens that window and tells it when to
   sound: silent during the opening, 랜덤게임, a running pinball draw and 영상 (music.js: xmasMusic.free()). The tab or key M opens the window, then turns the music on and off.
   Not on phones and not on admin.html. */
(function () {
  if (window.parent !== window || !/^\/(index(\.html)?)?$/.test(location.pathname) || window.__xmasTest || !window.BroadcastChannel || Math.min(innerWidth, screen.width) < 900) return;
  var ch = new BroadcastChannel('xmasYt'), START_VOL = 25;
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  var on = get('xmasYt') !== 'off', vol = get('xmasYtVol') === null ? START_VOL : Math.max(0, Math.min(100, +get('xmasYtVol') || 0));
  var seen = 0, info = {}, opened = 0, blocked = false;

  var css = document.createElement('style');
  css.textContent = '#ytTab{position:fixed;right:0;top:50%;transform:translateY(-50%);z-index:99996;display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:12px 0 0 12px;background:#0b241bcc;color:#fff7df;font:700 15px system-ui,sans-serif;opacity:.45;transition:opacity .2s}' +
    '#ytTab:hover,#ytTab.open,#ytTab.bad{opacity:1}#ytTab[hidden]{display:none}#ytTab button{all:unset;cursor:pointer;font-size:20px;line-height:1}#ytTab .more{display:none;align-items:center;gap:8px;white-space:nowrap}#ytTab:hover .more,#ytTab.open .more{display:flex}#ytTab input{width:130px;margin:0;accent-color:#e8c47c}';
  document.head.appendChild(css);
  var tab = document.createElement('div'); tab.id = 'ytTab'; tab.hidden = true;
  tab.innerHTML = '<button type="button"></button><span class="more"><span></span><input type="range" min="0" max="100" aria-label="배경음악 음량"></span>';
  var btn = tab.firstChild, word = tab.querySelector('.more span'), bar = tab.querySelector('input'), openT = 0; bar.value = vol;
  function flash() { tab.classList.add('open'); clearTimeout(openT); openT = setTimeout(function () { tab.classList.remove('open'); }, 2500); }
  function alive() { return Date.now() - seen < 3000; }
  function press() {
    if (alive()) on = !on;
    else { // no window yet, or it was closed
      on = true; opened = Date.now();
      var w = window.open('/bgm.html', 'xmasBgm', 'popup,width=440,height=400,left=' + Math.max(0, screen.availWidth - 460) + ',top=' + Math.max(0, screen.availHeight - 480));
      blocked = !w;
    }
    set('xmasYt', on ? 'on' : 'off'); flash(); tick();
  }
  btn.onclick = function () { btn.blur(); press(); };
  bar.oninput = function () { vol = +bar.value; set('xmasYtVol', vol); tick(); }; bar.onchange = function () { bar.blur(); };
  function key(e) { if (/^(m|M|ㅡ)$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || '') && !tab.hidden) press(); }
  document.addEventListener('keydown', key);
  document.addEventListener('load', function (e) { // the pages on top (game.js): M works there too
    if (e.target.tagName === 'IFRAME') try { e.target.contentWindow.addEventListener('keydown', key); } catch (x) {}
  }, true);
  ch.onmessage = function (e) { if (e.data.from === 'player') { seen = Date.now(); info = e.data; blocked = false; opened = 0; set2(true); } };
  function set2(v) { try { if (v) sessionStorage.setItem('xmasYtOpen', 1); else sessionStorage.removeItem('xmasYtOpen'); } catch (e) {} }
  function was() { try { return !!sessionStorage.getItem('xmasYtOpen'); } catch (e) { return false; } }
  var t0 = Date.now();
  function free() { return !!(window.xmasMusic && window.xmasMusic.free && window.xmasMusic.free()); }
  function tick() {
    var f = free(), a = alive(), wait = Date.now() - Math.max(opened, t0) < 8000, lost = !a && !wait && was() && on;
    ch.postMessage({from: 'host', on: on, want: f, vol: vol, hidden: document.hidden});
    var bad = blocked || lost || (a && on && (info.bad || info.ask)), t = bad ? '⚠️' : a && on ? '🎵' : '🔇';
    var w = blocked ? '음악 창이 막혔어요. 주소창 오른쪽에서 팝업을 허용해 주세요' : lost ? '음악 창이 닫혔어요. 눌러서 다시 열기' : !a ? (opened && wait ? '음악 창 여는 중…' : '눌러서 배경음악 켜기 (M)') :
      !on ? '배경음악 꺼짐 (M)' : info.ask ? '음악 창에서 ▶를 한 번 눌러 주세요' : info.bad ? '음악이 멈췄어요. 다시 연결 중' : '배경음악 (M)';
    tab.hidden = !f; tab.classList.toggle('bad', bad); bar.style.display = a && on ? '' : 'none';
    if (btn.textContent !== t) btn.textContent = t; if (word.textContent !== w) word.textContent = w;
  }
  function boot() { document.body.append(tab); setInterval(tick, 200); }
  if (document.body) boot(); else addEventListener('DOMContentLoaded', boot);
  window.__ytBgm = {state: function () { return {alive: alive(), on: on, free: free(), info: info}; }};
})();
