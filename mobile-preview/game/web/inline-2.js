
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
})();
