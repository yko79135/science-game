/* Painted, jointed bodies for the little people in 랜덤게임 (race.html) and the opening (intro.js).
   art/sp-body.webp = parts painted with ChatGPT; one row per outfit, columns: torso, upper arm, forearm + mitten, thigh, shin, boot.
   Lengths are in the caller's unit u; parts hang from their joint and are turned along the bone. */
(function () {
  var ROW = {red: 0, blue: 1, fence: 2, green: 3, gold: 4, brown: 5, cream: 6, purple: 7}, COL = {torso: 0, arm: 1, fore: 2, thigh: 3, shin: 4, boot: 5};
  var M = [[[0,0,225,288],[231,0,130,187],[365,0,127,275],[496,0,135,242],[635,0,129,164],[768,0,181,132]],[[0,292,226,298],[231,292,130,191],[365,292,127,277],[496,292,134,243],[635,292,129,161],[768,292,181,136]],[[0,594,227,305],[231,594,127,245],[365,594,123,267],[496,594,134,242],[635,594,122,174],[768,594,177,97]],[[0,903,225,288],[231,903,130,187],[365,903,127,275],[496,903,135,242],[635,903,129,164],[768,903,181,132]],[[0,1195,225,288],[231,1195,130,187],[365,1195,127,275],[496,1195,135,242],[635,1195,129,164],[768,1195,181,132]],[[0,1487,225,288],[231,1487,130,187],[365,1487,127,275],[496,1487,135,242],[635,1487,129,164],[768,1487,181,132]],[[0,1779,225,288],[231,1779,130,187],[365,1779,127,275],[496,1779,135,242],[635,1779,129,164],[768,1779,181,132]],[[0,2071,225,288],[231,2071,130,187],[365,2071,127,275],[496,2071,135,242],[635,2071,129,164],[768,2071,181,132]]];
  // width, and how far the picture reaches past the upper and lower joint
  var SIZE = {arm: [0.22, 0.09, 0.05], fore: [0.2, 0.08, 0.13], thigh: [0.235, 0.09, 0.09], shin: [0.205, 0.08, -0.03]};
  var im = new Image(), ok = false; im.onload = function () { ok = true; }; im.src = '/art/sp-body.webp';
  function put(g, v, part, x, y, w, h) { var m = M[ROW[v] || 0][COL[part]]; g.drawImage(im, m[0], m[1], m[2], m[3], x, y, w, h); }
  function ik(x1, y1, x2, y2, l, bend) { var dx = x2 - x1, dy = y2 - y1, d = Math.min(Math.hypot(dx, dy) || 0.001, l * 2 - 0.002), q = Math.atan2(dy, dx), c = Math.acos(d / 2 / l) * bend; return [x1 + Math.cos(q + c) * l, y1 + Math.sin(q + c) * l, x1 + Math.cos(q) * d, y1 + Math.sin(q) * d]; }
  function two(g, u, v, a, b, x1, y1, x2, y2, l, bend) { var j = ik(x1, y1, x2, y2, l, bend); xmasBody.bone(g, u, v, a, x1, y1, j[0], j[1]); xmasBody.bone(g, u, v, b, j[0], j[1], j[2], j[3]); return j; }
  // elbow and hand for an arm of a body that faces right. far = the arm behind the body. The chest is painted from the front,
  // so an elbow never cuts across it, and a forearm only folds forward, the way real elbows do.
  function elbow(x1, y1, x2, y2, far) {
    var L = 0.27, dx = x2 - x1, dy = y2 - y1, q = Math.atan2(dy, dx), c = Math.min(1.1, Math.acos(Math.min(Math.hypot(dx, dy) || 0.001, L * 2 - 0.002) / 2 / L)), up = far && dx < 0 && dy < 0.05, a = q + (up ? -c : c), lo = -1.75, hi = 2.7;
    if (up) { if (a < -Math.PI) a += 2 * Math.PI; } else if (!far) a = Math.max(lo, Math.min(hi, a));
    var ex = x1 + Math.cos(a) * L, ey = y1 + Math.sin(a) * L, b = Math.atan2(y2 - ey, x2 - ex);
    if (!far && (b > a + 0.05 || b < -2.2)) b = a < 0 && Math.abs(b) > 2.2 ? -2 : a; // it would fold the wrong way: keep the arm straight
    return [ex, ey, ex + Math.cos(b) * L, ey + Math.sin(b) * L];
  }
  window.xmasBody = {
    arm: function (g, u, v, x1, y1, x2, y2, far) { var j = elbow(x1, y1, x2, y2, far); this.bone(g, u, v, 'arm', x1, y1, j[0], j[1]); this.bone(g, u, v, 'fore', j[0], j[1], j[2], j[3]); return j; },
    // a whole standing figure without a head, facing right, feet at y = 0. o: {hip, feet: [[x, y], [x, y]], hand: [x, y], back: [x, y], held: function drawn between the arms}
    figure: function (g, u, v, o) {
      [[-0.09, o.feet[0]], [0.09, o.feet[1]]].forEach(function (f) { var j = two(g, u, v, 'thigh', 'shin', f[0], -o.hip, f[1][0], f[1][1] - 0.06, 0.27, -1); g.save(); g.translate(j[2] * u, (j[3] + 0.03) * u); xmasBody.boot(g, u, v); g.restore(); });
      g.save(); g.translate(0, -o.hip * u); xmasBody.arm(g, u, v, -0.19, -0.38, o.back[0], o.back[1], 1); xmasBody.torso(g, u, v);
      if (o.held) o.held(); xmasBody.arm(g, u, v, 0.2, -0.38, o.hand[0], o.hand[1]); g.restore();
    },
    ready: function () { return ok; },
    colors: ['red', 'blue', 'green', 'gold', 'purple', 'cream', 'brown'],
    bone: function (g, u, v, part, x1, y1, x2, y2) { // one part from joint 1 to joint 2
      var s = SIZE[part], L = Math.hypot(x2 - x1, y2 - y1), low = part === 'shin' && v === 'fence' ? 0.03 : s[2];
      g.save(); g.translate(x1 * u, y1 * u); g.rotate(Math.atan2(y2 - y1, x2 - x1) - Math.PI / 2); put(g, v, part, -s[0] / 2 * u, -s[1] * u, s[0] * u, (L + s[1] + low) * u); g.restore();
    },
    torso: function (g, u, v) { put(g, v, 'torso', -0.3 * u, -0.66 * u, 0.6 * u, 0.79 * u); }, // origin = hips
    boot: function (g, u, v) { var h = v === 'fence' ? 0.18 : 0.265; put(g, v, 'boot', -0.125 * u, (0.03 - h) * u, 0.36 * u, h * u); }, // origin = ankle, sole at +0.03
    bust: function (g, v, x, y, w, h) { put(g, v, 'torso', x, y, w, h); }
  };
})();
