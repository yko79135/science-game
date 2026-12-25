/* Background music from YouTube on the roulette page and the pages opened on top of it, wherever the site has no music of its own (user, 12/25).
   The player itself is in a small window (bgm.html), so nothing but the on/off button at the top right is seen here. This file opens that window and tells it when to
   sound: see free() below. The button at the top right (user, 12/25) or key M opens the window, then turns the music on and off.
   On by default (user, 12/25): browsers allow a new window only on a click or key, so the first one anywhere (also the one that starts or skips the opening) opens it.
   Turning it off holds until this tab is closed.
   Not on phones and not on admin.html. */
(function () {
  if (window.parent !== window || !/^\/(index(\.html)?)?$/.test(location.pathname) || window.__xmasTest || !window.BroadcastChannel || Math.min(innerWidth, screen.width) < 900) return;
  var ch = new BroadcastChannel('xmasYt'), START_VOL = 25;
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  var on = !was0(), vol = get('xmasYtVol') === null ? START_VOL : Math.max(0, Math.min(100, +get('xmasYtVol') || 0));
  var seen = 0, info = {}, opened = 0, blocked = false;

  function was0() { try { return !!sessionStorage.getItem('xmasYtOff'); } catch (e) { return false; } }
  function save() { try { if (on) sessionStorage.removeItem('xmasYtOff'); else sessionStorage.setItem('xmasYtOff', 1); } catch (e) {} }
  var css = document.createElement('style');
  css.textContent = '#ytTab{position:fixed;right:10px;top:52px;z-index:99996;font:700 15px system-ui,sans-serif;color:#fff7df;text-align:right}#ytTab[hidden]{display:none}html:has(#xi.xwait) #ytTab{z-index:100000}#ytTab>button{all:unset;box-sizing:border-box;cursor:pointer;padding:7px 14px;border-radius:999px;border:1px solid #fff7df66;background:#1d5a43;white-space:nowrap;line-height:1.2}#ytTab.off>button{background:#2a2f2dee;color:#fff9}#ytTab.bad>button{background:#b3282d;color:#fff}' +
    '#ytTab .more{display:none;position:absolute;right:0;top:100%;padding-top:6px}#ytTab:hover .more,#ytTab.open .more,#ytTab.say .more{display:block}#ytTab .in{display:flex;align-items:center;gap:10px;white-space:nowrap;padding:8px 14px;border-radius:12px;background:#0b241bf2;border:1px solid #fff7df33}#ytTab input{width:150px;margin:0;accent-color:#e8c47c}';
  document.head.appendChild(css);
  var tab = document.createElement('div'); tab.id = 'ytTab'; tab.hidden = true;
  tab.innerHTML = '<button type="button"></button><div class="more"><div class="in"><span></span><input type="range" min="0" max="100" aria-label="배경음악 음량"></div></div>';
  var btn = tab.firstChild, word = tab.querySelector('.in span'), bar = tab.querySelector('input'), openT = 0; bar.value = vol;
  function flash() { tab.classList.add('open'); clearTimeout(openT); openT = setTimeout(function () { tab.classList.remove('open'); }, 2500); }
  function alive() { return Date.now() - seen < 3000; }
  function press() {
    if (alive()) on = !on; else { on = true; openWin(); } // no window yet, or it was closed
    save(); flash(); tick();
  }
  function openWin() {
      opened = tried = Date.now();
      var w = window.open('/bgm.html', 'xmasBgm', 'popup,width=440,height=400,left=' + Math.max(0, screen.availWidth - 460) + ',top=' + Math.max(0, screen.availHeight - 480));
      blocked = !w;
  }
  var tried = 0;
  function first(e) { // the first click or key of a visit starts the music; a blocked window is tried again on the next one
    if (!on || alive() || (tried && !blocked) || (was() && Date.now() - t0 < 3000) || (e.type === 'keydown' && (e.repeat || /^(Escape|Shift|Control|Alt|Meta|m|M|ㅡ)$/.test(e.key))) || tab.contains(e.target)) return;
    openWin(); tick();
  }
  addEventListener('click', first, true); addEventListener('keydown', first, true);
  btn.onclick = function () { btn.blur(); press(); };
  bar.oninput = function () { vol = +bar.value; set('xmasYtVol', vol); tick(); }; bar.onchange = function () { bar.blur(); };
  function key(e) { if (/^(m|M|ㅡ)$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || '') && !tab.hidden) press(); }
  document.addEventListener('keydown', key);
  document.addEventListener('load', function (e) { // the pages on top (game.js): M works there too
    if (e.target.tagName === 'IFRAME') try { e.target.contentWindow.addEventListener('keydown', key); e.target.contentWindow.addEventListener('click', first, true); e.target.contentWindow.addEventListener('keydown', first, true); } catch (x) {}
  }, true);
  ch.onmessage = function (e) { if (e.data.from === 'key') { document.dispatchEvent(new KeyboardEvent('keydown', {key: e.data.key, bubbles: true, cancelable: true})); return; } // pressed while the music window was in front
    if (e.data.from === 'player' && e.data.v !== 2) ch.postMessage({from: 'host', close: true}); /* a window left open from before the playlist */ else if (e.data.from === 'player') { seen = Date.now(); info = e.data; blocked = false; opened = 0; set2(true); } };
  function set2(v) { try { if (v) sessionStorage.setItem('xmasYtOpen', 1); else sessionStorage.removeItem('xmasYtOpen'); } catch (e) {} }
  function was() { try { return !!sessionStorage.getItem('xmasYtOpen'); } catch (e) { return false; } }
  var t0 = Date.now();
  // the roulette with SHIFT and 절대권력, 퀴즈, 사진 맞추기, 타자 배틀, 투표 and 게임 설명; also 핀볼 until 추첨 시작 is pressed (__bgmBusy in pinball-win.js); never 랜덤게임, a pinball draw, 영상 or the opening (user, 12/25)
  var PLAYS = /^\/(quiz|photo|typing|pinball|vote|stack)(\.html)?$/;
  function free() {
    if (!(window.xmasMusic && window.xmasMusic.free && window.xmasMusic.free())) return false;
    var f = document.querySelector('#xgOv iframe');
    try { return !f || PLAYS.test(new URL(f.src, location.href).pathname); } catch (e) { return false; }
  }
  function tick() {
    var f = free(), a = alive(), wait = Date.now() - Math.max(opened, t0) < 8000, lost = !a && !wait && was() && on;
    ch.postMessage({from: 'host', on: on, want: f, vol: performance.now() < (window.__xmasDuck || 0) ? Math.round(vol * 0.25) : vol, /* quieter during 짜라란~ (intro.js) */ hidden: document.hidden});
    var bad = blocked || lost || (a && on && (info.bad || info.ask)), up = a && on && info.ok, t = bad ? '⚠️ 배경음악' : up ? '🎵 배경음악 켜짐' : on && (a || (opened && wait)) ? '⏳ 배경음악 연결 중' : on ? '▶ 화면을 누르면 배경음악 시작' : '🔇 배경음악 꺼짐';
    var w = blocked ? '음악 창이 막혔어요. 주소창 오른쪽에서 팝업을 허용해 주세요' : lost ? '음악 창이 닫혔어요. 눌러서 다시 열기' : !a ? (opened && wait ? '음악 창 여는 중…' : on ? '화면을 한 번 누르면 켜져요' : '누르면 켜져요 (M)') :
      !on ? '누르면 켜져요 (M)' : info.ask ? '음악 창에서 ▶를 한 번 눌러 주세요' : info.bad ? '음악이 멈췄어요. 다시 연결 중' : '음량';
    tab.hidden = !f; tab.classList.toggle('bad', bad); tab.classList.toggle('off', !bad && !up); tab.classList.toggle('say', blocked || !!(a && on && info.ask)); if (f) place(); bar.style.display = a && on ? '' : 'none';
    if (btn.textContent !== t) btn.textContent = t; if (word.textContent !== w) word.textContent = w;
  }
  // top right, just below or beside what the page on screen already has there
  var placed = 0;
  function place() {
    if (Date.now() - placed < 600) return; placed = Date.now();
    var d = document, o = document.querySelector('#xgOv iframe'), W = innerWidth; try { if (o) d = o.contentDocument || d; } catch (e) {}
    var w = btn.offsetWidth, h = btn.offsetHeight, side = 0, busy = [];
    d.querySelectorAll('button,a,aside,.panel').forEach(function (x) {
      if (tab.contains(x)) return; var b = x.getBoundingClientRect(); if (!b.width || !b.height || b.top > 200 || d.defaultView.getComputedStyle(x).visibility === 'hidden') return;
      if (x.tagName === 'ASIDE') { if (b.right > W - w - 20 && b.left > W / 2) side = W - b.left; } else busy.push(b);
    });
    var right = side + 10, y = 10;
    for (; y < 170; y += 2) if (!busy.some(function (b) { return b.right > W - right - w - 8 && b.left < W - right + 8 && b.bottom > y - 5 && b.top < y + h + 5; })) break;
    tab.style.right = right + 'px'; tab.style.top = y + 'px';
  }
  function boot() { document.body.append(tab); setInterval(tick, 200); }
  if (document.body) boot(); else addEventListener('DOMContentLoaded', boot);
  window.__ytBgm = {state: function () { return {alive: alive(), on: on, free: free(), info: info}; }};
})();
