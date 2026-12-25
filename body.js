/* Painted, jointed bodies for the little people in 랜덤게임 (race.html) and the opening (intro.js).
   art/sp-body.webp = parts painted with ChatGPT; one row per outfit, columns: torso, upper arm, forearm + mitten, thigh, shin, boot.
   Lengths are in the caller's unit u; parts hang from their joint and are turned along the bone. */
(function () {
  var ROW = {red: 0, blue: 1, fence: 2, green: 3, gold: 4, brown: 5, cream: 6, purple: 7}, COL = {torso: 0, arm: 1, fore: 2, thigh: 3, shin: 4, boot: 5};
  var M = [[[0,0,225,288],[231,0,130,187],[365,0,127,275],[496,0,135,242],[635,0,129,164],[768,0,181,132]],[[0,292,226,298],[231,292,130,191],[365,292,127,277],[496,292,134,243],[635,292,129,161],[768,292,181,136]],[[0,594,227,305],[231,594,127,245],[365,594,123,267],[496,594,134,242],[635,594,122,174],[768,594,177,97]],[[0,903,225,288],[231,903,130,187],[365,903,127,275],[496,903,135,242],[635,903,129,164],[768,903,181,132]],[[0,1195,225,288],[231,1195,130,187],[365,1195,127,275],[496,1195,135,242],[635,1195,129,164],[768,1195,181,132]],[[0,1487,225,288],[231,1487,130,187],[365,1487,127,275],[496,1487,135,242],[635,1487,129,164],[768,1487,181,132]],[[0,1779,225,288],[231,1779,130,187],[365,1779,127,275],[496,1779,135,242],[635,1779,129,164],[768,1779,181,132]],[[0,2071,225,288],[231,2071,130,187],[365,2071,127,275],[496,2071,135,242],[635,2071,129,164],[768,2071,181,132]]];
  // width, and how far the picture reaches past the upper and lower joint
  var SIZE = {arm: [0.22, 0.09, 0.05], fore: [0.2, 0.08, 0.13], thigh: [0.235, 0.09, 0.09], shin: [0.205, 0.08, 0.05]};
  var im = new Image(), ok = false; im.onload = function () { ok = true; }; im.src = '/art/sp-body.webp';
  // one person's own party outfit (12/25): the green elf dress and the hair ribbon, drawn by art/sp-elf.webp (500 px = 1 unit)
  var WEARS = {'오민진': 'elf'}, elf = new Image(), elfOk = false, wait = [];
  var E = {torso: [0, 0, 330, 460], arm: [338, 0, 110, 205], fore: [456, 0, 100, 240], thigh: [564, 0, 118, 245], shin: [690, 0, 103, 190], boot: [801, 0, 180, 133], bow: [989, 0, 300, 230]};
  elf.onload = function () { elfOk = true; wait.forEach(function (f) { f(); }); wait = []; }; elf.src = '/art/sp-elf.webp';
  function put(g, v, part, x, y, w, h) { if (v === 'elf' && elfOk) { var e = E[part]; g.drawImage(elf, e[0], e[1], e[2], e[3], x, y, w, h); return; } var m = M[ROW[v] || 0][COL[part]]; g.drawImage(im, m[0], m[1], m[2], m[3], x, y, w, h); }
  function ik(x1, y1, x2, y2, a, b, bend) { var dx = x2 - x1, dy = y2 - y1, d = Math.max(Math.abs(a - b) + 0.01, Math.min(Math.hypot(dx, dy), a + b - 0.002)), q = Math.atan2(dy, dx), c = Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d)))) * bend; return [x1 + Math.cos(q + c) * a, y1 + Math.sin(q + c) * a, x1 + Math.cos(q) * d, y1 + Math.sin(q) * d]; }
  // the ankle sits inside the boot's shaft: where it is, seen from the middle of the sole
  function ankle(shoe) { return shoe === 'fence' ? [-0.027, -0.105] : [-0.006, -0.17]; }
  // elbow and hand for an arm of a body that faces right. trail = the arm on the trailing side (the near one, in front of the body). The chest is painted from the front,
  // so an elbow never cuts across it, and a forearm only folds forward, the way real elbows do.
  function elbow(x1, y1, x2, y2, trail) {
    var L = 0.27, dx = x2 - x1, dy = y2 - y1, q = Math.atan2(dy, dx), c = Math.min(1.1, Math.acos(Math.min(Math.hypot(dx, dy) || 0.001, L * 2 - 0.002) / 2 / L)), up = trail && dx < 0 && dy < 0.05, a = q + (up ? -c : c), lo = -1.75, hi = 2.7;
    if (up) { if (a < -Math.PI) a += 2 * Math.PI; } else if (!trail) a = Math.max(lo, Math.min(hi, a));
    var ex = x1 + Math.cos(a) * L, ey = y1 + Math.sin(a) * L, b = Math.atan2(y2 - ey, x2 - ex);
    if (!trail && (b > a + 0.05 || b < -2.2)) b = a < 0 && Math.abs(b) > 2.2 ? -2 : a; // it would fold the wrong way: keep the arm straight
    return [ex, ey, ex + Math.cos(b) * L, ey + Math.sin(b) * L];
  }
  window.xmasBody = {
    wears: function (name) { return elfOk && WEARS[name] || ''; },
    ribbon: function (c, name, mirror) { // ties the ribbon into the hair of a finished face picture
      if (!WEARS[name]) return; var f = function () { var g = c.getContext('2d'), k = c.width / 200, e = E.bow; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.scale(k, k); if (mirror) { g.translate(200, 0); g.scale(-1, 1); } g.translate(70, 35); g.rotate(-0.42); g.drawImage(elf, e[0], e[1], e[2], e[3], -44, -25, 88, 67); g.restore(); };
      if (elfOk) f(); else wait.push(f);
    },
    arm: function (g, u, v, x1, y1, x2, y2, trail) { var j = elbow(x1, y1, x2, y2, trail); this.bone(g, u, v, 'arm', x1, y1, j[0], j[1]); this.bone(g, u, v, 'fore', j[0], j[1], j[2], j[3]); return j; },
    // hip joint (x, y), foot = [x, y of the sole, turn], thigh and shin length; the boot always stays on the end of the shin. Returns where the boot was put
    leg: function (g, u, v, shoe, x, y, f, a, b) {
      var k = ankle(shoe), r = f[2] || 0, j, c, s, most = !f[2] && f[1] > -0.04 ? 1.3 : 0.8; // a foot on the ground stays flat as long as it can
      for (var n = 0; n < 3; n++) {
        c = Math.cos(r); s = Math.sin(r); j = ik(x, y, f[0] + k[0] * c - k[1] * s, f[1] + k[0] * s + k[1] * c, a, b, -1);
        var e = Math.atan2(j[3] - j[1], j[2] - j[0]) - Math.PI / 2 - r; e = Math.atan2(Math.sin(e), Math.cos(e)); if (Math.abs(e) <= most) break;
        r += e - (e > 0 ? most : -most); // an ankle only bends so far: the foot tips with the leg
      }
      c = Math.cos(r); s = Math.sin(r); var o = [j[2] - k[0] * c + k[1] * s, j[3] - k[0] * s - k[1] * c, r];
      this.bone(g, u, v, 'thigh', x, y, j[0], j[1]); this.bone(g, u, v, 'shin', j[0], j[1], j[2], j[3]);
      g.save(); g.translate(o[0] * u, o[1] * u); g.rotate(r); this.boot(g, u, shoe); g.restore(); return o;
    },
    // a whole standing figure without a head, facing right, feet at y = 0. o: {hip, feet: [[x, y], [x, y]], hand: [x, y], back: [x, y], held: function drawn between the arms}
    figure: function (g, u, v, o) {
      [[0.09, o.feet[1]], [-0.09, o.feet[0]]].forEach(function (f) { xmasBody.leg(g, u, v, v, f[0], -o.hip, [f[1][0], f[1][1] - 0.03], 0.24, 0.2); });
      g.save(); g.translate(0, -o.hip * u); xmasBody.arm(g, u, v, 0.2, -0.38, o.hand[0], o.hand[1]); xmasBody.torso(g, u, v); // the leading arm is the far one
      if (o.held) o.held(); xmasBody.arm(g, u, v, -0.19, -0.38, o.back[0], o.back[1], 1); g.restore();
    },
    ready: function () { return ok; },
    colors: ['red', 'blue', 'green', 'gold', 'purple', 'cream', 'brown'],
    bone: function (g, u, v, part, x1, y1, x2, y2) { // one part from joint 1 to joint 2
      var s = SIZE[part], L = Math.hypot(x2 - x1, y2 - y1), low = s[2];
      g.save(); g.translate(x1 * u, y1 * u); g.rotate(Math.atan2(y2 - y1, x2 - x1) - Math.PI / 2); put(g, v, part, -s[0] / 2 * u, -s[1] * u, s[0] * u, (L + s[1] + low) * u); g.restore();
    },
    sleeve: function (g, u, v, x1, y1, x2, y2) { // a forearm without its hand, for a hand that holds something
      var pick = v === 'elf' && elfOk, m = pick ? E.fore : M[ROW[v] || 0][COL.fore], s = SIZE.fore, L = Math.hypot(x2 - x1, y2 - y1), h = L + s[1] + s[2], k = 0.71;
      g.save(); g.translate(x1 * u, y1 * u); g.rotate(Math.atan2(y2 - y1, x2 - x1) - Math.PI / 2); g.drawImage(pick ? elf : im, m[0], m[1], m[2], m[3] * k, -s[0] / 2 * u, -s[1] * u, s[0] * u, h * k * u); g.restore();
    },
    torso: function (g, u, v) { if (v === 'elf' && elfOk) put(g, v, 'torso', -0.33 * u, -0.66 * u, 0.66 * u, 0.92 * u); else put(g, v, 'torso', -0.3 * u, -0.66 * u, 0.6 * u, 0.79 * u); }, // origin = hips
    boot: function (g, u, v) { var h = v === 'fence' ? 0.18 : 0.265; put(g, v, 'boot', -0.125 * u, (0.03 - h) * u, 0.36 * u, h * u); // sole at +0.03
      g.strokeStyle = '#0b1026'; g.lineWidth = 0.02 * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(-0.108 * u, (0.035 - h) * u); g.lineTo((v === 'fence' ? 0.05 : 0.082) * u, (0.035 - h) * u); g.stroke(); },
    bust: function (g, v, x, y, w, h) { if (v === 'elf' && elfOk) g.drawImage(elf, 15, 0, 300, 395, x, y, w, h); else put(g, v, 'torso', x, y, w, h); }
  };
})();
