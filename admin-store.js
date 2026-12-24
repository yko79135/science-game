/* 관리자 미리보기 (/admin.html): keeps everything the test run would save in memory only, so the real game's saved data never changes.
   Loaded first by admin.html and by the game pages; it does nothing on a game page unless that page was opened from admin.html. */
(function () {
  var store = null;
  if (/^\/admin(\.html)?$/.test(location.pathname)) store = window.__xmasTest = {mem: {}, game: 'random'};
  else try { if (window.parent !== window) store = window.parent.__xmasTest; } catch (e) {}
  if (!store) return;
  var P = Storage.prototype, get = P.getItem, set = P.setItem, del = P.removeItem, clear = P.clear, mem = store.mem;
  var mine = function (s, k) { return s === window.localStorage && k !== 'xmasPw'; }; // unlocking the faces still counts everywhere
  P.getItem = function (k) { return mine(this, k) && Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : get.call(this, k); };
  P.setItem = function (k, v) { if (mine(this, k)) mem[k] = String(v); else set.call(this, k, v); };
  P.removeItem = function (k) { if (mine(this, k)) mem[k] = null; else del.call(this, k); };
  P.clear = function () { if (this !== window.localStorage) clear.call(this); };
})();
