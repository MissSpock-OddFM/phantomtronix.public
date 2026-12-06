/* Conveyor Club pizza job host v1 - S06 modular rebuild.
 * Contains Little Napoleon's exterior/interior, orders, tip bands, deadlines,
 * wages, firing/shift state, pizza HUD and minimap. Shared moped physics and
 * rendering stay in app.js for Segment 07. NO dynamic network code/eval.
 * Pizza legacy-world geometry cannot be safely hot-unloaded yet.
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.ConveyorPizzaHost = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  function create(host) {
    if (!host || !host.finance || !host.worldSites || !host.THREE ||
        !host.CharKit || !host.getCity || !host.enter ||
        !host.postalActive || !host.mopedParts || !host.updateCash) {
      throw new Error('Pizza host needs finance, city, and vehicle services');
    }
    var finance = host.finance, THREE = host.THREE, CharKit = host.CharKit;
    var PI = host.PI, TAU = host.TAU, palette = host.palette, robots = host.robots;
    var Batch = host.Batch, dynPoints = host.dynPoints, mk = host.mk;
    var withLevel = host.withLevel, newLevel = host.newLevel;
    var bx = host.box, cyl = host.cylinder, cylL = host.cylinderLines, cone = host.cone;
    var rectZ = host.rectZ, rectXZ = host.rectXZ, rect = host.rect;
    var label = host.label, block = host.block, lines = host.lines;
    var circ = host.circ, circYZ = host.circYZ, boxLines = host.boxLines;
    var lineMat = host.lineMat, applyStyle = host.applyStyle;
    var unlit = host.unlit, asPeople = host.asPeople, inSolid = host.inSolid;
    var makeRobot = host.robot, rowAtZ = host.rowAtZ;
    var me = host.player, document = host.document;
    var toast = host.toast, snd = host.sound, enter = host.enter;
    var showBeacon = host.showBeacon, hideBeacon = host.hideBeacon;
    var MENU = ['LARGE PEPPERONI', 'TWO CALZONES', 'MEATBALL SUB', 'GARLIC KNOTS', 'FAMILY FEAST', 'SPAGHETTI & MEATBALLS', 'VEGGIE SUPREME', 'EGGPLANT PARM', 'HAWAIIAN PIE', 'CANNOLI BOX'];
    var NAMES = ['DORIS', 'SAL', 'MARGE', 'TONY', 'GLORIA', 'EDDIE', 'BEV', 'RUDY', 'PEGGY', 'LOU', 'CONNIE', 'MILO', 'UNIT-77', 'DOT', 'FRANKIE'];
    var pizzaStatus = finance.employment.state('pizza');
    var JOB = { on: false, fired: pizzaStatus.fired, mounted: false, order: null,
      count: pizzaStatus.count, best: pizzaStatus.best, guest: null, guestT: 0 };
    var PIZZA = null, pizzaCool = 0, jobEl = null, jobLast = '';
    function saveJob() {
      finance.employment.update('pizza', { fired: JOB.fired, count: JOB.count, best: JOB.best });
      host.updateCash();
    }
  // --- Little Napoleon's: outside touches and the room inside ---
  function pizzaDoor() { var P = host.city().pizza; return { x: P.fx + P.side * 1.3, z: P.z + 1.5, yaw: P.side > 0 ? -PI / 2 : PI / 2 }; }
  function getPizza() { if (!PIZZA) { PIZZA = buildPizza(); host.setRoom(PIZZA); } return PIZZA; }
  function enterPizza() { enter(getPizza(), 7, 8.6, 0, "LITTLE NAPOLEON'S. IT SMELLS LIKE GARLIC, OREGANO AND HOT OVENS."); }

  // ---------- Little Napoleon's, dressed up so you can spot it from across the street ----------
  function dressPizza(lv) {
    var P = lv.pizza; if (!P) return;
    var sd = P.side, cx = P.x, z = P.z, hw = P.w / 2, hd = P.d / 2, face = cx + sd * hw, top = 0, pf = {};
    withLevel(lv, function () {
      var B = new Batch(), p, i, k, y, mesh = null;
      // 1. the building itself: warm brick instead of blue box
      lv.scene.children.forEach(function (o) {
        if (o.isMesh && o.geometry && o.geometry.parameters && Math.abs(o.position.x - cx) < 0.02 && Math.abs(o.position.z - z) < 0.02 &&
            Math.abs(o.geometry.parameters.width - P.w) < 0.02 && Math.abs(o.geometry.parameters.depth - P.d) < 0.02) mesh = o;
      });
      if (mesh && mesh.userData && mesh.userData.cat) {
        top = mesh.geometry.parameters.height;
        var BR = 0xff7a3d; mesh.userData.color = BR; mesh.userData.edMat = lineMat(BR);
        if (mesh.children[0]) mesh.children[0].material = mesh.userData.edMat;
        applyStyle(mesh);
      } else top = 8;
      // 2. brick courses on the street face
      p = B.p(0xffb07a); for (y = 3.2; y < top - 0.4; y += 0.42) p.push(face + sd * 0.02, y, z - hd + 0.1, face + sd * 0.02, y, z + hd - 0.1);
      // 3. two arched windows glowing above the awning
      p = B.p(0xffe03a);
      [z - 1.8, z + 1.8].forEach(function (zc) {
        var x0 = face + sd * 0.03, y0 = 3.5, r = 0.7;
        p.push(x0, y0, zc - r, x0, y0 + 1.1, zc - r, x0, y0, zc + r, x0, y0 + 1.1, zc + r, x0, y0, zc - r, x0, y0, zc + r);
        for (k = 0; k < 10; k++) { var a = k / 10 * PI, b = (k + 1) / 10 * PI; p.push(x0, y0 + 1.1 + Math.sin(a) * r, zc + Math.cos(a) * r, x0, y0 + 1.1 + Math.sin(b) * r, zc + Math.cos(b) * r); }
        p.push(x0, y0, zc, x0, y0 + 1.1, zc);
      });
      // 4. chimney and cap, with smoke drifting up from the oven
      var chx = cx - sd * 1.6, chz = z - hd + 1.0;
      cylL(B.p(0xff7a3d), chx, top, chz, 0.42, 3.0, 10, 4); circ(B.p(0xffe03a), chx, top + 3.0, chz, 0.5, 10, 'xz');
      pf.smoke = [];
      for (k = 0; k < 3; k++) {
        var sm = []; circ(sm, 0, 0, 0, 0.35, 12, 'xz');
        var sl = new THREE.LineSegments(mk(sm), new THREE.LineBasicMaterial({ color: 0xdfe6ff, transparent: true, opacity: 0 }));
        sl.position.set(chx, top + 3.2, chz); sl.userData.y0 = top + 3.2; host.scene().add(sl); pf.smoke.push({ l: sl, ph: k / 3 });
      }
      // 5. the big roof sign: a framed panel with marquee bulbs around it and a spotlight from the street
      var sx = face + sd * 0.12, sy = top + 2.0, sw = 2.9, sh = 0.95;
      p = B.p(0xff4fa6); rectZ(p, sx, sy - sh, sy + sh, z - sw, z + sw); rectZ(p, sx + sd * 0.01, sy - sh + 0.12, sy + sh - 0.12, z - sw + 0.12, z + sw - 0.12);
      var pts = [], m = 0;
      for (k = 0; k <= 36; k++) { var u = k / 36, zz = z - sw + u * 2 * sw; pts.push([zz, sy + sh + 0.02]); pts.push([zz, sy - sh - 0.02]); }
      for (k = 0; k <= 8; k++) { var vv = k / 8, yy = sy - sh + vv * 2 * sh; pts.push([z - sw - 0.02, yy]); pts.push([z + sw + 0.02, yy]); }
      pf.bulbs = dynPoints(pts.length, 0.16);
      var bp = pf.bulbs.geometry.attributes.position.array;
      pts.forEach(function (q, j) { bp[j * 3] = sx + sd * 0.05; bp[j * 3 + 1] = q[1]; bp[j * 3 + 2] = q[0]; });
      pf.bulbs.geometry.attributes.position.needsUpdate = true;
      var sg = label("LITTLE NAPOLEON'S", '#ff4fa6', 5.2, 0.85, sx + sd * 0.03, sy, z, false, true); sg.rotation.y = sd * PI / 2;
      var sg2 = label('PIZZA · OPEN', '#ffe03a', 3.6, 0.32, sx + sd * 0.03, sy - 0.62, z, false, false); sg2.rotation.y = sd * PI / 2;
      var beam = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.ConeGeometry(2.4, sy + 1.2, 12, 1, true)),
        new THREE.LineBasicMaterial({ color: 0xff4fa6, transparent: true, opacity: 0.05 }));
      beam.position.set(face + sd * 5.0, (sy + 1.2) / 2, z); host.scene().add(beam);
      // 6. a flag on the roof corner in the three colours of Italy
      var fxp = cx + sd * (hw - 0.6), fzp = z + hd - 0.8;
      cylL(B.p(0xb0b0d0), fxp, top, fzp, 0.04, 3.2, 6, 3);
      p = B.p(0x39ff7a); rectZ(p, fxp, top + 2.2, top + 3.0, fzp, fzp + 0.35);
      p = B.p(0xe8f0ff); rectZ(p, fxp, top + 2.2, top + 3.0, fzp + 0.35, fzp + 0.7);
      p = B.p(0xff2b2b); rectZ(p, fxp, top + 2.2, top + 3.0, fzp + 0.7, fzp + 1.05);
      // 7. two sidewalk tables with red umbrellas
      [-2.2, 2.2].forEach(function (dz) {
        var tx = face + sd * 2.0, tz = z + dz;
        cylL(B.p(0xb0b0d0), tx, 0, tz, 0.04, 0.75, 6, 3); circ(B.p(0xffe03a), tx, 0.75, tz, 0.45, 12, 'xz');
        cone(0.95, 0.5, 0xff2b2b, tx, 1.7, tz);
        cyl(0.03, 0.03, 1.2, 4, 0xb0b0d0, tx, 0.75, tz);
      });
      // 8. OPEN sign by the door and a bright light over the entrance
      var op = label('OPEN', '#39ff7a', 1.2, 0.45, face + sd * 0.05, 2.9, z + 2.6, false, true); op.rotation.y = sd * PI / 2;
      // the door itself: a dark slab in the brick with a bright frame, a glass panel and a handle
      var dz0 = z + 1.5;
      bx(0.14, 2.3, 1.2, 0x120a26, sd > 0 ? face + 0.02 : face - 0.02 - 0.14 + 0.14, 0, dz0, lv.scene);
      p = B.p(0xffe03a); rectZ(p, face + sd * 0.1, 0, 2.35, dz0 - 0.65, dz0 + 0.65); rectZ(p, face + sd * 0.1, 0, 2.35, dz0 - 0.5, dz0 + 0.5);
      p = B.p(0xb9f6ff); rectZ(p, face + sd * 0.1, 1.2, 1.9, dz0 - 0.42, dz0 + 0.42);
      p = B.p(0xffe03a); rectZ(p, face + sd * 0.12, 1.0, 1.08, dz0 + 0.45, dz0 + 0.6);
      B.flush();
      // 9. the bus drops you across the road: first free spot 8 to 14 metres out, facing the shop
      var view = null;
      for (var dd = 10; dd <= 14 && !view; dd += 1) {
        var vx = face + sd * dd, vz = z; if (!inSolid(vx, vz, 0.6)) view = { x: vx, z: vz, yaw: sd * PI / 2 };
      }
      for (dd = 9; dd >= 7 && !view; dd -= 1) { vx = face + sd * dd; if (!inSolid(vx, z, 0.6)) view = { x: vx, z: z, yaw: sd * PI / 2 }; }
      lv.pizza.view = view || { x: face + sd * 12, z: z, yaw: sd * PI / 2 };
      lv.pizzaFx = pf;
    });
  }
  function animPizza(f, t) {
    var bc = f.bulbs.geometry.attributes.color.array, n = bc.length / 3, st = Math.floor(t * 8);
    for (var j = 0; j < n; j++) { var on = (j + st) % 3 === 0, v = on ? 1 : 0.22; bc[j * 3] = v; bc[j * 3 + 1] = v * 0.55; bc[j * 3 + 2] = v * 0.85; }
    f.bulbs.geometry.attributes.color.needsUpdate = true;
    f.smoke.forEach(function (sm) { var c = ((t * 0.35 + sm.ph) % 1); sm.l.position.y = sm.l.userData.y0 + c * 2.4; sm.l.scale.setScalar(1 + c * 2.6); sm.l.material.opacity = c < 0.1 ? c * 5 : 0.55 * (1 - c); });
  }
  function buildPizzaOutside(lv) {
    var P = lv.pizza; if (!P) return;
    withLevel(lv, function () {
      var fx = P.fx, sd = P.side, z = P.z, p = [], i;
      // red, white and green awning stripes over the windows, a neon slice, a sandwich board
      [0xff2b2b, 0xffffff, 0x39ff7a].forEach(function (cl, k) { var q = []; for (var zz = z - P.d / 2 + 0.6 + k * 0.2; zz < z + P.d / 2 - 0.4; zz += 0.6) q.push(fx, 2.9, zz, fx + sd * 1.2, 2.45, zz); lines(q, cl); });
      var sl = [], sx = fx + sd * 0.05, sy = 1.3, sz = z - 1.6;
      sl.push(sx, sy + 0.7, sz - 0.45, sx, sy + 0.7, sz + 0.45, sx, sy + 0.7, sz - 0.45, sx, sy - 0.45, sz, sx, sy + 0.7, sz + 0.45, sx, sy - 0.45, sz);
      lines(sl, 0xffe03a); var pep = []; [[0.4, -0.15], [0.45, 0.2], [0.05, 0.0]].forEach(function (o) { circYZ(pep, sx, sy + o[0], sz + o[1], 0.08, 8); }); lines(pep, 0xff2b2b);
      var cr = []; cr.push(sx, sy + 0.78, sz - 0.5, sx, sy + 0.78, sz + 0.5); lines(cr, 0xb07a4a);
      var bd = [], bx0 = fx + sd * 1.6, bz0 = z + 3.0; bd.push(bx0 - 0.25, 0, bz0, bx0, 1.1, bz0, bx0 + 0.25, 0, bz0, bx0, 1.1, bz0); rectZ(bd, bx0, 0.4, 1.0, bz0 - 0.35, bz0 + 0.35); lines(bd, 0xffffff);
      label('DRIVERS WANTED', '#39ff7a', 2.6, 0.32, fx + sd * 0.04, 2.15, z - 1.6, false, false).rotation.y = sd * PI / 2;
      // a parked moped by the door while you are off shift
      var pm = new THREE.Group(); pm.position.set(fx + sd * 1.9, 0, z - 0.2); lv.scene.add(pm);
      host.mopedParts(pm);
      lv.parkedMoped = pm;
      var mi = { x0: 0, x1: 0, z0: 0, z1: 0, text: '', act: function () { if (JOB.mounted) host.dismountMoped(); else host.mountMoped(); } };
      lv.interacts.push(mi); lv.mopedIt = mi;
      var d = pizzaDoor();
      var it = { x0: Math.min(fx, d.x) - 0.4, x1: Math.max(fx, d.x) + 0.6, z0: z + 0.6, z1: z + 2.4, text: "F · GO INSIDE LITTLE NAPOLEON'S",
        act: function () { if (JOB.on && !JOB.order) newOrder(); else enterPizza(); } };
      lv.pizzaIt = it;
      lv.triggers.push({ x0: it.x0, x1: it.x1, z0: it.z0, z1: it.z1, go: function () { if (pizzaCool > 0) return; if (JOB.on && JOB.order) { enterPizza(); return; } enterPizza(); } });
    });
    dressPizza(lv);
  }
  function buildPizza() {
    var lv = newLevel({ name: "LITTLE NAPOLEON'S", W: 14, D: 10, fogNear: 18, fogFar: 40 });
    withLevel(lv, function () {
      var W3 = 14, D3 = 10, p = [], q = [], x, z, y, i;
      globalThis.ConveyorCommercialModels.create("pizza-interior-shell",{rectXZ,lines},[W3,D3,p,q]);
      block(-1, 0.3, -1, D3 + 1); block(W3 - 0.3, W3 + 1, -1, D3 + 1); block(-1, W3 + 1, -1, 0.3); block(-1, 6.2, D3 - 0.3, D3 + 1); block(7.8, W3 + 1, D3 - 0.3, D3 + 1);
      // counter and register, pizza boxes, two brick ovens with fire, menu boards
      bx(8, 1.05, 0.8, 0xff2b2b, 7, 0, 3.1); bx(8.2, 0.08, 1.0, 0xe8e8f0, 7, 1.05, 3.1); block(2.9, 11.1, 2.6, 3.6);
      globalThis.ConveyorCommercialModels.create("pizza-register",{boxLines,rect,lines},[]);
      globalThis.ConveyorCommercialModels.create("pizza-box-stack",{boxLines,lines},[]);
      [3.6, 10.4].forEach(function (ox) {
      globalThis.ConveyorCommercialModels.create("pizza-brick-oven",{bx,lines,PI},[ox]);
        var fire = []; for (i = 0; i < 7; i++) { var fxp = ox - 0.45 + i * 0.15; fire.push(fxp, 1.02, 1.5, fxp + 0.07, 1.25 + (i % 3) * 0.1, 1.5); } var fl = lines(fire, 0xff8a3d); (lv.fires = lv.fires || []).push(fl);
        block(ox - 1.2, ox + 1.2, 0.1, 1.5);
      });
      label('PIZZA · CALZONES · SUBS · PASTA', '#ffe03a', 6.0, 0.45, 7, 3.0, 0.05, false, false);
      globalThis.ConveyorCommercialModels.create("pizza-menu-board",{rect,lines},[]);
      // tables with checkered cloths, a flag, a poster, a delivery board, plants
      [[3, 6.6], [11, 6.6]].forEach(function (t2) {   // the middle table is gone: the door-to-counter lane stays clear
      globalThis.ConveyorCommercialModels.create("pizza-table-and-stools",{cyl,lines},[t2]);
        var cd = []; cylL(cd, t2[0] + 0.2, 0.77, t2[1] - 0.2, 0.04, 0.2, 6, 3); lines(cd, 0xfff4c0); block(t2[0] - 0.8, t2[0] + 0.8, t2[1] - 0.8, t2[1] + 0.8);
      });
      var fg = []; [[0x39ff7a, 0], [0xe8e8f0, 0.5], [0xff2b2b, 1.0]].forEach(function (fc) { var s3 = []; for (y = 1.6; y <= 2.8; y += 0.15) s3.push(0.04, y, 4.5 + fc[1], 0.04, y, 5.0 + fc[1]); lines(s3, fc[0]); });
      label("BEST SLICE IN THE CITY · SINCE 1958", '#ff4fa6', 5.2, 0.4, 13.95, 2.6, 6, false, false).rotation.y = -PI / 2;
      globalThis.ConveyorCommercialModels.create("pizza-delivery-board",{rectZ,lines},[]);
      label('DELIVERY BOARD', '#ffe03a', 2.0, 0.3, 13.93, 2.35, 4.6, false, false).rotation.y = -PI / 2;
      var dr = []; rect(dr, 6.3, 0, 7.7, 2.2, 9.97); lines(dr, 0xffffff); label('EXIT', '#ff2b2b', 1.0, 0.35, 7, 2.5, 9.95, false, false).rotation.y = PI;
      // Napoleon himself, behind the counter, with his hat
      var nap = makeRobot(0xffe03a); nap.position.set(7, 0, 2.0); robots.push({ g: nap, base: 0, ph: 0.5 });
      asPeople(function () { bx(0.78, 0.16, 0.26, 0x3a3a46, 0, 1.38, 0, nap); var hc = []; circ(hc, 0.2, 1.46, 0.14, 0.05, 8); lines(hc, 0xff2b2b); });
      label('NAPOLEON', '#ffe03a', 1.6, 0.4, 7, 2.15, 2.0, true, false);
      lv.interacts.push({ x0: 4.2, x1: 9.8, z0: 3.6, z1: 5.2, aim:[[7,1.4,2]], text: 'F · TALK TO NAPOLEON', act: napoleon }); lv.napIt = lv.interacts[lv.interacts.length - 1];
      lv.interacts.push({ x0: 10.2, x1: 13.0, z0: 3.6, z1: 5.2, aim:[[13.93,2.0,4.6]], text: 'F · HANG UP YOUR APRON · END SHIFT', act: function () { if (JOB.on) endShift(); else toast('THE DELIVERY BOARD IS FULL OF ORDERS. NAPOLEON IS HIRING.', 3); } });
      lv.triggers.push({ x0: 6.2, x1: 7.8, z0: 9.5, z1: 10.6, go: function () { var d = pizzaDoor(); pizzaCool = 1.5; enter(host.city(), d.x, d.z - 1.4, d.yaw); } });
      for (i = 0; i < 2; i++) { var r3 = makeRobot(palette[(i * 3) % palette.length], 'drink'); var tt = [[3, 6.6], [11, 6.6]][i]; r3.position.set(tt[0] + 1.0, 0, tt[1]); r3.rotation.y = -PI / 2; }
    });
    return lv;
  }
  // --- the job loop ---
  function napoleon() {
    if (host.postalActive()) { toast('NAPOLEON: FINISH YOUR POSTAL SHIFT BEFORE APPLYING FOR PIZZA DELIVERY.', 5); return; }
    if (JOB.fired) {
      toast('NAPOLEON: YOU MISSED A DELIVERY DEADLINE. YOU ARE FIRED. NO MORE DELIVERIES AND NO MORE MOPED.', 7); return;
    }
    if (!JOB.on) {
      JOB.on = true; host.setView('third'); snd('pickup');
      toast("NAPOLEON: A NEW DRIVER! TAKE THE MOPED OUT FRONT, KID. HOT FOOD, FAST FEET, BIG TIPS. HERE'S YOUR FIRST ORDER.", 7);
      newOrder(true); return;
    }
    if (!JOB.order) { newOrder(); return; }
    toast('NAPOLEON: WHY ARE YOU STILL HERE? ' + JOB.order.item + ' FOR ' + JOB.order.who + ', ' + JOB.order.a.label + '. GO, GO!', 4);
  }
  // V27.9 route budget: the same city contains 68 deliveries, some across six districts.
  // Leave room for novice steering, traffic lights, a wrong block, parking and finding the door.
  // Tips still reward rapid deliveries; failure at zero still ends the delivery career.
  function deliveryTimeLimit(distance) { return Math.round(95 + distance * 0.48); }
  function beginDeliveryClock() {
    var o = JOB.order;
    if (!JOB.on || JOB.fired || !o || o.deadlineAt !== null) return;
    o.deadlineAt = performance.now() + o.limit * 1000;
    o.left = o.limit;
    toast('NAPOLEON: DELIVERY CLOCK IS RUNNING! FOLLOW THE YELLOW BEACON.', 4);
  }
  function newOrder(first) {
    if (!JOB.on || JOB.fired) return;
    if (!host.city() || !host.city().addr || !host.city().addr.length) return;
    var P = pizzaDoor(), pick, tries = 0;
    do { pick = host.city().addr[(Math.random() * host.city().addr.length) | 0]; tries++; } while (tries < 40 && Math.hypot(pick.door[0] - P.x, pick.door[1] - P.z) < 45);
    var dist = Math.abs(pick.door[0] - P.x) + Math.abs(pick.door[1] - P.z);
    // Monotonic real-time countdown, but no penalty for reading the first order indoors.
    // New orders accepted outside begin immediately; indoor orders begin on exiting.
    var limit = deliveryTimeLimit(dist);
    var dispatchAt = host.level() === PIZZA ? null : performance.now() + 1000 * limit;
    JOB.order = { id: 'pizza:' + Date.now() + ':' + Math.floor(Math.random() * 1000000000),
      a: pick, item: MENU[(Math.random() * MENU.length) | 0], who: NAMES[(Math.random() * NAMES.length) | 0],
      limit: limit, left: limit, deadlineAt: dispatchAt, warned: false, warned30: false };
    var o = JOB.order, d = pick.door;
    o.it = { x0: d[0] - 1.9, x1: d[0] + 1.9, z0: d[1] - 1.9, z1: d[1] + 1.9, aim:[[d[0],1.4,d[1]]], text: 'F · DELIVER ' + o.item + ' TO ' + o.who, act: deliver };
    host.city().interacts.push(o.it);
    showBeacon(d[0], d[1], 0xffe03a);
    if (!first) { snd('pickup'); toast('ORDER UP! ' + o.item + ' FOR ' + o.who + ' · ' + pick.label + '. FOLLOW THE YELLOW BEACON.', 5); }
  }
  // Fixed district tip bands: richer/less industrial neighborhoods tip more.
  // Each band's tip rises as a larger portion of the delivery window remains.
  function deliveryTip(a, remaining, limit) {
    var row = rowAtZ(a.door[1]);
    var bands = [
      { name: 'SUBURBS', min: 5, max: 20 },
      { name: 'SUBURBS', min: 5, max: 20 },
      { name: 'UPTOWN', min: 4, max: 17 },
      { name: 'DOWNTOWN', min: 3, max: 13 },
      { name: 'MIDTOWN', min: 2, max: 10 },
      { name: 'OLD TOWN', min: 1, max: 7 }
    ];
    var band = bands[row];
    var speed = Math.max(0, Math.min(1, remaining / Math.max(1, limit)));
    return { area: band.name, amount: Math.round(band.min + (band.max - band.min) * speed) };
  }
  function removeOrderTarget(o) {
    if (!o || !host.city()) return;
    var i = host.city().interacts.indexOf(o.it); if (i >= 0) host.city().interacts.splice(i, 1);
  }
  function fireDriver() {
    if (!JOB.on || JOB.fired) return;
    removeOrderTarget(JOB.order);
    // The bike stays where the rider was fired; its controls are no longer usable.
    if (JOB.mounted && host.city() && host.city().parkedMoped) {
      host.city().parkedMoped.position.set(me.x, 0, me.z);
      host.city().parkedMoped.rotation.y = me.yaw + PI;
    }
    JOB.fired = true; JOB.on = false; JOB.mounted = false; JOB.order = null;
    host.mopedHeadlightOff(); host.resetMotion();
    if (host.level() === host.city()) host.setView('first');
    hideBeacon(); saveJob(); host.updateInventory();
    jobLast = '';
    snd('alarm');
    toast('NAPOLEON: TIME IS UP! YOU ARE FIRED. THE MOPED IS REPOSSESSED. YOUR CASH IS YOURS TO KEEP.', 9);
  }
  function deliver() {
    var o = JOB.order; if (!JOB.on || JOB.fired || !o) return;
    // Re-check the actual deadline on F: cannot slip a delivery through after zero.
    if (o.deadlineAt === null) {
      if (host.level() === PIZZA) return; // Cannot deliver without leaving the restaurant.
      beginDeliveryClock();
    }
    o.left = Math.max(0, (o.deadlineAt - performance.now()) / 1000);
    if (o.left <= 0) { fireDriver(); return; }
    var pay = 5, gratuity = deliveryTip(o.a, o.left, o.limit), tip = gratuity.amount;
    var payout = finance.wallet.credit(o.id, pay + tip, 'pizza');
    if (payout.credited) { JOB.count++; JOB.best = Math.max(JOB.best, tip); saveJob(); host.updateCash(); }
    removeOrderTarget(o);
    if (JOB.guest && JOB.guest.parent) JOB.guest.parent.remove(JOB.guest);
    var gst = CharKit.build(CharKit.randomSpec('human')); gst.position.set(o.a.door[0] + (me.x - o.a.door[0]) * 0.3, 0, o.a.door[1] + (me.z - o.a.door[1]) * 0.3);
    gst.rotation.y = Math.atan2(me.x - gst.position.x, me.z - gst.position.z); host.city().scene.add(gst); JOB.guest = gst; JOB.guestT = 6;
    snd('change');
    toast(o.who + ': THANKS! $' + pay + ' DELIVERY PAY + $' + tip + ' ' + gratuity.area + ' TIP = $' + (pay + tip) + ' ADDED TO YOUR CASH. BACK TO NAPOLEON FOR MORE.', 6);
    JOB.order = null; var P = pizzaDoor(); showBeacon(P.x, P.z, 0xff4fa6);
  }
  function endShift() {
    // No quitting mid-order to dodge the firing deadline.
    if (JOB.order) { toast('NAPOLEON: FINISH THE DELIVERY BEFORE YOU CLOCK OUT!', 4); return; }
    if (JOB.mounted && host.city() && host.city().parkedMoped) { host.city().parkedMoped.position.set(me.x, 0, me.z); host.city().parkedMoped.rotation.y = me.yaw + PI; }
    JOB.mounted = false; host.mopedHeadlightOff(); host.resetMotion(); host.updateInventory(); if (host.level() === host.city()) host.setView('first');
    JOB.on = false; JOB.order = null; hideBeacon(); saveJob();
    toast('NAPOLEON: GOOD WORK. COME BACK ANY TIME. TOTAL EARNED: $' + finance.wallet.balance() + ' · ' + JOB.count + ' DELIVERIES · BEST TIP $' + JOB.best + '.', 6);
  }

  function updatePizzaJob(t, dt) {
    if (!host.city()) return jobEl;
    var o = JOB.order;
    if (o) {
      // First order starts on leaving the restaurant, not while reading instructions.
      if (o.deadlineAt === null && host.level() !== PIZZA) beginDeliveryClock();
      if (o.deadlineAt !== null) {
        o.left = Math.max(0, (o.deadlineAt - performance.now()) / 1000);
        if (o.left <= 0) { fireDriver(); o = null; }
        else if (o.left <= 10 && !o.warned) { o.warned = true; toast('NAPOLEON: TEN SECONDS LEFT! DELIVER NOW OR YOU ARE FIRED!', 4); }
        else if (o.left > 10 && o.left <= 30 && !o.warned30) { o.warned30 = true; toast('NAPOLEON: THIRTY SECONDS! WATCH THE ARROW, FIND THE YELLOW BEACON!', 4); }
      }
    }
    if (JOB.guest) { JOB.guestT -= dt; JOB.guest.rotation.y += Math.sin(t * 6) * 0.02; if (JOB.guestT <= 0) { if (JOB.guest.parent) JOB.guest.parent.remove(JOB.guest); JOB.guest = null; } }
    if (host.city().pizzaIt) host.city().pizzaIt.text = JOB.on && !o ? 'F · PICK UP THE NEXT ORDER' : "F · GO INSIDE LITTLE NAPOLEON'S";
    if (pizzaCool > 0) pizzaCool -= dt;
    if (host.city().pizzaFx) animPizza(host.city().pizzaFx, t);
    if (PIZZA && PIZZA.napIt) PIZZA.napIt.text = JOB.fired ? 'F · TALK TO NAPOLEON · YOU WERE FIRED' : !JOB.on ? 'F · TALK TO NAPOLEON · ASK FOR A JOB' : o ? 'F · TALK TO NAPOLEON' : 'F · TALK TO NAPOLEON · NEXT ORDER';
    if (PIZZA && PIZZA.fires && host.level() === PIZZA) PIZZA.fires.forEach(function (f, i) { f.material.color.setHSL(0.06 + 0.03 * Math.sin(t * 9 + i), 1, 0.5 + 0.12 * Math.sin(t * 13 + i * 2)); });

    // the pizza job panel
    if (!jobEl) jobEl = document.getElementById('job');
    if (jobEl) {
      var s = '';
      if (JOB.on) {
        s = "LITTLE NAPOLEON'S · CASH $" + finance.wallet.balance() + ' · ' + JOB.count + ' DELIVERED';
        var tx, tz, what;
        if (o) {
          tx = o.a.door[0]; tz = o.a.door[1];
          var secs = Math.max(0, Math.ceil(o.left));
          what = o.item + ' → ' + o.a.label + (o.deadlineAt === null
            ? ' · READY · TIMER STARTS OUTSIDE'
            : ' · TIME LEFT ' + Math.floor(secs / 60) + ':' + ('0' + secs % 60).slice(-2));
        }
        else { var P = pizzaDoor(); tx = P.x; tz = P.z; what = "BACK TO LITTLE NAPOLEON'S"; }
        if (host.level() === host.city()) {
          var dx = tx - me.x, dz = tz - me.z, dd = Math.hypot(dx, dz), sy = Math.sin(me.yaw), cy = Math.cos(me.yaw);
          var lr = dx * cy - dz * sy, lf = -dx * sy - dz * cy, ang = Math.atan2(lr, lf), idx = ((Math.round(ang / (TAU / 8)) % 8) + 8) % 8;
          what += ' · ' + Math.round(dd) + ' M ' + host.arrows()[idx];
        } else if (host.level() === PIZZA) what += ' · HEAD OUTSIDE';
        else what += ' · BACK IN THE CITY';
        s += '\n' + what;
      } else if (JOB.fired) {
        s = "LITTLE NAPOLEON'S · FIRED · MOPED REVOKED\nCASH $" + finance.wallet.balance() + ' · ' + JOB.count + ' PAID DELIVERIES';
      }
      if (s !== jobLast) {
        jobLast = s;
        var lines2 = s.split('\n');
        jobEl.querySelector('.j1').textContent = lines2[0] || '';
        jobEl.querySelector('.j2').textContent = lines2[1] || '';
        jobEl.querySelector('button').hidden = !JOB.on;
        jobEl.hidden = !JOB.on && !JOB.fired;
        document.body.classList.toggle('onjob', JOB.on || JOB.fired);
      }
    }
    return jobEl;
  }

  function drawPizzaMap(g, ox, oz, ms) {
    if (!host.city() || host.level() !== host.city() || !host.city().pizza) return;
    var P = pizzaDoor(); g.fillStyle = '#ff4fa6'; g.fillRect(ox + P.x * ms - 2.5, oz + P.z * ms - 2.5, 5, 5);
    if (JOB.order && Math.floor(host.clock().elapsedTime * 3) % 2) { var d = JOB.order.a.door; g.fillStyle = '#ffe03a'; g.fillRect(ox + d[0] * ms - 3, oz + d[1] * ms - 3, 6, 6); }
  }

    function registerWorld() { host.worldSites().registerLegacy('legacy.pizza', 10, buildPizzaOutside); }
    function inspect() { return {on:JOB.on,fired:JOB.fired,mounted:JOB.mounted,
      count:JOB.count,best:JOB.best,order:!!JOB.order,
      addressCount:host.city()&&host.city().addr?host.city().addr.length:0,
      roomReady:!!PIZZA}; }
    return Object.freeze({API_MAJOR:1,job:JOB,registerWorld:registerWorld,
      room:function() {return PIZZA;}, getRoom:getPizza, door:pizzaDoor,enter:enterPizza,
      talk:napoleon,nextOrder:newOrder,deliver:deliver,fire:fireDriver,
      endShift:endShift,tip:deliveryTip,timeLimit:deliveryTimeLimit,
      update:updatePizzaJob, drawMap:drawPizzaMap, panel:function(){return jobEl;},
      inspect:inspect,save:saveJob});
  }
  return Object.freeze({API_MAJOR:1,create:create});
});
