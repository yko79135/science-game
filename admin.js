/* 관리자 미리보기: pick what the wheel lands on; from there everything runs exactly like a real spin. */
(function () {
  var T = window.__xmasTest, want = null, wheel = data.random; // data, spin, busy: the roulette page's own script
  window.__xmasPick = function (ss) { // called by spin() in place of its random number
    var s = want && ss.find(function (x) { return x.n === want; }); want = null;
    return s ? (s.a + s.b) / 2 : Math.random() * Math.PI * 2;
  };
  var RACE = [['sled', '🛷 썰매'], ['fence', '🤺 펜싱'], ['snow', '☃️ 눈싸움'], ['skate', '⛸️ 스케이트'], ['ski', '🎿 스키점프']];
  var css = document.createElement('style');
  css.textContent = '#random,#battle,#pinball,#vote,#admin{display:none!important}#adm{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;align-items:center;flex:1;margin:0 14px;font-size:15px}#adm button{padding:7px 12px;font-size:15px;border-radius:9px}#adm i{flex-basis:100%;height:0}#adm span{opacity:.85;font-weight:700}#adm .g{background:#ffffff18;color:#fff7df;border:1px solid #ffffff50}';
  document.head.appendChild(css);
  var bar = document.createElement('div'); bar.id = 'adm';
  function label(t) { var e = document.createElement('span'); e.textContent = t; bar.append(e); }
  function button(t, name, game, cls) {
    var b = document.createElement('button'); b.textContent = t; if (cls) b.className = cls;
    b.onclick = function () { if (busy) return; want = name; T.game = game || 'random'; spin(); }; bar.append(b);
  }
  label('걸릴 항목:'); wheel.forEach(function (x) { button(x.n, x.n); });
  if (wheel.some(function (x) { return x.n === '랜덤게임'; })) {
    bar.append(document.createElement('i')); label('랜덤게임 종목:');
    RACE.forEach(function (r) { button(r[1], '랜덤게임', r[0], 'g'); });
  }
  var h = document.querySelector('header'); h.firstElementChild.textContent = '🧪 관리자 미리보기'; h.insertBefore(bar, h.lastElementChild);
  document.getElementById('spin').addEventListener('click', function () { T.game = 'random'; }, true);
})();
