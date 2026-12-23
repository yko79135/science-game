/* SHIFT screen sound + sparkle: a rising whoosh while the 🎁 flies along the arrow, a bell "ding" when it reaches the person
   (one step higher for each pair), and a little fanfare after the last one. Called from shift.js; the calls are added by intro.mjs.
   Follows the page's 효과음 button and volume. */
(function () {
  var ac, out, noise, SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
  function vol() { try { if (localStorage.getItem('christmas-sound') === 'off') return 0; var v = localStorage.getItem('christmas-volume'); return v === null ? 0.7 : Math.min(1, Math.max(0, Number(v) || 0)); } catch (e) { return 0.7; } }
  function ready() {
    var v = vol(); if (!v) return false;
    if (!ac) {
      var C = window.AudioContext || window.webkitAudioContext; if (!C) return false;
      ac = new C(); out = ac.createGain(); var c = ac.createDynamicsCompressor(); out.connect(c); c.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); var d = noise.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
    out.gain.value = v * 1.2; return true;
  }
  function tone(f, t, len, g, type) { var o = ac.createOscillator(), a = ac.createGain(); o.type = type || 'sine'; o.frequency.value = f; a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + 0.008); a.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(a); a.connect(out); o.start(t); o.stop(t + len + 0.02); }
  function bell(f, t, g) { tone(f, t, 1.5, g); tone(f * 2.01, t, 0.9, g * 0.45); tone(f * 3.98, t, 0.45, g * 0.25); tone(f * 5.4, t, 0.2, g * 0.12); }
  function hiss(t, len, f0, f1, q, g) { var s = ac.createBufferSource(), b = ac.createBiquadFilter(), a = ac.createGain(); s.buffer = noise; s.loop = true; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + len); a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + len * 0.75); a.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(b); b.connect(a); a.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + len); }
  function jingle(t, g) { for (var i = 0; i < 3; i++) hiss(t + i * 0.07, 0.09, 7500, 9000, 6, g); }
  var note = function (k) { return 523.25 * Math.pow(2, k / 12); };
  function visible(svg) { return svg.isConnected && svg.getClientRects().length > 0; }
  function burst(svg, x, y, r, last) {
    var NS = 'http://www.w3.org/2000/svg', g = document.createElementNS(NS, 'g'); svg.appendChild(g);
    var ring = document.createElementNS(NS, 'circle'); ring.setAttribute('cx', x); ring.setAttribute('cy', y); ring.setAttribute('fill', 'none'); ring.setAttribute('stroke', '#ffe9a8'); g.appendChild(ring);
    var st = []; for (var i = 0; i < 10; i++) { var s = document.createElementNS(NS, 'text'); s.textContent = i % 2 ? '✦' : '❄'; s.setAttribute('fill', i % 2 ? '#ffd76a' : '#ffffff'); s.setAttribute('font-size', 34); s.setAttribute('text-anchor', 'middle'); s.setAttribute('dominant-baseline', 'middle'); g.appendChild(s); st.push(s); }
    var t0 = performance.now(), D = last ? 1100 : 700;
    (function f(t) { var k = Math.min(1, Math.max(0, (t - t0) / D)), e = 1 - Math.pow(1 - k, 3);
      ring.setAttribute('r', r + 6 + e * r * 0.7); ring.setAttribute('stroke-width', 14 * (1 - k) + 1); g.setAttribute('opacity', 1 - k * k);
      st.forEach(function (s, i) { var a = i * Math.PI / 5 + 0.3, d = r + e * r * 0.95; s.setAttribute('x', x + Math.cos(a) * d); s.setAttribute('y', y + Math.sin(a) * d); });
      if (k < 1) requestAnimationFrame(f); else g.remove(); })(t0);
  }
  window.shiftSfx = {
    go: function (i, n, ms) { if (!ready()) return; var t = ac.currentTime, len = ms / 1000; hiss(t, len, 500, 3800, 1.6, 0.3); for (var k = 0; k < 4; k++) tone(note(SCALE[i % 11] + 12 + [0, 4, 7, 12][k]), t + len * (0.2 + k * 0.18), 0.16, 0.05, 'triangle'); },
    hit: function (i, n, svg, x, y, r) {
      if (!visible(svg)) return; var last = i === n - 1; burst(svg, x, y, r, last); if (!ready()) return;
      var t = ac.currentTime, b = SCALE[i % 11]; bell(note(b), t, 0.4); bell(note(b + 7), t + 0.05, 0.16); tone(110, t, 0.16, 0.35); jingle(t, 0.22);
      if (last) { [0, 4, 7, 12, 16].forEach(function (k, j) { bell(note(k), t + 0.35 + j * 0.11, 0.26); }); [0, 4, 7, 12, 24].forEach(function (k) { bell(note(k), t + 1, 0.2); }); jingle(t + 1, 0.3); jingle(t + 1.3, 0.22); }
    }
  };
})();
