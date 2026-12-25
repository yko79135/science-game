/* Newer photos for single people, on top of the 26 locked faces (intro-faces.json, party.enc.json and the pinball page stay as they are).
   face-swap.enc = 12-byte iv + AES-GCM of {faces: {name: square picture}, cut: {name: cut-out picture}}; face-swap-key.json = its key, locked with
   the same password as the faces. xmasFaceSwap(password) gives the pictures; the pinball page is handled at the bottom of this file. */
(function () {
  if (window.xmasFaceSwap) return;
  var b64 = function (s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); };
  var str = function (u) { return btoa(String.fromCharCode.apply(null, new Uint8Array(u))); };
  async function pwKey(p, salt, n) {
    var base = await crypto.subtle.importKey('raw', new TextEncoder().encode(p.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({name: 'PBKDF2', salt: salt, iterations: n, hash: 'SHA-256'}, base, {name: 'AES-GCM', length: 256}, false, ['encrypt', 'decrypt']);
  }
  async function get(u) { var r = await fetch(u); if (!r.ok) throw Error(u + ' ' + r.status); return r; }
  async function load(p) {
    var got = await Promise.all([get('/face-swap-key.json').then(function (r) { return r.json(); }), get('/face-swap.enc').then(function (r) { return r.arrayBuffer(); })]), k = got[0];
    var raw = await crypto.subtle.decrypt({name: 'AES-GCM', iv: b64(k.i)}, await pwKey(p, b64(k.s), k.n), b64(k.c));
    var key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name: 'AES-GCM', iv: new Uint8Array(got[1], 0, 12)}, key, new Uint8Array(got[1], 12))));
  }
  var done = {};
  window.xmasFaceSwap = function (p) { // the old photos must never show again (user, 12/25): a failed download is tried until it works, and the pages wait. Only a wrong password gives nothing
    function go(n) { return load(p).catch(function (e) { if (e && e.name === 'OperationError') { delete done[p]; return {faces: {}, cut: {}}; } return new Promise(function (r) { setTimeout(r, Math.min(5000, 500 * n)); }).then(function () { return go(n + 1); }); }); }
    if (!done[p]) done[p] = go(1);
    return done[p];
  };
  // photos turned to one side (-1 = the person looks to the left of the picture): on a body that faces the other way they are mirrored. xmasFaceTurn(picture, name) once per finished face picture, then xmasFaceSide(picture, 1 or -1)
  var LOOKS = {'박세원': -1, '이은총': -1, '김경희': -1, '최윤진': -1, '한지애': -1, '현세은': -1, '고영찬': -1,
    '오승환': 1, '송경선': 1, '오민진': 1, '허원강': 1, '임예을': 1, '이재욱': 1, '최윤미': 1, '이승현': 1}; // everyone else looks straight ahead
  // pictures cut at the jaw (no neck): the head sits lower, down in the collar of the winter coats (race.html)
  var LOW = '강성민 김인걸 이승현 박병도 허원강 이재욱 오승환 송재승 김도헌 현세은 김은진 김경희 홍성혜 최윤진 홍성철'.split(' ');
  // hair hanging lower on one side than the chin: the middle of the chin, given by hand (0..1 of the picture's width; user, 12/25)
  var CHIN = {'김은진': 0.525, '임예을': 0.58};
  window.xmasFaceTurn = function (c, name) {
    c._cx = CHIN[name];
    c._low = LOW.indexOf(name) >= 0;
    if (window.xmasBody && xmasBody.ribbon) xmasBody.ribbon(c, name);
    if (!LOOKS[name]) return c;
    var m = document.createElement('canvas'); m.width = c.width; m.height = c.height; var g = m.getContext('2d');
    g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); c._look = LOOKS[name]; if (window.xmasBody && xmasBody.ribbon) xmasBody.ribbon(m, name, 1); m._low = c._low; if (c._cx) m._cx = 1 - c._cx; c._flip = m; return c;
  };
  window.xmasFaceSide = function (c, dir) { return dir * (c._look || 0) < 0 ? c._flip : c; };

  // to publish new photos: encrypt them with a new random key, then run this with the key (base64) in a browser where the faces are unlocked
  window.xmasFaceLock = async function (k) {
    var s = crypto.getRandomValues(new Uint8Array(16)), i = crypto.getRandomValues(new Uint8Array(12)), n = 250000;
    return {s: str(s), n: n, i: str(i), c: str(await crypto.subtle.encrypt({name: 'AES-GCM', iv: i}, await pwKey(localStorage.getItem('xmasPw'), s, n), b64(k)))};
  };

  // pinball: its faces come from its own locked list or from a pack saved on the computer; both go through setFaces()
  if (!/pinball/.test(location.pathname) || typeof window.setFaces !== 'function') return;
  var set = window.setFaces, swap = null;
  function merged(m) { var o = Object.assign({}, m); for (var n in swap) if (o[n]) o[n] = swap[n]; return o; }
  async function fetchSwap() {
    var p = null; try { p = localStorage.getItem('xmasPw'); } catch (e) {}
    if (swap || !p) return;
    var got = (await window.xmasFaceSwap(p)).faces, old = window.xmasFacesBefore; if (swap) return;
    if (Object.keys(got).length) swap = got; if (!Object.keys(old).length) return;
    var msg = document.getElementById('packMsg'), t = msg.textContent;
    set(merged(old)); msg.textContent = t;
    document.getElementById('names').dispatchEvent(new Event('input')); // redraws the list of people
  }
  window.xmasFacesBefore = faces; // the first photos, without the newer ones: they are the key of the elf pictures (ensureSprites in pinball.html)
  window.setFaces = function (m) { window.xmasFacesBefore = m || {}; set(swap ? merged(m) : locked() ? m : {}); fetchSwap(); }; // initials until the newest photos are here
  function locked() { try { return !localStorage.getItem('xmasPw'); } catch (e) { return true; } }
  if (!locked()) set({});
  fetchSwap();
})();
