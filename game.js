/* 랜덤게임 hook: when the roulette lands on '랜덤게임', offer a big button that opens /race.html in a fullscreen overlay. */
(function () {
  if (window.__xmasGameHook) return; window.__xmasGameHook = 1;
  var css = document.createElement('style');
  css.textContent = '#xgBtn{position:fixed;left:50%;bottom:6vh;transform:translateX(-50%);z-index:99990;font:900 clamp(22px,5vh,64px) system-ui,sans-serif;padding:2vh 4vw;border:0;border-radius:999px;background:linear-gradient(#ffdf7e,#e9a92f);color:#3a1d05;box-shadow:0 0 0 .6vh #fff8,0 1.5vh 4vh #0008;cursor:pointer;animation:xgP 1s ease-in-out infinite}@keyframes xgP{50%{transform:translateX(-50%) scale(1.07)}}#xgBtn small{display:block;font-size:.45em;font-weight:800;opacity:.75}#xgX{position:absolute;right:-1.2vh;top:-1.2vh;width:4.5vh;height:4.5vh;border-radius:50%;border:0;background:#0009;color:#fff;font:900 2.4vh system-ui;cursor:pointer}#xgOv{position:fixed;inset:0;z-index:99995;background:#000}#xgOv iframe{width:100%;height:100%;border:0}#xgClose{position:fixed;left:1.5vh;top:1.5vh;z-index:99996;font:900 clamp(14px,2.4vh,30px) system-ui;padding:1vh 2vh;border-radius:999px;border:2px solid #fff6;background:#0007;color:#fff;cursor:pointer}';
  document.head.appendChild(css);
  function open() {
    hideBtn(); if (document.getElementById('xgOv')) return;
    var ov = document.createElement('div'); ov.id = 'xgOv';
    ov.innerHTML = '<iframe src="/race.html?embed=1" allow="autoplay; fullscreen"></iframe>';
    document.body.appendChild(ov);
    setTimeout(function () { try { ov.querySelector('iframe').focus(); } catch (e) {} }, 300);
  }
  function close() { var ov = document.getElementById('xgOv'); if (ov) ov.remove(); }
  function hideBtn() { var b = document.getElementById('xgBtn'); if (b) b.remove(); }
  function showBtn() {
    if (document.getElementById('xgBtn') || document.getElementById('xgOv')) return;
    var b = document.createElement('button'); b.id = 'xgBtn';
    b.innerHTML = '🎲 랜덤게임 시작! <small>썰매 · 낙타 · 순록 · 카레이싱 · 펜싱 · 눈싸움</small><span id="xgX" title="닫기">✕</span>';
    b.onclick = function (e) { if (e.target.id === 'xgX') { e.stopPropagation(); hideBtn(); return; } open(); };
    document.body.appendChild(b);
  }
  window.addEventListener('message', function (e) { if (e.data === 'xmasRaceClose') close(); });
  window.xmasRandomGame = open;
  function count() { var h = document.getElementById('history'); return h ? (h.textContent.match(/랜덤게임/g) || []).length : 0; }
  var seen = -1;
  function check() {
    var n = count();
    if (seen >= 0 && n > seen) setTimeout(showBtn, 900);
    seen = n;
  }
  function boot() {
    var h = document.getElementById('history');
    if (!h) { setTimeout(boot, 500); return; }
    seen = count();
    new MutationObserver(check).observe(h, {childList: true, subtree: true, characterData: true});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
