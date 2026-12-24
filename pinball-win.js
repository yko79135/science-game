/* Pinball: a way back that is always on screen (below), and the winners popup (user, 12/24: "엄청 크게"): nearly fills the screen, all winners at once without scrolling. Added to pinball.html by site-build.mjs. */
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

  // while the side panel is hidden, three small buttons stay beside the board, in every view and also during a draw (user, 12/24):
  // back to the roulette, start the draw, and the 스페셜 디럭스 switch. The last two press the page's own buttons, so both places always agree.
  var stage = document.getElementById('stage'), aside = document.querySelector('aside'), crazy = document.getElementById('crazyBtn'), bar = document.createElement('div'), sure = 0;
  bar.id = 'sideFix';
  st.textContent += '#sideFix{display:none;position:fixed;left:8px;top:10px;z-index:8;flex-direction:column;gap:8px;align-items:stretch}' +
    '#sideFix button{width:100%;margin:0;padding:8px 10px;font-size:16px;line-height:1.25;white-space:nowrap;background:#0f2a1f}#sideFix button.on,#sideFix button.sure{background:#b3282d}';
  function btn(f) { var b = document.createElement('button'); b.type = 'button'; b.onclick = function () { b.blur(); f(); }; bar.appendChild(b); return b; }
  var back = btn(function () { if (window.parent !== window) window.parent.postMessage('xmasRaceClose', location.origin); else location.href = '/'; });
  var go = btn(function () { // a running draw is only thrown away on the second press
    if (running && marbles.length && !winShown && !sure) { sure = setTimeout(function () { sure = 0; place(); }, 3500); place(); return; }
    clearTimeout(sure); sure = 0; document.getElementById('goBtn').click(); place();
  });
  var mode = btn(function () { crazy.click(); });
  document.body.appendChild(bar);
  function place() { // one line each, or short two-line labels where the edge is narrow
    var hidden = getComputedStyle(aside).display === 'none', room = stage.getBoundingClientRect().left - 14, on = crazy.classList.contains('red');
    bar.style.display = hidden ? 'flex' : 'none'; if (!hidden) return;
    function label(two) {
      back.innerHTML = two ? '←<br>룰렛' : '← 룰렛으로';
      go.innerHTML = sure ? (two ? '한 번<br>더!' : '다시 시작?<br>한 번 더 누르기') : two ? '추첨<br>시작' : '추첨 시작 ▶';
      mode.innerHTML = two ? '디럭스<br>' + (on ? '켜짐' : '꺼짐') : '스페셜 디럭스<br>' + (on ? '✨ 켜짐' : '꺼짐');
    }
    go.className = sure ? 'sure' : ''; mode.className = on ? 'on' : ''; bar.style.width = 'auto';
    bar.style.setProperty('font-size', '16px'); [back, go, mode].forEach(function (b) { b.style.fontSize = '16px'; b.style.padding = '8px 10px'; });
    label(false); if (bar.offsetWidth > room) label(true);
    if (bar.offsetWidth > room) [back, go, mode].forEach(function (b) { b.style.fontSize = '13px'; b.style.padding = '7px 5px'; });
  }
  new ResizeObserver(place).observe(stage); new MutationObserver(place).observe(document.body, {attributes: true, attributeFilter: ['class']});
  new MutationObserver(place).observe(crazy, {attributes: true, childList: true}); addEventListener('resize', place); place();
})();
