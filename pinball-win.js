/* Pinball: the full-screen buttons (below), and the winners popup (user, 12/24: "엄청 크게"): nearly fills the screen, all winners at once without scrolling. Added to pinball.html by site-build.mjs. */
(function () {
  var st = document.createElement('style');
  st.textContent = '#win .card{box-sizing:border-box;width:96vw;max-width:none;height:95vh;height:95dvh;max-height:none;display:flex;flex-direction:column;padding:2.5vh 2vw;overflow:hidden}' +
    '#win .card h1{font-size:min(8vh,6.2vw);line-height:1.2;margin:0;white-space:nowrap}' +
    '#winList{list-style:none;margin:1.5vh 0;padding:0;flex:1;min-height:0;display:grid;align-items:center;justify-items:center;overflow:hidden}' +
    '#winList li{display:flex;align-items:center;justify-content:center;line-height:1.15;white-space:nowrap;margin:0}' +
    '#winList li span{margin:0}#winList li img{border-radius:50%;border:solid #f6d77b;box-sizing:border-box;object-fit:cover}' +
    '#win #closeWin{font-size:min(3.6vh,5vw);padding:1.6vh}';
  document.head.appendChild(st);
  window.fitWinners = function () {
    var wl = document.getElementById('winList'), li = [].slice.call(wl.children), n = li.length, W = wl.clientWidth, H = wl.clientHeight;
    if (!n || !W) return;
    var L = Math.max.apply(null, li.map(function (l) { return l.querySelector('b').textContent.length; }).concat(2)), best = {u: 0};
    for (var c = 1; c <= n; c++) { // rank, face and name in a row, or on top of each other: whichever gets bigger
      var w = W / c, h = H / Math.ceil(n / c), row = Math.min(h / 0.9, w / (1.5 + 0.5 * L)), col = Math.min(h / 1.72, w / Math.max(0.95, 0.5 * L + 0.1));
      if (row > best.u) best = {u: row, c: c}; if (col > best.u) best = {u: col, c: c, col: true};
    }
    var u = best.u; wl.style.gridTemplateColumns = 'repeat(' + best.c + ',1fr)'; wl.style.gridAutoRows = '1fr';
    li.forEach(function (l) {
      var im = l.querySelector('img');
      l.style.flexDirection = best.col ? 'column' : 'row'; l.style.gap = (best.col ? 0.02 : 0.08) * u + 'px';
      l.firstChild.style.fontSize = 0.2 * u + 'px'; l.querySelector('b').style.fontSize = 0.48 * u + 'px';
      if (im) { im.style.width = im.style.height = 0.8 * u + 'px'; im.style.borderWidth = Math.max(2, 0.015 * u) + 'px'; }
    });
  };
  addEventListener('resize', window.fitWinners);
  // from 추첨 시작 until the last ball is in and the winners popup is closed: the background music (yt-bgm.js) stays silent (user, 12/25)
  window.__bgmBusy = function () { return (running && marbles.length > 0) || !document.getElementById('win').classList.contains('hidden'); };

  // full screen (side panel hidden): the board is clean, and three buttons come up when the mouse goes to the top left corner, or on a tap there (user, 12/25):
  // back to the roulette, start the draw, and the 스페셜 디럭스 switch. The last two press the page's own buttons, so both places always agree.
  var aside = document.querySelector('aside'), crazy = document.getElementById('crazyBtn'), bar = document.createElement('div'), sure = 0, off = 0, wake = 0;
  bar.id = 'sideFix';
  st.textContent += '#sideFix{display:none;position:fixed;left:8px;top:10px;z-index:8;flex-direction:column;gap:8px;align-items:stretch;opacity:0;visibility:hidden;pointer-events:none;transition:opacity .18s,visibility .18s}' +
    '#sideFix.show{opacity:1;visibility:visible}#sideFix.live{pointer-events:auto}' +
    '#sideFix button{width:100%;margin:0;padding:10px 14px;font-size:18px;line-height:1.25;white-space:nowrap;background:#0f2a1f;box-shadow:0 3px 14px rgba(0,0,0,.5)}#sideFix button.on,#sideFix button.sure{background:#b3282d}';
  function btn(f) { var b = document.createElement('button'); b.type = 'button'; b.onclick = function () { b.blur(); f(); }; bar.appendChild(b); return b; }
  var back = btn(function () { if (window.parent !== window) window.parent.postMessage('xmasRaceClose', location.origin); else location.href = '/'; });
  var go = btn(function () { // a running draw is only thrown away on the second press
    if (running && marbles.length && !winShown && !sure) { sure = setTimeout(function () { sure = 0; place(); }, 3500); place(); return; }
    clearTimeout(sure); sure = 0; document.getElementById('goBtn').click(); place();
  });
  var mode = btn(function () { crazy.click(); });
  back.textContent = '← 룰렛으로';
  document.body.appendChild(bar);
  function place() {
    var on = crazy.classList.contains('red');
    bar.style.display = getComputedStyle(aside).display === 'none' ? 'flex' : 'none';
    go.innerHTML = sure ? '다시 시작?<br>한 번 더 누르기' : '추첨 시작 ▶'; go.className = sure ? 'sure' : '';
    mode.innerHTML = '스페셜 디럭스<br>' + (on ? '✨ 켜짐' : '꺼짐'); mode.className = on ? 'on' : '';
  }
  function hide() { off = 0; if (sure) return leave(500); clearTimeout(wake); wake = 0; bar.classList.remove('show', 'live'); }
  function leave(ms) { if (!off) off = setTimeout(hide, ms); }
  function show() { clearTimeout(off); off = 0; bar.classList.add('show'); }
  function corner(e) {
    var r = bar.getBoundingClientRect(), up = bar.classList.contains('show');
    return e.clientX < Math.max(240, innerWidth * 0.16, up ? r.right + 40 : 0) && e.clientY < Math.max(240, innerHeight * 0.3, up ? r.bottom + 40 : 0);
  }
  addEventListener('pointermove', function (e) { if (e.pointerType === 'touch') return; if (corner(e)) { show(); bar.classList.add('live'); } else leave(700); }, true);
  document.documentElement.addEventListener('mouseleave', function () { leave(700); });
  addEventListener('pointerup', function (e) { // touch: the tap that brings the buttons up must not press one of them
    if (e.pointerType !== 'touch') return;
    if (corner(e)) { show(); leave(5000); if (!wake) wake = setTimeout(function () { bar.classList.add('live'); }, 400); } else { clearTimeout(off); off = 0; leave(300); }
  }, true);
  new MutationObserver(place).observe(document.body, {attributes: true, attributeFilter: ['class']});
  new MutationObserver(place).observe(crazy, {attributes: true, childList: true}); addEventListener('resize', place); place();
})();
