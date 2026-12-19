/* When the roulette lands on 랜덤게임 / 퀴즈 / 사진 맞추기, open that game full screen right away (iframe overlay). */
(function () {
  if (window.__xmasGameHook) return; window.__xmasGameHook = 1;
  var GAMES = [['랜덤게임', '/race.html'], ['퀴즈', '/quiz.html'], ['사진 맞추기', '/photo.html']];
  var css = document.createElement('style');
  css.textContent = '#xgOv{position:fixed;inset:0;z-index:99995;background:#000;animation:xgIn .45s ease-out}@keyframes xgIn{from{opacity:0;transform:scale(1.04)}}#xgOv iframe{width:100%;height:100%;border:0}';
  document.head.appendChild(css);
  function open(url) {
    close();
    var ov = document.createElement('div'); ov.id = 'xgOv';
    ov.innerHTML = '<iframe allow="autoplay; fullscreen"></iframe>';
    ov.firstChild.src = url + '?embed=1';
    document.body.appendChild(ov);
    setTimeout(function () { try { ov.firstChild.focus(); } catch (e) {} }, 300);
  }
  function close() { var ov = document.getElementById('xgOv'); if (ov) ov.remove(); }
  window.addEventListener('message', function (e) { if (e.data === 'xmasRaceClose') close(); });
  window.xmasOpenGame = function (name) { GAMES.forEach(function (gm) { if (gm[0] === name) open(gm[1]); }); };
  function counts() { var h = document.getElementById('history'), s = h ? h.textContent : ''; return GAMES.map(function (gm) { return s.split(gm[0]).length - 1; }); }
  var seen = null, timer = 0;
  function check() {
    var n = counts();
    if (seen) for (var i = 0; i < n.length; i++) if (n[i] > seen[i]) { clearTimeout(timer); timer = setTimeout(open.bind(null, GAMES[i][1]), 1800); break; }
    seen = n;
  }
  function boot() {
    var h = document.getElementById('history');
    if (!h) { setTimeout(boot, 500); return; }
    seen = counts();
    new MutationObserver(check).observe(h, {childList: true, subtree: true, characterData: true});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
