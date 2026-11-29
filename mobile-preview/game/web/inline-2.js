
(function () {
  var coarse = false;
  try { coarse = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window; } catch (e) { }
  if (coarse) document.body.classList.add('touch');
  function C() { return window.CLUB; }
  document.getElementById('job-end').addEventListener('click', function () { if (C()) C().jobEnd(); });
  function key(k) { ['keydown', 'keyup'].forEach(function (t) { window.dispatchEvent(new KeyboardEvent(t, { key: k })); }); }
  // left stick -> W A S D
  var stick = document.getElementById('stick'), knob = document.getElementById('knob'), pid = null, R = 66;
  function setKeys(dx, dy) {
    var c = C(); if (!c) return;
    var m = Math.hypot(dx, dy) / R, on = m > 0.28;
    c.key('w', on && dy < -0.35 * R); c.key('s', on && dy > 0.35 * R); c.key('a', on && dx < -0.35 * R); c.key('d', on && dx > 0.35 * R);
  }
  function move(e) {
    var r = stick.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), m = Math.hypot(dx, dy);
    if (m > R * 0.75) { dx *= R * 0.75 / m; dy *= R * 0.75 / m; }
    knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; setKeys(dx, dy);
  }
  function release() { pid = null; knob.style.transform = ''; setKeys(0, 0); }
  stick.addEventListener('pointerdown', function (e) { pid = e.pointerId; try { stick.setPointerCapture(pid); } catch (err) { /* pointer already gone */ } move(e); e.preventDefault(); });
  stick.addEventListener('pointermove', function (e) { if (e.pointerId === pid) move(e); });
  stick.addEventListener('pointerup', release); stick.addEventListener('pointercancel', release);
  // buttons
  function tap(id, fn) { var b = document.getElementById(id); b.addEventListener('pointerdown', function (e) { e.preventDefault(); fn(b); }); }
  tap('t-use', function () { key('f'); });
  tap('t-light', function () { key('l'); });
  tap('t-view', function () { key('v'); });
  tap('t-snd', function () { key('m'); });
  tap('t-run', function (b) { var on = !b.classList.contains('on'); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); if (C()) C().key('shift', on); });
  // render style: WORLD and PEOPLE chosen separately
  var tg = document.getElementById('style-toggle'), pn = document.getElementById('style-panel');
  tg.addEventListener('click', function () { var open = pn.hidden; pn.hidden = !open; tg.setAttribute('aria-expanded', open ? 'true' : 'false'); });
  function sync(d) {
    pn.querySelectorAll('[data-cat]').forEach(function (row) { row.querySelectorAll('button').forEach(function (b) {
      var on = b.dataset.st === d[row.dataset.cat]; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }); });
  }
  pn.querySelectorAll('[data-cat] button').forEach(function (b) { b.addEventListener('click', function () { if (C()) C().setStyle(b.parentNode.dataset.cat, b.dataset.st); }); });
  document.body.addEventListener('ccv-style', function (e) { sync(e.detail); });
  if (C() && C().styles) sync(C().styles());
  function syncEnv(d) {
    pn.querySelectorAll('[data-env]').forEach(function (row) { row.querySelectorAll('button').forEach(function (b) {
      var on = b.dataset.v === d[row.dataset.env]; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }); });
  }
  pn.querySelectorAll('[data-env] button').forEach(function (b) { b.addEventListener('click', function () {
    if (!C()) return; if (b.parentNode.dataset.env === 'sky') C().setSky(b.dataset.v); else C().setWeather(b.dataset.v); }); });
  document.body.addEventListener('ccv-env', function (e) { syncEnv(e.detail); });
  if (C() && C().env) syncEnv(C().env());
})();
