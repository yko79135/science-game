/* 오프닝 애니메이션 (opening intro) for Christmas Battle.
   A gift box bursts open, the 26 party faces pop out and land in a ring, then the title drops in.
   Faces are only shown on computers that already unlocked the party list (localStorage xmasPw);
   everyone else gets Christmas ornaments. Faces are stored encrypted in /intro-faces.json.
   Plays once per tab session on the main page, always with ?intro, and from the 🎬 오프닝 button. */
(function () {
  'use strict';
  var N = 26;
  var ORN = ['🎅', '🦌', '⛄', '🎄', '🎁', '🔔', '⭐', '🍪', '🧦', '🕯️', '❄️', '🍬', '🎀'];
  var ORN_COL = ['#d7263d', '#1f9d55', '#f2b632', '#2b6cb0', '#c05621', '#805ad5'];
  var root, stage, boxEl, lidEl, raysEl, flashEl, titleEl, smallEl, subEl, goEl, tapEl, skipEl, lockEl, fx, fctx;
  var faceEls = [], letters = [], sprites = null, names = null;
  var state = 'off', t0 = 0, raf = 0, W = 0, H = 0, L = null, seekT = null;
  var LAUNCH = 1000, GAP = 110, FLY = 700, BURST = 900, WAVE = 4700, TITLE = 5200, SUB = 6500, GO = 6900, ORBIT = 6200;

  /* ---------- helpers ---------- */
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function easeOutCubic(p) { return 1 - Math.pow(1 - p, 3); }
  function easeOutBack(p) { var c = 2.2; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); }
  function easeOutBounce(p) {
    var n = 7.5625, d = 2.75;
    if (p < 1 / d) return n * p * p;
    if (p < 2 / d) return n * (p -= 1.5 / d) * p + 0.75;
    if (p < 2.5 / d) return n * (p -= 2.25 / d) * p + 0.9375;
    return n * (p -= 2.625 / d) * p + 0.984375;
  }
  function soundOn() { try { return localStorage.getItem('christmas-sound') !== 'off'; } catch (e) { return true; } }
  function vol() { try { var v = localStorage.getItem('christmas-volume'); return v === null ? 0.7 : clamp(Number(v) || 0, 0, 1); } catch (e) { return 0.7; } }

  /* ---------- faces (encrypted) ---------- */
  var b64 = function (s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); };
  var encP = null;
  function getEnc() { if (!encP) encP = fetch('/intro-faces.json', {cache: 'force-cache'}).then(function (r) { if (!r.ok) throw Error('no faces'); return r.json(); }); return encP; }
  async function unlock(p) {
    var enc = await getEnc();
    var base = await crypto.subtle.importKey('raw', new TextEncoder().encode(p.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
    var key = await crypto.subtle.deriveKey({name: 'PBKDF2', salt: b64(enc.s), iterations: enc.n, hash: 'SHA-256'}, base, {name: 'AES-GCM', length: 256}, false, ['decrypt']);
    var pt = await crypto.subtle.decrypt({name: 'AES-GCM', iv: b64(enc.i)}, key, b64(enc.c));
    return JSON.parse(new TextDecoder().decode(pt));
  }
  function loadImg(src) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = src; }); }
  /* white sticker outline + soft shadow, drawn once per face */
  async function makeSprite(src) {
    var img = await loadImg(src), S = 200, pad = 14;
    var k = Math.min((S - 2 * pad) / img.width, (S - 2 * pad) / img.height), w = img.width * k, h = img.height * k;
    var x = (S - w) / 2, y = (S - h) / 2;
    var m = document.createElement('canvas'); m.width = m.height = S; var mc = m.getContext('2d');
    for (var a = 0; a < 16; a++) mc.drawImage(img, x + Math.cos(a * Math.PI / 8) * 6, y + Math.sin(a * Math.PI / 8) * 6, w, h);
    mc.globalCompositeOperation = 'source-in'; mc.fillStyle = '#fff'; mc.fillRect(0, 0, S, S);
    var c = document.createElement('canvas'); c.width = c.height = S; var cc = c.getContext('2d');
    cc.shadowColor = 'rgba(0,0,0,.45)'; cc.shadowBlur = 8; cc.shadowOffsetY = 5; cc.drawImage(m, 0, 0);
    cc.shadowColor = 'transparent'; cc.drawImage(img, x, y, w, h);
    return c.toDataURL('image/png');
  }
  async function tryFaces(p) {
    var d = await unlock(p);
    var out = await Promise.all(d.faces.map(makeSprite));
    sprites = out; names = d.names;
    return true;
  }

  /* ---------- sound (all synthesized) ---------- */
  var ac = null, master = null;
  function audio() {
    if (!soundOn()) return null;
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    if (!ac) {
      ac = new AC(); master = ac.createGain(); master.gain.value = 0.9 * vol();
      var comp = ac.createDynamicsCompressor(); master.connect(comp); comp.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function tone(type, f0, f1, at, dur, g, dest) {
    var o = ac.createOscillator(), v = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, at); if (f1) o.frequency.exponentialRampToValueAtTime(f1, at + dur);
    v.gain.setValueAtTime(0.0001, at); v.gain.exponentialRampToValueAtTime(g, at + 0.008); v.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(v); v.connect(dest || master); o.start(at); o.stop(at + dur + 0.02);
  }
  var noiseBuf = null;
  function noise(at, dur, g, fType, f0, f1) {
    if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    var s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain();
    s.buffer = noiseBuf; f.type = fType; f.frequency.setValueAtTime(f0, at); if (f1) f.frequency.exponentialRampToValueAtTime(f1, at + dur);
    v.gain.setValueAtTime(g, at); v.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    s.connect(f); f.connect(v); v.connect(master); s.start(at); s.stop(at + dur + 0.02);
  }
  var mid = function (m) { return 440 * Math.pow(2, (m - 69) / 12); };
  function scheduleAll(start) {
    if (!audio()) return;
    var T = function (ms) { return start + ms / 1000; };
    // box thumps
    [0, 300, 600].forEach(function (ms, i) { tone('sine', 150 + i * 20, 45, T(ms), 0.25, 0.7); noise(T(ms), 0.08, 0.25, 'lowpass', 900); });
    // burst: whoosh + sparkle
    noise(T(BURST), 0.9, 0.5, 'bandpass', 400, 6000);
    [0, 60, 120, 180, 240].forEach(function (d, i) { tone('triangle', mid(84 + [0, 4, 7, 12, 16][i]), 0, T(BURST + d), 0.5, 0.18); });
    // pops, climbing
    for (var i = 0; i < N; i++) {
      var ms = LAUNCH + i * GAP, f = mid(60 + [0, 2, 4, 7, 9][i % 5] + 12 * Math.floor(i / 5) * 0.5);
      tone('sine', f, f * 2.2, T(ms), 0.12, 0.35); noise(T(ms), 0.03, 0.15, 'highpass', 3000);
    }
    // landing boings are soft
    for (i = 0; i < N; i++) tone('sine', 260, 180, T(LAUNCH + i * GAP + FLY), 0.09, 0.08);
    // wave: xylophone run
    for (i = 0; i < N; i += 2) tone('triangle', mid(72 + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28][i / 2]), 0, T(WAVE + i * 45), 0.25, 0.12);
    // title letters ticks + fanfare
    for (i = 0; i < 15; i++) tone('square', mid(79 + (i % 5) * 2), 0, T(TITLE + i * 65 + 380), 0.05, 0.05);
    [[67, 71, 74, 79], [69, 72, 76, 81], [71, 74, 79, 83]].forEach(function (ch, j) {
      ch.forEach(function (m) { tone('sawtooth', mid(m), 0, T(TITLE + 1100 + j * 180), j === 2 ? 1.4 : 0.18, 0.06); });
    });
    noise(T(TITLE + 1460), 1.2, 0.3, 'highpass', 6000, 9000);
    music(T(BURST + 200));
  }
  /* "Jingle Bells" chorus (James Lord Pierpont, 1857 — public domain), chiptune, in G */
  function music(at) {
    var q = 0.3, mel = [
      [64,1],[64,1],[64,2],[64,1],[64,1],[64,2],[64,1],[67,1],[60,1.5],[62,.5],[64,4],
      [65,1],[65,1],[65,1.5],[65,.5],[65,1],[64,1],[64,1],[64,.5],[64,.5],[67,1],[67,1],[65,1],[62,1],[60,4]];
    var bus = ac.createGain(); bus.gain.value = 0.11; var lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3500; bus.connect(lp); lp.connect(master);
    var t = at;
    mel.forEach(function (n) { tone('square', mid(n[0] + 7), 0, t, n[1] * q * 0.92, 0.9, bus); t += n[1] * q; });
    var bars = [55, 55, 55, 55, 60, 55, 50, 55];
    bars.forEach(function (r, b) {
      for (var k = 0; k < 4; k++) {
        var bt = at + (b * 4 + k) * q;
        tone('triangle', mid(k % 2 ? r + 7 - 12 : r - 12), 0, bt, q * 0.8, 0.5, bus);
        noise(bt, 0.06, k % 2 ? 0.1 : 0.05, 'highpass', 7000); // sleigh bells
      }
    });
    [55, 59, 62, 67].forEach(function (m) { tone('square', mid(m + 7 - 12), 0, t, 1.6, 0.35, bus); });
  }
  function whoosh() { if (!audio()) return; var n = ac.currentTime; noise(n, 0.6, 0.4, 'bandpass', 5000, 300); tone('sine', 900, 120, n, 0.5, 0.2); }

  /* ---------- DOM ---------- */
  var CSS =
    '#xi{position:fixed;inset:0;z-index:99999;overflow:hidden;background:radial-gradient(ellipse at 50% 40%,#1d4a7a 0%,#0c2244 45%,#050d1f 100%);font-family:system-ui,sans-serif;color:#fff;user-select:none;-webkit-user-select:none;cursor:pointer}' +
    '#xi *{box-sizing:border-box}' +
    '#xi .xfx{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}' +
    '#xi .xrays{position:absolute;left:50%;top:50%;width:260vmax;height:260vmax;margin:-130vmax 0 0 -130vmax;border-radius:50%;opacity:0;pointer-events:none;' +
      'background:repeating-conic-gradient(from 0deg,rgba(255,224,140,.28) 0deg 7deg,rgba(255,224,140,0) 7deg 18deg);-webkit-mask:radial-gradient(circle,#000 0,#000 8%,transparent 42%);mask:radial-gradient(circle,#000 0,#000 8%,transparent 42%)}' +
    '#xi .xflash{position:absolute;inset:0;background:radial-gradient(circle at 50% 55%,#fff 0,#fff6d0 25%,rgba(255,240,200,0) 70%);opacity:0;pointer-events:none}' +
    '#xi .xbox{position:absolute;left:0;top:0;will-change:transform}' +
    '#xi .xbody{position:absolute;left:0;bottom:0;width:100%;height:72%;border-radius:8%;background:linear-gradient(90deg,transparent 42%,#ffd75e 42%,#ffd75e 58%,transparent 58%),linear-gradient(#e03a4b,#a3192c);box-shadow:inset 0 -14px 0 rgba(0,0,0,.18),0 18px 40px rgba(0,0,0,.5)}' +
    '#xi .xlid{position:absolute;left:-6%;top:12%;width:112%;height:24%;border-radius:10%;background:linear-gradient(90deg,transparent 42%,#ffe27a 42%,#ffe27a 58%,transparent 58%),linear-gradient(#f04d5d,#c02236);box-shadow:0 8px 0 rgba(0,0,0,.2);transform-origin:50% 100%;will-change:transform}' +
    '#xi .xlid:before,#xi .xlid:after{content:"";position:absolute;bottom:92%;width:34%;height:120%;border:0.9vmin solid #ffd75e;border-radius:50% 50% 10% 50%;}' +
    '#xi .xlid:before{left:16%;transform:rotate(-25deg)}#xi .xlid:after{right:16%;transform:scaleX(-1) rotate(-25deg)}' +
    '#xi .xface{position:absolute;left:0;top:0;will-change:transform;pointer-events:none}' +
    '#xi .xface img{width:100%;height:100%;display:block}' +
    '#xi .xorn{width:100%;height:100%;border-radius:50%;display:grid;place-items:center;border:max(3px,.5vmin) solid #fff;box-shadow:inset -8px -10px 0 rgba(0,0,0,.2),inset 6px 8px 0 rgba(255,255,255,.35),0 6px 10px rgba(0,0,0,.45)}' +
    '#xi .xtitle{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);text-align:center;pointer-events:none;width:100%}' +
    '#xi .xsmall{font-weight:800;letter-spacing:.06em;color:#ffe9a8;text-shadow:0 3px 0 #7a1020,0 6px 14px rgba(0,0,0,.6);opacity:0}' +
    '#xi .xline{display:block;white-space:nowrap;line-height:1.02}' +
    '#xi .xl{display:inline-block;font-family:"Arial Black","Segoe UI Black",Impact,system-ui,sans-serif;font-weight:900;-webkit-text-stroke:.09em #fff;paint-order:stroke fill;text-shadow:0 .07em 0 #6b0f1c,0 .14em .2em rgba(0,0,0,.55);will-change:transform;opacity:0}' +
    '#xi .xsub{letter-spacing:.35em;color:#f3d88f;font-weight:700;opacity:0;margin-top:.6em}' +
    '#xi .xgo{pointer-events:auto;margin-top:.7em;border:0;border-radius:999px;font-weight:900;cursor:pointer;color:#5a1010;background:linear-gradient(#fff2b8,#f2b632);box-shadow:0 .25em 0 #9a5d12,0 .5em 1.2em rgba(0,0,0,.5);opacity:0;transform:scale(0)}' +
    '#xi .xtap{position:absolute;left:0;right:0;text-align:center;font-weight:900;color:#fff4c9;text-shadow:0 3px 0 #7a1020,0 0 18px rgba(255,210,120,.8);animation:xiPulse 1.1s ease-in-out infinite}' +
    '#xi .xskip{position:absolute;right:14px;top:12px;z-index:3;border:1px solid #ffffff55;background:#00000040;color:#fff;border-radius:999px;padding:8px 14px;font-weight:700;cursor:pointer;font-size:14px}' +
    '#xi .xlock{position:absolute;left:12px;bottom:10px;z-index:3;font-size:13px;color:#ffffffa0;display:flex;gap:6px;align-items:center}' +
    '#xi .xlock input{width:130px;background:#0008;border:1px solid #fff5;color:#fff;border-radius:8px;padding:6px 8px;font:inherit}' +
    '#xi .xlock button{background:#ffffff22;border:1px solid #fff5;color:#fff;border-radius:8px;padding:6px 10px;font:inherit;cursor:pointer}' +
    '@keyframes xiPulse{50%{transform:scale(1.08)}}';

  function build() {
    if (!document.getElementById('xiCss')) { var st = el('style'); st.id = 'xiCss'; st.textContent = CSS; document.head.appendChild(st); }
    root = el('div'); root.id = 'xi'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', '오프닝');
    raysEl = el('div', 'xrays'); flashEl = el('div', 'xflash');
    fx = el('canvas', 'xfx'); fctx = fx.getContext('2d');
    boxEl = el('div', 'xbox'); boxEl.appendChild(el('div', 'xbody')); lidEl = el('div', 'xlid'); boxEl.appendChild(lidEl);
    stage = el('div'); stage.style.cssText = 'position:absolute;inset:0';
    titleEl = el('div', 'xtitle');
    smallEl = el('div', 'xsmall', '🎄 기쁨교회 크리스마스 파티 🎄');
    var l1 = el('span', 'xline'), l2 = el('span', 'xline');
    letters = [];
    var cols = ['#ff4d5e', '#3ddc84', '#ffd166', '#5ab0ff'];
    ['Christmas', 'Battle'].forEach(function (w, wi) {
      for (var i = 0; i < w.length; i++) { var s = el('span', 'xl', w[i]); s.style.color = cols[(letters.length) % cols.length]; (wi ? l2 : l1).appendChild(s); letters.push(s); }
    });
    subEl = el('div', 'xsub', '✦ THE CHRISTMAS GIFT PARTY ✦');
    goEl = el('button', 'xgo', '▶ 파티 시작!');
    goEl.onclick = function (e) { e.stopPropagation(); finish(); };
    titleEl.append(smallEl, l1, l2, subEl, goEl);
    tapEl = el('div', 'xtap', '🎁 터치하면 파티가 시작돼요!');
    skipEl = el('button', 'xskip', '건너뛰기 ✕');
    skipEl.onclick = function (e) { e.stopPropagation(); finish(true); };
    root.append(raysEl, fx, flashEl, stage, boxEl, titleEl, tapEl, skipEl);
    if (!sprites) addLock();
    root.addEventListener('click', function () { if (state === 'wait') start(); else if (state === 'play' && now() > GO) finish(); });
    document.body.appendChild(root);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', layout);
    makeFaces(); layout();
  }
  function addLock() {
    var saved = null; try { saved = localStorage.getItem('xmasPw'); } catch (e) {}
    if (saved) return;
    lockEl = el('div', 'xlock');
    var b = el('button', '', '🔒 얼굴 불러오기');
    lockEl.appendChild(b);
    lockEl.addEventListener('click', function (e) { e.stopPropagation(); });
    b.onclick = function () {
      lockEl.replaceChildren();
      var inp = el('input'); inp.type = 'password'; inp.placeholder = '비밀번호';
      var ok = el('button', '', '확인');
      var go = async function () {
        if (!inp.value) return; ok.textContent = '…';
        try { await tryFaces(inp.value); try { localStorage.setItem('xmasPw', inp.value); } catch (e) {} lockEl.remove(); makeFaces(); layout(); }
        catch (e) { ok.textContent = '확인'; inp.value = ''; inp.placeholder = '비밀번호가 달라요'; }
      };
      ok.onclick = go; inp.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') go(); });
      lockEl.append(inp, ok); inp.focus();
    };
    root.appendChild(lockEl);
  }
  function makeFaces() {
    stage.replaceChildren(); faceEls = [];
    for (var i = 0; i < N; i++) {
      var f = el('div', 'xface');
      if (sprites) { var im = el('img'); im.src = sprites[i]; im.alt = names ? names[i] : ''; f.appendChild(im); }
      else { var o = el('div', 'xorn', ORN[i % ORN.length]); o.style.background = 'radial-gradient(circle at 35% 30%,#ffffff70,transparent 40%),' + ORN_COL[i % ORN_COL.length]; f.appendChild(o); }
      f.style.opacity = '0';
      stage.appendChild(f); faceEls.push(f);
    }
  }
  function layout() {
    if (!root) return;
    W = root.clientWidth; H = root.clientHeight;
    var dpr = Math.min(2, window.devicePixelRatio || 1); fx.width = W * dpr; fx.height = H * dpr; fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var rx = W * 0.43, ry = H * 0.405, per = 2 * Math.PI * Math.sqrt((rx * rx + ry * ry) / 2);
    var s = Math.min(per / N * 1.02, Math.min(W, H) * 0.17);
    rx = W / 2 - s * 0.55; ry = H / 2 - s * 0.55;
    var bs = Math.min(W, H) * 0.3;
    L = {rx: rx, ry: ry, s: s, cx: W / 2, cy: H / 2, bs: bs, bx: W / 2, by: H / 2 + bs * 0.12};
    faceEls.forEach(function (f) { f.style.width = f.style.height = s + 'px'; f.querySelector('.xorn') && (f.firstChild.style.fontSize = s * 0.5 + 'px'); });
    boxEl.style.width = boxEl.style.height = bs + 'px';
    var fs = Math.min((2 * rx - 1.9 * s) / (9 * 0.74), (2 * ry - 1.9 * s) / 3.7);
    titleEl.style.fontSize = fs + 'px';
    smallEl.style.fontSize = Math.max(13, fs * 0.22) + 'px';
    subEl.style.fontSize = Math.max(11, fs * 0.16) + 'px';
    goEl.style.fontSize = Math.max(16, fs * 0.24) + 'px'; goEl.style.padding = '.45em 1.4em';
    tapEl.style.fontSize = Math.max(18, Math.min(W, H) * 0.045) + 'px';
    tapEl.style.top = (L.by + bs * 0.62) + 'px';
    render(state === 'wait' ? -1 : now());
  }
  function onKey(e) {
    if (!root) return;
    if (e.key === 'Escape') { e.preventDefault(); finish(true); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (state === 'wait') start(); else if (now() > GO) finish(); }
  }

  /* ---------- timeline ---------- */
  function now() { return seekT != null ? seekT : (state === 'play' ? performance.now() - t0 : -1); }
  function target(i, t) {
    var orb = t > ORBIT ? (t - ORBIT) * 0.00007 : 0;
    var a = -Math.PI / 2 + i * 2 * Math.PI / N + orb;
    return {x: L.cx + Math.cos(a) * L.rx, y: L.cy + Math.sin(a) * L.ry};
  }
  function render(t) {
    if (!L) return;
    var s = L.s, bs = L.bs;
    // box
    var bx = L.bx - bs / 2, by = L.by - bs / 2, rot = 0, sc = 1;
    if (t < 0) { by += Math.sin(performance.now() / 380) * bs * 0.03; rot = Math.sin(performance.now() / 520) * 2; }
    else if (t < BURST) { var k = t / BURST; rot = Math.sin(t / 32) * (4 + 10 * k); sc = 1 + 0.06 * Math.sin(t / 50) * k; }
    else if (t > 3800) sc = Math.max(0, 1 - (t - 3800) / 600);
    boxEl.style.transform = 'translate(' + bx + 'px,' + by + 'px) rotate(' + rot + 'deg) scale(' + sc + ')';
    boxEl.style.display = sc <= 0 ? 'none' : '';
    if (t >= BURST) { var lp = clamp((t - BURST) / 800, 0, 1); lidEl.style.transform = 'translate(' + (lp * bs * 0.9) + 'px,' + (-easeOutCubic(lp) * H * 0.7) + 'px) rotate(' + (lp * 560) + 'deg)'; lidEl.style.opacity = 1 - lp; }
    else { lidEl.style.transform = t > 0 ? 'translateY(' + (-Math.abs(Math.sin(t / 60)) * bs * 0.05 * t / BURST) + 'px)' : ''; lidEl.style.opacity = 1; }
    // flash + rays
    flashEl.style.opacity = t >= BURST ? Math.max(0, 1 - (t - BURST) / 450) : 0;
    var ro = 0;
    if (t >= BURST && t < 4600) ro = Math.min(1, (t - BURST) / 300) * (t > 4000 ? 1 - (t - 4000) / 600 : 1);
    if (t >= TITLE) ro = Math.min(0.75, (t - TITLE) / 800);
    raysEl.style.opacity = ro;
    raysEl.style.transform = 'rotate(' + (t > 0 ? t * 0.02 : 0) + 'deg)';
    // faces
    for (var i = 0; i < N; i++) {
      var f = faceEls[i], L0 = LAUNCH + i * GAP, p = (t - L0) / FLY;
      if (p < 0) { f.style.opacity = '0'; continue; }
      f.style.opacity = '1';
      var tg = target(i, t), x, y, scl, r = 0, sx = 1, sy = 1;
      if (p < 1) {
        var e = easeOutCubic(p);
        x = L.bx + (tg.x - L.bx) * e; y = L.by - bs * 0.2 + (tg.y - L.by + bs * 0.2) * p - H * 0.3 * 4 * p * (1 - p);
        scl = 0.25 + 0.75 * e; r = (1 - e) * (i % 2 ? 540 : -540);
      } else {
        x = tg.x; y = tg.y; scl = 1;
        var dt = t - L0 - FLY, sq = Math.exp(-dt / 160) * Math.cos(dt / 40);
        sx = 1 + 0.28 * sq; sy = 1 - 0.28 * sq;
        var wp = (t - WAVE - i * 45) / 320; if (wp > 0 && wp < 1) y -= Math.sin(Math.PI * wp) * s * 0.45;
        if (t > ORBIT) { y += Math.sin(t / 280 + i * 1.3) * s * 0.04; r = Math.sin(t / 400 + i) * 6; }
      }
      f.style.transform = 'translate(' + (x - s / 2) + 'px,' + (y - s / 2) + 'px) rotate(' + r + 'deg) scale(' + (scl * sx) + ',' + (scl * sy) + ')';
    }
    // title
    smallEl.style.opacity = clamp((t - 5000) / 300, 0, 1);
    smallEl.style.transform = 'scale(' + (t > 5000 ? easeOutBack(clamp((t - 5000) / 400, 0, 1)) : 0) + ')';
    for (var k2 = 0; k2 < letters.length; k2++) {
      var lp2 = clamp((t - TITLE - k2 * 65) / 650, 0, 1), sp = letters[k2];
      if (lp2 <= 0) { sp.style.opacity = '0'; continue; }
      var b = easeOutBounce(lp2), wob = t > TITLE + 2000 ? Math.sin(t / 250 + k2 * 0.7) * 0.05 : 0;
      sp.style.opacity = '1';
      sp.style.transform = 'translateY(' + ((1 - b) * -H * 0.7 + wob * 40) + 'px) rotate(' + ((1 - lp2) * (k2 % 2 ? 30 : -30)) + 'deg) scale(' + (1 + wob) + ')';
    }
    subEl.style.opacity = clamp((t - SUB) / 500, 0, 1);
    var gp = clamp((t - GO) / 450, 0, 1);
    goEl.style.opacity = gp > 0 ? 1 : 0;
    goEl.style.transform = 'scale(' + (gp < 1 ? easeOutBack(gp) : 1 + Math.sin((t - GO) / 200) * 0.05) + ')';
    tapEl.style.display = t < 0 ? '' : 'none';
  }

  /* ---------- particles (snow + confetti) ---------- */
  var parts = [], lastT = 0;
  function snow(n) { for (var i = 0; i < n; i++) parts.push({k: 0, x: Math.random() * W, y: Math.random() * H, vx: 0, vy: 20 + Math.random() * 40, r: 1 + Math.random() * 2.5, a: Math.random() * 6}); }
  function confetti(x, y, n, spread, up) {
    var cs = ['#ff4d5e', '#3ddc84', '#ffd166', '#5ab0ff', '#ffffff', '#f6a6ff'];
    for (var i = 0; i < n; i++) {
      var a = -Math.PI / 2 + (Math.random() - 0.5) * spread, v = up * (0.5 + Math.random());
      parts.push({k: 1, x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: cs[i % cs.length], w: 6 + Math.random() * 6, a: Math.random() * 6, va: (Math.random() - 0.5) * 12, life: 4 + Math.random() * 2});
    }
  }
  function stepParts(dt) {
    fctx.clearRect(0, 0, W, H);
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      if (p.k === 0) {
        p.a += dt; p.x += Math.sin(p.a) * 12 * dt; p.y += p.vy * dt; if (p.y > H + 5) { p.y = -5; p.x = Math.random() * W; }
        fctx.fillStyle = 'rgba(255,255,255,.75)'; fctx.beginPath(); fctx.arc(p.x, p.y, p.r, 0, 6.283); fctx.fill();
      } else {
        p.vy += 900 * dt; p.vx *= 0.99; p.vy *= 0.985; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; p.life -= dt;
        if (p.life <= 0 || p.y > H + 40) { parts.splice(i, 1); continue; }
        fctx.save(); fctx.translate(p.x, p.y); fctx.rotate(p.a); fctx.scale(1, Math.abs(Math.cos(p.a * 2)) + 0.15);
        fctx.fillStyle = p.c; fctx.fillRect(-p.w / 2, -p.w / 4, p.w, p.w / 2); fctx.restore();
      }
    }
  }
  var fired = {};
  function events(t) {
    if (t >= BURST && !fired.b) { fired.b = 1; confetti(L.bx, L.by - L.bs * 0.2, 140, 2.2, Math.max(W, H) * 1.1); }
    if (t >= TITLE + 1460 && !fired.t) { fired.t = 1; confetti(W * 0.2, H, 70, 0.8, H * 1.6); confetti(W * 0.8, H, 70, 0.8, H * 1.6); }
  }

  /* ---------- loop / control ---------- */
  function loop(ts) {
    raf = requestAnimationFrame(loop);
    var dt = Math.min(0.05, (ts - (lastT || ts)) / 1000); lastT = ts;
    var t = now();
    if (state === 'play') events(t);
    render(t); stepParts(dt);
  }
  function start() {
    if (state !== 'wait') return;
    state = 'play'; t0 = performance.now(); fired = {};
    if (lockEl) lockEl.remove();
    var a = audio(); if (a) scheduleAll(a.currentTime + 0.03);
  }
  function finish(quick) {
    if (!root || state === 'out') return;
    state = 'out'; whoosh();
    var r = root, dur = quick ? 350 : 800, T0 = performance.now();
    var big = Math.hypot(W, H) / 2 + 10;
    (function shrink(ts) {
      var p = clamp((ts - T0) / dur, 0, 1), e = p * p;
      r.style.clipPath = 'circle(' + (big * (1 - e)) + 'px at 50% 50%)';
      if (p < 1) requestAnimationFrame(shrink);
      else { cancelAnimationFrame(raf); r.remove(); if (ac) { try { ac.close(); } catch (er) {} ac = null; } }
    })(T0);
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('resize', layout);
    root = null;
  }
  async function open(autoStart) {
    if (root) return;
    var saved = null; try { saved = localStorage.getItem('xmasPw'); } catch (e) {}
    parts = []; lastT = 0; state = 'wait';
    build(); snow(Math.round(W * H / 9000));
    raf = requestAnimationFrame(loop);
    if (autoStart) start();
    if (saved && !sprites) {
      try { await tryFaces(saved); if (root) { makeFaces(); layout(); } } catch (e) {}
    }
  }
  /* test hook: render a given moment without the clock */
  window.__xmasIntro = {open: open, seek: function (t) { seekT = t; if (t >= 0 && state === 'wait') { state = 'play'; } fired = {}; render(t); }, finish: finish};

  function addButton() {
    var full = document.getElementById('full');
    if (!full || document.getElementById('introBtn')) return;
    var b = el('button', 'ghost', '🎬 오프닝'); b.id = 'introBtn';
    b.onclick = function () { open(true); };
    full.parentNode.insertBefore(b, full); full.parentNode.insertBefore(document.createTextNode(' '), full);
  }
  function boot() {
    addButton();
    var force = /[?&]intro\b/.test(location.search), seen = false;
    try { seen = sessionStorage.getItem('xmasIntro') === '1'; sessionStorage.setItem('xmasIntro', '1'); } catch (e) {}
    if (force || !seen) open(false);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
