/* The changing booth: the Character Creator inside the game, opened from any bus stop.
   BOOTH.open(renderer, spec, done) takes over the screen; done(spec) on STEP OUT, done(null) on cancel. */
(function () {
  var K = window.CharKit, PI = Math.PI, TAU = PI * 2;
  var B = { active: false }, R = null, scene, camera, turn, char = null, done = null;
  var TYPES = ['human', 'robot', 'monster'], TABS = [['face', 'FACE'], ['body', 'BODY'], ['outfit', 'OUTFIT'], ['acc', 'GEAR']];
  var specs = { human: K.defaultSpec('human'), robot: K.defaultSpec('robot'), monster: K.defaultSpec('monster') };
  var type = 'human', tab = 'body', spin = true, userZoom = 1, rotDrag = false, lastX = 0, idleAfter = 0, curTY = 1, curDist = 5, narrow = false;
  try {
    var saved = JSON.parse(localStorage.getItem('ccv-booth') || 'null');
    if (saved && saved.specs) TYPES.forEach(function (t) { var s = K.sanitize(saved.specs[t]); if (s && s.type === t) specs[t] = s; });
  } catch (e) { /* storage unavailable: start fresh */ }
  function persist() { try { localStorage.setItem('ccv-booth', JSON.stringify({ specs: specs })); } catch (e) { } }
  function $(id) { return document.getElementById(id); }
  var root = $('booth'), panel = $('bpanel'), typesEl = $('btypes'), tabsEl = $('btabs'), rowsEl = $('brows'), nameEl = $('bname');
  var ntname = $('bntname'), nttype = $('bnttype'), modal = $('bmodal'), codebox = $('bcodebox'), mstatus = $('bmstatus');

  function G(pts) { var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); return g; }
  function ring(pts, r, y, n) { for (var i = 0; i < n; i++) { var a = i / n * TAU, b = (i + 1) / n * TAU; pts.push(Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(b) * r, y, Math.sin(b) * r); } }
  function lines(pts, c, op, parent) { var l = new THREE.LineSegments(G(pts), new THREE.LineBasicMaterial({ color: c, transparent: !!op, opacity: op || 1 })); (parent || scene).add(l); return l; }
  function rect(p, x0, y0, x1, y1, z) { p.push(x0, y0, z, x1, y0, z, x1, y0, z, x1, y1, z, x1, y1, z, x0, y1, z, x0, y1, z, x0, y0, z); }
  function sign(text, color, w, h, x, y, z) {
    var c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w);
    var g = c.getContext('2d'), fs = Math.round(c.height * 0.56); g.font = 'bold ' + fs + 'px "Courier New", monospace';
    var mw = g.measureText(text).width; if (mw > 900) { fs = Math.floor(fs * 900 / mw); g.font = 'bold ' + fs + 'px "Courier New", monospace'; }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.shadowColor = color; g.shadowBlur = fs * 0.25; g.fillText(text, 512, c.height / 2);
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
    m.position.set(x, y, z); scene.add(m);
  }
  function setup() {
    scene = new THREE.Scene(); scene.background = new THREE.Color(0x000000); scene.fog = new THREE.Fog(0x000000, 7, 22);
    camera = new THREE.PerspectiveCamera(36, innerWidth / innerHeight, 0.05, 100);
    scene.add(new THREE.AmbientLight(0xffffff, 0.62)); var sun = new THREE.DirectionalLight(0xfff2e0, 0.85); sun.position.set(2.5, 4, 3.5); scene.add(sun);
    var p = [], i;
    for (i = 2; i <= 9; i++) ring(p, i * 0.75, 0, 48);
    for (i = 0; i < 24; i++) { var a = i / 24 * TAU; p.push(Math.cos(a) * 1.4, 0, Math.sin(a) * 1.4, Math.cos(a) * 7, 0, Math.sin(a) * 7); }
    lines(p, 0x3a1c78);
    p = []; ring(p, 1.05, 0.0, 48); ring(p, 1.05, 0.08, 48); ring(p, 0.92, 0.08, 40); lines(p, 0x2ee6d3);
    turn = new THREE.Group(); scene.add(turn);
    p = []; for (i = 0; i < 16; i++) { var b2 = i / 16 * TAU; p.push(Math.cos(b2) * 0.94, 0.081, Math.sin(b2) * 0.94, Math.cos(b2) * 1.03, 0.081, Math.sin(b2) * 1.03); } lines(p, 0xff4fa6, 0, turn);
    // the bus shelter around the stage
    var sh = [];
    rect(sh, -2.2, 0, 2.2, 2.9, -1.6); rect(sh, -1.9, 2.5, 1.9, 2.85, -1.58);
    sh.push(-2.2, 2.9, -1.6, -2.2, 2.9, 0.4, 2.2, 2.9, -1.6, 2.2, 2.9, 0.4, -2.2, 2.9, 0.4, 2.2, 2.9, 0.4);
    sh.push(-2.2, 0, -1.6, -2.2, 0, 0.4, 2.2, 0, -1.6, 2.2, 0, 0.4, -2.2, 0, 0.4, -2.2, 2.9, 0.4, 2.2, 0, 0.4, 2.2, 2.9, 0.4);
    lines(sh, 0x4fc3f7);
    var gl = []; for (i = 0; i < 6; i++) { gl.push(-2.2, 0.4 + i * 0.4, -1.6, -2.2, 0.4 + i * 0.4, 0.4); gl.push(2.2, 0.4 + i * 0.4, -1.6, 2.2, 0.4 + i * 0.4, 0.4); } lines(gl, 0x2ee6d3, 0.35);
    var spot = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.ConeGeometry(1.0, 2.6, 10, 1, true)),
      new THREE.LineBasicMaterial({ color: 0x8a5cf6, transparent: true, opacity: 0.3 }));
    spot.position.set(0, 1.55, 0); scene.add(spot);
    var c = R.domElement;
    c.addEventListener('pointerdown', function (e) { if (!B.active) return; rotDrag = true; lastX = e.clientX; });
    c.addEventListener('pointermove', function (e) { if (!B.active || !rotDrag) return; turn.rotation.y += (e.clientX - lastX) * 0.01; lastX = e.clientX; idleAfter = clock.elapsedTime + 3; });
    function up() { rotDrag = false; }
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', function (e) { if (!B.active) return; e.preventDefault(); userZoom = Math.max(0.55, Math.min(1.7, userZoom + e.deltaY * 0.001)); }, { passive: false });
    addEventListener('resize', function () { if (B.active) size(); });
  }
  var clock = new THREE.Clock();
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function renderTypes() {
    typesEl.textContent = '';
    TYPES.forEach(function (t) {
      var b = el('button', t === type ? 'on' : '', t.toUpperCase()); b.type = 'button'; b.setAttribute('aria-pressed', t === type ? 'true' : 'false');
      b.addEventListener('click', function () { if (type === t) return; type = t; renderAll(); rebuild(); });
      typesEl.appendChild(b);
    });
  }
  function renderTabs() {
    tabsEl.textContent = '';
    TABS.forEach(function (tb) {
      var b = el('button', tb[0] === tab ? 'on' : '', tb[1]); b.type = 'button'; b.setAttribute('aria-pressed', tb[0] === tab ? 'true' : 'false');
      b.addEventListener('click', function () { tab = tb[0]; renderTabs(); renderRows(); });
      tabsEl.appendChild(b);
    });
  }
  function renderRows() {
    rowsEl.textContent = '';
    var s = specs[type], cat = K.CATALOG[type], opts = cat[tab];
    Object.keys(opts).forEach(function (k) {
      var row = el('div', 'row'); row.appendChild(el('div', 'lbl', k.toUpperCase()));
      var prev = el('button', 'arrow', '◀'), val = el('div', 'val', K.label(s[tab][k])), next = el('button', 'arrow', '▶');
      prev.type = next.type = 'button'; prev.setAttribute('aria-label', 'previous ' + k); next.setAttribute('aria-label', 'next ' + k); val.setAttribute('aria-live', 'polite');
      prev.addEventListener('click', function () { cycle(k, -1); }); next.addEventListener('click', function () { cycle(k, 1); });
      row.appendChild(prev); row.appendChild(val); row.appendChild(next); rowsEl.appendChild(row);
    });
    cat.colors[tab].forEach(function (slot) {
      var row = el('div', 'row colors'); row.appendChild(el('div', 'lbl', slot.toUpperCase() + ' COLOR'));
      var sw = el('div', 'swatches');
      K.PALETTE.forEach(function (c) {
        var b = el('button', 'sw' + (s.colors[slot] === c ? ' on' : '')); b.type = 'button'; b.style.background = c; b.style.color = c;
        b.setAttribute('aria-label', slot + ' color ' + c); b.title = c;
        b.addEventListener('click', function () { s.colors[slot] = c; renderRows(); rebuild(); });
        sw.appendChild(b);
      });
      row.appendChild(sw); rowsEl.appendChild(row);
    });
  }
  function cycle(k, dir) { var s = specs[type], list = K.CATALOG[type][tab][k], i = list.indexOf(s[tab][k]); s[tab][k] = list[(i + dir + list.length) % list.length]; renderRows(); rebuild(); }
  function renderAll() { renderTypes(); renderTabs(); renderRows(); nameEl.value = specs[type].name; }
  nameEl.addEventListener('input', function () { var v = nameEl.value.toUpperCase().replace(/[^\w \-.!']/g, '').slice(0, 18); specs[type].name = v; ntname.textContent = v; persist(); });
  nameEl.addEventListener('keydown', function (e) { e.stopPropagation(); });
  function rebuild() {
    if (char) turn.remove(char);
    char = K.build(specs[type]); turn.add(char);
    ntname.textContent = specs[type].name; nttype.textContent = type.toUpperCase(); persist();
  }
  function finish(spec) {
    B.active = false; root.classList.add('hidden'); modal.classList.add('hidden');
    var cb = done; done = null; if (cb) cb(spec ? K.sanitize(JSON.parse(JSON.stringify(spec))) : null);
  }
  $('brand').addEventListener('click', function () { specs[type] = K.randomSpec(type, specs[type].name); renderAll(); rebuild(); });
  $('breset').addEventListener('click', function () { var n = specs[type].name; specs[type] = K.defaultSpec(type); specs[type].name = n; renderAll(); rebuild(); });
  var spinBtn = $('bspin');
  spinBtn.addEventListener('click', function () { spin = !spin; spinBtn.textContent = 'SPIN: ' + (spin ? 'ON' : 'OFF'); });
  $('bdone').addEventListener('click', function () { finish(specs[type]); });
  $('bcancel').addEventListener('click', function () { finish(null); });
  $('bcode').addEventListener('click', function () { codebox.value = K.encode(specs[type]); mstatus.textContent = ''; modal.classList.remove('hidden'); codebox.focus(); codebox.select(); });
  $('bclose').addEventListener('click', function () { modal.classList.add('hidden'); });
  codebox.addEventListener('keydown', function (e) { e.stopPropagation(); });
  addEventListener('keydown', function (e) { if (B.active && e.key === 'Escape') { if (!modal.classList.contains('hidden')) modal.classList.add('hidden'); else finish(null); } });
  $('bcopy').addEventListener('click', function () {
    codebox.focus(); codebox.select();
    var ok = function () { mstatus.textContent = 'COPIED. Paste it anywhere to keep it.'; };
    var fb = function () { try { if (document.execCommand('copy')) ok(); else mstatus.textContent = 'Select the code and copy it with Ctrl+C.'; } catch (e) { mstatus.textContent = 'Select the code and copy it with Ctrl+C.'; } };
    try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(codebox.value).then(ok, fb); else fb(); } catch (e) { fb(); }
  });
  $('bload').addEventListener('click', function () {
    var s = K.decode(codebox.value);
    if (!s) { mstatus.textContent = 'That code did not work. Check that it starts with CCV1.'; return; }
    type = s.type; specs[type] = s; renderAll(); rebuild(); mstatus.textContent = 'LOADED ' + s.name + ' (' + s.type.toUpperCase() + ').';
  });
  function size() {
    var w = innerWidth, h = innerHeight; camera.aspect = w / h; narrow = w < 760;
    var pw = narrow ? 0 : panel.offsetWidth, ph = narrow ? panel.offsetHeight : 0;
    if (pw || ph) camera.setViewOffset(w, h, -pw / 2, ph / 2, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
  B.open = function (renderer, spec, cb) {
    if (!R) { R = renderer; setup(); }
    var s = K.sanitize(spec); if (s) { type = s.type; specs[type] = s; }
    done = cb; B.active = true; root.classList.remove('hidden');
    renderAll(); rebuild(); size();
    curTY = char.userData.height * 0.52; curDist = char.userData.height * 1.7 + 1.2;
  };
  B.frame = function (t, dt) {
    var ud = char.userData;
    if (spin && !rotDrag && t > idleAfter) turn.rotation.y += dt * 0.45;
    ud.legs.forEach(function (l) { l.rotation.x = 0; });
    ud.arms.forEach(function (a) { a.rotation.set(0, 0, (a.userData.side || 1) * (0.07 + 0.03 * Math.sin(t * 1.6))); });
    if (ud.head) ud.head.rotation.set(0, Math.sin(t * 0.6) * 0.18, 0);
    char.position.y = Math.sin(t * 1.6) * 0.006;
    ud.fx.forEach(function (f) {
      if (f.k === 'hover') f.o.scale.setScalar(1 + 0.15 * Math.sin(t * 18));
      else if (f.k === 'flame') f.o.scale.y = 0.7 + Math.random() * 0.6;
      else if (f.k === 'wing') f.o.rotation.y = f.sd * 0.3 * Math.sin(t * 3);
    });
    var ty, dist;
    if (tab === 'face') { ty = ud.headY + 0.03; dist = 1.35 + (type === 'monster' ? 0.25 : 0); }
    else { ty = ud.height * 0.52; dist = ud.height * 1.7 + 1.2; }
    if (narrow) dist *= 1.8;
    curTY += (ty - curTY) * 0.1; curDist += (dist * userZoom - curDist) * 0.1;
    camera.position.set(0, curTY + curDist * 0.1, curDist); camera.lookAt(0, curTY, 0);
    R.render(scene, camera);
  };
  B.test = { setType: function (t) { type = t; renderAll(); rebuild(); }, random: function () { specs[type] = K.randomSpec(type, specs[type].name); renderAll(); rebuild(); }, done: function () { finish(specs[type]); }, cancel: function () { finish(null); }, spec: function () { return specs[type]; } };
  window.BOOTH = B;
})();
