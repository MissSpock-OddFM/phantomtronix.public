/* CharKit: vector character builder shared by the creator and the Conveyor Club game.
   CharKit.build(spec) -> THREE.Group facing +z, feet at y=0.
   Spec is plain JSON: { v, type, name, face, body, outfit, acc, colors }. */
(function () {
  var T = window.THREE, PI = Math.PI, TAU = Math.PI * 2;
  var HIDE = new T.MeshBasicMaterial({ color: 0x000000, side: T.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  var LM = {}, MM = {}, TM = {}, STYLE = 'neon', VOXEL = 0.085;          // neon | lowpoly | voxel | toon
  function low() { return STYLE === 'lowpoly'; }
  var INVIS = new T.MeshBasicMaterial({ visible: false });
  var OUTL = new T.LineBasicMaterial({ color: 0x120a26 });
  var VM = new T.MeshPhongMaterial({ color: 0xffffff, flatShading: true, shininess: 4 });   // voxels carry their color per cube
  var GRAD = new T.DataTexture(new Uint8Array([105, 185, 255]), 3, 1, T.LuminanceFormat); GRAD.minFilter = GRAD.magFilter = T.NearestFilter; GRAD.needsUpdate = true;
  var RIM = 'float rim = smoothstep(0.52, 0.82, pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 2.2)); outgoingLight += diffuseColor.rgb * rim * 0.32; gl_FragColor = vec4( outgoingLight, diffuseColor.a );';
  function tm(c) {
    c = hex(c); if (TM[c]) return TM[c];
    var m = new T.MeshToonMaterial({ color: c, gradientMap: GRAD, side: T.DoubleSide });
    m.onBeforeCompile = function (sh) { sh.fragmentShader = sh.fragmentShader.replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', RIM); };
    return (TM[c] = m);
  }
  var HULLM = new T.MeshBasicMaterial({ color: 0x0b0716, side: T.BackSide });
  function hull(m, geo) {    // thick toon outline: a slightly larger dark copy drawn from the back faces only
    if (!geo.boundingBox) geo.computeBoundingBox();
    var bb = geo.boundingBox, sz = bb.getSize(new T.Vector3()), c = bb.getCenter(new T.Vector3()), t = 0.03;
    var sx = Math.min(1.7, 1 + 2 * t / Math.max(sz.x, 0.02)), sy = Math.min(1.7, 1 + 2 * t / Math.max(sz.y, 0.02)), sz2 = Math.min(1.7, 1 + 2 * t / Math.max(sz.z, 0.02));
    var h = new T.Mesh(geo, HULLM); h.scale.set(sx, sy, sz2); h.position.set(c.x * (1 - sx), c.y * (1 - sy), c.z * (1 - sz2)); m.add(h);
  }
  function hex(c) { return typeof c === 'string' ? parseInt(c.replace('#', ''), 16) : c; }
  function lm(c) { c = hex(c); return LM[c] || (LM[c] = new T.LineBasicMaterial({ color: c })); }
  function mm(c) { c = hex(c); return MM[c] || (MM[c] = new T.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.92, metalness: 0, side: T.DoubleSide })); }
  function lpScale(g) { g.scale(1.045, 1.045, 1.045); return g; }   // coarse facets sit inside the smooth sphere; grow them so face parts do not float
  function G(pts) { var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); return g; }
  function arc(pts, cx, cy, cz, r, plane, a0, a1, n, ry) {
    if (a0 === undefined) a0 = 0; if (a1 === undefined) a1 = TAU; n = n || 16; ry = ry || r;
    for (var i = 0; i < n; i++) {
      var a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n;
      var p1x = Math.cos(a) * r, p1y = Math.sin(a) * ry, p2x = Math.cos(b) * r, p2y = Math.sin(b) * ry;
      if (plane === 'xz') pts.push(cx + p1x, cy, cz + p1y, cx + p2x, cy, cz + p2y);
      else if (plane === 'yz') pts.push(cx, cy + p1y, cz + p1x, cx, cy + p2y, cz + p2x);
      else pts.push(cx + p1x, cy + p1y, cz, cx + p2x, cy + p2y, cz);
    }
  }
  function poly(pts, list) {
    for (var i = 0; i < list.length - 1; i++) pts.push(list[i][0], list[i][1], list[i][2], list[i + 1][0], list[i + 1][1], list[i + 1][2]);
  }
  function L(p, pts, c) { var l = new T.LineSegments(G(pts), lm(c)); p.add(l); return l; }
  function grp(p, x, y, z) { var g = new T.Group(); g.position.set(x || 0, y || 0, z || 0); p.add(g); return g; }
  function solid(p, geo, edges, c, x, y, z, vs) {
    var m;
    if (STYLE === 'voxel' && vs && window.VOX) {
      m = new T.Mesh(geo, INVIS); var vx = window.VOX.build(vs, VOXEL, hex(c), VM, true); if (vx) m.add(vx);
    } else if (STYLE === 'lowpoly' || STYLE === 'voxel') m = new T.Mesh(geo, mm(c));
    else if (STYLE === 'toon') { m = new T.Mesh(geo, tm(c)); hull(m, geo); }
    else { m = new T.Mesh(geo, HIDE); m.add(new T.LineSegments(edges, lm(c))); }
    m.position.set(x || 0, y || 0, z || 0); p.add(m); return m;
  }
  function box(p, w, h, d, c, x, y, z) { var g = new T.BoxGeometry(w, h, d); return solid(p, g, new T.EdgesGeometry(g), c, x, y, z, { t: 'box', w: w, h: h, d: d }); }
  function cyl(p, rt, rb, h, c, x, y, z, n, v) {
    n = n || 14; if (v === undefined) v = 4;
    var g = new T.CylinderGeometry(rt, rb, h, low() ? Math.max(5, Math.round(n / 2)) : n), pts = [];
    arc(pts, 0, h / 2, 0, rt, 'xz', 0, TAU, n); arc(pts, 0, -h / 2, 0, rb, 'xz', 0, TAU, n);
    for (var i = 0; i < v; i++) { var a = i / v * TAU + PI / 4;
      pts.push(Math.cos(a) * rt, h / 2, Math.sin(a) * rt, Math.cos(a) * rb, -h / 2, Math.sin(a) * rb); }
    return solid(p, g, G(pts), c, x, y, z, { t: 'cyl', rt: rt, rb: rb, h: h });
  }
  function ball(p, r, c, x, y, z, sx, sy, sz, lat) {
    var g = low() ? lpScale(new T.SphereGeometry(r, 8, 6)) : new T.SphereGeometry(r, 14, 10), pts = [];
    arc(pts, 0, 0, 0, r, 'xy', 0, TAU, 20); arc(pts, 0, 0, 0, r, 'yz', 0, TAU, 20); arc(pts, 0, 0, 0, r, 'xz', 0, TAU, 20);
    if (lat !== false) [0.6, -0.6].forEach(function (f) { arc(pts, 0, r * f, 0, r * Math.sqrt(1 - f * f), 'xz', 0, TAU, 16); });
    var m = solid(p, g, G(pts), c, x, y, z, { t: 'sphere', r: r }); if (sx) m.scale.set(sx, sy, sz); return m;
  }
  function cap(p, r, th, c, x, y, z, sx, sy, sz) {
    var g = low() ? lpScale(new T.SphereGeometry(r, 8, 4, 0, TAU, 0, th)) : new T.SphereGeometry(r, 14, 8, 0, TAU, 0, th), pts = [];
    arc(pts, 0, r * Math.cos(th), 0, r * Math.sin(th), 'xz', 0, TAU, 18);
    arc(pts, 0, r * Math.cos(th / 2), 0, r * Math.sin(th / 2), 'xz', 0, TAU, 16);
    arc(pts, 0, 0, 0, r, 'xy', PI / 2 - th, PI / 2 + th, 12);
    arc(pts, 0, 0, 0, r, 'yz', PI / 2 - th, PI / 2 + th, 12);
    var m = solid(p, g, G(pts), c, x, y, z, { t: 'sphere', r: r, th: th }); if (sx) m.scale.set(sx, sy, sz); return m;
  }
  function cone(p, r, h, c, x, y, z, n) {
    n = n || 10; var g = new T.ConeGeometry(r, h, low() ? Math.max(5, Math.round(n / 2)) : n), pts = [];
    arc(pts, 0, -h / 2, 0, r, 'xz', 0, TAU, n);
    for (var i = 0; i < 4; i++) { var a = i / 4 * TAU; pts.push(0, h / 2, 0, Math.cos(a) * r, -h / 2, Math.sin(a) * r); }
    return solid(p, g, G(pts), c, x, y, z, { t: 'cone', r: r, h: h });
  }
  function aim(m, dx, dy, dz) { m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(dx, dy, dz).normalize()); return m; }
  function rect(pts, x0, y0, x1, y1, z) { pts.push(x0, y0, z, x1, y0, z, x1, y0, z, x1, y1, z, x1, y1, z, x0, y1, z, x0, y1, z, x0, y0, z); }

  // ---------------- shared face parts ----------------
  function eyesSet(h, kind, y, z, ex, c) {
    var p = [];
    if (kind === 'dots') { box(h, 0.035, 0.045, 0.01, c, -ex, y, z); box(h, 0.035, 0.045, 0.01, c, ex, y, z); }
    else if (kind === 'wide') { [-ex, ex].forEach(function (x) { arc(p, x, y, z, 0.036, 'xy', 0, TAU, 12); }); box(h, 0.018, 0.018, 0.01, c, -ex, y, z); box(h, 0.018, 0.018, 0.01, c, ex, y, z); }
    else if (kind === 'sleepy') { [-ex, ex].forEach(function (x) { p.push(x - 0.035, y, z, x + 0.035, y, z); arc(p, x, y, z, 0.035, 'xy', PI, TAU, 8); }); }
    else if (kind === 'happy') { [-ex, ex].forEach(function (x) { p.push(x - 0.035, y - 0.012, z, x, y + 0.022, z, x, y + 0.022, z, x + 0.035, y - 0.012, z); }); }
    else if (kind === 'anime') { [-ex, ex].forEach(function (x) { arc(p, x, y, z, 0.05, 'xy', 0, TAU, 14, 0.058); arc(p, x, y - 0.01, z, 0.022, 'xy', 0, TAU, 10); }); box(h, 0.014, 0.014, 0.01, 0xffffff, -ex + 0.018, y + 0.02, z + 0.003); box(h, 0.014, 0.014, 0.01, 0xffffff, ex + 0.018, y + 0.02, z + 0.003); }
    else if (kind === 'angry') { box(h, 0.035, 0.035, 0.01, c, -ex, y - 0.005, z); box(h, 0.035, 0.035, 0.01, c, ex, y - 0.005, z); p.push(-ex - 0.04, y + 0.06, z, -ex + 0.035, y + 0.03, z, ex + 0.04, y + 0.06, z, ex - 0.035, y + 0.03, z); }
    if (p.length) L(h, p, c);
  }
  function mouthSet(h, kind, y, z, c) {
    var p = [];
    if (kind === 'smile') arc(p, 0, y + 0.03, z, 0.055, 'xy', PI + 0.45, TAU - 0.45, 10);
    else if (kind === 'flat') p.push(-0.045, y, z, 0.045, y, z);
    else if (kind === 'grin') { rect(p, -0.06, y - 0.02, 0.06, y + 0.02, z); p.push(-0.06, y, z, 0.06, y, z, -0.02, y - 0.02, z, -0.02, y + 0.02, z, 0.02, y - 0.02, z, 0.02, y + 0.02, z); }
    else if (kind === 'open') arc(p, 0, y, z, 0.03, 'xy', 0, TAU, 12, 0.036);
    else if (kind === 'smirk') p.push(-0.045, y, z, 0.03, y, z, 0.03, y, z, 0.055, y + 0.022, z);
    if (p.length) L(h, p, c);
  }

  // ---------------- shared accessories ----------------
  // a: { head, top, hr, eyeY, fz, ex, neckY, shY, sw, chestZ, backZ, fx[] }
  function accessories(g, s, a) {
    var C = s.colors, A = s.acc, h = a.head, ac = C.accent, hc = C.hat, p;
    // glasses
    var gy = a.eyeY, gz = a.fz + 0.012, ex = a.ex;
    p = [];
    if (A.glasses === 'round' || A.glasses === 'goggles') {
      var gr = A.glasses === 'goggles' ? 0.052 : 0.045;
      arc(p, -ex, gy, gz, gr, 'xy', 0, TAU, 14); arc(p, ex, gy, gz, gr, 'xy', 0, TAU, 14);
      p.push(-ex + gr, gy, gz, ex - gr, gy, gz);
      if (A.glasses === 'goggles') arc(p, 0, gy, 0, a.hr + 0.012, 'xz', 0, TAU, 24);
      else p.push(-ex - gr, gy, gz, -a.hr, gy, 0, ex + gr, gy, gz, a.hr, gy, 0);
    } else if (A.glasses === 'shades') {
      box(h, 0.12, 0.065, 0.02, ac, -ex, gy, gz); box(h, 0.12, 0.065, 0.02, ac, ex, gy, gz);
      p.push(-ex + 0.06, gy + 0.01, gz, ex - 0.06, gy + 0.01, gz, -ex - 0.06, gy, gz, -a.hr, gy, 0, ex + 0.06, gy, gz, a.hr, gy, 0);
    } else if (A.glasses === 'visor') {
      box(h, Math.max(0.3, ex * 2 + 0.16), 0.075, 0.03, ac, 0, gy, gz);
      p.push(-ex - 0.08, gy, gz, -a.hr, gy, 0, ex + 0.08, gy, gz, a.hr, gy, 0);
    } else if (A.glasses === 'monocle') {
      arc(p, -ex, gy, gz, 0.05, 'xy', 0, TAU, 14);
      poly(p, [[-ex - 0.035, gy - 0.035, gz], [-ex - 0.06, gy - 0.15, gz - 0.02], [-ex - 0.05, gy - 0.28, gz - 0.05]]);
    }
    if (p.length) L(h, p, ac);
    // hats
    var top = a.top, r = a.hr;
    if (A.hat === 'cap') {
      var cr = r * 1.1; cap(h, cr, 1.2, hc, 0, top - cr * 0.98, 0);
      box(h, cr * 1.3, 0.025, cr * 0.85, hc, 0, top - cr * 0.98 + cr * Math.cos(1.2), cr * 0.95);
    } else if (A.hat === 'beanie') {
      var br = r * 1.08; cap(h, br, 1.25, hc, 0, top - br * 0.92, 0);
      cyl(h, br * Math.sin(1.25) + 0.01, br * Math.sin(1.25) + 0.01, 0.06, hc, 0, top - br * 0.92 + br * Math.cos(1.25) + 0.02, 0, 18, 8);
      ball(h, 0.05, ac, 0, top + br * 0.1, 0, null, null, null, false);
    } else if (A.hat === 'tophat') {
      cyl(h, r * 1.45, r * 1.45, 0.03, hc, 0, top + 0.01, 0, 20, 0);
      cyl(h, r * 0.85, r * 0.85, 0.34, hc, 0, top + 0.19, 0, 16, 4);
      cyl(h, r * 0.86, r * 0.86, 0.05, ac, 0, top + 0.06, 0, 16, 0);
    } else if (A.hat === 'cowboy') {
      var b = cyl(h, r * 1.9, r * 1.9, 0.025, hc, 0, top + 0.01, 0, 24, 0); b.scale.z = 0.8;
      cyl(h, r * 0.75, r * 0.85, 0.2, hc, 0, top + 0.11, 0, 14, 4);
      p = []; p.push(-r * 0.4, top + 0.21, 0, 0, top + 0.18, 0, 0, top + 0.18, 0, r * 0.4, top + 0.21, 0); L(h, p, hc);
    } else if (A.hat === 'headphones') {
      p = []; arc(p, 0, a.eyeY - 0.02, 0, r + 0.05, 'xy', 0, PI, 16); L(h, p, hc);
      [-1, 1].forEach(function (sd) { var cu = cyl(h, 0.065, 0.065, 0.06, ac, sd * (r + 0.04), a.eyeY - 0.03, 0, 12, 4); cu.rotation.z = PI / 2; });
    } else if (A.hat === 'crown') {
      p = []; var cr2 = r * 0.82, pts2 = [], n = 10;
      for (var i = 0; i <= n; i++) { var an = i / n * TAU; pts2.push([Math.cos(an) * cr2, top + (i % 2 ? 0.14 : 0.03), Math.sin(an) * cr2]); }
      poly(p, pts2); arc(p, 0, top, 0, cr2, 'xz', 0, TAU, n * 2); L(h, p, hc);
      box(h, 0.03, 0.03, 0.03, ac, 0, top + 0.08, cr2);
    }
    // extras on the body
    var sw = a.sw, ny = a.neckY, sy = a.shY, cz = a.chestZ, bz = a.backZ;
    if (A.extra === 'chain') {
      p = []; arc(p, 0, ny - 0.02, cz + 0.012, sw * 0.5, 'xy', PI, TAU, 14, 0.17); L(g, p, ac);
      box(g, 0.05, 0.06, 0.02, ac, 0, ny - 0.21, cz + 0.02);
    } else if (A.extra === 'backpack') {
      box(g, sw * 1.1, 0.38, 0.16, ac, 0, sy - 0.24, bz - 0.08);
      p = []; [-1, 1].forEach(function (sd) { p.push(sd * sw * 0.35, sy, bz, sd * sw * 0.35, sy + 0.01, cz, sd * sw * 0.35, sy + 0.01, cz + 0.005, sd * sw * 0.35, sy - 0.35, cz + 0.005); }); L(g, p, ac);
    } else if (A.extra === 'guitar') {
      var gt = grp(g, 0, sy - 0.25, bz - 0.06); gt.rotation.z = 0.7;
      p = []; arc(p, 0, -0.12, 0, 0.13, 'xy', 0, TAU, 16); arc(p, 0, 0.06, 0, 0.1, 'xy', 0, TAU, 14); arc(p, 0, -0.04, 0, 0.035, 'xy', 0, TAU, 10); L(gt, p, ac);
      box(gt, 0.04, 0.42, 0.03, ac, 0, 0.36, 0); box(gt, 0.07, 0.09, 0.03, ac, 0, 0.6, 0);
    } else if (A.extra === 'scarf') {
      cyl(g, 0.12, 0.14, 0.07, ac, 0, ny - 0.01, 0, 14, 6);
      box(g, 0.07, 0.3, 0.02, ac, sw * 0.25, ny - 0.18, cz + 0.02);
    } else if (A.extra === 'cape') {
      var cp = grp(g, 0, sy, bz - 0.03); cp.rotation.x = -0.12;
      box(cp, sw * 2.2, sy * 0.78, 0.025, ac, 0, -sy * 0.39, 0);
    } else if (A.extra === 'jetpack') {
      [-1, 1].forEach(function (sd) {
        cyl(g, 0.07, 0.07, 0.36, ac, sd * 0.09, sy - 0.22, bz - 0.09, 12, 4);
        var fl = cone(g, 0.05, 0.16, 0xff8a3d, sd * 0.09, sy - 0.49, bz - 0.09, 8); fl.rotation.x = PI;
        a.fx.push({ o: fl, k: 'flame' });
      });
    } else if (A.extra === 'wings') {
      [-1, 1].forEach(function (sd) {
        var wg = grp(g, sd * 0.06, sy - 0.12, bz - 0.02);
        p = []; poly(p, [[0, 0, 0], [sd * 0.35, 0.28, -0.08], [sd * 0.75, 0.32, -0.15], [sd * 0.62, 0.05, -0.12], [sd * 0.7, -0.25, -0.12], [sd * 0.4, -0.12, -0.08], [sd * 0.25, -0.4, -0.06], [0, 0, 0]]);
        p.push(0, 0, 0, sd * 0.62, 0.05, -0.12, 0, 0, 0, sd * 0.4, -0.12, -0.08);
        L(wg, p, ac); a.fx.push({ o: wg, k: 'wing', sd: sd });
      });
    }
  }

  // ---------------- HUMAN ----------------
  function human(g, s, out) {
    var C = s.colors, f = s.face, b = s.body, o = s.outfit;
    var hs = { short: 0.9, average: 1, tall: 1.1 }[b.height] || 1;
    var bw = { slim: 0.4, average: 0.48, broad: 0.6 }[b.build] || 0.48;
    var legH = 0.84 * hs, torH = 0.6 * hs, hipY = legH, shY = hipY + torH, skin = C.skin, p;
    var lx = bw * 0.26, lw = bw * 0.34;
    [-1, 1].forEach(function (sd) {
      var leg = grp(g, sd * lx, hipY, 0); out.legs.push(leg);
      var uh = legH * 0.5, lh = legH * 0.5;
      var upC = o.bottom === 'skirt' ? skin : C.bottom, loC = o.bottom === 'pants' ? C.bottom : skin;
      var uw = o.bottom === 'shorts' ? lw * 1.15 : (o.bottom === 'skirt' ? lw * 0.7 : lw);
      box(leg, uw, uh, lw, upC, 0, -uh / 2, 0);
      box(leg, o.bottom === 'pants' ? lw : lw * 0.72, lh, lw * 0.85, loC, 0, -uh - lh / 2, 0);
      var shH = o.shoes === 'boots' ? 0.24 : (o.shoes === 'hightops' ? 0.16 : 0.09);
      box(leg, lw * 1.08, shH, lw * 1.7, C.shoes, 0, -legH + shH / 2, lw * 0.3);
      if (o.shoes !== 'boots') { p = []; p.push(-lw * 0.55, -legH + shH * 0.55, lw * 1.0, -lw * 0.55, -legH + shH * 0.55, -lw * 0.3, lw * 0.55, -legH + shH * 0.55, lw * 1.0, lw * 0.55, -legH + shH * 0.55, -lw * 0.3); L(leg, p, C.accent); }
    });
    if (o.bottom === 'skirt') cyl(g, bw * 0.55, bw * 0.85, legH * 0.42, C.bottom, 0, hipY - legH * 0.21 + 0.02, 0, 16, 8);
    var tor = grp(g, 0, hipY, 0), td = 0.26, fz = td / 2 + 0.004, t = o.top;
    box(tor, bw, torH, td, C.top, 0, torH / 2, 0);
    var pa = [], pw = [];
    if (t === 'tshirt') arc(pa, 0, torH, fz, 0.07, 'xy', PI, TAU, 8);
    else if (t === 'tank') arc(pa, 0, torH, fz, bw * 0.28, 'xy', PI, TAU, 10, 0.16);
    else if (t === 'hoodie') { rect(pa, -bw * 0.28, torH * 0.12, bw * 0.28, torH * 0.38, fz); pa.push(-0.04, torH, fz, -0.05, torH * 0.7, fz, 0.04, torH, fz, 0.05, torH * 0.7, fz); arc(pw, 0, torH + 0.02, -td / 2 - 0.02, 0.17, 'xy', 0, PI, 10, 0.12); }
    else if (t === 'jacket') { pa.push(-bw * 0.22, torH, fz, 0, torH * 0.45, fz, 0, torH * 0.45, fz, bw * 0.22, torH, fz, 0, torH * 0.45, fz, 0, 0, fz); }
    else if (t === 'suit') { pw.push(-bw * 0.25, torH, fz, -0.02, torH * 0.35, fz, bw * 0.25, torH, fz, 0.02, torH * 0.35, fz); box(tor, 0.05, torH * 0.55, 0.01, C.accent, 0, torH * 0.68, fz + 0.004); box(tor, 0.02, 0.02, 0.01, 0xffffff, 0, torH * 0.25, fz); box(tor, 0.02, 0.02, 0.01, 0xffffff, 0, torH * 0.12, fz); }
    if (pa.length) L(tor, pa, C.accent);
    if (pw.length) L(tor, pw, t === 'hoodie' ? C.top : 0xffffff);
    cyl(g, 0.06, 0.07, 0.12, skin, 0, shY + 0.05, 0, 8, 2);
    var sx = bw / 2 + 0.065, aw = 0.1 + (bw - 0.4) * 0.15, longS = (t === 'hoodie' || t === 'jacket' || t === 'suit');
    [-1, 1].forEach(function (sd) {
      var arm = grp(g, sd * sx, shY - 0.05, 0); arm.userData.side = sd; out.arms.push(arm);
      var ua = 0.29 * hs, fa = 0.27 * hs;
      box(arm, aw, ua, aw, t === 'tank' ? skin : C.top, 0, -ua / 2, 0);
      box(arm, aw * 0.9, fa, aw * 0.9, longS ? C.top : skin, 0, -ua - fa / 2, 0);
      if (longS) cyl(arm, aw * 0.58, aw * 0.58, 0.03, C.accent, 0, -ua - fa + 0.02, 0, 8, 0);
      ball(arm, aw * 0.55, skin, 0, -ua - fa - aw * 0.45, 0, null, null, null, false);
    });
    // head
    var hr = 0.19, hc = shY + 0.11 + hr, head = grp(g, 0, hc, 0), sy = 1.05, topY;
    out.head = head;
    if (f.head === 'square') { box(head, hr * 1.9, hr * 2.0, hr * 1.8, skin, 0, 0, 0); topY = hr; }
    else { sy = f.head === 'long' ? 1.22 : 1.05; ball(head, hr, skin, 0, 0, 0, f.head === 'long' ? 0.94 : 1, sy, 1); topY = hr * sy; }
    function zAt(y) { return f.head === 'square' ? hr * 0.9 + 0.006 : hr * Math.sqrt(Math.max(0.05, 1 - Math.pow(y / (hr * sy), 2))) + 0.006; }
    var ey = 0.03, ex = 0.072;
    eyesSet(head, f.eyes, ey, zAt(ey), ex, C.eyes);
    mouthSet(head, f.mouth, -0.09, zAt(-0.09), skin === '#ffffff' ? C.eyes : 0xff7ac0);
    p = []; p.push(0, -0.0, zAt(0) + 0.004, 0.014, -0.045, zAt(-0.045) + 0.01, 0.014, -0.045, zAt(-0.045) + 0.01, -0.005, -0.048, zAt(-0.048) + 0.006); L(head, p, skin);
    // hair
    var hcC = C.hair;
    function hairCap(th) {
      if (f.head === 'square') { box(head, hr * 2.0, hr * 0.42, hr * 1.9, hcC, 0, hr * 0.84, -0.005); return; }
      cap(head, hr * 1.07, th, hcC, 0, 0, -0.01, f.head === 'long' ? 0.94 : 1, sy, 1);
    }
    if (f.hair === 'short') hairCap(1.05);
    else if (f.hair === 'mohawk') { for (var k = -2; k <= 2; k++) { var an = k * 0.38; var cn = cone(head, 0.035, 0.17, hcC, 0, Math.cos(an) * topY, Math.sin(an) * hr, 8); cn.rotation.x = an; } }
    else if (f.hair === 'long') { hairCap(1.1); box(head, hr * 1.9, hr * 2.7, 0.05, hcC, 0, -hr * 0.55, -hr * 0.88); box(head, 0.05, hr * 1.8, hr * 0.7, hcC, -hr * 0.98, -hr * 0.45, -0.05); box(head, 0.05, hr * 1.8, hr * 0.7, hcC, hr * 0.98, -hr * 0.45, -0.05); }
    else if (f.hair === 'bun') { hairCap(1.05); ball(head, 0.075, hcC, 0, topY + 0.02, -hr * 0.45, null, null, null, false); }
    else if (f.hair === 'afro') { cap(head, hr * 1.5, 1.15, hcC, 0, hr * 0.05, -hr * 0.28); ball(head, hr * 1.25, hcC, 0, -hr * 0.1, -hr * 0.55, 1, 1, 0.7, false); }
    else if (f.hair === 'spikes') {
      hairCap(1.0);
      [[0.6, 0.3], [0.7, 1.3], [0.55, 2.2], [0.75, 3.1], [0.6, 4.0], [0.5, 5.0], [0.3, 0.9]].forEach(function (q) {
        var ph = q[0], thd = q[1], dx = Math.sin(ph) * Math.cos(thd), dy = Math.cos(ph), dz = -Math.abs(Math.sin(ph) * Math.sin(thd)) * 0.8;
        aim(cone(head, 0.04, 0.18, hcC, dx * hr * 1.05, dy * topY * 1.0 + 0.04, dz * hr, 8), dx, dy, dz);
      });
    }
    var hairTop = topY + ({ afro: hr * 0.6, spikes: 0.08, bun: 0.06, mohawk: 0.08 }[f.hair] || (f.hair === 'none' ? 0 : 0.015));
    out.anchor = { head: head, top: f.hair === 'afro' ? topY + hr * 0.5 : topY + (f.hair === 'none' ? 0 : 0.015), hr: f.head === 'square' ? hr * 1.0 : hr, eyeY: ey, fz: zAt(ey), ex: ex,
      neckY: shY + 0.06, shY: shY, sw: sx, chestZ: fz, backZ: -td / 2 };
    out.height = hc + hairTop;
    out.headY = hc;
  }

  // ---------------- ROBOT ----------------
  function robot(g, s, out) {
    var C = s.colors, f = s.face, b = s.body, o = s.outfit, paint = C.paint, trim = C.trim, hipY, p;
    if (b.legs === 'treads') {
      box(g, 0.64, 0.24, 0.52, trim, 0, 0.12, 0);
      p = []; [-0.33, 0.33].forEach(function (x) { arc(p, x, 0.12, -0.14, 0.1, 'yz', 0, TAU, 12); arc(p, x, 0.12, 0.14, 0.1, 'yz', 0, TAU, 12); arc(p, x, 0.12, 0, 0.06, 'yz', 0, TAU, 10); }); L(g, p, paint);
      cyl(g, 0.08, 0.1, 0.24, trim, 0, 0.36, 0, 10, 4); hipY = 0.48;
    } else if (b.legs === 'wheel') {
      var wg = grp(g, 0, 0.24, 0); out.fx.push({ o: wg, k: 'wheel' });
      p = []; arc(p, 0, 0, 0, 0.24, 'yz', 0, TAU, 22); arc(p, 0, 0, 0, 0.16, 'yz', 0, TAU, 18); for (var i = 0; i < 6; i++) { var a = i / 6 * TAU; p.push(0, Math.sin(a) * 0.05, Math.cos(a) * 0.05, 0, Math.sin(a) * 0.16, Math.cos(a) * 0.16); }
      L(wg, p, trim);
      p = []; p.push(-0.08, 0.24, 0, -0.08, 0.58, 0, 0.08, 0.24, 0, 0.08, 0.58, 0, -0.08, 0.58, 0, 0.08, 0.58, 0); L(g, p, paint); hipY = 0.58;
    } else if (b.legs === 'hover') {
      var cn = cone(g, 0.24, 0.32, trim, 0, 0.38, 0, 14); cn.rotation.x = PI;
      var rg = grp(g, 0, 0.12, 0); p = []; arc(p, 0, 0, 0, 0.17, 'xz', 0, TAU, 18); arc(p, 0, -0.06, 0, 0.1, 'xz', 0, TAU, 14); L(rg, p, C.accent);
      out.fx.push({ o: rg, k: 'hover' }); hipY = 0.54;
    } else {
      hipY = 0.62;
      [-1, 1].forEach(function (sd) {
        var leg = grp(g, sd * 0.13, hipY, 0); out.legs.push(leg);
        box(leg, 0.12, 0.27, 0.12, trim, 0, -0.135, 0);
        var q = []; arc(q, 0, -0.29, 0, 0.065, 'yz', 0, TAU, 10); L(leg, q, paint);
        box(leg, 0.12, 0.24, 0.12, trim, 0, -0.43, 0);
        box(leg, 0.18, 0.08, 0.26, paint, 0, -0.58, 0.04);
      });
    }
    var tor = grp(g, 0, hipY, 0), torH = 0.6, tw = 0.56, cz = 0.19;
    if (b.chassis === 'barrel') { cyl(tor, 0.3, 0.3, 0.6, paint, 0, 0.3, 0, 18, 6); p = []; arc(p, 0, 0.08, 0, 0.305, 'xz', 0, TAU, 18); arc(p, 0, 0.52, 0, 0.305, 'xz', 0, TAU, 18); L(tor, p, trim); tw = 0.6; cz = 0.3; }
    else if (b.chassis === 'slim') { box(tor, 0.28, 0.28, 0.24, paint, 0, 0.14, 0); box(tor, 0.5, 0.36, 0.3, paint, 0, 0.46, 0); torH = 0.64; tw = 0.5; cz = 0.15; }
    else if (b.chassis === 'round') { ball(tor, 0.33, paint, 0, 0.33, 0, 1, 1, 0.9); torH = 0.64; tw = 0.62; cz = 0.3; }
    else { box(tor, 0.56, 0.6, 0.38, paint, 0, 0.3, 0); }
    var fz = cz + 0.006, oc = C.outfit, cy = torH * 0.62;
    p = [];
    if (o.outfit === 'panel') { rect(p, -0.13, cy - 0.09, 0.13, cy + 0.09, fz); arc(p, -0.06, cy, fz, 0.045, 'xy', 0, TAU, 12); p.push(-0.06, cy, fz, -0.03, cy + 0.03, fz); box(tor, 0.025, 0.025, 0.01, C.accent, 0.05, cy + 0.04, fz); box(tor, 0.025, 0.025, 0.01, 0x39ff7a, 0.09, cy + 0.04, fz); box(tor, 0.025, 0.025, 0.01, 0xff3b3b, 0.05, cy - 0.03, fz); }
    else if (o.outfit === 'vest') { poly(p, [[-tw / 2, torH, fz], [-0.06, torH * 0.5, fz], [-0.06, 0.02, fz], [-tw / 2, 0.02, fz]]); poly(p, [[tw / 2, torH, fz], [0.06, torH * 0.5, fz], [0.06, 0.02, fz], [tw / 2, 0.02, fz]]); box(tor, 0.02, 0.02, 0.01, C.accent, -0.09, torH * 0.3, fz); box(tor, 0.02, 0.02, 0.01, C.accent, -0.09, torH * 0.15, fz); }
    else if (o.outfit === 'bowtie') { poly(p, [[0, torH - 0.05, fz + 0.01], [-0.07, torH - 0.01, fz + 0.01], [-0.07, torH - 0.09, fz + 0.01], [0, torH - 0.05, fz + 0.01], [0.07, torH - 0.01, fz + 0.01], [0.07, torH - 0.09, fz + 0.01], [0, torH - 0.05, fz + 0.01]]); }
    else if (o.outfit === 'apron') { box(tor, tw * 0.7, torH * 0.8 + 0.3, 0.02, oc, 0, torH * 0.85 - (torH * 0.8 + 0.3) / 2, fz + 0.02); arc(p, 0, torH + 0.02, fz, tw * 0.25, 'xy', 0, PI, 8, 0.12); }
    else if (o.outfit === 'sash') { p.push(-tw / 2, torH - 0.02, fz, tw / 2, 0.06, fz, -tw / 2, torH - 0.1, fz, tw / 2, -0.02, fz); }
    if (p.length) L(tor, p, oc);
    p = [];
    if (o.decal === 'stripes') { [0.15, 0.22, 0.29].forEach(function (y) { p.push(-tw / 2 - 0.004, y, -0.1, -tw / 2 - 0.004, y, 0.1, tw / 2 + 0.004, y, -0.1, tw / 2 + 0.004, y, 0.1); }); }
    else if (o.decal === 'bolts') { [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(function (q) { arc(p, q[0] * (tw / 2 - 0.05), torH / 2 + q[1] * (torH / 2 - 0.05), fz, 0.015, 'xy', 0, TAU, 6); }); }
    else if (o.decal === 'heart') { poly(p, [[0.16, 0.16, fz], [0.12, 0.2, fz], [0.13, 0.23, fz], [0.16, 0.22, fz], [0.19, 0.23, fz], [0.2, 0.2, fz], [0.16, 0.16, fz]]); }
    else if (o.decal === 'star') { var st = []; for (var j = 0; j <= 10; j++) { var an2 = PI / 2 + j / 10 * TAU, rr = j % 2 ? 0.02 : 0.05; st.push([0.16 + Math.cos(an2) * rr, 0.2 + Math.sin(an2) * rr, fz]); } poly(p, st); }
    if (p.length) L(tor, p, trim === C.accent ? 0xffffff : C.accent);
    var shY = hipY + torH, sx = tw / 2 + 0.07;
    [-1, 1].forEach(function (sd) {
      var arm = grp(g, sd * sx, shY - 0.08, 0); arm.userData.side = sd; out.arms.push(arm);
      ball(arm, 0.075, trim, 0, 0, 0, null, null, null, false);
      if (b.arms === 'blocky') { box(arm, 0.13, 0.28, 0.13, trim, 0, -0.18, 0); box(arm, 0.15, 0.26, 0.15, paint, 0, -0.45, 0); box(arm, 0.16, 0.12, 0.12, trim, 0, -0.64, 0); }
      else {
        cyl(arm, 0.045, 0.045, 0.26, trim, 0, -0.18, 0, 8, 2); ball(arm, 0.06, paint, 0, -0.33, 0, null, null, null, false); cyl(arm, 0.045, 0.045, 0.24, trim, 0, -0.48, 0, 8, 2);
        if (b.arms === 'claw') { var q = []; q.push(0, -0.6, 0, -0.07, -0.7, 0.02, -0.07, -0.7, 0.02, -0.03, -0.79, 0.03, 0, -0.6, 0, 0.07, -0.7, 0.02, 0.07, -0.7, 0.02, 0.03, -0.79, 0.03); L(arm, q, paint); }
        else ball(arm, 0.07, paint, 0, -0.65, 0, null, null, null, false);
      }
    });
    cyl(g, 0.07, 0.09, 0.09, trim, 0, shY + 0.04, 0, 10, 4);
    var hb = shY + 0.08, head, hr, top, hfz;
    if (f.head === 'dome') { head = grp(g, 0, hb + 0.08, 0); cyl(head, 0.2, 0.2, 0.14, paint, 0, -0.01, 0, 16, 4); cap(head, 0.2, PI / 2, paint, 0, 0.06, 0); hr = 0.2; top = 0.26; hfz = 0.2; }
    else if (f.head === 'tv') { head = grp(g, 0, hb + 0.19, 0); box(head, 0.52, 0.38, 0.34, paint, 0, 0, 0); p = []; rect(p, -0.2, -0.14, 0.2, 0.14, 0.172); L(head, p, trim); hr = 0.26; top = 0.19; hfz = 0.172; }
    else if (f.head === 'can') { head = grp(g, 0, hb + 0.19, 0); cyl(head, 0.19, 0.19, 0.38, paint, 0, 0, 0, 16, 4); p = []; arc(p, 0, 0.15, 0, 0.193, 'xz', 0, TAU, 16); arc(p, 0, -0.15, 0, 0.193, 'xz', 0, TAU, 16); L(head, p, trim); hr = 0.19; top = 0.19; hfz = 0.19; }
    else { head = grp(g, 0, hb + 0.18, 0); box(head, 0.42, 0.36, 0.36, paint, 0, 0, 0); hr = 0.21; top = 0.18; hfz = 0.181; }
    out.head = head;
    var ez = hfz + 0.006, ec = C.eyes, ey = 0.04;
    p = [];
    if (f.eyes === 'visor') box(head, hr * 1.5, 0.07, 0.02, ec, 0, ey, ez + 0.005);
    else if (f.eyes === 'cyclops') { arc(p, 0, ey, ez, 0.075, 'xy', 0, TAU, 16); arc(p, 0, ey, ez, 0.035, 'xy', 0, TAU, 12); box(head, 0.02, 0.02, 0.01, ec, 0, ey, ez); }
    else if (f.eyes === 'screen') { p.push(-0.11, ey - 0.01, ez, -0.075, ey + 0.03, ez, -0.075, ey + 0.03, ez, -0.04, ey - 0.01, ez, 0.04, ey - 0.01, ez, 0.075, ey + 0.03, ez, 0.075, ey + 0.03, ez, 0.11, ey - 0.01, ez); }
    else { box(head, 0.06, 0.06, 0.012, ec, -0.08, ey, ez); box(head, 0.06, 0.06, 0.012, ec, 0.08, ey, ez); }
    if (p.length) L(head, p, ec);
    p = []; var my = -0.085;
    if (f.mouth === 'grill') { [0, -0.025, -0.05].forEach(function (d) { p.push(-0.08, my + d + 0.02, ez, 0.08, my + d + 0.02, ez); }); }
    else if (f.mouth === 'led') { for (var m = 0; m < 5; m++) p.push(-0.1 + m * 0.045, my, ez, -0.075 + m * 0.045, my, ez); }
    else if (f.mouth === 'speaker') { arc(p, 0, my, ez, 0.045, 'xy', 0, TAU, 12); arc(p, 0, my, ez, 0.02, 'xy', 0, TAU, 8); }
    if (p.length) L(head, p, f.mouth === 'led' ? ec : trim);
    p = []; var ac = C.accent;
    if (f.antenna === 'single') { p.push(0, top, 0, 0, top + 0.18, 0); ball(head, 0.03, ac, 0, top + 0.2, 0, null, null, null, false); }
    else if (f.antenna === 'double') { p.push(-0.06, top, 0, -0.14, top + 0.2, 0, 0.06, top, 0, 0.14, top + 0.2, 0); ball(head, 0.025, ac, -0.14, top + 0.21, 0, null, null, null, false); ball(head, 0.025, ac, 0.14, top + 0.21, 0, null, null, null, false); }
    else if (f.antenna === 'dish') { p.push(0, top, 0, 0, top + 0.12, 0); var d = cone(head, 0.09, 0.05, ac, 0.03, top + 0.15, 0, 10); d.rotation.z = -0.6; }
    if (p.length) L(head, p, trim);
    out.anchor = { head: head, top: top, hr: hr, eyeY: ey, fz: hfz, ex: 0.08, neckY: shY + 0.04, shY: shY, sw: sx, chestZ: fz, backZ: -cz };
    out.height = hb + (head.position.y - hb) + top + (f.antenna === 'none' ? 0 : 0.22);
    out.headY = head.position.y;
  }

  // ---------------- MONSTER ----------------
  function monster(g, s, out) {
    var C = s.colors, f = s.face, b = s.body, o = s.outfit, hide = C.hide, hn = C.horns, hipY, p;
    if (b.legs === 'goat') {
      hipY = 0.72;
      [-1, 1].forEach(function (sd) {
        var leg = grp(g, sd * 0.15, hipY, 0); out.legs.push(leg);
        var u = box(leg, 0.15, 0.38, 0.16, hide, 0, -0.17, 0.07); u.rotation.x = -0.4;
        var l = box(leg, 0.12, 0.38, 0.13, hide, 0, -0.52, 0.07); l.rotation.x = 0.4;
        box(leg, 0.14, 0.06, 0.16, hn, 0, -0.69, 0);
      });
    } else if (b.legs === 'tentacles') {
      hipY = 0.5; cyl(g, 0.22, 0.32, 0.22, hide, 0, 0.4, 0, 14, 6);
      p = [];
      for (var i = 0; i < 7; i++) { var a = i / 7 * TAU + 0.2, ca = Math.cos(a), sa = Math.sin(a);
        poly(p, [[ca * 0.26, 0.3, sa * 0.26], [ca * 0.38, 0.16, sa * 0.38], [ca * 0.5, 0.05, sa * 0.5], [ca * 0.62, 0.02, sa * 0.62], [ca * 0.68, 0.07, sa * 0.68]]);
        poly(p, [[ca * 0.2, 0.3, sa * 0.2], [ca * 0.3, 0.14, sa * 0.3], [ca * 0.44, 0.02, sa * 0.44], [ca * 0.6, 0.0, sa * 0.6]]); }
      L(g, p, hide);
    } else if (b.legs === 'slime') {
      hipY = 0.45; cyl(g, 0.3, 0.5, 0.45, hide, 0, 0.225, 0, 18, 8);
      p = []; [0.3, 1.4, 2.6, 3.7, 4.9].forEach(function (a) { var r = 0.42; p.push(Math.cos(a) * r, 0.18, Math.sin(a) * r, Math.cos(a) * (r + 0.05), 0.0, Math.sin(a) * (r + 0.05)); }); L(g, p, C.belly);
    } else {
      hipY = 0.5;
      [-1, 1].forEach(function (sd) {
        var leg = grp(g, sd * 0.17, hipY, 0); out.legs.push(leg);
        box(leg, 0.22, 0.42, 0.24, hide, 0, -0.21, 0);
        box(leg, 0.28, 0.09, 0.32, hide, 0, -0.455, 0.05);
        [-0.08, 0, 0.08].forEach(function (x) { var c = cone(leg, 0.03, 0.08, hn, x, -0.46, 0.24, 6); c.rotation.x = PI / 2; });
      });
    }
    var tor = grp(g, 0, hipY, 0), torH, tw, cz, fwd = 0, bodyP = tor;
    if (b.shape === 'round') { ball(tor, 0.42, hide, 0, 0.42, 0, 1, 0.95, 0.9); torH = 0.8; tw = 0.84; cz = 0.38; }
    else if (b.shape === 'lanky') { box(tor, 0.34, 0.82, 0.24, hide, 0, 0.41, 0); torH = 0.82; tw = 0.34; cz = 0.12; }
    else { bodyP = grp(tor, 0, 0, 0); bodyP.rotation.x = 0.28; box(bodyP, 0.66, 0.7, 0.42, hide, 0, 0.35, 0); torH = 0.66; tw = 0.66; cz = 0.21; fwd = 0.2; }
    var fz = cz + 0.006, cyy = torH * 0.45;
    p = [];
    if (b.shape === 'round') arc(p, 0, 0.4, fz - 0.02, 0.24, 'xy', 0, TAU, 18, 0.28);
    else rect(p, -tw * 0.3, torH * 0.15, tw * 0.3, torH * 0.7, fz);
    L(bodyP, p, C.belly);
    p = [];
    if (o.marks === 'spots') { [[-0.12, 0.6], [0.14, 0.5], [-0.05, 0.3], [0.1, 0.75]].forEach(function (q) { arc(p, q[0] * tw * 2.2, q[1] * torH, fz + 0.003, 0.03, 'xy', 0, TAU, 8); }); }
    else if (o.marks === 'stripes') { [0.3, 0.5, 0.7].forEach(function (y) { p.push(-tw / 2 - 0.004, y * torH, -0.08, -tw / 2 - 0.004, y * torH + 0.06, 0.08, tw / 2 + 0.004, y * torH, -0.08, tw / 2 + 0.004, y * torH + 0.06, 0.08); }); }
    else if (o.marks === 'scars') { p.push(-0.12, torH * 0.75, fz + 0.004, 0.05, torH * 0.55, fz + 0.004); [-0.08, -0.03, 0.02].forEach(function (x) { p.push(x - 0.02, torH * (0.7 - (x + 0.08) * 1.4) - 0.03, fz + 0.004, x + 0.02, torH * (0.7 - (x + 0.08) * 1.4) + 0.03, fz + 0.004); }); }
    if (p.length) L(bodyP, p, C.belly);
    p = []; var oc = C.outfit;
    if (o.outfit === 'tornvest') { poly(p, [[-tw / 2, torH, fz], [-0.07, torH * 0.5, fz], [-0.07, 0.1, fz], [-0.12, 0.04, fz], [-0.18, 0.12, fz], [-0.25, 0.03, fz], [-tw / 2, 0.08, fz]]); poly(p, [[tw / 2, torH, fz], [0.07, torH * 0.5, fz], [0.07, 0.06, fz], [0.14, 0.12, fz], [0.2, 0.02, fz], [tw / 2, 0.1, fz]]); }
    else if (o.outfit === 'overalls') { rect(p, -tw * 0.32, 0.0, tw * 0.32, torH * 0.55, fz + 0.006); p.push(-tw * 0.28, torH * 0.55, fz + 0.006, -tw * 0.3, torH, fz, tw * 0.28, torH * 0.55, fz + 0.006, tw * 0.3, torH, fz); box(bodyP, 0.03, 0.03, 0.01, C.accent, -tw * 0.25, torH * 0.5, fz + 0.01); box(bodyP, 0.03, 0.03, 0.01, C.accent, tw * 0.25, torH * 0.5, fz + 0.01); }
    else if (o.outfit === 'kilt') { cyl(g, tw * 0.55, tw * 0.75, 0.32, oc, 0, hipY - 0.12, 0, 16, 10); }
    else if (o.outfit === 'spikecollar') { cyl(g, 0.17, 0.19, 0.07, oc, fwd * 0.9, hipY + torH - 0.02, fwd * 0.5, 14, 6); for (var k = 0; k < 6; k++) { var an = k / 6 * TAU; aim(cone(g, 0.022, 0.07, 0xffffff, fwd * 0.9 + Math.cos(an) * 0.2, hipY + torH - 0.02, fwd * 0.5 + Math.sin(an) * 0.2, 6), Math.cos(an), 0, Math.sin(an)); } }
    if (p.length) L(bodyP, p, oc);
    var shY = hipY + torH - (b.shape === 'hunched' ? 0.05 : 0), sx = tw / 2 + 0.08, az = fwd;
    [-1, 1].forEach(function (sd) {
      var arm = grp(g, sd * sx, shY - 0.08, az); arm.userData.side = sd; out.arms.push(arm);
      var q = [];
      if (b.arms === 'tentacles') {
        poly(q, [[0, 0, 0], [sd * 0.08, -0.18, 0.04], [sd * 0.02, -0.38, 0.06], [-sd * 0.04, -0.55, 0.04], [sd * 0.03, -0.7, 0.0], [sd * 0.1, -0.72, -0.02]]);
        poly(q, [[0, -0.04, 0.04], [sd * 0.06, -0.2, 0.08], [0, -0.4, 0.09], [-sd * 0.05, -0.56, 0.06], [sd * 0.02, -0.68, 0.04]]);
        L(arm, q, hide); [-0.2, -0.38, -0.55].forEach(function (y) { var w = []; arc(w, sd * 0.02, y, 0.09, 0.015, 'xy', 0, TAU, 6); L(arm, w, C.belly); });
      } else if (b.arms === 'tiny') {
        box(arm, 0.1, 0.18, 0.1, hide, 0, -0.08, 0.06); q.push(-0.03, -0.17, 0.12, -0.04, -0.23, 0.17, 0.03, -0.17, 0.12, 0.04, -0.23, 0.17); L(arm, q, hn);
      } else {
        box(arm, 0.15, 0.4, 0.15, hide, 0, -0.2, 0); box(arm, 0.14, 0.38, 0.14, hide, 0, -0.58, 0);
        [-0.05, 0, 0.05].forEach(function (x) { q.push(x, -0.77, 0.03, x * 1.4, -0.88, 0.09); }); L(arm, q, hn);
      }
    });
    p = [];
    if (b.tail === 'spiky') { var tp = [[0, hipY + 0.05, -cz], [0, hipY - 0.05, -cz - 0.25], [0, hipY - 0.2, -cz - 0.45], [0, hipY - 0.32, -cz - 0.7]]; poly(p, tp); for (var t2 = 0; t2 < 3; t2++) { var c2 = cone(g, 0.045 - t2 * 0.01, 0.12, hn, 0, tp[t2 + 1][1] + 0.06, tp[t2 + 1][2], 6); c2.rotation.x = -0.4; } }
    else if (b.tail === 'long') poly(p, [[0, hipY + 0.05, -cz], [0, hipY - 0.1, -cz - 0.3], [0, hipY - 0.35, -cz - 0.5], [0.1, hipY - 0.45, -cz - 0.75], [0.25, hipY - 0.35, -cz - 0.9], [0.3, hipY - 0.2, -cz - 0.85]]);
    else if (b.tail === 'stub') ball(g, 0.08, hide, 0, hipY + 0.1, -cz - 0.04, null, null, null, false);
    if (p.length) L(g, p, hide);
    // head
    var hr, top, hfz, head = grp(g, 0, 0, fwd * 0.9);
    out.head = head;
    if (f.head === 'skull') { hr = 0.21; head.position.y = shY + 0.28; box(head, 0.42, 0.32, 0.36, hide, 0, 0.02, 0); box(head, 0.34, 0.1, 0.3, hide, 0, -0.2, 0.02); top = 0.18; hfz = 0.181; }
    else if (f.head === 'wolf') { hr = 0.22; head.position.y = shY + 0.26; ball(head, 0.22, hide, 0, 0, 0, 1, 1, 1); box(head, 0.16, 0.12, 0.2, hide, 0, -0.07, 0.24); box(head, 0.05, 0.04, 0.02, hn, 0, -0.03, 0.345); var e1 = cone(head, 0.06, 0.14, hide, -0.12, 0.23, -0.02, 6); e1.rotation.z = 0.35; var e2 = cone(head, 0.06, 0.14, hide, 0.12, 0.23, -0.02, 6); e2.rotation.z = -0.35; top = 0.3; hfz = 0.2; }
    else if (f.head === 'fish') { hr = 0.3; head.position.y = shY + 0.22; ball(head, 0.24, hide, 0, 0, 0, 1.35, 0.75, 1); var f1 = cone(head, 0.06, 0.16, hn, -0.36, 0.04, -0.02, 6); f1.rotation.z = PI / 2; var f2 = cone(head, 0.06, 0.16, hn, 0.36, 0.04, -0.02, 6); f2.rotation.z = -PI / 2; cone(head, 0.05, 0.14, hn, 0, 0.22, -0.04, 6); top = 0.26; hfz = 0.21; }
    else { hr = 0.27; head.position.y = shY + 0.26; ball(head, 0.27, hide, 0, 0, 0, 1, 0.92, 1); ball(head, 0.08, hide, -0.18, 0.17, -0.05, null, null, null, false); ball(head, 0.06, hide, 0.2, 0.14, -0.08, null, null, null, false); top = 0.25; hfz = 0.25; }
    var ez = hfz + 0.012, ec = C.eyes, ey = 0.05;
    p = [];
    if (f.eyes === 'one') { arc(p, 0, ey, ez, 0.085, 'xy', 0, TAU, 18); p.push(0, ey - 0.06, ez + 0.002, 0, ey + 0.06, ez + 0.002); }
    else if (f.eyes === 'three') { [[-0.1, ey], [0.1, ey], [0, ey + 0.1]].forEach(function (q) { arc(p, q[0], q[1], ez, 0.04, 'xy', 0, TAU, 12); box(head, 0.02, 0.02, 0.01, ec, q[0], q[1], ez); }); }
    else if (f.eyes === 'many') { [[-0.11, 0.03], [-0.04, 0.08], [0.04, 0.09], [0.11, 0.03], [-0.07, -0.01], [0.07, -0.01], [0, 0.03]].forEach(function (q) { arc(p, q[0], q[1] + ey - 0.03, ez, 0.024, 'xy', 0, TAU, 8); }); }
    else if (f.eyes === 'slits') { p.push(-0.15, ey + 0.03, ez, -0.04, ey - 0.01, ez, 0.15, ey + 0.03, ez, 0.04, ey - 0.01, ez, -0.14, ey + 0.015, ez, -0.05, ey - 0.02, ez, 0.14, ey + 0.015, ez, 0.05, ey - 0.02, ez); }
    else { [-0.09, 0.09].forEach(function (x) { arc(p, x, ey, ez, 0.045, 'xy', 0, TAU, 12); box(head, 0.02, 0.03, 0.01, ec, x, ey, ez); }); }
    if (p.length) L(head, p, ec);
    p = []; var my = f.head === 'skull' ? -0.17 : -0.08, mz = f.head === 'wolf' ? 0.32 : (f.head === 'skull' ? 0.175 : hfz - 0.02);
    if (f.mouth === 'fangs') { p.push(-0.1, my, mz, 0.1, my, mz); [-0.05, 0.05].forEach(function (x) { var c = cone(head, 0.015, 0.05, 0xffffff, x, my - 0.025, mz, 6); c.rotation.x = PI; }); }
    else if (f.mouth === 'zigzag') { var zz = []; for (var zi = 0; zi <= 8; zi++) zz.push([-0.12 + zi * 0.03, my + (zi % 2 ? -0.025 : 0.01), mz]); poly(p, zz); }
    else if (f.mouth === 'tusks') { p.push(-0.1, my, mz, 0.1, my, mz); [-1, 1].forEach(function (sd) { var c = cone(head, 0.02, 0.09, 0xffffff, sd * 0.09, my + 0.035, mz, 6); c.rotation.z = -sd * 0.25; }); }
    else if (f.mouth === 'beak') { var bk = cone(head, 0.05, 0.13, hn, 0, my + 0.04, mz + 0.06, 8); bk.rotation.x = PI / 2; }
    if (p.length) L(head, p, 0xffffff);
    p = [];
    if (f.horns === 'small') { [-1, 1].forEach(function (sd) { var c = cone(head, 0.035, 0.11, hn, sd * hr * 0.45, top + 0.03, 0, 6); c.rotation.z = -sd * 0.35; }); }
    else if (f.horns === 'ram') { [-1, 1].forEach(function (sd) { var sp = []; for (var q = 0; q <= 14; q++) { var tt = q / 14 * PI * 1.7, rr = 0.11 * (1 - q / 14 * 0.6); sp.push([sd * (hr * 0.85 + q * 0.004), top * 0.5 + Math.sin(tt) * rr, -0.02 + Math.cos(tt) * rr]); } poly(p, sp); }); }
    else if (f.horns === 'antlers') { [-1, 1].forEach(function (sd) { var bx0 = sd * hr * 0.4; p.push(bx0, top, 0, bx0 + sd * 0.12, top + 0.22, -0.02, bx0 + sd * 0.12, top + 0.22, -0.02, bx0 + sd * 0.26, top + 0.32, -0.04, bx0 + sd * 0.06, top + 0.11, -0.01, bx0 + sd * 0.0, top + 0.24, 0, bx0 + sd * 0.12, top + 0.22, -0.02, bx0 + sd * 0.1, top + 0.38, -0.02, bx0 + sd * 0.19, top + 0.27, -0.03, bx0 + sd * 0.3, top + 0.22, -0.04); }); }
    else if (f.horns === 'unicorn') { var u2 = cone(head, 0.04, 0.32, hn, 0, top + 0.12, 0.07, 8); u2.rotation.x = 0.3; }
    if (p.length) L(head, p, hn);
    var hornUp = { small: 0.1, antlers: 0.36, unicorn: 0.3, ram: 0 }[f.horns] || 0;
    out.anchor = { head: head, top: top, hr: hr, eyeY: ey, fz: hfz, ex: 0.09, neckY: shY + 0.02, shY: shY, sw: sx, chestZ: fz + fwd * 0.5, backZ: -cz };
    out.height = head.position.y + top + hornUp;
    out.headY = head.position.y;
  }

  // ---------------- catalog ----------------
  var GLASSES = ['none', 'round', 'shades', 'visor', 'monocle', 'goggles'];
  var HATS = ['none', 'cap', 'beanie', 'tophat', 'cowboy', 'headphones', 'crown'];
  var EXTRAS = ['none', 'chain', 'backpack', 'guitar', 'scarf', 'cape', 'jetpack', 'wings'];
  var CATALOG = {
    human: {
      face: { head: ['round', 'square', 'long'], eyes: ['dots', 'wide', 'sleepy', 'happy', 'anime', 'angry'], mouth: ['smile', 'flat', 'grin', 'open', 'smirk'], hair: ['short', 'mohawk', 'long', 'bun', 'afro', 'spikes', 'none'] },
      body: { build: ['slim', 'average', 'broad'], height: ['short', 'average', 'tall'] },
      outfit: { top: ['jacket', 'tshirt', 'tank', 'hoodie', 'suit'], bottom: ['pants', 'shorts', 'skirt'], shoes: ['sneakers', 'hightops', 'boots'] },
      acc: { glasses: GLASSES, hat: HATS, extra: EXTRAS },
      colors: { face: ['hair', 'eyes'], body: ['skin'], outfit: ['top', 'bottom', 'shoes'], acc: ['accent', 'hat'] }
    },
    robot: {
      face: { head: ['box', 'dome', 'tv', 'can'], eyes: ['dots', 'visor', 'cyclops', 'screen'], mouth: ['grill', 'led', 'speaker', 'none'], antenna: ['single', 'double', 'dish', 'none'] },
      body: { chassis: ['box', 'barrel', 'slim', 'round'], arms: ['blocky', 'tube', 'claw'], legs: ['legs', 'treads', 'wheel', 'hover'] },
      outfit: { outfit: ['panel', 'vest', 'bowtie', 'apron', 'sash', 'none'], decal: ['none', 'stripes', 'bolts', 'heart', 'star'] },
      acc: { glasses: GLASSES, hat: HATS, extra: EXTRAS },
      colors: { face: ['eyes'], body: ['paint', 'trim'], outfit: ['outfit'], acc: ['accent', 'hat'] }
    },
    monster: {
      face: { head: ['blob', 'skull', 'wolf', 'fish'], eyes: ['one', 'two', 'three', 'many', 'slits'], mouth: ['fangs', 'zigzag', 'tusks', 'beak', 'none'], horns: ['small', 'ram', 'antlers', 'unicorn', 'none'] },
      body: { shape: ['hunched', 'round', 'lanky'], legs: ['stomp', 'goat', 'tentacles', 'slime'], arms: ['claws', 'tentacles', 'tiny'], tail: ['spiky', 'long', 'stub', 'none'] },
      outfit: { outfit: ['tornvest', 'overalls', 'kilt', 'spikecollar', 'none'], marks: ['none', 'spots', 'stripes', 'scars'] },
      acc: { glasses: GLASSES, hat: HATS, extra: EXTRAS },
      colors: { face: ['horns', 'eyes'], body: ['hide', 'belly'], outfit: ['outfit'], acc: ['accent', 'hat'] }
    }
  };
  var PALETTE = ['#ffffff', '#39ff7a', '#c6ff3a', '#2ee6d3', '#4fc3f7', '#3b6bff', '#8a5cf6', '#b08bff',
    '#ff4fa6', '#ff7ac0', '#ff3b3b', '#ff8a3d', '#ffe03a', '#f1d3b8', '#e0ac69', '#b07a4a'];
  var NAMES = { tshirt: 'T-SHIRT', tophat: 'TOP HAT', hightops: 'HIGH-TOPS', tornvest: 'TORN VEST', spikecollar: 'SPIKE COLLAR', tv: 'TV', led: 'LED STRIP' };
  function label(v) { return NAMES[v] || String(v).toUpperCase(); }
  var DEFAULTS = {
    human: { face: { head: 'round', eyes: 'dots', mouth: 'smile', hair: 'short' }, body: { build: 'average', height: 'average' },
      outfit: { top: 'jacket', bottom: 'pants', shoes: 'sneakers' }, acc: { glasses: 'none', hat: 'none', extra: 'none' },
      colors: { skin: '#f1d3b8', hair: '#ff4fa6', eyes: '#2ee6d3', top: '#8a5cf6', bottom: '#4fc3f7', shoes: '#ffffff', accent: '#ffe03a', hat: '#ff3b3b' } },
    robot: { face: { head: 'box', eyes: 'dots', mouth: 'grill', antenna: 'single' }, body: { chassis: 'box', arms: 'blocky', legs: 'legs' },
      outfit: { outfit: 'panel', decal: 'none' }, acc: { glasses: 'none', hat: 'none', extra: 'none' },
      colors: { eyes: '#ffe03a', paint: '#4fc3f7', trim: '#ffffff', outfit: '#ff4fa6', accent: '#ffe03a', hat: '#ff3b3b' } },
    monster: { face: { head: 'blob', eyes: 'one', mouth: 'fangs', horns: 'small' }, body: { shape: 'hunched', legs: 'stomp', arms: 'claws', tail: 'spiky' },
      outfit: { outfit: 'tornvest', marks: 'spots' }, acc: { glasses: 'none', hat: 'none', extra: 'none' },
      colors: { horns: '#ffe03a', eyes: '#ff3b3b', hide: '#39ff7a', belly: '#c6ff3a', outfit: '#8a5cf6', accent: '#ff8a3d', hat: '#ff4fa6' } }
  };
  var DEFAULT_NAMES = { human: 'NEW ARRIVAL', robot: 'UNIT-01', monster: 'GRUMBLE' };
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function defaultSpec(type) { var d = clone(DEFAULTS[type]); d.v = 1; d.type = type; d.name = DEFAULT_NAMES[type]; return d; }
  function randomSpec(type, keepName) {
    var s = defaultSpec(type), cat = CATALOG[type], pick = function (a) { return a[(Math.random() * a.length) | 0]; };
    ['face', 'body', 'outfit', 'acc'].forEach(function (sec) { Object.keys(cat[sec]).forEach(function (k) { s[sec][k] = pick(cat[sec][k]); }); });
    if (Math.random() < 0.5) s.acc.glasses = 'none'; if (Math.random() < 0.5) s.acc.hat = 'none'; if (Math.random() < 0.4) s.acc.extra = 'none';
    Object.keys(s.colors).forEach(function (k) { s.colors[k] = pick(PALETTE); });
    if (type === 'human') s.colors.skin = pick(['#f1d3b8', '#e0ac69', '#b07a4a', '#f1d3b8', '#4fc3f7', '#39ff7a']);
    if (keepName) s.name = keepName;
    return s;
  }
  // make any incoming spec safe: unknown keys/values fall back to defaults
  function sanitize(x) {
    if (!x || !CATALOG[x.type]) return null;
    var s = defaultSpec(x.type), cat = CATALOG[x.type];
    ['face', 'body', 'outfit', 'acc'].forEach(function (sec) { Object.keys(cat[sec]).forEach(function (k) {
      if (x[sec] && cat[sec][k].indexOf(x[sec][k]) >= 0) s[sec][k] = x[sec][k]; }); });
    Object.keys(s.colors).forEach(function (k) { var c = x.colors && x.colors[k]; if (typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c)) s.colors[k] = c.toLowerCase(); });
    if (typeof x.name === 'string') s.name = x.name.replace(/[^\w \-.!']/g, '').slice(0, 18).toUpperCase() || s.name;
    return s;
  }
  function encode(spec) { return 'CCV1.' + btoa(unescape(encodeURIComponent(JSON.stringify(spec)))); }
  function decode(code) {
    try { code = String(code).trim(); if (code.indexOf('CCV1.') === 0) code = code.slice(5);
      return sanitize(JSON.parse(decodeURIComponent(escape(atob(code))))); } catch (e) { return null; }
  }
  function build(spec) {
    var s = sanitize(spec) || defaultSpec('human');
    var g = new T.Group(), out = { arms: [], legs: [], head: null, fx: [], height: 1.8, headY: 1.5, anchor: null };
    if (s.type === 'robot') robot(g, s, out); else if (s.type === 'monster') monster(g, s, out); else human(g, s, out);
    out.anchor.fx = out.fx;
    accessories(g, s, out.anchor);
    var hatUp = { tophat: 0.36, cowboy: 0.22, crown: 0.15, beanie: 0.08, cap: 0.04 }[s.acc.hat] || 0;
    g.userData = { arms: out.arms, legs: out.legs, head: out.head, fx: out.fx, height: Math.max(out.height, out.headY + out.anchor.top + hatUp), headY: out.headY, spec: s };
    return g;
  }
  function setStyle(v) { STYLE = (v === 'lowpoly' || v === 'toon') ? v : 'neon'; }
  function getStyle() { return STYLE; }
  window.CharKit = { setStyle: setStyle, getStyle: getStyle, build: build, CATALOG: CATALOG, PALETTE: PALETTE, label: label, defaultSpec: defaultSpec,
    randomSpec: randomSpec, sanitize: sanitize, encode: encode, decode: decode };
})();
