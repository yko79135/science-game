/* Full-screen pages on top of the roulette page (iframe overlay).
   - The roulette landing on 랜덤게임 / 퀴즈 / 사진 맞추기 / 타자 배틀 opens that game right away.
   - The 핀볼 and 투표 tabs open here too instead of leaving the page, so the music never has to stop and start again. */
(function () {
  if (window.__xmasGameHook) return; window.__xmasGameHook = 1;
  var GAMES = [['랜덤게임', '/race.html'], ['퀴즈', '/quiz.html'], ['사진 맞추기', '/photo.html'], ['타자 배틀', '/typing.html']];
  var TABS = {pinball: '/pinball.html', vote: '/vote.html'};
  var css = document.createElement('style');
  css.textContent = '#xgOv{position:fixed;inset:0;z-index:99995;background:#102b25;animation:xgIn .45s ease-out}@keyframes xgIn{from{opacity:0;transform:scale(1.04)}}#xgOv iframe{width:100%;height:100%;border:0}.xgOpen{overflow:hidden}.xgOpen #snow{display:none}' +
    '@media (min-width:900px) and (min-aspect-ratio:5/4){.legend:has(>:nth-child(7)){gap:.95vh!important}.legend:has(>:nth-child(7)) div{font-size:2.6vh!important;line-height:1.15!important}}'; // seven rows must fit in the panel
  document.head.appendChild(css);
  function pw() { try { return localStorage.getItem('xmasPw'); } catch (e) { return null; } }
  var pw0 = null;
  function open(url) {
    remove(); pw0 = pw();
    var ov = document.createElement('div'); ov.id = 'xgOv';
    ov.innerHTML = '<iframe allow="autoplay; fullscreen"></iframe>';
    var f = ov.firstChild; f.src = url + '?embed=1';
    // a page that goes back to the roulette by itself must not show a second roulette inside this one
    f.addEventListener('load', function () { try { var p = f.contentWindow.location.pathname; if (p === '/' || p === '/index.html') close(); } catch (e) {} });
    document.body.appendChild(ov); release(); document.documentElement.classList.add('xgOpen');
    if (!(window.history.state && window.history.state.xg)) try { window.history.pushState({xg: 1}, ''); } catch (e) {} // the browser's back button closes the overlay
    setTimeout(function () { try { f.focus(); } catch (e) {} }, 300);
  }
  function remove() {
    var ov = document.getElementById('xgOv'); if (!ov) return false;
    ov.remove(); document.documentElement.classList.remove('xgOpen'); return true;
  }
  function close() {
    if (!remove()) return;
    if (window.history.state && window.history.state.xg) try { window.history.replaceState(null, ''); } catch (e) {}
    if (pw() && pw() !== pw0) location.reload(); // faces were unlocked in there: the roulette page reads the password at load
  }
  window.addEventListener('popstate', close);
  window.addEventListener('message', function (e) { if (e.origin === location.origin && e.data === 'xmasRaceClose') close(); });
  window.xmasOpenGame = function (name) { GAMES.forEach(function (gm) { if (gm[0] === name) open(gm[1]); }); };
  // From the moment the wheel stops until the page or window appears, the wheel cannot be spun again (user).
  // lock() is the roulette page's own function: it blocks SPIN (and 관리자 미리보기) the way a running spin does.
  var held = false, holdT = 0, timer = 0;
  function hold(ms) {
    clearTimeout(holdT); held = true; lock(true); holdT = setTimeout(release, ms);
    if (document.activeElement) document.activeElement.blur(); // so Enter or Space cannot press SPIN behind the window either
  }
  function release() { clearTimeout(holdT); if (held) { held = false; lock(false); } }
  function check() { // a spin has ended: its result is the first line of #history
    var got = (document.getElementById('history').textContent || '').split('\n')[0].split(' · ')[1];
    if (got === 'SHIFT' || got === '절대권력') hold(1500); // shift.js opens its window after 1.2 s
    GAMES.forEach(function (gm) { if (gm[0] === got) { hold(4000); clearTimeout(timer); timer = setTimeout(open.bind(null, gm[1]), 1800); } });
  }
  function boot() {
    var h = document.getElementById('history');
    if (!h) { setTimeout(boot, 500); return; }
    Object.keys(TABS).forEach(function (id) { var b = document.getElementById(id); if (b) b.onclick = function () { clearTimeout(timer); open(TABS[id]); }; });
    // 🎁 게임 설명 (slides), 🎬 영상 and ⌨️ 타자 배틀 next to the other tabs (not on admin.html)
    var last = document.getElementById('vote') || document.getElementById('pinball');
    if (last && !window.__xmasTest) [['typing', '⌨️ 타자 배틀', function () { open('/typing.html'); }], ['film', '🎬 영상', function () { if (window.xmasPlayVideo) window.xmasPlayVideo(); }], ['rules', '🎁 게임 설명', function () { open('/stack.html'); }]].forEach(function (t) {
      var b = document.createElement('button'); b.id = t[0]; b.type = 'button'; b.className = last.className; b.textContent = t[1];
      b.onclick = function () { clearTimeout(timer); release(); b.blur(); t[2](); }; last.insertAdjacentElement('afterend', b);
    });
    new MutationObserver(check).observe(h, {childList: true, subtree: true, characterData: true});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
