/* 오프닝 애니메이션 (opening intro) for Christmas Battle — v2.
   Snowy mountains + church at night. Fireworks burst and the 26 party faces fly out, the title appears,
   then it keeps going until "파티 시작": faces rain down both sides, little characters with the faces walk by
   (gift exchange, high-five, sled, dance, conga…), and fireworks go off now and then. BGM: music.js (site-wide).
   Faces are shown only where the party list was unlocked (localStorage xmasPw); otherwise Christmas ornaments.
   Everything is drawn as a pure function of time t (ms), so any moment can be rendered with __xmasIntro.seek(t). */
(function () {
  'use strict';
  var N = 26;
  var ORN = ['⛪', '⭐', '⛄', '🎄', '🎁', '🔔', '👼', '🍪', '🧦', '🕯️', '❄️', '🍬', '🎀'];
  var ORN_COL = ['#d7263d', '#1f9d55', '#e0a21c', '#2b6cb0', '#c05621', '#805ad5'];
  var T_TITLE = 3300, T_SIDE = 3700, T_WALK = 5000, T_AMB = 5600, T_SUB = 4700, T_GO = 5100;
  var root, bg, cv, cx, titleEl, smallEl, subEl, goEl, tapEl, skipEl, lockEl, letters = [];
  var sprites = null, names = null, W = 0, H = 0, U = 0, S = 0, dpr = 1;
  var SOLO_NAME = '오민진', SOLO = 6300, SOLO_MS = 5000, solo = null, soloHead = null; // 짜라란~: one person's own entrance right after the title (user, 12/25); the skits start after it
  var state = 'off', t0 = 0, raf = 0, seekT = null, lastSoundT = -1, flashA = 0;

  /* ---------- helpers ---------- */
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function easeOutBack(p) { var c = 1.9; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); }
  function hash(a, b, c) { var h = (a | 0) * 374761393 + (b | 0) * 668265263 + (c | 0) * 1013904223; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
  function soundOn() { try { return localStorage.getItem('christmas-sound') !== 'off'; } catch (e) { return true; } }
  function vol() { try { var v = localStorage.getItem('christmas-volume'); return v === null ? 0.7 : clamp(Number(v) || 0, 0, 1); } catch (e) { return 0.7; } }
  function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h || w; return c; }

  /* ---------- faces (encrypted) → sprite canvases ---------- */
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
  async function faceSprite(src, big) { // white sticker outline + soft shadow
    var img = await loadImg(src), Z = big || 200, q = Z / 200, pad = 14 * q;
    var k = Math.min((Z - 2 * pad) / img.width, (Z - 2 * pad) / img.height), w = img.width * k, h = img.height * k, x = (Z - w) / 2, y = (Z - h) / 2;
    var m = canvas(Z), mc = m.getContext('2d');
    for (var a = 0; a < 16; a++) mc.drawImage(img, x + Math.cos(a * Math.PI / 8) * 6 * q, y + Math.sin(a * Math.PI / 8) * 6 * q, w, h);
    mc.globalCompositeOperation = 'source-in'; mc.fillStyle = '#fff'; mc.fillRect(0, 0, Z, Z);
    var c = canvas(Z), cc = c.getContext('2d');
    cc.shadowColor = 'rgba(0,0,0,.45)'; cc.shadowBlur = 8 * q; cc.shadowOffsetY = 5 * q; cc.drawImage(m, 0, 0);
    cc.shadowColor = 'transparent'; cc.drawImage(img, x, y, w, h);
    return c;
  }
  function ornSprite(i) {
    var c = canvas(200), g = c.getContext('2d');
    g.fillStyle = '#d9b35a'; g.fillRect(84, 14, 32, 20); g.strokeStyle = '#d9b35a'; g.lineWidth = 5; g.beginPath(); g.arc(100, 10, 7, 0, 7); g.stroke();
    g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 8; g.shadowOffsetY = 5;
    g.fillStyle = ORN_COL[i % ORN_COL.length]; g.beginPath(); g.arc(100, 112, 80, 0, 7); g.fill(); g.shadowColor = 'transparent';
    var r = g.createRadialGradient(70, 78, 5, 100, 112, 85); r.addColorStop(0, 'rgba(255,255,255,.55)'); r.addColorStop(.5, 'rgba(255,255,255,0)'); r.addColorStop(1, 'rgba(0,0,0,.25)');
    g.fillStyle = r; g.beginPath(); g.arc(100, 112, 80, 0, 7); g.fill();
    g.font = '80px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ORN[i % ORN.length], 100, 118);
    return c;
  }
  var ornaments = null;
  function spr(i) { i = ((i % N) + N) % N; if (sprites) return sprites[i]; if (!ornaments) { ornaments = []; for (var k = 0; k < N; k++) ornaments.push(ornSprite(k)); } return ornaments[i]; }
  async function tryFaces(p) { var d = await unlock(p); prepVideo(d); var sw = window.xmasFaceSwap ? (await window.xmasFaceSwap(p)).cut : {}; /* newer photos; d itself must stay as it is, it is the video's key */ var out = await Promise.all(d.faces.map(function (f, i) { return faceSprite(sw[d.names[i]] || f).then(function (c) { return window.xmasFaceTurn ? xmasFaceTurn(c, d.names[i]) : c; }); })); var si = d.names.indexOf(SOLO_NAME), big = si < 0 ? null : await faceSprite(sw[SOLO_NAME] || d.faces[si], 640); if (big && window.xmasFaceTurn) xmasFaceTurn(big, SOLO_NAME); soloHead = big; sprites = out; names = d.names; return true; }

  /* ---------- the video: 🎬 영상 in the menu (button in game.js), or right after the opening ----------
     It shows real people, so the site only holds an encrypted copy (video.enc = 12-byte iv + AES-GCM). Its key is in video-key.json,
     locked with a hash of the decrypted face list: only a browser where the faces are unlocked can play it. The menu button asks for the password; the opening just skips the video. */
  var VIDEO_AFTER_OPENING = false; // true = it plays by itself when the opening ends (user 12-24: only from the menu button for now)
  var vidP = null, vidEl = null;
  async function faceKey(d) {
    var h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('xmas-video|' + JSON.stringify(d)));
    return crypto.subtle.importKey('raw', h, 'AES-GCM', false, ['encrypt', 'decrypt']);
  }
  async function getOk(u) { var r = await fetch(u); if (!r.ok) throw Error(u + ' ' + r.status); return r; }
  async function loadVideo(d) { // → blob: address of the mp4
    var got = await Promise.all([getOk('/video-key.json').then(function (r) { return r.json(); }), getOk('/video.enc').then(function (r) { return r.arrayBuffer(); }), faceKey(d)]);
    var raw = await crypto.subtle.decrypt({name: 'AES-GCM', iv: b64(got[0].i)}, got[2], b64(got[0].c));
    var key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
    var mp4 = await crypto.subtle.decrypt({name: 'AES-GCM', iv: new Uint8Array(got[1], 0, 12)}, key, new Uint8Array(got[1], 12));
    return URL.createObjectURL(new Blob([mp4], {type: 'video/mp4'}));
  }
  function prepVideo(d) { if (!vidP) vidP = loadVideo(d).catch(function () { vidP = null; return null; }); } // a failed download is tried again at the next opening
  // Black screen first (under the opening); .go() plays, .ask() asks for the password and then plays. The site music waits (__ownMusic, see music.js) until done()
  function videoScreen(done) {
    var over = false, wrap = vidEl = el('div'), v = document.createElement('video'), msg = el('div', '', ''), skip = el('button', '', '닫기 ✕'), form = null, snd = el('button', '', '🔊 소리 켜기'), wait = 0, unlocked = false;
    wrap.id = 'xmasVideo'; wrap.style.cssText = 'position:fixed;inset:0;z-index:99998;background:#000;transition:opacity .5s';
    v.playsInline = true; v.preload = 'auto'; v.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#000';
    msg.style.cssText = 'position:absolute;inset:0;display:grid;place-items:center;color:#fff9;font:600 24px system-ui';
    var bt = 'position:absolute;width:auto;margin:0;border:1px solid #fff5;background:#0007;color:#fff;border-radius:999px;cursor:pointer;';
    skip.style.cssText = bt + 'right:18px;top:16px;padding:8px 16px;font:600 15px system-ui;opacity:.7';
    snd.style.cssText = bt + 'left:50%;bottom:7%;transform:translateX(-50%);padding:14px 30px;font:700 24px system-ui;display:none';
    var vol = null; try { vol = localStorage.getItem('christmas-volume'); } catch (e) {}
    v.volume = vol === null ? 0.7 : clamp(Number(vol) || 0, 0, 1);
    function end() {
      if (over) return; over = true; clearTimeout(wait);
      document.removeEventListener('keydown', key, true); v.pause();
      wrap.style.opacity = 0; setTimeout(function () { wrap.remove(); v.removeAttribute('src'); vidEl = null; }, 500);
      window.__ownMusic = false; done();
    }
    function key(e) { // the page underneath must not get Space / Enter
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return end(); }
      e.stopPropagation(); if (form) { if (e.key === 'Enter') { e.preventDefault(); form.send(); } return; }
      if (e.key === ' ' || e.key === 'Enter') e.preventDefault();
    }
    skip.onclick = end; v.onended = end; v.onerror = end;
    v.onplaying = function () { msg.textContent = ''; clearTimeout(wait); };
    snd.onclick = function () { v.muted = false; snd.style.display = 'none'; };
    document.addEventListener('keydown', key, true);
    wrap.append(msg, v, skip, snd); document.body.insertBefore(wrap, root); // root = null: at the end
    window.__ownMusic = true;
    var me = {unlocked: function () { return unlocked; }, ask: function () {
      var box = el('div'), inp = el('input'), ok = el('button', '', '확인');
      box.style.cssText = 'position:absolute;inset:0;display:flex;flex-wrap:wrap;gap:12px;align-content:center;justify-content:center;color:#fff;font:600 22px system-ui';
      var h = el('div', '', '🔒 얼굴 비밀번호를 입력하면 영상이 나와요'); h.style.cssText = 'flex-basis:100%;text-align:center';
      inp.type = 'password'; inp.placeholder = '비밀번호'; inp.style.cssText = 'width:240px;padding:10px 14px;font:600 20px system-ui;border-radius:10px;border:0;color:#222;background:#fff';
      ok.style.cssText = 'width:auto;margin:0;padding:10px 22px;font:700 20px system-ui;border-radius:10px;border:0;background:#e8c47c;color:#222;cursor:pointer';
      form = {send: async function () {
        if (!inp.value || ok.disabled) return; ok.disabled = true; ok.textContent = '…';
        try { await tryFaces(inp.value); } catch (e) { ok.disabled = false; ok.textContent = '확인'; inp.value = ''; inp.placeholder = '비밀번호가 달라요'; inp.focus(); return; }
        try { localStorage.setItem('xmasPw', inp.value); } catch (e) {}
        unlocked = true; form = null; box.remove(); if (!over) me.go();
      }};
      ok.onclick = form.send; box.append(h, inp, ok); wrap.insertBefore(box, skip); inp.focus();
    }, go: async function () {
      wait = setTimeout(end, 15000); // never leave the hall in front of a black screen
      var t = setTimeout(function () { if (v.paused) msg.textContent = '영상 준비 중…'; }, 600), src = await vidP;
      clearTimeout(t); if (over) return; if (!src) return end();
      v.src = src;
      try { await v.play(); } catch (e) {
        if (over) return;
        if (!e || e.name !== 'NotAllowedError') return end();
        v.muted = true; snd.style.display = ''; // the browser refused sound without a click
        try { await v.play(); } catch (e2) { end(); }
      }
    }};
    return me;
  }
  window.xmasPlayVideo = async function () { // the menu button
    if (root || vidEl) return;
    var pw = null; try { pw = localStorage.getItem('xmasPw'); } catch (e) {}
    var scr = videoScreen(function () { if (scr.unlocked()) location.reload(); }); // the rest of the page reads the password when it loads
    if (!sprites && pw) try { await tryFaces(pw); } catch (e) { pw = null; }
    if (sprites) { if (!vidP) prepVideo(await unlock(pw)); scr.go(); } else scr.ask();
  };

  /* ---------- sound effects (synthesized) + BGM ---------- */
  var ac = null, master = null, noiseBuf = null;
  function audio() {
    if (!soundOn()) return null;
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    if (!ac) { ac = new AC(); master = ac.createGain(); master.gain.value = 0.7 * vol(); var comp = ac.createDynamicsCompressor(); master.connect(comp); comp.connect(ac.destination); }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function tone(type, f0, f1, at, dur, g) {
    var o = ac.createOscillator(), v = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, at); if (f1) o.frequency.exponentialRampToValueAtTime(f1, at + dur);
    v.gain.setValueAtTime(0.0001, at); v.gain.exponentialRampToValueAtTime(g, at + 0.01); v.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(v); v.connect(master); o.start(at); o.stop(at + dur + 0.02);
  }
  function noise(at, dur, g, fType, f0, f1) {
    if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    var s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain();
    s.buffer = noiseBuf; s.loop = true; f.type = fType; f.frequency.setValueAtTime(f0, at); if (f1) f.frequency.exponentialRampToValueAtTime(f1, at + dur);
    v.gain.setValueAtTime(g, at); v.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    s.connect(f); f.connect(v); v.connect(master); s.start(at); s.stop(at + dur + 0.02);
  }
  var SFX = {
    whistle: function (n, k) { tone('sine', 500, 1500, n, 0.6, 0.05 * k); noise(n, 0.6, 0.05 * k, 'bandpass', 2000, 5000); },
    boom: function (n, k) { tone('sine', 110, 40, n, 0.6, 0.6 * k); noise(n, 0.9, 0.5 * k, 'lowpass', 1800, 200); for (var i = 0; i < 6; i++) noise(n + 0.25 + i * 0.07 + Math.random() * 0.05, 0.05, 0.12 * k, 'highpass', 4000); },
    pop: function (n, k) { var f = 500 + Math.random() * 500; tone('sine', f, f * 2, n, 0.1, 0.18 * k); },
    sparkle: function (n) { [0, 70, 140, 210, 280].forEach(function (d, i) { tone('triangle', 1568 * Math.pow(2, i / 6), 0, n + d / 1000, 0.5, 0.06); }); },
    throwS: function (n) { noise(n, 0.25, 0.2, 'bandpass', 800, 2500); },
    hit: function (n) { noise(n, 0.18, 0.5, 'lowpass', 1200, 300); tone('sine', 300, 120, n, 0.15, 0.25); },
    clap: function (n) { noise(n, 0.12, 0.7, 'bandpass', 1500); noise(n + 0.02, 0.1, 0.4, 'highpass', 3000); },
    hop: function (n) { tone('sine', 300, 600, n, 0.1, 0.06); },
    shutter: function (n) { noise(n, 0.04, 0.6, 'highpass', 3000); noise(n + 0.07, 0.05, 0.5, 'highpass', 2500); },
    boing: function (n) { tone('sine', 180, 520, n, 0.35, 0.22); tone('triangle', 260, 700, n + 0.05, 0.3, 0.08); },
    slip: function (n) { tone('sine', 900, 200, n, 0.3, 0.1); noise(n + 0.32, 0.2, 0.55, 'lowpass', 900, 200); },
    bells: function (n) { for (var i = 0; i < 5; i++) noise(n + i * 0.06, 0.08, 0.1, 'highpass', 7000); }
  };
  // 짜라란~: three quick notes up to a bright held chord with a shimmer and a cymbal
  SFX.tada = function (n) {
    tell('xmasduck');
    [[0, 392], [0.13, 523.25], [0.26, 659.25]].forEach(function (x) { tone('sawtooth', x[1], 0, n + x[0], 0.2, 0.13); tone('triangle', x[1] * 2, 0, n + x[0], 0.22, 0.12); });
    [261.63, 523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) { tone('sawtooth', f, 0, n + 0.42, 1.7, i ? 0.085 : 0.12); tone('triangle', f * 1.003, 0, n + 0.42, 2, 0.12); });
    noise(n + 0.42, 1.5, 0.2, 'highpass', 6000); tone('sine', 90, 45, n + 0.42, 0.4, 0.4);
    [2093, 2637, 3136, 4186, 3136, 4186].forEach(function (f, i) { tone('sine', f, 0, n + 0.55 + i * 0.09, 0.5, 0.05); });
  };
  /* ---------- fireworks: the 3 intro ones carry the faces; then ambient ones every 2.6 s ---------- */
  var INTRO_FW = [{L: 150, x: .3, y: .3, hue: 0, faces: [0, 9]}, {L: 650, x: .7, y: .24, hue: 130, faces: [9, 18]}, {L: 1150, x: .5, y: .2, hue: 45, faces: [18, 26]}];
  var RISE = 650, AMB = 2600, FW_SHAPES = [0, 2, 1, 4, 3, 0, 1, 2, 3, 4];
  function fw(i) {
    if (i < 3) return INTRO_FW[i];
    var side = i % 2, k = framed(); // inside the round frame: nearer the middle, so the bursts are seen whole
    return {L: T_AMB + (i - 3) * AMB, x: side ? .58 + (k ? .2 : .27) * hash(i, 1) : (k ? .22 : .15) + (k ? .2 : .27) * hash(i, 1), y: (k ? .15 : .08) + .14 * hash(i, 2), hue: Math.floor(hash(i, 3) * 360), faces: null};
  }
  function lastFw(t) { return t < T_AMB ? 2 : 3 + Math.floor((t - T_AMB) / AMB); }
  function drawFireworks(t) {
    if (t < 0) return;
    cx.save(); cx.globalCompositeOperation = 'lighter'; cx.lineCap = 'round';
    var last = lastFw(t);
    for (var i = Math.max(0, last - 2); i <= last; i++) {
      var f = fw(i), x = f.x * W, ty = f.y * H, y0 = H * 0.86, tr = t - f.L;
      if (tr < 0) continue;
      if (tr < RISE) {
        var p = tr / RISE, y = y0 + (ty - y0) * (1 - (1 - p) * (1 - p));
        for (var k = 0; k < 8; k++) { cx.fillStyle = 'hsla(' + (40 + k * 4) + ',100%,' + (75 - k * 5) + '%,' + (1 - k / 8) + ')'; cx.beginPath(); cx.arc(x + Math.sin(tr / 30 + k) * 1.5, y + k * U * 0.12, U * 0.045 * (1 - k / 10), 0, 7); cx.fill(); }
        continue;
      }
      var tau = (tr - RISE) / 1000; if (tau > 1.9) continue;
      var shape = f.faces ? 0 : FW_SHAPES[i % FW_SHAPES.length];
      var n = f.faces ? 90 : shape === 2 ? 72 : 64, R = Math.min(W, H) * (f.faces ? 0.5 : 0.34), alpha = clamp(1 - tau / 1.9, 0, 1), grav = shape === 2 || shape === 3 ? 0.04 : shape === 4 ? 0.3 : 0.12;
      if (tau < 0.15) { var gr = cx.createRadialGradient(x, ty, 0, x, ty, R * 0.7); gr.addColorStop(0, 'rgba(255,250,220,' + (0.7 * (1 - tau / 0.15)) + ')'); gr.addColorStop(1, 'rgba(255,250,220,0)'); cx.fillStyle = gr; cx.fillRect(x - R, ty - R, 2 * R, 2 * R); }
      cx.lineWidth = Math.max(2, U * 0.04);
      for (var j = 0; j < n; j++) {
        var a = j / n * 6.2832 + (shape ? 0 : hash(i, j) * 0.2), sp = R * (0.55 + 0.45 * hash(j, i, 7)), hue = (f.hue + (j % 3) * 25) % 360, ux = Math.cos(a), uy = Math.sin(a);
        if (shape === 1) sp = R * (j % 2 ? 0.75 : 0.45); // double ring
        else if (shape === 2) { var th = j / n * 6.2832; ux = Math.pow(Math.sin(th), 3); uy = -(13 * Math.cos(th) - 5 * Math.cos(2 * th) - 2 * Math.cos(3 * th) - Math.cos(4 * th)) / 16; sp = R * 0.7; hue = (j % 2 ? 345 : 330); } // heart
        else if (shape === 3) sp = R * (0.3 + 0.5 * Math.pow(Math.abs(Math.cos(a * 2.5 + 1.5708 * 0)), 3)); // star
        else if (shape === 4) { sp = R * (0.4 + 0.35 * hash(j, i, 7)); hue = 42; } // golden willow
        var d1 = sp * (1 - Math.exp(-3 * tau)), d0 = sp * (1 - Math.exp(-3 * Math.max(0, tau - 0.09))), dy1 = grav * H * tau * tau, dy0 = grav * H * Math.pow(Math.max(0, tau - 0.09), 2);
        cx.strokeStyle = 'hsla(' + hue + ',100%,' + (shape === 4 ? 70 : 65) + '%,' + alpha + ')';
        cx.beginPath(); cx.moveTo(x + ux * d0, ty + uy * d0 + dy0); cx.lineTo(x + ux * d1, ty + uy * d1 + dy1); cx.stroke();
        if (tau > 0.8 && hash(j, Math.floor(tau * 12), i) > 0.6) { cx.fillStyle = 'rgba(255,255,230,' + alpha + ')'; cx.beginPath(); cx.arc(x + ux * d1, ty + uy * d1 + dy1, U * 0.035, 0, 7); cx.fill(); }
      }
      if (shape === 3 || shape === 1) { // a face pops out of the middle of some bursts
        cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = clamp(1.6 - tau, 0, 1);
        drawBall(Math.floor(hash(i, 8) * N), x, ty + 0.05 * H * tau * tau, S * 1.45, Math.sin(tau * 5) * 0.2, easeOutBack(clamp(tau / 0.35, 0, 1)));
        cx.globalAlpha = 1; cx.globalCompositeOperation = 'lighter';
      }
    }
    cx.restore();
  }
  function drawHead(i, x, y, size, rot, sx, sy, dir) { // chin at x, y. dir: 1 = the body faces right, -1 = left
    var s = spr(i); if (dir && window.xmasFaceSide) s = xmasFaceSide(s, dir);
    cx.save(); cx.translate(x, y); if (sx) cx.scale(sx, sy || sx); headOn(cx, s, 0, 0, size, rot); cx.restore();
  }
  function chin(s) { // where the chin is in a face picture (0..1): the lowest solid row and its middle
    if (s._chin) return s._chin; var r = [0.5, 0.95], n = 60, x = canvas(n).getContext('2d'); x.drawImage(s, 0, 0, n, n); var d = x.getImageData(0, 0, n, n).data;
    for (var j = n - 1; j > n / 2; j--) { var a = n, b = -1; for (var i = 0; i < n; i++) if (d[(j * n + i) * 4 + 3] > 120) { a = Math.min(a, i); b = i; } if (b - a > n * 0.16) { r = [clamp((a + b + 1) / 2 / n, 0.36, 0.64), (j + 1) / n]; break; } }
    return s._chin = r;
  }
  function headOn(g, s, x, y, size, rot) { // a head whose chin rests at x, y (in the collar) and that turns around the chin
    var c = chin(s); g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.drawImage(s, -c[0] * size, -c[1] * size, size, size); g.restore();
  }
  // faces that fly or fall alone sit in a glass Christmas ball, in a winter coat: a bare floating head looked eerie (user, 12/24)
  var balls = [], BALL = [['#ffd9dc', '#d7263d'], ['#dff5e3', '#1e8f4e'], ['#fff0c9', '#d99a1c'], ['#dcebff', '#2f6fd0'], ['#f0e0ff', '#8a4fc7']];
  function ball(i) {
    i = ((i % N) + N) % N; if (!sprites || !window.xmasBody || !xmasBody.ready()) return spr(i);
    if (balls[i] && balls[i].of === sprites[i]) return balls[i];
    var c = canvas(260), g = c.getContext('2d'), col = BALL[i % BALL.length], X = 130, Y = 142, R = 108; c.of = sprites[i];
    g.fillStyle = '#d9b35a'; g.fillRect(X - 17, 18, 34, 24); g.strokeStyle = '#d9b35a'; g.lineWidth = 6; g.beginPath(); g.arc(X, 12, 8, 0, 7); g.stroke();
    g.save(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 8; g.shadowOffsetY = 4; g.fillStyle = col[1]; g.beginPath(); g.arc(X, Y, R, 0, 7); g.fill(); g.restore();
    var r = g.createRadialGradient(X, Y - 10, 20, X, Y, R); r.addColorStop(0, '#fffdf6'); r.addColorStop(0.62, col[0]); r.addColorStop(1, col[1]);
    g.fillStyle = r; g.beginPath(); g.arc(X, Y, R - 5, 0, 7); g.fill();
    g.save(); g.beginPath(); g.arc(X, Y, R - 5, 0, 7); g.clip();
    xmasBody.bust(g, wears(i) || xmasBody.colors[i % xmasBody.colors.length], X - 74, Y + 38, 148, 192); headOn(g, sprites[i], X, Y + 60, 168); g.restore();
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.arc(X, Y, R - 15, 3.5, 4.3); g.stroke(); g.beginPath(); g.arc(X, Y, R - 15, 4.45, 4.52); g.stroke();
    return balls[i] = c;
  }
  function drawBall(i, x, y, size, rot, sc) { cx.save(); cx.translate(x, y); cx.rotate(rot); cx.scale(sc || 1, sc || 1); cx.drawImage(ball(i), -size / 2, -size / 2, size, size); cx.restore(); }
  function drawIntroFaces(t) { // faces thrown out by the 3 intro bursts
    for (var b = 0; b < 3; b++) {
      var f = INTRO_FW[b], bt = (t - f.L - RISE) / 1000; if (bt < 0) continue;
      var bx = f.x * W, by = f.y * H, cnt = f.faces[1] - f.faces[0];
      for (var k = 0; k < cnt; k++) {
        var i = f.faces[0] + k, a = -Math.PI / 2 + (k / (cnt - 1) - 0.5) * Math.PI * 1.7 + (hash(i, 4) - 0.5) * 0.3;
        var sp = Math.min(W, H) * (0.75 + 0.45 * hash(i, 5)), g = H * 1.5;
        var x = bx + Math.cos(a) * sp * bt * (W > H ? 1.25 : 0.9), y = by + Math.sin(a) * sp * bt + 0.5 * g * bt * bt;
        if (y > H + S) continue;
        drawBall(i, x, y, S * 1.5, (hash(i, 6) - 0.5) * 1.6 * bt, easeOutBack(clamp(bt / 0.3, 0, 1)));
      }
    }
  }
  function drawSideRain(t) { // two columns of faces falling forever
    if (t < T_SIDE) return;
    var fr = framed(), P = 5600, per = fr ? 8 : 5, colW = Math.min(W * 0.17, H * 0.3), half = Math.floor(N / 2);
    for (var c = 0; c < 2; c++) for (var j = 0; j < per; j++) {
      var off = j * P / per + c * P / (2 * per), tt = t - T_SIDE - off; if (tt < 0) continue;
      var n = Math.floor(tt / P), u = (tt - n * P) / P, s = n * per + j;
      var size = S * (0.8 + 0.45 * hash(c, j, n)), x = colW * (0.55 + (hash(c * 13 + j, n) - 0.5) * 0.55);
      if (fr) x = W * (0.065 + 0.205 * ((s * 0.618 + c * 0.3) % 1)); // inside the round frame: from its edge to beside the title
      x = (c ? W - x : x) + Math.sin(u * 9 + j) * colW * 0.1;
      // each side has its own half of the people and takes them in turn, so nobody falls twice at once
      size *= 1.3; drawBall(half > per && half % 5 ? 2 * (s * 5 % half) + c : Math.floor(hash(j, c, n + 99) * N), x, -size + u * (H * 0.98 + size), size, Math.sin(u * 6 + j * 2) * 0.22);
    }
  }
  function drawSnow(t, front) {
    var n = front ? 45 : 110, tt = t < 0 ? performance.now() : t;
    cx.fillStyle = front ? 'rgba(255,255,255,.9)' : 'rgba(255,255,255,.6)';
    for (var i = 0; i < n; i++) {
      var sp = (front ? 60 : 25) + hash(i, front ? 1 : 2) * 40, r = (front ? 2 : 1) + hash(i, 3) * (front ? 2.2 : 1.5);
      var y = (hash(i, 4) * (H + 20) + sp * tt / 1000) % (H + 20) - 10, x = hash(i, 5) * W + Math.sin(tt / 1300 + i) * 18;
      cx.beginPath(); cx.arc(x, y, r * Math.max(1, U / 70), 0, 7); cx.fill();
    }
  }

  /* ---------- sky extras: aurora ribbons, shooting stars, a string of lights along the top ---------- */
  var auroraSpr = null;
  function auroraSprites() {
    auroraSpr = [[140, 90], [175, 80], [285, 60]].map(function (hc) {
      var c = canvas(2, 128), g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 128);
      gr.addColorStop(0, 'hsla(' + hc[0] + ',90%,' + hc[1] + '%,0)'); gr.addColorStop(0.75, 'hsla(' + hc[0] + ',95%,' + (hc[1] - 25) + '%,.9)'); gr.addColorStop(1, 'hsla(' + hc[0] + ',95%,60%,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 2, 128); return c;
    });
  }
  function drawAurora(t) {
    if (t < 0) return;
    if (!auroraSpr) auroraSprites();
    var fade = clamp(t / 2500, 0, 1), steps = 70, sw = W / steps + 1;
    cx.save(); cx.globalCompositeOperation = 'lighter';
    for (var r = 0; r < 3; r++) for (var i = 0; i < steps; i++) {
      var u = i / steps, x = u * W;
      var y = H * (0.07 + r * 0.05 + 0.05 * Math.sin(u * 5 + t / 2300 + r * 2) + 0.025 * Math.sin(u * 11 - t / 1700 + r));
      var h = H * (0.18 + 0.07 * Math.sin(u * 7 + t / 1900 + r * 3));
      cx.globalAlpha = fade * (r === 2 ? 0.07 : 0.12) * clamp(0.55 + 0.45 * Math.sin(u * 9 + t / 1100 + r * 4), 0, 1) * Math.sin(Math.PI * u);
      cx.drawImage(auroraSpr[r], x, y, sw, h);
    }
    cx.restore();
  }
  function drawShootingStars(t) {
    if (t < 1500) return;
    var P = 3700, n = Math.floor((t - 1500) / P), tl = t - 1500 - n * P, D = 750; if (tl > D) return;
    var p = tl / D, sx = W * (0.1 + 0.8 * hash(n, 31)), sy = H * (0.03 + 0.22 * hash(n, 32)), dx = hash(n, 33) > 0.5 ? 1 : -1, L = W * 0.28;
    var hx = sx + dx * L * p * 0.9, hy = sy + L * p * 0.4, tx = hx - dx * W * 0.09, ty = hy - W * 0.04;
    var gr = cx.createLinearGradient(tx, ty, hx, hy); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,250,225,' + (1 - p * p) + ')');
    cx.save(); cx.strokeStyle = gr; cx.lineWidth = Math.max(2, U * 0.05); cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(tx, ty); cx.lineTo(hx, hy); cx.stroke();
    cx.fillStyle = 'rgba(255,255,240,' + (1 - p * p) + ')'; cx.beginPath(); cx.arc(hx, hy, U * 0.05, 0, 7); cx.fill(); cx.restore();
  }
  function drawLights(t) {
    if (t < 0) return;
    var swags = W > H ? 4 : 2, sag = H * 0.045, top = -H * 0.005, bulbs = W > H ? 9 : 8, cols = ['#ff3b4e', '#ffd23f', '#3ddc84', '#4fc3ff', '#ff8ad8'];
    var on = clamp((t - 300) / 1200, 0, 1), chase = Math.floor(t / 380);
    cx.save(); cx.strokeStyle = '#13361f'; cx.lineWidth = Math.max(2, U * 0.035);
    for (var s = 0; s < swags; s++) {
      var x0 = s * W / swags, x1 = (s + 1) * W / swags;
      cx.beginPath(); cx.moveTo(x0, top); cx.quadraticCurveTo((x0 + x1) / 2, top + sag * 2, x1, top); cx.stroke();
      for (var b = 1; b < bulbs; b++) {
        var q = b / bulbs, x = x0 + (x1 - x0) * q, y = top + sag * 4 * q * (1 - q) * 1 + U * 0.08, ci = (s * bulbs + b) % cols.length;
        var lit = on * ((s * bulbs + b + chase) % 3 === 0 ? 0.35 : 1);
        cx.fillStyle = '#2a2a2a'; cx.fillRect(x - U * 0.03, y - U * 0.09, U * 0.06, U * 0.06);
        if (lit > 0.5) { cx.globalCompositeOperation = 'lighter'; var gr = cx.createRadialGradient(x, y, 0, x, y, U * 0.3); gr.addColorStop(0, cols[ci] + '88'); gr.addColorStop(1, cols[ci] + '00'); cx.fillStyle = gr; cx.fillRect(x - U * 0.3, y - U * 0.3, U * 0.6, U * 0.6); cx.globalCompositeOperation = 'source-over'; }
        cx.globalAlpha = 0.35 + 0.65 * lit; cx.fillStyle = cols[ci]; cx.beginPath(); cx.ellipse(x, y + U * 0.03, U * 0.055, U * 0.085, 0, 0, 7); cx.fill(); cx.globalAlpha = 1;
      }
    }
    cx.restore();
  }

  /* ---------- little characters with face heads ---------- */
  var COST = {
    red: {body: '#c8102e', trim: '#fff', leg: '#2b3a55', boot: '#222', arm: '#c8102e', scarf: '#f2f2f2'},
    green: {body: '#1e8f4e', trim: '#f2c94c', leg: '#3a5f9e', boot: '#7a3e10', arm: '#1e8f4e', scarf: '#d7263d'},
    sheep: {body: '#f4f1ea', trim: '#fff', leg: '#3a3a3a', boot: '#222', arm: '#f4f1ea', wool: true},
    sweater: {body: '#1d3f7a', trim: '#fff', leg: '#3a5f9e', boot: '#3b2a1a', arm: '#1d3f7a', flakes: true},
    snow: {snowman: true},
    deer: {body: '#8b5a2b', trim: '#e8d2b0', leg: '#6b4220', boot: '#3b2a1a', arm: '#8b5a2b', antlers: true},
    gold: {body: '#b8860b', trim: '#fff2c0', leg: '#4a3520', boot: '#222', arm: '#b8860b', belt: true}
  };
  function limb(x0, y0, ang, len, w, col, end, endR) {
    var x1 = x0 + Math.sin(ang) * len, y1 = y0 + Math.cos(ang) * len;
    cx.strokeStyle = col; cx.lineWidth = w; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(x0, y0); cx.lineTo(x1, y1); cx.stroke();
    cx.fillStyle = end; cx.beginPath(); cx.arc(x1, y1, endR, 0, 7); cx.fill();
  }
  function rrect(x, y, w, h, r) { cx.beginPath(); if (cx.roundRect) cx.roundRect(x, y, w, h, r); else cx.rect(x, y, w, h); cx.fill(); }
  /* a: {x, face, cost, dir, phase, walk, hop, armUp, armsFwd, headRot, carry, scaleX, squash}; feet on yg */
  function wears(i) { return names && window.xmasBody && xmasBody.ready() && xmasBody.wears(names[((i % N) + N) % N]) || ''; } // somebody's own outfit (body.js), in place of the skit's costume
  function drawChar(a, yg) {
    var u = U, own = wears(a.face), c = COST[own ? 'red' : a.cost], ph = a.phase || 0, hop = a.hop || 0, neck, HS = u * 1.06;
    if (c.snowman && a.walk) hop += Math.abs(Math.sin(ph)) * u * 0.15;
    var sw = a.walk ? Math.sin(ph) : 0;
    cx.save(); cx.translate(a.x, yg - hop); cx.scale((a.dir || 1) * (a.scaleX || 1), 1);
    cx.fillStyle = 'rgba(20,40,80,.18)'; cx.beginPath(); cx.ellipse(0, hop, u * 0.4, u * 0.08, 0, 0, 7); cx.fill();
    if (c.snowman) {
      cx.fillStyle = '#fbfdff'; cx.strokeStyle = '#c9d6e6'; cx.lineWidth = u * 0.03;
      cx.beginPath(); cx.arc(0, -u * 0.36, u * 0.38, 0, 7); cx.fill(); cx.stroke();
      cx.beginPath(); cx.arc(0, -u * 0.86, u * 0.27, 0, 7); cx.fill(); cx.stroke();
      cx.fillStyle = '#222'; [-0.95, -0.8, -0.65].forEach(function (k) { cx.beginPath(); cx.arc(u * 0.05, u * k, u * 0.035, 0, 7); cx.fill(); });
      var sh0 = -u * 0.95;
      [-1, 1].forEach(function (s) { cx.strokeStyle = '#6b4220'; cx.lineWidth = u * 0.05; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(s * u * 0.22, sh0); cx.lineTo(s * u * 0.6, sh0 - u * (a.armUp && s > 0 ? 0.45 : 0.12) + Math.sin(ph + s) * u * 0.05); cx.stroke(); });
      cx.fillStyle = '#c8102e'; cx.fillRect(-u * 0.28, -u * 1.14, u * 0.56, u * 0.1);
      neck = -u * 1.02;
    } else if (window.xmasBody && xmasBody.ready()) { // painted body (body.js)
      var bu = u * 0.88, cw = a.walk ? Math.cos(ph) : 0;
      xmasBody.figure(cx, bu, own || {red: 'red', green: 'green', sheep: 'cream', sweater: 'blue', deer: 'brown', gold: 'gold'}[a.cost] || 'red', {
        hip: 0.595 - Math.abs(sw) * 0.045, feet: [[-0.08 + sw * 0.21, -Math.max(0, cw) * 0.09], [0.1 - sw * 0.21, -Math.max(0, -cw) * 0.09]], // legs nearly straight: people walk upright
        back: a.tada ? [-0.5, -0.66 + a.tada] : a.armsFwd ? [0.3, -0.12] : [-0.24 - sw * 0.2, 0.13 - Math.abs(sw) * 0.03], hand: a.tada ? [0.47, -0.78 + a.tada] : a.armUp ? [0.44 + Math.sin(ph * 2) * 0.03, -0.8] : a.armsFwd ? a.carry ? [0.5, -0.16] : [0.58, -0.5] : [0.26 + sw * 0.2, 0.13 - Math.abs(sw) * 0.03],
        held: a.carry === 'gift' ? function () { cx.fillStyle = '#8f1322'; cx.fillRect(bu * 0.26, -bu * 0.46, bu * 0.48, bu * 0.42); cx.fillStyle = '#d7263d'; cx.fillRect(bu * 0.28, -bu * 0.44, bu * 0.44, bu * 0.38); cx.fillStyle = '#f2c94c'; cx.fillRect(bu * 0.46, -bu * 0.44, bu * 0.08, bu * 0.38); cx.fillRect(bu * 0.28, -bu * 0.3, bu * 0.44, bu * 0.08); } : null
      });
      neck = -bu * (1.09 - Math.abs(sw) * 0.045);
    } else {
      var hip = -u * 0.4, L = u * 0.38, lw = u * 0.15, sh = hip - u * 0.6;
      var cs = a.walk ? Math.cos(ph) : 0;
      limb(-u * 0.12, hip, sw * 0.5, L * (1 - 0.28 * Math.max(0, cs)), lw, c.leg, c.boot, u * 0.1);
      limb(u * 0.12, hip, -sw * 0.5, L * (1 - 0.28 * Math.max(0, -cs)), lw, c.leg, c.boot, u * 0.1);
      limb(-u * 0.27, sh + u * 0.12, a.armsFwd ? Math.PI / 2 - 0.2 : -sw * 0.6, u * 0.36, u * 0.13, c.arm, '#f1c7a4', u * 0.075);
      cx.fillStyle = c.body; rrect(-u * 0.32, sh, u * 0.64, hip - sh + u * 0.04, u * 0.16);
      if (c.belt) { cx.fillStyle = c.trim; cx.fillRect(-u * 0.04, sh + u * 0.05, u * 0.08, u * 0.3); cx.fillStyle = '#1a1a1a'; cx.fillRect(-u * 0.32, hip - u * 0.2, u * 0.64, u * 0.1); cx.fillStyle = '#f2c94c'; cx.fillRect(-u * 0.07, hip - u * 0.21, u * 0.14, u * 0.12); }
      if (c.scarf) { cx.fillStyle = c.scarf; cx.fillRect(-u * 0.3, sh, u * 0.6, u * 0.1); cx.fillRect(u * 0.05, sh, u * 0.1, u * 0.3); }
      if (c.wool) { cx.fillStyle = '#ffffff'; for (var wz = 0; wz < 7; wz++) { cx.beginPath(); cx.arc(-u * 0.27 + (wz % 4) * u * 0.18, sh + u * 0.1 + Math.floor(wz / 4) * u * 0.3, u * 0.11, 0, 7); cx.fill(); } }
      if (c.stripe) { cx.fillStyle = c.trim; cx.fillRect(-u * 0.32, hip - u * 0.16, u * 0.64, u * 0.07); for (var z = -2; z <= 2; z++) { cx.beginPath(); cx.moveTo(z * u * 0.13 - u * 0.06, sh + u * 0.02); cx.lineTo(z * u * 0.13 + u * 0.06, sh + u * 0.02); cx.lineTo(z * u * 0.13, sh + u * 0.14); cx.fill(); } }
      if (c.antlers) { cx.fillStyle = c.trim; cx.beginPath(); cx.ellipse(0, (sh + hip) / 2 + u * 0.03, u * 0.18, u * 0.2, 0, 0, 7); cx.fill(); }
      if (c.flakes) { cx.fillStyle = c.trim; cx.fillRect(-u * 0.32, sh + u * 0.2, u * 0.64, u * 0.05); cx.font = (u * 0.16) + 'px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('❄', -u * 0.15, sh + u * 0.36); cx.fillText('❄', u * 0.15, sh + u * 0.36); }
      limb(u * 0.27, sh + u * 0.12, a.armUp ? Math.PI - 0.25 + Math.sin(ph * 2) * 0.1 : a.armsFwd ? Math.PI / 2 - 0.1 : sw * 0.6, u * 0.36, u * 0.13, c.arm, '#f1c7a4', u * 0.075);
      if (a.carry === 'gift') { cx.fillStyle = '#d7263d'; cx.fillRect(u * 0.25, sh + u * 0.02, u * 0.44, u * 0.38); cx.fillStyle = '#f2c94c'; cx.fillRect(u * 0.43, sh + u * 0.02, u * 0.08, u * 0.38); cx.fillRect(u * 0.25, sh + u * 0.16, u * 0.44, u * 0.08); }
      neck = sh + u * 0.06;
    }
    if (c.antlers) {
      cx.strokeStyle = '#7a4a1f'; cx.lineWidth = u * 0.06; cx.lineCap = 'round';
      [-1, 1].forEach(function (s) { var bx0 = s * u * 0.25, by0 = neck - u * 0.62; cx.beginPath(); cx.moveTo(bx0, by0); cx.lineTo(bx0 + s * u * 0.18, by0 - u * 0.35); cx.moveTo(bx0 + s * u * 0.08, by0 - u * 0.15); cx.lineTo(bx0 + s * u * 0.3, by0 - u * 0.18); cx.moveTo(bx0 + s * u * 0.13, by0 - u * 0.26); cx.lineTo(bx0 + s * u * 0.02, by0 - u * 0.45); cx.stroke(); });
    }
    cx.restore();
    if (a.head) { cx.save(); cx.translate(a.x, yg - hop + neck); headOn(cx, xmasFaceSide(a.head, (a.dir || 1) * (a.scaleX || 1)), 0, 0, HS, a.headRot || 0); cx.restore(); return; }
    drawHead(a.face, a.x, yg - hop + neck, HS, a.headRot || 0, a.squash ? 1 + a.squash : 0, a.squash ? 1 - a.squash : 0, (a.dir || 1) * (a.scaleX || 1));
  }
  function bubble(txt, x, y, p, col) { // "짝!" / "퍽!" pops
    if (p < 0 || p > 1) return;
    var sc = easeOutBack(clamp(p / 0.25, 0, 1)), al = p > 0.7 ? (1 - p) / 0.3 : 1;
    cx.save(); cx.globalAlpha = al; cx.translate(x, y - p * U * 0.4); cx.scale(sc, sc);
    cx.fillStyle = col || '#ffd34d'; cx.beginPath();
    for (var k = 0; k < 16; k++) { var r = k % 2 ? U * 0.32 : U * 0.5, a = k / 16 * 6.283; cx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    cx.closePath(); cx.fill();
    cx.fillStyle = '#5a1010'; cx.font = '900 ' + (U * 0.34) + 'px system-ui,sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(txt, 0, U * 0.02);
    cx.restore();
  }
  var PIC = {}; ['sp-sled', 'sp-pine', 'sp-lights', 'sp-frame'].forEach(function (n) { PIC[n] = new Image(); PIC[n].src = '/art/' + n + '.webp'; }); PIC['sp-frame'].onload = function () { layout(); };
  function pic(n, x, base, h) { var i = PIC[n]; if (!i.naturalWidth) return false; var w = h * i.naturalWidth / i.naturalHeight; cx.drawImage(i, x - w / 2, base - h, w, h); return true; } // painted prop standing on `base`
  function drawSled(x, face, d, deerX, yg) {
    var u = U;
    cx.strokeStyle = '#6b4220'; cx.lineWidth = u * 0.04; cx.beginPath(); cx.moveTo(x + d * u * 0.5, yg - u * 0.35); cx.lineTo(deerX, yg - u * 0.75); cx.stroke();
    cx.save(); cx.translate(x, yg); cx.scale(d, 1);
    if (PIC['sp-sled'].naturalWidth && window.xmasBody && xmasBody.ready()) { cx.save(); cx.translate(-u * 0.12, -u * 0.38); xmasBody.torso(cx, u * 0.88, wears(face) || 'red'); cx.restore(); pic('sp-sled', 0, u * 0.05, u * 0.72); cx.restore(); drawHead(face, x - d * u * 0.12, yg - u * 0.83, u * 1.06, Math.sin(x / 40) * 0.08, 0, 0, d); return; }
    cx.strokeStyle = '#c9a14a'; cx.lineWidth = u * 0.06; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(-u * 0.6, -u * 0.04); cx.lineTo(u * 0.5, -u * 0.04); cx.quadraticCurveTo(u * 0.78, -u * 0.04, u * 0.7, -u * 0.25); cx.stroke();
    cx.fillStyle = '#c8102e'; rrect(-u * 0.3, -u * 0.85, u * 0.5, u * 0.5, u * 0.14);
    cx.fillStyle = '#9e0f24'; rrect(-u * 0.6, -u * 0.42, u * 1.1, u * 0.3, u * 0.08);
    cx.restore();
    drawHead(face, x - d * u * 0.05, yg - u * 0.79, u * 1.1, Math.sin(x / 40) * 0.08, 0, 0, d);
  }

  /* skits: each runs for SK ms, alternating direction; everything comes from tau = ms into the skit */
  var SK = 8600, SKITS = 12, ORDER = [0, 6, 1, 9, 2, 7, 3, 10, 4, 8, 5, 11];
  function skitAt(t, back) { if (t < T_WALK) return null; var k = Math.floor((t - T_WALK) / SK) - (back || 0); if (k < 0) return null; return {k: k, tau: t - T_WALK - k * SK, type: ORDER[k % SKITS], dir: k % 2 ? -1 : 1}; }
  function fid(k, j) { return (k * 5 + j * 9 + 3) % N; }
  var AGE = {}; // 20대 / 30대 / 40대, so the sled is always pulled by someone younger than the rider
  [['고영준 강성민 오민진 김도헌 최윤미 최윤진 고영찬 임예을', 2], ['임가을 박세원 박병도 이은총 이승현 송재승 홍성철 김경희', 3], ['김인걸 홍성혜 김은진 현세은 허원강 송경선 오승환 한지애 이재욱 김보경', 4]].forEach(function (g) { g[0].split(' ').forEach(function (n) { AGE[n] = g[1]; }); });
  function ageOf(i) { return names && AGE[names[i]] || 0; }
  /* [younger, older]: the younger one always takes the sled-pulling, snowman-costume and slipping parts */
  function sledPair(k) {
    if (!names) return [fid(k, 0), fid(k, 1)];
    for (var a = 0; a < 12; a++) for (var b = 0; b < 12; b++) { var p = fid(k + a, 0), r = fid(k + b, 1); if (p !== r && ageOf(p) && ageOf(p) < ageOf(r)) return [p, r]; }
    return [fid(k, 0), fid(k, 1)];
  }
  /* returns {act, fx, ev}; ev = [[absolute ms, sound]] */
  function skit(t, back) {
    var s = skitAt(t, back); if (!s) return null;
    var yg = H * (framed() ? 0.91 : 0.9), m = U * 1.5, v = W / 6.2 / 1000, d = s.dir, tau = s.tau, k = s.k, base = T_WALK + k * SK;
    var X = function (p) { return d > 0 ? -m + p : W + m - p; };
    var act = [], fx = [], ev = [];
    var walkA = function (p, face, cost, o) { var a = {x: X(p), face: face, cost: cost, dir: d, phase: p / (U * 0.14), walk: true}; for (var q in (o || {})) a[q] = o[q]; return a; };
    if (s.type === 0) { // carrying a present, with a friend who waves
      var p = v * tau, wave = Math.abs(X(p - U * 1.3) - W / 2) < U * 2;
      act.push(walkA(p, fid(k, 0), 'red', {carry: 'gift', armsFwd: true}));
      act.push(walkA(p - U * 1.3, fid(k, 1), 'green', {armUp: wave}));
    } else if (s.type === 1) { // gift exchange: meet in the middle, swap presents, happy hop
      var tx1 = (W / 2 + m - U * 0.5) / v, dx1 = tau - tx1, meet = dx1 > 0 && dx1 < 1600, px = v * Math.min(tau, tx1) + v * Math.max(0, dx1 - 1600), swapQ = clamp(dx1 / 600, 0, 1);
      [0, 1].forEach(function (j) {
        var dj = j ? -1 : 1;
        act.push({x: j ? W + m - px : -m + px, face: fid(k, j), cost: j ? 'sweater' : 'green', dir: dj, phase: px / (U * 0.14), walk: !meet, carry: (dx1 < 0 || dx1 > 600) ? 'gift' : null, armsFwd: dx1 < 0 || dx1 > 600, armUp: dx1 > 700 && dx1 < 1600, hop: dx1 > 700 && dx1 < 1600 ? Math.abs(Math.sin((dx1 - 700) / 150 + j)) * U * 0.25 : 0});
        if (dx1 > 0 && dx1 < 600) { var ox = j ? W + m - px : -m + px, oo = j ? -m + px : W + m - px, gx0 = ox + dj * U * 0.47, gx1 = oo - dj * U * 0.47; fx.push(['giftfly', gx0 + (gx1 - gx0) * swapQ, yg - U * 0.85 - Math.sin(Math.PI * swapQ) * U * (j ? 1.4 : 0.9), j]); }
      });
      ev.push([base + tx1 + 50, 'throwS'], [base + tx1 + 650, 'bells']);
    } else if (s.type === 2) { // high five in the middle
      var tm = (W / 2 + m - U * 0.45) / v, stop = tau > tm && tau < tm + 800, pp = v * Math.min(tau, tm) + v * Math.max(0, tau - tm - 800);
      act.push({x: -m + pp, face: fid(k, 0), cost: 'red', dir: 1, phase: pp / (U * 0.14), walk: !stop, armUp: stop});
      act.push({x: W + m - pp, face: fid(k, 1), cost: 'sheep', dir: -1, phase: pp / (U * 0.14), walk: !stop, armUp: stop});
      ev.push([base + tm + 180, 'clap']);
      if (tau > tm + 150) fx.push(['pop', '짝!', W / 2, yg - U * 2.3, (tau - tm - 150) / 900]);
    } else if (s.type === 3) { // a friend pulls another on a sled; the one pulling is always from a younger age group
      var ps = v * 1.25 * tau, pr = sledPair(k);
      act.push(walkA(ps, pr[0], 'deer', {phase: ps / (U * 0.1)}));
      fx.push(['sled', X(ps - U * 1.7), pr[1], d, X(ps) - d * U * 0.15]);
      for (var q = 0; q < 5; q++) ev.push([base + q * 1500, 'bells']);
    } else if (s.type === 4) { // two friends stop and dance
      var tsd = (W / 2 + m - U * 0.2) / v, dance = tau > tsd && tau < tsd + 2800, pd = v * Math.min(tau, tsd) + v * Math.max(0, tau - tsd - 2800), dt = tau - tsd;
      [0, 1].forEach(function (j) {
        var sn = Math.sin(dt / 220 + j * 1.57);
        act.push(walkA(pd - j * U * 1.2, sledPair(k)[j], j ? 'gold' : 'snow', {walk: !dance, hop: dance ? Math.abs(sn) * U * 0.35 : 0, armUp: dance && sn > 0, headRot: dance ? Math.sin(dt / 180 + j) * 0.3 : 0, scaleX: dance && Math.floor(dt / 700) % 2 ? -1 : 1}));
      });
      if (dance) for (var hI = 0; hI < 9; hI++) { var hp = (dt - hI * 300) / 1400; if (hp > 0 && hp < 1) fx.push(['heart', X(pd - U * 0.6) + Math.sin(hI * 2.1) * U * 0.8, yg - U * 2 - hp * U * 1.6, hp, hI]); }
      for (var hb = 0; hb < 12; hb++) ev.push([base + tsd + hb * 230, 'hop']);
    } else if (s.type === 6) { // carol choir with candles
      var tc = (W / 2 + m + U * 1.1) / v, sing = tau > tc && tau < tc + 3200, pq = v * Math.min(tau, tc) + v * Math.max(0, tau - tc - 3200), dq = tau - tc;
      ['sweater', 'sheep', 'green'].forEach(function (c, j) {
        var a = walkA(pq - j * U * 1.1, fid(k, j), c, {walk: !sing, armsFwd: true, headRot: sing ? Math.sin(dq / 380 + j) * 0.15 : 0, hop: sing ? Math.abs(Math.sin(dq / 380 + j)) * U * 0.05 : 0});
        act.push(a); fx.push(['candle', a.x + d * U * 0.6, yg - U * 0.95 - (a.hop || 0), tau + j * 77]);
      });
      if (sing) for (var nI = 0; nI < 10; nI++) { var np = (dq - nI * 300) / 1500; if (np > 0 && np < 1) fx.push(['heart', X(pq - ((nI % 3) * U * 1.1)) + Math.sin(nI * 1.7 + np * 4) * U * 0.4, yg - U * 2.1 - np * U * 1.5, np, nI % 2 ? 1 : 0, nI % 2 ? '♫' : '♪']); }
      ev.push([base + tc + 100, 'sparkle'], [base + tc + 1700, 'bells']);
    } else if (s.type === 7) { // a present that bursts open with a friend inside
      var tg = (W / 2 + m - U * 0.8) / v, pg = v * Math.min(tau, tg) + v * Math.max(0, tau - tg - 3000), dg = tau - tg, gx = X(v * tg + U * 0.8), op = dg - 900;
      act.push(walkA(pg, fid(k, 0), 'red', {walk: !(dg > 0 && dg < 3000), carry: dg < 0 ? 'gift' : null, armsFwd: dg < 0, armUp: op > 0 && op < 2100, hop: op > 0 && op < 500 ? Math.sin(op / 500 * Math.PI) * U * 0.35 : 0, headRot: op > 0 && op < 400 ? -0.25 : 0}));
      if (dg > 0) {
        if (op > 1500) act.push(walkA(pg + U * 0.8 + U * 0.2, fid(k, 2), 'gold', {walk: dg > 3000, armUp: dg < 3000, hop: dg < 3000 ? Math.abs(Math.sin(op / 160)) * U * 0.12 : 0}));
        fx.push(['box', gx, yg, dg, op, fid(k, 2)]);
      }
      if (op > 0) { fx.push(['pop', '짠!', gx, yg - U * 3.0, op / 1000]); for (var cI = 0; cI < 26; cI++) fx.push(['conf', gx, yg - U * 0.9, op / 1600, cI, k]); }
      ev.push([base + tg + 900, 'boing'], [base + tg + 950, 'sparkle']);
    } else if (s.type === 8) { // slips on an ice patch, friend helps up
      var pI = W / 2 + m, tI = pI / v, dI = tau - tI, down = dI > 0 && dI < 2600, ang = dI < 0 ? 0 : dI < 350 ? 1.35 * Math.sin(dI / 350 * Math.PI / 2) : dI < 1900 ? 1.35 : dI < 2500 ? 1.35 * (1 - (dI - 1900) / 600) : 0;
      var pA2 = dI < 0 ? v * tau : dI < 2600 ? pI + U * 0.3 * clamp(dI / 350, 0, 1) : pI + U * 0.3 + v * (dI - 2600);
      var tB = (pI + U * 0.4) / v, pB2 = tau < tB ? v * tau - U * 1.7 : tau < tI + 2600 ? pI - U * 1.3 : pI - U * 1.3 + v * (dI - 2600);
      fx.push(['ice', X(pI + U * 0.1), yg, clamp(tau / 400, 0, 1) * clamp((tI + 4200 - tau) / 500, 0, 1)]);
      act.push(walkA(pA2, sledPair(k)[0], 'green', {walk: !down, rot: -d * ang, armUp: dI > 0 && dI < 350, headRot: dI > 400 && dI < 1900 ? Math.sin(dI / 120) * 0.25 : 0}));
      act.push(walkA(pB2, sledPair(k)[1], 'sweater', {walk: !(tau > tB && dI < 2600), armsFwd: tau > tB && dI < 2600}));
      if (dI > 350 && dI < 1900) for (var st = 0; st < 3; st++) { var sa = dI / 260 + st * 2.094; fx.push(['star', X(pA2) - d * U * 1.35 + Math.cos(sa) * U * 0.45, yg - U * 0.55 + Math.sin(sa) * U * 0.15]); }
      if (dI > 300) fx.push(['pop', '꽈당!', X(pI) - d * U * 0.6, yg - U * 2.0, (dI - 300) / 900, '#bfe8ff']);
      ev.push([base + tI, 'slip']);
    } else if (s.type === 9) { // group selfie with a flash
      var tf = (W / 2 + m + U * 1.1) / v, pose = tau > tf && tau < tf + 2800, pf = v * Math.min(tau, tf) + v * Math.max(0, tau - tf - 2800), df = tau - tf;
      ['gold', 'red', 'deer'].forEach(function (c, j) {
        var a = walkA(pf - j * U * 1.05, fid(k, j), c, {walk: !pose, armUp: pose && (j === 0 || df > 700), hop: pose && df > 700 && df < 1000 ? U * 0.15 : 0, headRot: pose ? (j - 1) * -0.12 : 0});
        act.push(a);
        if (j === 0 && pose) fx.push(['phone', a.x + d * U * 0.38, yg - U * 1.42, df]);
      });
      if (df > 1500 && df < 1800) flashA = Math.max(flashA, 0.75 * (1 - (df - 1500) / 300));
      if (df > 1500) fx.push(['pop', '찰칵!', X(pf - U * 1.05), yg - U * 3.0, (df - 1500) / 1000]);
      if (df > 1700) fx.push(['photo', clamp(X(pf - U * 1.05) + d * U * 3.6, U * 2, W - U * 2), yg - U * 2.2, (df - 1700) / 2400, k]);
      ev.push([base + tf + 1500, 'shutter']);
    } else if (s.type === 10) { // putting the star on a little Christmas tree
      var tx = W / 2, pT = (d > 0 ? tx - U * 0.9 + m : W + m - tx - U * 0.9), tt2 = pT / v, dt2 = tau - tt2, py = v * Math.min(tau, tt2) + v * Math.max(0, tau - tt2 - 2600);
      var hold = dt2 > 0 && dt2 < 2600, lit = dt2 > 900;
      fx.push(['tree', tx, yg, clamp(tau / 500, 0, 1) * clamp((tt2 + 4800 - tau) / 600, 0, 1), lit ? tau : -1, dt2]);
      var hx = X(py) + d * U * 0.55, hy = hold ? yg - U * 1.25 : yg - U * 0.95, starQ = clamp((dt2 - 300) / 500, 0, 1);
      if (dt2 < 800) fx.push(['bigstar', hx + (tx - hx) * starQ, hy + (yg - U * 2.45 - hy) * starQ, 1]);
      act.push(walkA(py, sledPair(k)[0], 'snow', {walk: !hold, armUp: hold && dt2 < 900}));
      act.push(walkA(py - U * 1.3, sledPair(k)[1], 'red', {walk: !hold, armUp: lit && hold, hop: lit && hold ? Math.abs(Math.sin(dt2 / 170)) * U * 0.2 : 0}));
      if (dt2 > 950) fx.push(['pop', '반짝!', tx, yg - U * 3.2, (dt2 - 950) / 1000, '#fff2a8']);
      ev.push([base + tt2 + 950, 'sparkle']);
    } else if (s.type === 11) { // ice skating pair, with a spin in the middle
      var vs = v * 1.3, ts2 = (W / 2 + m) / vs, ds = tau - ts2, spin = ds > 0 && ds < 1200, pk = vs * Math.min(tau, ts2) + vs * Math.max(0, ds - 1200);
      [0, 1].forEach(function (j) {
        var gl = Math.sin(tau / 260 + j);
        act.push(walkA(pk - j * U * 1.05, fid(k, j), j ? 'sweater' : 'gold', {walk: false, rot: spin ? 0 : d * 0.12, armsFwd: j === 1, armUp: j === 0 && !spin, scaleX: spin && Math.floor(ds / 150 + j) % 2 ? -1 : 1, hop: Math.max(0, gl) * U * 0.04}));
      });
      for (var tr2 = 0; tr2 < 2; tr2++) fx.push(['trail', X(pk - tr2 * U * 1.05), yg, d]);
      if (spin) for (var sI = 0; sI < 6; sI++) { var sa2 = ds / 140 + sI * 1.047; fx.push(['star', X(pk - U * 0.5) + Math.cos(sa2) * U * 1.2, yg - U * 1.0 + Math.sin(sa2) * U * 0.35]); }
      ev.push([base + ts2, 'sparkle']);
    } else { // conga line
      var pc = v * 0.9 * tau;
      ['gold', 'red', 'green', 'sheep'].forEach(function (c, j) {
        act.push(walkA(pc - j * U * 1.0, fid(k, j), c, {hop: Math.abs(Math.sin(tau / 200 + j * 0.8)) * U * 0.15, armsFwd: j > 0, armUp: j === 0}));
      });
    }
    act.sort(function (a, b) { return (a.x - b.x) * d; });
    return {act: act, fx: fx, ev: ev, yg: yg};
  }
  function drawSkit(t, back) {
    var s = skit(t, back); if (!s) return;
    s.fx.forEach(function (f) {
      if (f[0] === 'sled') drawSled(f[1], f[2], f[3], f[4], s.yg);
      if (f[0] === 'ice') { cx.save(); cx.globalAlpha = f[3]; cx.fillStyle = 'rgba(190,235,255,.85)'; cx.beginPath(); cx.ellipse(f[1], f[2], U * 0.9, U * 0.13, 0, 0, 7); cx.fill(); cx.fillStyle = 'rgba(255,255,255,.9)'; cx.fillRect(f[1] - U * 0.4, f[2] - U * 0.04, U * 0.3, U * 0.03); cx.restore(); }
      if (f[0] === 'trail') { var gr = cx.createLinearGradient(f[1] - f[3] * U * 2.5, 0, f[1], 0); gr.addColorStop(0, 'rgba(220,245,255,0)'); gr.addColorStop(1, 'rgba(220,245,255,.8)'); cx.strokeStyle = gr; cx.lineWidth = U * 0.04; cx.beginPath(); cx.moveTo(f[1] - f[3] * U * 2.5, f[2] + U * 0.02); cx.lineTo(f[1], f[2] + U * 0.02); cx.stroke(); }
      if (f[0] === 'tree') drawTree(f[1], f[2], f[3], f[4], f[5]);
      if (f[0] === 'box') drawBox(f[1], f[2], f[3], f[4], f[5]);
    });
    s.act.forEach(function (a) {
      if (!a.rot) { drawChar(a, s.yg); return; }
      cx.save(); cx.translate(a.x, s.yg - U * 0.15); cx.rotate(a.rot); cx.translate(-a.x, -(s.yg - U * 0.15)); drawChar(a, s.yg); cx.restore();
    });
    s.fx.forEach(function (f) {
      if (f[0] === 'ball') { var q = f[1], x = f[2] + (f[4] - f[2]) * q, y = f[3] + (f[5] - f[3]) * q - Math.sin(Math.PI * q) * U * 0.9; cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(x, y, U * 0.1, 0, 7); cx.fill(); }
      if (f[0] === 'pop') bubble(f[1], f[2], f[3], f[4], f[5]);
      if (f[0] === 'heart') { cx.save(); cx.globalAlpha = 1 - f[3]; cx.fillStyle = ['#ff4d6d', '#ffd166', '#7ee8a5'][f[4] % 3]; cx.font = (U * 0.45) + 'px sans-serif'; cx.textAlign = 'center'; cx.fillText(f[5] || (f[4] % 2 ? '♥' : '♪'), f[1], f[2]); cx.restore(); }
      if (f[0] === 'candle') { cx.fillStyle = '#fff7e0'; cx.fillRect(f[1] - U * 0.045, f[2] - U * 0.3, U * 0.09, U * 0.3); var fl = 1 + 0.15 * Math.sin(f[3] / 60) + 0.1 * Math.sin(f[3] / 23); cx.save(); cx.globalCompositeOperation = 'lighter'; var g2 = cx.createRadialGradient(f[1], f[2] - U * 0.38, 0, f[1], f[2] - U * 0.38, U * 0.45); g2.addColorStop(0, 'rgba(255,200,90,.55)'); g2.addColorStop(1, 'rgba(255,200,90,0)'); cx.fillStyle = g2; cx.fillRect(f[1] - U * 0.45, f[2] - U * 0.83, U * 0.9, U * 0.9); cx.restore(); cx.fillStyle = '#ffcf4d'; cx.beginPath(); cx.ellipse(f[1], f[2] - U * 0.38, U * 0.05, U * 0.09 * fl, 0, 0, 7); cx.fill(); cx.fillStyle = '#fff'; cx.beginPath(); cx.ellipse(f[1], f[2] - U * 0.36, U * 0.022, U * 0.04, 0, 0, 7); cx.fill(); }
      if (f[0] === 'giftfly') { cx.save(); cx.translate(f[1], f[2]); cx.fillStyle = f[3] ? '#1e8f4e' : '#d7263d'; cx.fillRect(-U * 0.22, -U * 0.2, U * 0.44, U * 0.38); cx.fillStyle = '#f2c94c'; cx.fillRect(-U * 0.04, -U * 0.2, U * 0.08, U * 0.38); cx.fillRect(-U * 0.22, -U * 0.05, U * 0.44, U * 0.08); cx.restore(); }
      if (f[0] === 'star') { cx.fillStyle = '#ffe066'; cx.font = (U * 0.3) + 'px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('★', f[1], f[2]); }
      if (f[0] === 'bigstar') drawStar(f[1], f[2], U * 0.28);
      if (f[0] === 'phone') { cx.fillStyle = '#222'; rrect(f[1] - U * 0.09, f[2] - U * 0.15, U * 0.18, U * 0.3, U * 0.04); cx.fillStyle = '#7fd3ff'; cx.fillRect(f[1] - U * 0.06, f[2] - U * 0.11, U * 0.12, U * 0.2); }
      if (f[0] === 'conf') { var q2 = f[3]; if (q2 > 0 && q2 < 1) { var ca = -Math.PI / 2 + (hash(f[4], f[5], 3) - 0.5) * 2.6, cs2 = U * (2 + 2 * hash(f[4], f[5], 4)); cx.save(); cx.globalAlpha = 1 - q2; cx.translate(f[1] + Math.cos(ca) * cs2 * q2, f[2] + Math.sin(ca) * cs2 * q2 + U * 3 * q2 * q2); cx.rotate(q2 * 12 + f[4]); cx.fillStyle = ['#ff3b4e', '#ffd23f', '#3ddc84', '#4fc3ff', '#ffffff'][f[4] % 5]; cx.fillRect(-U * 0.07, -U * 0.04, U * 0.14, U * 0.08); cx.restore(); } }
      if (f[0] === 'photo') { var q3 = f[3]; if (q3 > 0 && q3 < 1) { var ph2 = U * 1.6; cx.save(); cx.globalAlpha = q3 > 0.75 ? (1 - q3) / 0.25 : 1; cx.translate(f[1], f[2] - q3 * U * 0.4); cx.rotate(-0.08 + Math.sin(q3 * 5) * 0.04); cx.scale(easeOutBack(clamp(q3 / 0.2, 0, 1)), easeOutBack(clamp(q3 / 0.2, 0, 1))); cx.fillStyle = '#fff'; cx.fillRect(-ph2 * 1.1, -ph2 * 0.55, ph2 * 2.2, ph2 * 1.25); cx.fillStyle = '#1d3f7a'; cx.fillRect(-ph2, -ph2 * 0.45, ph2 * 2, ph2 * 0.9); for (var pj = 0; pj < 3; pj++) cx.drawImage(spr(fid(f[4], pj)), -ph2 * 0.95 + pj * ph2 * 0.63, -ph2 * 0.38, ph2 * 0.62, ph2 * 0.62); cx.restore(); } }
    });
  }

  function drawStar(x, y, r) {
    cx.save(); cx.fillStyle = '#ffd84d'; cx.strokeStyle = '#fff6c0'; cx.lineWidth = r * 0.12; cx.beginPath();
    for (var i = 0; i < 10; i++) { var rr = i % 2 ? r * 0.45 : r, a = -Math.PI / 2 + i * Math.PI / 5; cx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    cx.closePath(); cx.fill(); cx.stroke(); cx.restore();
  }
  function drawTree(x, yg, alpha, litT, dt) {
    if (alpha <= 0) return;
    var u = U; cx.save(); cx.globalAlpha = alpha;
    if (pic(litT >= 0 ? 'sp-lights' : 'sp-pine', x, yg + u * 0.05, u * 2.5)) { if (dt > 800) drawStar(x, yg - u * 2.45, u * 0.28 * Math.max(0.9, easeOutBack(clamp((dt - 800) / 300, 0, 1))) * (litT >= 0 ? 1 + 0.08 * Math.sin(litT / 150) : 1)); cx.restore(); return; }
    cx.fillStyle = '#6b4220'; cx.fillRect(x - u * 0.12, yg - u * 0.35, u * 0.24, u * 0.35);
    [[0, 1.2, 0.95], [0.65, 1.0, 0.75], [1.2, 0.85, 0.55]].forEach(function (l) { cx.fillStyle = '#1f7a45'; cx.beginPath(); cx.moveTo(x - u * l[2], yg - u * (0.3 + l[0])); cx.lineTo(x + u * l[2], yg - u * (0.3 + l[0])); cx.lineTo(x, yg - u * (0.3 + l[0] + l[1])); cx.fill(); });
    var bl = [[-0.55, 0.45], [0.4, 0.55], [-0.2, 0.75], [0.15, 1.05], [-0.4, 1.15], [0.35, 1.3], [-0.1, 1.55], [0.2, 1.75], [-0.15, 1.95], [0.5, 0.4]];
    bl.forEach(function (b, i) {
      var on = litT >= 0 && Math.floor(litT / 300 + i) % 3 !== 0, col = ['#ff3b4e', '#ffd23f', '#4fc3ff', '#ff8ad8'][i % 4];
      if (on) { cx.save(); cx.globalCompositeOperation = 'lighter'; var g = cx.createRadialGradient(x + b[0] * u, yg - b[1] * u, 0, x + b[0] * u, yg - b[1] * u, u * 0.22); g.addColorStop(0, col + 'aa'); g.addColorStop(1, col + '00'); cx.fillStyle = g; cx.fillRect(x + b[0] * u - u * 0.22, yg - b[1] * u - u * 0.22, u * 0.44, u * 0.44); cx.restore(); }
      cx.fillStyle = on ? col : '#3d5a4a'; cx.beginPath(); cx.arc(x + b[0] * u, yg - b[1] * u, u * 0.06, 0, 7); cx.fill();
    });
    if (dt > 800) { var sc = easeOutBack(clamp((dt - 800) / 300, 0, 1)); drawStar(x, yg - u * 2.45, u * 0.28 * (litT >= 0 ? 1 + 0.08 * Math.sin(litT / 150) : 1) * Math.max(sc, 0.9)); }
    cx.restore();
  }
  function drawBox(x, yg, dg, op, face) { // dg: ms since set down; op: ms since it popped
    var u = U, al = op > 1500 ? clamp(1 - (op - 1500) / 400, 0, 1) : 1; if (al <= 0) return;
    cx.save(); cx.globalAlpha = al;
    var sq = op > 0 ? 0 : dg > 300 ? Math.sin((dg - 300) / 70) * 0.05 * clamp((dg - 300) / 600, 0, 1) : 0; // box shakes before it pops
    cx.translate(x, yg); cx.rotate(sq);
    cx.fillStyle = '#d7263d'; cx.fillRect(-u * 0.5, -u * 0.8, u * 1.0, u * 0.8); cx.fillStyle = '#f2c94c'; cx.fillRect(-u * 0.08, -u * 0.8, u * 0.16, u * 0.8);
    if (op > 0) { // spring + face
      var ext = easeOutBack(clamp(op / 450, 0, 1)) * u * 1.3, wob = Math.sin(op / 70) * Math.exp(-op / 500) * 0.4;
      cx.strokeStyle = '#bbb'; cx.lineWidth = u * 0.05; cx.beginPath(); for (var z = 0; z <= 8; z++) cx.lineTo((z % 2 ? 1 : -1) * u * 0.14, -u * 0.8 - ext * z / 8); cx.stroke();
      cx.restore(); cx.save(); cx.globalAlpha = al; if (window.xmasBody && xmasBody.ready()) { cx.save(); cx.translate(x, yg - u * 0.8 - ext + u * 0.1); xmasBody.torso(cx, u * 0.88, wears(face) || 'green'); cx.restore(); } drawHead(face, x, yg - u * 0.75 - ext - u * 0.33, u * 1.06, wob); cx.restore(); cx.save(); cx.globalAlpha = al; cx.translate(x, yg);
      var lq = clamp(op / 700, 0, 1); cx.translate(u * 1.4 * lq, -u * 0.85 - u * 2.2 * lq + u * 2.6 * lq * lq); cx.rotate(lq * 5);
    } else cx.translate(0, -u * 0.85);
    cx.fillStyle = '#b81d33'; cx.fillRect(-u * 0.58, -u * 0.12, u * 1.16, u * 0.2); cx.fillStyle = '#f2c94c'; cx.fillRect(-u * 0.08, -u * 0.12, u * 0.16, u * 0.2);
    cx.beginPath(); cx.ellipse(-u * 0.16, -u * 0.2, u * 0.16, u * 0.09, 0.4, 0, 7); cx.ellipse(u * 0.16, -u * 0.2, u * 0.16, u * 0.09, -0.4, 0, 7); cx.fill();
    cx.restore();
  }

  /* ---------- the solo entrance: a round stage opens over everything, the person leaps in, and the light bursts out behind ---------- */
  function planSolo(t) { // decided once per opening, before its moment: without faces (locked browser) the opening runs as it always did
    if (solo != null || t < T_WALK - 500) return;
    solo = !!(names && soloHead && names.indexOf(SOLO_NAME) >= 0 && window.xmasBody && xmasBody.ready() && xmasBody.wears(SOLO_NAME));
    T_WALK = solo ? SOLO + SOLO_MS + 100 : 5000;
  }
  function soloOpen(t) { var q = t - SOLO; return !solo || q < 0 || q > SOLO_MS ? 0 : q < 450 ? 1 - Math.pow(1 - q / 450, 3) : q > SOLO_MS - 400 ? Math.pow((SOLO_MS - q) / 400, 2) : 1; }
  function drawSolo(t) {
    var o = soloOpen(t); if (o <= 0) return;
    var q = t - SOLO, land = 1070, hit = clamp((q - land) / 260, 0, 1), X = W / 2, big = Math.hypot(W, H) / 2, k = Math.min(H * 0.6, W * 0.62) / (U * 2.12), yg = H * 0.86, Y = yg - U * k * 1.15;
    cx.save(); cx.beginPath(); cx.arc(X, Y, big * 1.25 * o, 0, 7); cx.clip();
    var g = cx.createRadialGradient(X, Y, 0, X, Y, big); g.addColorStop(0, '#7d1a35'); g.addColorStop(0.55, '#3b0f33'); g.addColorStop(1, '#0d0a26'); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    // rays: two sets turning against each other; they shoot out on the landing
    cx.save(); cx.translate(X, Y); cx.globalCompositeOperation = 'lighter';
    var rl = big * 1.2 * (0.25 + 0.75 * easeOutBack(hit)), ra = 0.18 + 0.82 * hit;
    [[14, 1, 0.5, 0.42], [10, -0.7, 0.42, 0.3]].forEach(function (r, ri) {
      var rg = cx.createRadialGradient(0, 0, 0, 0, 0, rl); rg.addColorStop(0, 'rgba(255,236,170,' + r[3] * 1.6 * ra + ')'); rg.addColorStop(0.45, 'rgba(255,196,70,' + r[3] * ra + ')'); rg.addColorStop(1, 'rgba(255,170,40,0)'); cx.fillStyle = rg;
      for (var i = 0; i < r[0]; i++) { var a = (i / r[0]) * 6.2832 + q / 2600 * r[1], w = Math.PI / r[0] * r[2]; cx.beginPath(); cx.moveTo(0, 0); cx.lineTo(Math.cos(a - w) * rl, Math.sin(a - w) * rl); cx.lineTo(Math.cos(a + w) * rl, Math.sin(a + w) * rl); cx.fill(); }
    });
    var gr = U * k * (1.75 + 0.07 * Math.sin(q / 170)) * (0.4 + 0.6 * easeOutBack(hit)), gg = cx.createRadialGradient(0, 0, gr * 0.15, 0, 0, gr); // the glow around the whole figure
    gg.addColorStop(0, 'rgba(255,246,205,' + 0.95 * ra + ')'); gg.addColorStop(0.5, 'rgba(255,214,110,' + 0.6 * ra + ')'); gg.addColorStop(1, 'rgba(255,190,70,0)'); cx.fillStyle = gg; cx.fillRect(-gr, -gr, gr * 2, gr * 2);
    if (q > land) { var rp = (q - land) / 700; if (rp < 1) { cx.strokeStyle = 'rgba(255,240,190,' + (1 - rp) * 0.8 + ')'; cx.lineWidth = U * 0.3 * (1 - rp); cx.beginPath(); cx.arc(0, 0, (0.4 + 0.7 * rp) * big, 0, 7); cx.stroke(); } }
    cx.restore();
    // the floor
    var fl = cx.createRadialGradient(X, yg, 0, X, yg, U * k * 1.6); fl.addColorStop(0, 'rgba(255,226,140,.75)'); fl.addColorStop(1, 'rgba(255,200,90,0)'); cx.save(); cx.translate(0, yg * 0.84); cx.scale(1, 0.16); cx.fillStyle = fl; cx.fillRect(0, yg - U * k * 1.7, W, U * k * 3.4); cx.restore();
    if (q > land) {
      for (var n = 0; n < 70; n++) { // confetti from both sides
        var s = n % 2 ? 1 : -1, ct = (q - land) / 1000 - hash(n, 41) * 0.5; if (ct < 0) continue;
        var vx = -s * W * (0.1 + 0.42 * hash(n, 42)), vy = -H * (0.75 + 0.75 * hash(n, 43)), px = X + s * W * 0.42 + vx * (1 - Math.exp(-1.5 * ct)) * 0.9, py = H * 0.95 + vy * ct * 0.95 + H * 0.52 * ct * ct;
        if (py > H) continue; cx.save(); cx.translate(px, py); cx.rotate(ct * 6 + n); cx.scale(1, Math.cos(ct * 9 + n)); cx.fillStyle = ['#ff3b4e', '#ffd23f', '#3ddc84', '#ffffff', '#ffb347'][n % 5]; cx.fillRect(-U * 0.1, -U * 0.06, U * 0.2, U * 0.12); cx.restore();
      }
      for (n = 0; n < 16; n++) { // twinkles around the figure
        var tw = ((q - land) / 900 + hash(n, 51)) % 1, ta = hash(n, 52, Math.floor((q - land) / 900 + hash(n, 51))) * 6.283, tr = U * k * (1.15 + 0.75 * hash(n, 53)), ts = U * 0.42 * Math.sin(tw * Math.PI) * (0.6 + hash(n, 54));
        cx.save(); cx.translate(X + Math.cos(ta) * tr * 1.25, Y + Math.sin(ta) * tr * 0.8); cx.rotate(tw); cx.fillStyle = '#fffbe0'; cx.beginPath(); for (var e = 0; e < 8; e++) { var er = e % 2 ? ts * 0.16 : ts; cx.lineTo(Math.cos(e * Math.PI / 4) * er, Math.sin(e * Math.PI / 4) * er); } cx.fill(); cx.restore();
      }
    }
    // the person: leaps up from below with a turn, lands, throws the arms up and sways a little
    if (q > 350) {
      var j = clamp((q - 350) / (land - 350), 0, 1), air = j < 1, sq = q > land ? Math.exp(-(q - land) / 130) * Math.cos((q - land) / 55) * 0.13 : 0, h = q > land + 700 ? Math.abs(Math.sin((q - land - 700) / 260)) * 0.035 : 0;
      var y = air ? (1 - j) * (1 - j) * H * 0.75 - Math.sin(j * Math.PI) * H * 0.16 : 0, turn = air ? Math.cos(j * 4 * Math.PI) : 1;
      cx.save(); cx.translate(X, yg + y); cx.scale(k * (1 + sq), k * (1 - sq));
      drawChar({x: 0, face: names.indexOf(SOLO_NAME), head: soloHead, cost: 'red', dir: 1, scaleX: Math.abs(turn) < 0.12 ? 0.12 : turn, hop: h * U, tada: 0.001 + (air ? 0.35 * (1 - j) : 0) + 0.02 * Math.sin(q / 200), headRot: q > land ? Math.sin((q - land) / 330) * 0.05 : 0}, 0);
      cx.restore();
    }
    if (q > land) {
      var fs = Math.min(H * 0.12, W * 0.085); // the words land one by one
      cx.font = '900 ' + fs + 'px "Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.lineJoin = 'round';
      [['짜', -0.33, 0.42, -0.2], ['라', -0.285, 0.27, -0.12], ['란~', 0.3, 0.3, 0.14]].forEach(function (c, i) {
        var p = clamp((q - land + 330 - i * 130) / 240, 0, 1); if (p <= 0) return;
        cx.save(); cx.translate(X + c[1] * W, c[2] * H + Math.sin(q / 210 + i) * H * 0.008); cx.rotate(c[3]); var z = easeOutBack(p) * (i === 2 ? 1.12 : 1); cx.scale(z, z);
        cx.strokeStyle = '#6b1023'; cx.lineWidth = fs * 0.22; cx.strokeText(c[0], 0, 0); var lg = cx.createLinearGradient(0, -fs / 2, 0, fs / 2); lg.addColorStop(0, '#fffbe0'); lg.addColorStop(1, '#ffc933'); cx.fillStyle = lg; cx.fillText(c[0], 0, 0); cx.restore();
      });
      if (q < land + 160) flashA = Math.max(flashA, 0.55 * (1 - (q - land) / 160));
    }
    cx.restore();
    if (o < 1) { cx.strokeStyle = '#ffe08a'; cx.lineWidth = U * 0.1; cx.beginPath(); cx.arc(X, Y, big * 1.25 * o, 0, 7); cx.stroke(); }
  }

  /* ---------- static background: night sky, snowy mountains, church ---------- */
  var bgImg = new Image(); bgImg.onload = function () { if (root && W) paintBg(); }; bgImg.src = '/art/bg-opening.webp';
  function paintBg() {
    var g = bg.getContext('2d'); bg.width = W * dpr; bg.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (bgImg.naturalWidth) { // painted village and church; the drawn version below shows only until it has loaded
      var bs = Math.max(W / bgImg.naturalWidth, H / bgImg.naturalHeight), bw = bgImg.naturalWidth * bs, bh = bgImg.naturalHeight * bs, line = H - bh * 0.153;
      g.drawImage(bgImg, (W - bw) * (W > H ? 0.5 : 0.93), H - bh, bw, bh);
      var sg = g.createLinearGradient(0, line - H * 0.02, 0, line + H * 0.06); sg.addColorStop(0, '#c9cdf0'); sg.addColorStop(1, 'rgba(201,205,240,0)'); g.fillStyle = sg; // soft drifts where the path begins
      g.beginPath(); g.moveTo(0, line + H * 0.06); for (var d = 0; d <= 60; d++) g.lineTo(d / 60 * W, line - H * (0.006 + 0.007 * Math.sin(d * 0.55) + 0.004 * Math.sin(d * 1.3 + 1))); g.lineTo(W, line + H * 0.06); g.fill();
      return;
    }
    var r = function (i, j) { return hash(i, j, 77); };
    var sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#040a1c'); sky.addColorStop(0.45, '#0e2048'); sky.addColorStop(0.75, '#28457a'); sky.addColorStop(1, '#3d5a8c');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    for (var i = 0; i < 220; i++) { g.fillStyle = 'rgba(255,255,255,' + (0.3 + 0.7 * r(i, 1)) + ')'; g.beginPath(); g.arc(r(i, 2) * W, r(i, 3) * H * 0.6, 0.4 + r(i, 4) * 1.3, 0, 7); g.fill(); }
    var mx = W * 0.84, my = H * 0.14, mr = Math.min(W, H) * 0.055;
    var mg = g.createRadialGradient(mx, my, mr, mx, my, mr * 5); mg.addColorStop(0, 'rgba(255,248,220,.35)'); mg.addColorStop(1, 'rgba(255,248,220,0)'); g.fillStyle = mg; g.fillRect(mx - mr * 5, my - mr * 5, mr * 10, mr * 10);
    g.fillStyle = '#fff6dc'; g.beginPath(); g.arc(mx, my, mr, 0, 7); g.fill();
    function range(seed, base, amp, n, col, snow) {
      var pts = []; for (var k = 0; k <= n; k++) pts.push([k / n * W * 1.1 - W * 0.05, base - (k % 2 ? amp * (0.6 + 0.4 * r(seed, k)) : amp * 0.15 * r(seed, k + 50))]);
      g.fillStyle = col; g.beginPath(); g.moveTo(-10, H); pts.forEach(function (p) { g.lineTo(p[0], p[1]); }); g.lineTo(W + 10, H); g.fill();
      g.fillStyle = snow;
      for (k = 1; k < pts.length - 1; k += 2) {
        var p = pts[k], pl = pts[k - 1], pr = pts[k + 1], f = 0.32;
        var lx = p[0] + (pl[0] - p[0]) * f, ly = p[1] + (pl[1] - p[1]) * f, rx = p[0] + (pr[0] - p[0]) * f, ry = p[1] + (pr[1] - p[1]) * f;
        g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(rx, ry);
        for (var z = 1; z < 6; z++) { var q = z / 6; g.lineTo(rx + (lx - rx) * q, ry + (ly - ry) * q + (z % 2 ? 1 : -0.4) * amp * 0.07); }
        g.lineTo(lx, ly); g.closePath(); g.fill();
      }
    }
    range(1, H * 0.66, H * 0.3, 9, '#2a3f6b', '#dfe8f7');
    range(2, H * 0.74, H * 0.22, 7, '#1c2f55', '#cfdcf0');
    function hill(hx, hy, rx, ry, col) { g.fillStyle = col; g.beginPath(); g.ellipse(hx, hy, rx, ry, 0, Math.PI, 0); g.lineTo(hx + rx, H); g.lineTo(hx - rx, H); g.fill(); }
    hill(W * 0.15, H * 0.86, W * 0.45, H * 0.12, '#c4d3ea');
    hill(W * 0.78, H * 0.84, W * 0.42, H * 0.14, '#d3e0f2');
    var gnd = g.createLinearGradient(0, H * 0.86, 0, H); gnd.addColorStop(0, '#e9f0fa'); gnd.addColorStop(1, '#bfcfe6');
    g.fillStyle = gnd; g.fillRect(0, H * 0.88, W, H * 0.12);
    g.fillStyle = '#e9f0fa'; g.beginPath(); g.ellipse(W * 0.5, H * 0.9, W * 0.7, H * 0.04, 0, 0, 7); g.fill();
    var cs = Math.min(W * 0.2, H * 0.3);
    church(g, W * (W > H ? 0.8 : 0.74), H * 0.72, cs);
    [[.05, .86, 1], [.1, .88, .8], [.2, .79, .7], [.27, .8, .55], [.36, .9, .9], [.58, .78, .55], [.62, .77, .45], [.68, .76, .5], [.93, .8, .85], [.97, .86, 1.1], [.45, .87, .5]]
      .forEach(function (tr) { pine(g, tr[0] * W, tr[1] * H, cs * 0.55 * tr[2]); });
    cabin(g, W * 0.17, H * 0.77, cs * 0.35);
  }
  function church(g, x, base, s) {
    var w = s * 0.62, h = s * 0.42, tw = s * 0.2, th = s * 0.58, top = base - h - s * 0.2;
    var gl = g.createRadialGradient(x, base - h * 0.5, 0, x, base - h * 0.5, s * 0.9); gl.addColorStop(0, 'rgba(255,210,120,.28)'); gl.addColorStop(1, 'rgba(255,210,120,0)'); g.fillStyle = gl; g.fillRect(x - s, base - s * 1.4, s * 2, s * 1.6);
    g.fillStyle = '#efe6d6'; g.fillRect(x - w / 2, base - h, w, h);
    g.fillStyle = '#7a2d2d'; g.beginPath(); g.moveTo(x - w / 2 - s * 0.04, base - h); g.lineTo(x + w / 2 + s * 0.04, base - h); g.lineTo(x + w / 2 - s * 0.05, top); g.lineTo(x - w / 2 + s * 0.05, top); g.fill();
    g.fillStyle = '#f7fbff'; g.beginPath(); g.moveTo(x - w / 2 + s * 0.05, top); g.lineTo(x + w / 2 - s * 0.05, top); g.lineTo(x + w / 2 - s * 0.03, top + s * 0.07);
    for (var z = 0; z <= 10; z++) g.lineTo(x + w / 2 - s * 0.03 - z / 10 * (w - s * 0.06), top + s * 0.07 + (z % 2) * s * 0.035);
    g.fill();
    for (var i = 0; i < 3; i++) win(g, x - w * 0.05 + i * w * 0.22, base - h * 0.55, s * 0.06, s * 0.13);
    var tx = x - w / 2 + tw * 0.2;
    g.fillStyle = '#f4ecdf'; g.fillRect(tx - tw / 2, base - th, tw, th);
    g.fillStyle = '#7a2d2d'; g.beginPath(); g.moveTo(tx - tw * 0.62, base - th); g.lineTo(tx, base - th - s * 0.36); g.lineTo(tx + tw * 0.62, base - th); g.fill();
    g.fillStyle = '#f7fbff'; g.beginPath(); g.moveTo(tx, base - th - s * 0.36); g.lineTo(tx - tw * 0.24, base - th - s * 0.22); g.lineTo(tx - tw * 0.08, base - th - s * 0.25); g.lineTo(tx + tw * 0.08, base - th - s * 0.21); g.lineTo(tx + tw * 0.24, base - th - s * 0.23); g.fill();
    g.fillStyle = '#f7fbff'; g.fillRect(tx - tw * 0.62, base - th - s * 0.015, tw * 1.24, s * 0.03);
    var cyT = base - th - s * 0.36;
    var cg = g.createRadialGradient(tx, cyT - s * 0.07, 0, tx, cyT - s * 0.07, s * 0.14); cg.addColorStop(0, 'rgba(255,220,120,.55)'); cg.addColorStop(1, 'rgba(255,220,120,0)'); g.fillStyle = cg; g.fillRect(tx - s * 0.14, cyT - s * 0.21, s * 0.28, s * 0.28);
    g.strokeStyle = '#ffd24a'; g.lineWidth = Math.max(2, s * 0.018); g.lineCap = 'round';
    g.beginPath(); g.moveTo(tx, cyT); g.lineTo(tx, cyT - s * 0.13); g.moveTo(tx - s * 0.04, cyT - s * 0.09); g.lineTo(tx + s * 0.04, cyT - s * 0.09); g.stroke();
    win(g, tx, base - th * 0.72, s * 0.05, s * 0.1);
    g.fillStyle = '#5a3418'; g.beginPath(); g.moveTo(tx - tw * 0.25, base); g.lineTo(tx - tw * 0.25, base - s * 0.1); g.arc(tx, base - s * 0.1, tw * 0.25, Math.PI, 0); g.lineTo(tx + tw * 0.25, base); g.fill();
    g.fillStyle = 'rgba(255,200,100,.9)'; g.fillRect(tx - tw * 0.03, base - s * 0.14, tw * 0.06, s * 0.12);
  }
  function win(g, x, y, w, h) {
    var gl = g.createRadialGradient(x, y, 0, x, y, h * 1.4); gl.addColorStop(0, 'rgba(255,210,110,.55)'); gl.addColorStop(1, 'rgba(255,210,110,0)'); g.fillStyle = gl; g.fillRect(x - h * 1.4, y - h * 1.4, h * 2.8, h * 2.8);
    g.fillStyle = '#ffd77a'; g.beginPath(); g.moveTo(x - w / 2, y + h / 2); g.lineTo(x - w / 2, y - h / 2 + w / 2); g.arc(x, y - h / 2 + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w / 2, y + h / 2); g.fill();
    g.strokeStyle = '#b9822b'; g.lineWidth = Math.max(1, w * 0.12); g.beginPath(); g.moveTo(x, y - h / 2); g.lineTo(x, y + h / 2); g.moveTo(x - w / 2, y); g.lineTo(x + w / 2, y); g.stroke();
  }
  function pine(g, x, y, s) {
    g.fillStyle = '#4a2f1a'; g.fillRect(x - s * 0.05, y - s * 0.15, s * 0.1, s * 0.15);
    for (var k = 0; k < 3; k++) {
      var ty = y - s * 0.12 - k * s * 0.26, tw = s * (0.42 - k * 0.1);
      g.fillStyle = '#16402e'; g.beginPath(); g.moveTo(x - tw, ty); g.lineTo(x, ty - s * 0.42); g.lineTo(x + tw, ty); g.fill();
      g.fillStyle = '#f2f7ff'; g.beginPath(); g.moveTo(x - tw * 0.55, ty - s * 0.18); g.lineTo(x, ty - s * 0.42); g.lineTo(x + tw * 0.55, ty - s * 0.18);
      for (var z = 0; z <= 6; z++) g.lineTo(x + tw * 0.55 - z / 6 * tw * 1.1, ty - s * 0.16 + (z % 2) * s * 0.05);
      g.fill();
    }
  }
  function cabin(g, x, y, s) {
    g.fillStyle = '#6b4024'; g.fillRect(x - s * 0.5, y - s * 0.5, s, s * 0.5);
    g.fillStyle = '#3a2412'; g.fillRect(x + s * 0.25, y - s * 0.95, s * 0.12, s * 0.25);
    g.fillStyle = '#f7fbff'; g.beginPath(); g.moveTo(x - s * 0.65, y - s * 0.48); g.lineTo(x, y - s * 0.95); g.lineTo(x + s * 0.65, y - s * 0.48); g.fill();
    win(g, x - s * 0.2, y - s * 0.27, s * 0.16, s * 0.18); win(g, x + s * 0.22, y - s * 0.27, s * 0.16, s * 0.18);
  }

  /* ---------- DOM ---------- */
  var CSS =
    '@font-face{font-family:"XiTitle";src:url(/intro-title.woff2) format("woff2");font-weight:900;font-display:block}' +
    '#xi{position:fixed;inset:0;z-index:99999;overflow:hidden;background:#071230;color:#fff;user-select:none;-webkit-user-select:none;cursor:pointer;font-family:system-ui,sans-serif}' +
    '#xi canvas{position:absolute;inset:0;width:100%;height:100%;max-width:none;border:0;border-radius:0;box-shadow:none;pointer-events:none}' +
    // round frame around the picture (user likes it); inFrame() below clips to the same oval
    '#xi canvas:first-of-type{inset:1.1vh;width:calc(100% - 2.2vh);height:calc(100% - 2.2vh);box-sizing:border-box;border:1.3vh solid #e8c47c;border-radius:50%;box-shadow:0 0 0 .8vh #8b2734,0 0 5vh #000a}' +
    '#xi.xfr canvas:first-of-type{inset:auto;left:.7%;top:3.5%;width:98.5%;height:95%;border:0;box-shadow:none}' + // painted frame (sp-frame.webp): the picture sits behind its ring
    '#xi.xfr .xtitle{top:36.5%}' +
    '#xi .xtitle{position:absolute;left:50%;top:40%;transform:translate(-50%,-50%);text-align:center;pointer-events:none;width:100%}' +
    '#xi .xsmall{font-family:Georgia,"Batang","Noto Serif KR",serif;font-weight:700;letter-spacing:.12em;color:#ffe9b0;text-shadow:0 2px 10px rgba(0,0,0,.8);opacity:0;margin-bottom:.2em}' +
    '#xi .xline{display:block;white-space:nowrap;line-height:1.08}' +
    '#xi .xl{display:inline-block;font-family:"XiTitle",Georgia,serif;font-weight:900;background:linear-gradient(180deg,#fff8d6 0%,#f7d77a 38%,#d49b2a 62%,#fff0b3 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 .03em 0 #6b3d0a) drop-shadow(0 .06em .12em rgba(0,0,0,.7));opacity:0;will-change:transform}' +
    '#xi .xsub{font-family:Georgia,serif;letter-spacing:.4em;color:#f3d88f;font-weight:700;opacity:0;margin-top:.5em;text-shadow:0 0 4px #000,0 0 10px #000,0 0 18px #000}' +
    '#xi .xgo{pointer-events:auto;margin-top:.8em;border:2px solid #ffe7a6;border-radius:999px;font-family:Georgia,serif;font-weight:700;cursor:pointer;color:#fff8e6;letter-spacing:.06em;background:linear-gradient(#c8243a,#8d1426);box-shadow:0 0 0 4px rgba(255,231,166,.25),0 .4em 1.2em rgba(0,0,0,.55);opacity:0;transform:scale(0)}' +
    '#xi .xtap{position:absolute;left:0;right:0;top:44%;text-align:center;font-family:Georgia,serif;font-weight:700;color:#fff4d1;text-shadow:0 0 16px rgba(255,210,120,.9),0 2px 6px #000;animation:xiPulse 1.4s ease-in-out infinite}' +
    '#xi .xskip{position:absolute;right:14px;top:12px;z-index:3;border:1px solid #ffffff55;background:#00000050;color:#fff;border-radius:999px;padding:8px 14px;font-weight:700;cursor:pointer;font-size:14px}' +
    '#xi .xlock{position:absolute;left:12px;top:12px;z-index:3;font-size:13px;display:flex;gap:6px;align-items:center}' +
    '#xi .xlock input{width:130px;background:#0009;border:1px solid #fff5;color:#fff;border-radius:8px;padding:6px 8px;font:inherit}' +
    '#xi .xlock button{background:#0006;border:1px solid #fff5;color:#fff;border-radius:8px;padding:6px 10px;font:inherit;cursor:pointer}' +
    '@keyframes xiPulse{50%{opacity:.65;transform:scale(1.04)}}';

  function build() {
    if (!document.getElementById('xiCss')) { var st = el('style'); st.id = 'xiCss'; st.textContent = CSS; document.head.appendChild(st); }
    root = el('div'); root.id = 'xi'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', '오프닝');
    bg = el('canvas'); cv = el('canvas'); cx = cv.getContext('2d');
    titleEl = el('div', 'xtitle');
    smallEl = el('div', 'xsmall', '기쁨교회 크리스마스 파티');
    var l1 = el('span', 'xline'), l2 = el('span', 'xline'); letters = [];
    ['Christmas', 'Party'].forEach(function (w, wi) { for (var i = 0; i < w.length; i++) { var s = el('span', 'xl', w[i]); (wi ? l2 : l1).appendChild(s); letters.push(s); } });
    subEl = el('div', 'xsub', '✦ MERRY CHRISTMAS 2026 ✦');
    goEl = el('button', 'xgo', '파티 시작 ▶');
    goEl.onclick = function (e) { e.stopPropagation(); finish(); };
    titleEl.append(smallEl, l1, l2, subEl, goEl);
    tapEl = el('div', 'xtap', '✨ 화면을 터치하면 시작해요 ✨');
    skipEl = el('button', 'xskip', '건너뛰기 ✕');
    skipEl.onclick = function (e) { e.stopPropagation(); finish(true); };
    root.append(bg, cv, titleEl, tapEl, skipEl);
    if (!sprites) addLock();
    root.addEventListener('click', function () { if (state === 'wait') start(); else if (state === 'play' && now() > T_GO) finish(); });
    document.body.appendChild(root);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', layout);
    layout();
  }
  function addLock() {
    var saved = null; try { saved = localStorage.getItem('xmasPw'); } catch (e) {}
    if (saved) return;
    lockEl = el('div', 'xlock'); var b = el('button', '', '🔒 얼굴 불러오기'); lockEl.appendChild(b);
    lockEl.addEventListener('click', function (e) { e.stopPropagation(); });
    b.onclick = function () {
      lockEl.replaceChildren();
      var inp = el('input'); inp.type = 'password'; inp.placeholder = '비밀번호'; var ok = el('button', '', '확인');
      var go = async function () {
        if (!inp.value) return; ok.textContent = '…';
        try { await tryFaces(inp.value); try { localStorage.setItem('xmasPw', inp.value); } catch (e) {} lockEl.remove(); }
        catch (e) { ok.textContent = '확인'; inp.value = ''; inp.placeholder = '비밀번호가 달라요'; }
      };
      ok.onclick = go; inp.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') go(); });
      lockEl.append(inp, ok); inp.focus();
    };
    root.appendChild(lockEl);
  }
  function layout() {
    if (!root) return;
    W = root.clientWidth; H = root.clientHeight; dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    U = clamp(Math.min(W, H) * 0.1, 34, 105); S = clamp(Math.min(W, H) * 0.12, 44, 130);
    root.classList.toggle('xfr', framed());
    paintBg();
    var fs = Math.min(W * 0.085, H * 0.12) * (framed() ? 0.94 : 1);
    titleEl.style.fontSize = fs + 'px';
    smallEl.style.fontSize = Math.max(14, fs * 0.24) + 'px';
    subEl.style.fontSize = Math.max(11, fs * 0.19) + 'px';
    goEl.style.fontSize = Math.max(16, fs * 0.25) + 'px'; goEl.style.padding = '.45em 1.5em';
    tapEl.style.fontSize = Math.max(18, Math.min(W, H) * 0.045) + 'px';
    render(now());
  }
  function onKey(e) {
    if (!root) return;
    if (e.key === 'Escape') { e.preventDefault(); finish(true); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (state === 'wait') start(); else if (now() > T_GO) finish(); }
  }

  /* ---------- render ---------- */
  function now() { return seekT != null ? seekT : (state === 'play' ? performance.now() - t0 : -1); }
  // framed() = the painted frame (ChatGPT) fits this screen; upright phones keep the plain gold ring from the CSS
  function framed() { return W > H * 1.2 && PIC['sp-frame'].naturalWidth > 0; }
  function inFrame(f) { var m = H * 0.024, k = framed(); cx.save(); cx.beginPath(); cx.ellipse(W / 2, H * (k ? 0.51 : 0.5), k ? W * 0.489 : W / 2 - m, k ? H * 0.469 : H / 2 - m, 0, 0, 7); cx.clip(); f(); cx.restore(); }
  function render(t) {
    if (!W) return; planSolo(t); var so = soloOpen(t);
    cx.clearRect(0, 0, W, H);
    // the scene and the fireworks stay inside the round frame; the flying and falling faces too, so they pass behind the frame (user)
    inFrame(function () { drawSnow(t, false); drawAurora(t); drawShootingStars(t); drawFireworks(t); if (t >= 0 && framed()) { drawIntroFaces(t); drawSideRain(t); } });
    inFrame(function () { if (!framed()) drawLights(t); if (t >= 0 && W > H) { drawSkit(t, 1); drawSkit(t); } drawSnow(t, true); if (framed()) drawSolo(t); });
    if (framed()) cx.drawImage(PIC['sp-frame'], 0, 0, W, H);
    if (t >= 0 && W <= H) { drawSkit(t, 1); drawSkit(t); } // phones: the oval is narrow, let people walk over its edge
    if (t >= 0 && !framed()) { drawIntroFaces(t); drawSideRain(t); }
    if (!framed()) drawSolo(t);
    if (flashA > 0) { cx.fillStyle = 'rgba(255,255,255,' + flashA + ')'; cx.fillRect(0, 0, W, H); flashA = 0; }
    titleEl.style.opacity = clamp(1 - so * 2.5, 0, 1); // the title steps back for the solo and returns after it
    smallEl.style.opacity = clamp((t - (T_TITLE - 300)) / 500, 0, 1);
    for (var k = 0; k < letters.length; k++) {
      var p = clamp((t - T_TITLE - k * 60) / 700, 0, 1), sp = letters[k];
      if (p <= 0) { sp.style.opacity = '0'; continue; }
      var e = easeOutBack(p), sh = t > T_TITLE + 2000 ? Math.sin(t / 600 + k * 0.5) * 0.02 : 0;
      sp.style.opacity = String(clamp(p * 2, 0, 1));
      sp.style.transform = 'translateY(' + ((1 - e) * -0.5) + 'em) scale(' + (1.5 - 0.5 * e + sh) + ')';
      var swp = t > T_TITLE + 1500 ? ((t - T_TITLE - 1500) % 4500) / 4500 * (letters.length + 8) - 4 : -99, br = 1 + 0.75 * Math.exp(-Math.pow(k - swp, 2) / 2.5);
      sp.style.filter = 'brightness(' + br.toFixed(3) + ') drop-shadow(0 .03em 0 #6b3d0a) drop-shadow(0 .06em .12em rgba(0,0,0,.7))';
    }
    subEl.style.opacity = clamp((t - T_SUB) / 600, 0, 1);
    var gp = clamp((t - T_GO) / 500, 0, 1);
    goEl.style.opacity = gp > 0 ? 1 : 0;
    goEl.style.transform = 'scale(' + (gp < 1 ? easeOutBack(gp) : 1 + Math.sin((t - T_GO) / 300) * 0.03) + ')';
    tapEl.style.display = t < 0 ? '' : 'none';
  }
  function soundsBetween(a, b) { // play the effects whose moment passed since the last frame
    if (!ac || b < 0 || b - a > 1000) return;
    var list = [];
    for (var i = Math.max(0, lastFw(b) - 2); i <= lastFw(b); i++) { var f = fw(i), k = i < 3 ? 1 : 0.45; list.push([f.L, 'whistle', k], [f.L + RISE, 'boom', k]); }
    for (i = 0; i < N; i++) list.push([INTRO_FW[i < 9 ? 0 : i < 18 ? 1 : 2].L + RISE + 40 + (i % 9) * 25, 'pop', 0.8]);
    list.push([T_TITLE + 300, 'sparkle', 1]); if (solo) list.push([SOLO + 40, 'whistle', 1.6], [SOLO + 650, 'tada', 1]);
    [skit(b), skit(b, 1)].forEach(function (s) { if (s) list = list.concat(s.ev); });
    var n0 = ac.currentTime;
    list.forEach(function (x) { if (x[0] > a && x[0] <= b) SFX[x[1]](n0, x[2] || 1); });
  }

  /* ---------- loop / control ---------- */
  function loop() {
    raf = requestAnimationFrame(loop);
    var t = now();
    if (state === 'play' && seekT == null) { soundsBetween(lastSoundT, t); lastSoundT = t; }
    render(t);
  }
  function start() {
    if (state !== 'wait') return;
    state = 'play'; t0 = performance.now(); lastSoundT = -1;
    if (lockEl) lockEl.remove();
    audio();
  }
  function tell(n) { try { window.dispatchEvent(new Event(n)); } catch (e) {} } // music.js changes the song on these
  function finish(quick) {
    if (!root || state === 'out') return;
    state = 'out';
    var film = VIDEO_AFTER_OPENING && vidP ? videoScreen(function () { tell('xmasintroend'); }) : null; // faces locked: no video, on to the roulette
    if (!film) tell('xmasintroend');
    var r = root, dur = quick ? 350 : 900, T0 = performance.now(), big = Math.hypot(W, H) + 10;
    (function shrink(ts) {
      var p = clamp((ts - T0) / dur, 0, 1), e = p * p;
      r.style.clipPath = 'circle(' + (big * (1 - e)) + 'px at 50% 40%)';
      if (p < 1) requestAnimationFrame(shrink);
      else { cancelAnimationFrame(raf); r.remove(); if (ac) { try { ac.close(); } catch (er) {} ac = null; } if (film) film.go(); }
    })(T0);
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('resize', layout);
    root = null;
  }
  async function open(autoStart) {
    if (root || vidEl) return;
    var saved = null; try { saved = localStorage.getItem('xmasPw'); } catch (e) {}
    state = 'wait'; solo = null; T_WALK = 5000; build(); tell('xmasintrostart');
    raf = requestAnimationFrame(loop);
    if (autoStart) start();
    if (saved && !sprites) { try { await tryFaces(saved); } catch (e) {} }
  }
  async function facesChanged() { // shift.js fires 'xmasfaces' when someone unlocks; other tabs/iframes get a storage event
    var pw = null; try { pw = localStorage.getItem('xmasPw'); } catch (e) {}
    if (!pw) return;
    try { await tryFaces(pw); if (lockEl) lockEl.remove(); } catch (e) {}
  }
  window.addEventListener('xmasfaces', facesChanged);
  window.addEventListener('storage', function (e) { if (e.key === 'xmasPw') facesChanged(); });
  window.__xmasIntro = {open: open, seek: function (t) { seekT = t; if (t >= 0 && state === 'wait') state = 'play'; render(t); }, finish: finish,
    wrapVideoKey: async function (k) { // for whoever replaces the video: locks a new video key (base64) for video-key.json, in a browser where the faces are unlocked
      var d = await unlock(localStorage.getItem('xmasPw')), iv = crypto.getRandomValues(new Uint8Array(12)), s = function (u) { return btoa(String.fromCharCode.apply(null, new Uint8Array(u))); };
      return {i: s(iv), c: s(await crypto.subtle.encrypt({name: 'AES-GCM', iv: iv}, await faceKey(d), b64(k)))};
    }};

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
