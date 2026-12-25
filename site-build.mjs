// Last build step of christmas-battle-roulette on Vercel. The site's own intro.mjs only downloads this file from a pinned commit and runs it.
// Opening animation, mini-games and music: sources are the other files of this branch (intro-assets).
// race.html (랜덤게임: 썰매/펜싱/눈싸움/스케이트/스키점프), quiz.html, photo.html; game.js opens the matching one full screen
// when the roulette lands on 랜덤게임 / 퀴즈 / 사진 맞추기, and opens the pinball, vote, 타자 배틀 (typing.html) and 영상 buttons on the same page so the music keeps playing.
// body.js = painted jointed bodies, used by race.html and the opening (intro.js).
// video.enc + video-key.json = the 영상 video, encrypted (it shows people); see intro.js (VIDEO_AFTER_OPENING there plays it after the opening).
// face-swap.js + face-swap.enc + face-swap-key.json = newer photos for single people, encrypted, used on every page with faces.
// music.js = site-wide looping songs, added to every host page
// (not v.html, the phone voting page, and not race.html, which plays the two tournament songs itself).
// admin.html = copy of the roulette page where the result can be chosen (admin.js); admin-store.js keeps its saves in memory only.
import fs from 'node:fs/promises';
const BASE = globalThis.XMAS_BASE; // set by intro.mjs
if (!BASE) throw Error('XMAS_BASE is not set');
const TYPING_ON_WHEEL = false; // user 12-24: 타자 배틀 only from its menu button
await fs.mkdir('public/art', {recursive: true}); await fs.mkdir('public/music', {recursive: true});
const ART = ['bg-opening', 'bg-fence', 'bg-sled', 'bg-skate', 'bg-snow', 'sp-body', 'sp-elf', 'sp-frame', 'sp-sled', 'sp-pine', 'sp-lights', 'sp-fort', 'sp-gifts', 'sp-lamp', 'sp-rock', 'sp-ramp', 'sp-sabre', 'sp-sabre-gold', 'typing-1', 'typing-2', ...Array.from({length: 10}, (_, i) => 'stack-' + (i + 1))].map(n => `art/${n}.webp`);
const MUSIC = ['music/opening.mp3', 'music/site-1.mp3', 'music/site-2.mp3', 'music/site-3.mp3', 'music/tournament-1.mp3', 'music/tournament-2.mp3'];
for (const f of ['body.js', 'intro.js', 'music.js', 'intro-faces.json', 'intro-title.woff2', 'race.html', 'game.js', 'shift-sfx.js', 'admin.js', 'admin-store.js', 'quiz.html', 'photo.html', 'typing.html', 'stack.html', 'yt-bgm.js', 'bgm.html', 'video.enc', 'video-key.json', 'face-swap.js', 'face-swap.enc', 'face-swap-key.json', 'pinball-win.js', ...ART, ...MUSIC]) {
  const r = await fetch(BASE + f);
  if (!r.ok) throw Error(f + ' download failed: ' + r.status);
  await fs.writeFile('public/' + f, Buffer.from(await r.arrayBuffer()));
}
const STORE = '<script src="/admin-store.js"></script>';
for (const f of ['race.html', 'quiz.html', 'photo.html']) { // before the page's own scripts; does nothing unless opened from admin.html
  const h = await fs.readFile('public/' + f, 'utf8');
  if (!h.includes('<script')) throw Error(f + ' has no script');
  await fs.writeFile('public/' + f, h.replace('<script', () => STORE + '<script'));
}
if (TYPING_ON_WHEEL) { // SHIFT 15 and 절대권력 5 stay, the five games share the other 80 (16 each)
  let wh = await fs.readFile('public/index.html', 'utf8');
  for (const [n, a, b] of [
    [4, 'w:20,', 'w:16,'],
    [1, "기준선에 더 가까우면 선물 교환.'}]", "기준선에 더 가까우면 선물 교환.'},{n:'타자 배틀',w:16,d:'상대를 지목! 문장을 먼저 정확하게 치면 선물 교환.'}]"],
    [2, 'christmas-wheel-v5', 'christmas-wheel-v6'],
    [1, '사진 맞추기 · 병뚜껑 컬링. 게임은', '사진 맞추기 · 병뚜껑 컬링 · 타자 배틀. 게임은'],
    [1, "'병뚜껑 컬링'].includes", "'병뚜껑 컬링','타자 배틀'].includes"],
  ]) {
    if (wh.split(a).length !== n + 1) throw Error('index.html changed, cannot add 타자 배틀: ' + a);
    wh = wh.replaceAll(a, () => b);
  }
  await fs.writeFile('public/index.html', wh);
}
// pinball.html itself comes from the branch pinball-assets; small changes on top of it
const PINBALL = [
  // the elf pictures are locked with the five helpers' first photos, so the newer photos must not be used as the key
  ["return faces[r.name] || ''; });", "return (window.xmasFacesBefore || faces)[r.name] || ''; });"],
  ["localStorage.setItem('xmasFaces', JSON.stringify(faces));", "localStorage.setItem('xmasFaces', JSON.stringify(pack.faces || {}));"],
  // big winners popup: sizes are set in pinball-win.js
  ["im.style.cssText = 'width:64px;height:64px;border-radius:50%;vertical-align:middle;margin-right:12px;border:3px solid #f6d77b'; l.append(im); } l.append(f.label);", "l.append(im); } const nm = document.createElement('b'); nm.textContent = f.label; l.append(nm);"],
  ["document.getElementById('win').classList.remove('hidden');", "document.getElementById('win').classList.remove('hidden'); if (window.fitWinners) fitWinners();"],
  // the song plays from 3-2-1 until the winners are known
  ["var live = running && !!engine && marbles.length > 0;", "var live = running && !!engine && marbles.length > 0 && !winShown;"],
  // 스페셜 디럭스, last exit (user, 12/24): when the first ball gets to the gap at the bottom, all five helpers gather there and keep knocking the balls back up.
  // It lasts 9 s, then slows down for 3 s; after that they leave the exit alone, so every draw finishes. They hit whoever is there.
  ["  function live(m) { return marbles.indexOf(m) >= 0; }", `  var EXIT = {x: 450, y: 6060}, FULL = 540, EASE = 180, siege = null, SPOT = [-280, -150, -40, 90, 200]; // helpers left, right, left, right, left; 240 apart on each side
  function sieging() { return !!siege && tick < siege.end && !winShown; }
  function guard() {
    if (!siege && started && !winShown && marbles.some(function (m) { return m.position.y > EXIT.y - 130; })) {
      siege = {end: tick + FULL + EASE, orbs: [tick + 6, tick + 230]}; elves.forEach(function (e, i) { e.re = 0; e.cd = 20 + i * 14; });
      banner.textContent = '🚨 방해꾼 총출동! 출구를 막아라! 🚨';
    } else if (sieging() && siege.orbs.length && tick >= siege.orbs[0] && marbles.length) { // 회오리: always one at once, and one when the balls have gathered (user, 12/24)
      var v = elves.filter(function (e) { return e.power === 'vortex'; })[0];
      if (v && !v.wind) { siege.orbs.shift(); v.target = marbles[0]; v.sure = true; v.wind = 24; v.say = 95; v.cd = 200; }
    } else if (siege && !siege.over && !sieging()) { siege.over = true; if (on) banner.textContent = '✨ SPECIAL DELUXE MODE · 방해꾼 출동! 🎄'; }
  }
  window.crazyCam = function (y) { return on && sieging() ? EXIT.y - viewH * 0.72 : y; }; // the camera stays on the exit
  function live(m) { return marbles.indexOf(m) >= 0; }`],
  ["    shots = []; fx = []; parts = [];\n  }\n  reset();", "    shots = []; fx = []; parts = []; if (siege && !siege.over && on) banner.textContent = '✨ SPECIAL DELUXE MODE · 방해꾼 출동! 🎄'; siege = null;\n  }\n  reset();"],
  ["m.position.y < FINISH - 150; });\n    if (!c.length) return null;", "m.position.y < FINISH - 150 && (!siege || (sieging() ? m.position.y > EXIT.y - 300 && m.position.y < EXIT.y + 60 : m.position.y < EXIT.y - 500)); });\n    if (!c.length) return null;"],
  ["{ m = pickTarget(e); if (!m) return; }", "{ m = pickTarget(e) || (e.sure && marbles[0]); if (!m) return; }\n    e.sure = false;"],
  // the whirlwind turns just above the gap, where the balls gather, and rises more slowly there (user, 12/25: a little higher up)
  ["      var q = lead(m, 40); shots", "      var q = lead(m, 40); if (sieging()) q = {x: EXIT.x + rnd(-40, 40), y: EXIT.y - rnd(85, 115)}; shots"],
  ["        f.y -= 1.1;", "        f.y -= sieging() ? 0.6 : 1.1;"],
  ["function lead(m, T) { return", "function lead(m, T) { if (sieging()) return {x: EXIT.x + rnd(-70, 70), y: EXIT.y + rnd(-20, 50)}; return"],
  ["    marbles.forEach(function (m) {\n      if (busy(m)) return;\n      var dx = m.position.x - x,", "    if (sieging()) { up *= 0.8; lift = lift ? lift * 0.3 : 0; } // back up into the funnel, not out of sight\n    marbles.forEach(function (m) {\n      if (busy(m)) return;\n      var dx = m.position.x - x,"],
  ["    updraft();\n    // top limit", "    updraft(); guard(); var sg = sieging(), slow = sg && tick > siege.end - EASE;\n    // top limit"],
  ["          e.ty = chooseY(", "          if (sg) { e.ty = clamp(EXIT.y + SPOT[elves.indexOf(e)], top, bot); e.re = 30; } else e.ty = chooseY("],
  ["clamp(e.ty - e.y, -5.5, 5.5);", "clamp(e.ty - e.y, sg ? -11 : -5.5, sg ? 11 : 5.5);"],
  [": rnd(250, 430); }", ": rnd(250, 430); if (sg) { e.wind = 24; e.cd = rnd(60, 110) * (slow ? 2.5 : 1); } }"],
  ["      target = Math.max(0, Math.min(H - viewH, target));", "      if (window.crazyCam) target = crazyCam(target);\n      target = Math.max(0, Math.min(H - viewH, target));"],
];
const add = (h, src) => h.includes(src) ? h : h.includes('</body>') ? h.replace(/<\/body>(?![\s\S]*<\/body>)/, `<script src="${src}"></script></body>`) : h + `<script src="${src}"></script>`;
for (const f of await fs.readdir('public')) {
  if (!f.endsWith('.html') || f === 'v.html' || f === 'race.html' || f === 'bgm.html') continue;
  let h = add(await fs.readFile('public/' + f, 'utf8'), '/music.js');
  if (f === 'index.html') h = add(add(add(add(add(add(h, '/face-swap.js'), '/shift-sfx.js'), '/body.js'), '/intro.js'), '/game.js'), '/yt-bgm.js');
  if (f === 'pinball.html') {
    for (const [a, b] of PINBALL) { if (h.split(a).length !== 2) throw Error('pinball.html changed, cannot add: ' + a); h = h.replace(a, () => b); }
    h = add(add(h, '/face-swap.js'), '/pinball-win.js');
  }
  await fs.writeFile('public/' + f, h);
}
// SHIFT: call shift-sfx.js when an arrow starts and when its gift reaches the person; newer photos from face-swap.js
let sh = await fs.readFile('public/shift.js', 'utf8');
const EXTRA = 'for (var k in x.faces) f[k] = x.faces[k]; } catch (e) {}';
for (const [a, b] of [
  ['arrows.append(heart);', 'arrows.append(heart); if (window.shiftSfx) shiftSfx.go(i, n, step * .9);'],
  ['else heart.remove();', 'else { heart.remove(); if (window.shiftSfx) shiftSfx.hit(i, n, svg, B[0], B[1], fr); }'],
  [EXTRA, EXTRA + ' for (var w = 1; !window.xmasFaceSwap; w++) { await new Promise(function (r) { setTimeout(r, 100); }); if (w % 50 === 0) { var s = document.createElement("script"); s.src = "/face-swap.js"; document.head.append(s); } } f = (await window.xmasFaceSwap(p)).faces; // only the newest photos, never the old ones (user, 12/25)'],
]) {
  if (sh.split(a).length !== 2) throw Error('shift.js changed, cannot add: ' + a);
  sh = sh.replace(a, () => b);
}
await fs.writeFile('public/shift.js', sh);
// admin.html
let ad = await fs.readFile('public/index.html', 'utf8');
for (const [a, b] of [
  ['</title>', '</title><meta name="robots" content="noindex">' + STORE],
  ['<title>', '<title>관리자 · '],
  ['u=Math.random()*tau,', 'u=__xmasPick(ss),'],
  ['<script src="/intro.js"></script>', ''],
  ['<script src="/game.js"></script>', '<script src="/game.js"></script><script src="/admin.js"></script>'],
]) {
  if (ad.split(a).length !== 2) throw Error('index.html changed, cannot build admin.html: ' + a);
  ad = ad.replace(a, () => b);
}
await fs.writeFile('public/admin.html', ad);
