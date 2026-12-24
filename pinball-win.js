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

  // the way back to the roulette stays on screen while the side panel (which has the usual button) is hidden, in every view (user, 12/24)
  var back = document.createElement('button'), stage = document.getElementById('stage'); back.id = 'backFix'; back.type = 'button'; back.title = '룰렛으로 돌아가기';
  st.textContent += '#backFix{display:none;position:fixed;left:8px;top:10px;z-index:8;width:auto;margin:0;padding:8px 10px;font-size:16px;line-height:1.25;background:#0f2a1f}';
  back.onclick = function () { if (window.parent !== window) window.parent.postMessage('xmasRaceClose', location.origin); else location.href = '/'; };
  document.body.appendChild(back);
  function place() { // beside the board: one line, or two lines where the edge is narrow
    var hidden = getComputedStyle(document.querySelector('aside')).display === 'none', room = stage.getBoundingClientRect().left - 14;
    back.style.display = hidden ? 'block' : 'none'; if (!hidden) return;
    back.innerHTML = '← 룰렛으로'; back.style.whiteSpace = 'nowrap'; back.style.fontSize = '16px';
    if (back.offsetWidth > room) back.innerHTML = '←<br>룰렛';
    if (back.offsetWidth > room) back.style.fontSize = '13px';
  }
  new ResizeObserver(place).observe(stage); new MutationObserver(place).observe(document.body, {attributes: true, attributeFilter: ['class']});
  addEventListener('resize', place); place();
})();
