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
const ART = ['bg-opening', 'bg-fence', 'bg-sled', 'bg-skate', 'bg-snow', 'sp-body', 'sp-frame', 'sp-sled', 'sp-pine', 'sp-lights', 'sp-fort', 'sp-gifts', 'sp-lamp', 'sp-rock', 'sp-ramp', 'sp-sabre', 'sp-sabre-gold', 'typing-1', 'typing-2'].map(n => `art/${n}.webp`);
const MUSIC = ['music/opening.mp3', 'music/site-1.mp3', 'music/site-2.mp3', 'music/site-3.mp3', 'music/tournament-1.mp3', 'music/tournament-2.mp3'];
for (const f of ['body.js', 'intro.js', 'music.js', 'intro-faces.json', 'intro-title.woff2', 'race.html', 'game.js', 'shift-sfx.js', 'admin.js', 'admin-store.js', 'quiz.html', 'photo.html', 'typing.html', 'video.enc', 'video-key.json', 'face-swap.js', 'face-swap.enc', 'face-swap-key.json', 'pinball-win.js', ...ART, ...MUSIC]) {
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
];
const add = (h, src) => h.includes(src) ? h : h.includes('</body>') ? h.replace(/<\/body>(?![\s\S]*<\/body>)/, `<script src="${src}"></script></body>`) : h + `<script src="${src}"></script>`;
for (const f of await fs.readdir('public')) {
  if (!f.endsWith('.html') || f === 'v.html' || f === 'race.html') continue;
  let h = add(await fs.readFile('public/' + f, 'utf8'), '/music.js');
  if (f === 'index.html') h = add(add(add(add(add(h, '/face-swap.js'), '/shift-sfx.js'), '/body.js'), '/intro.js'), '/game.js');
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
  [EXTRA, EXTRA + ' try { var y = (await window.xmasFaceSwap(p)).faces; for (var q in y) if (f[q]) f[q] = y[q]; } catch (e) {}'],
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
