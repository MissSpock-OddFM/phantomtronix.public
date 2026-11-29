/* Conveyor Club traffic-core v1 — road law, signals, cars, pedestrians.
 * No rendering/geometry allocation; uses the city's existing traffic meshes.
 * Inject all infrastructure at construction for unit tests and future upgrades.
 * NOT a network/server traffic authority.
 */
(function(root,factory){
 'use strict';
 var api=factory();
 if(typeof module==='object'&&module.exports) module.exports=api;
 if(root) root.ConveyorTrafficCore=api;
})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 function create(host){
   if(!host||!host.CA||!host.CS||!host.level||!host.player||!host.sigPhase||!host.loopAt||!host.rectPath||!host.rectAt||!host.ticket)
     throw new Error('Traffic core missing required city services');
   var CA=host.CA, CS=host.CS, LINE=host.LINE, STOP_S=host.STOP_S;
   var rectPath=host.rectPath, rectAt=host.rectAt, nearest=host.nearest;
   var loopAt=host.loopAt, sigPhase=host.sigPhase, limitAt=host.limitAt;
   var vehicleOn=host.vehicleOn, snd=host.sound, panOf=host.panOf,
       toast=host.toast, updTix=host.updateTickets;
  function carAt(x, z, rr) {
    var level=host.level();
    if (!level.cars) return false;
    for (var i = 0; i < level.cars.length; i++) {
      var c = level.cars[i], p = c.g.position, diag = Math.abs(c.hx) > 0.3 && Math.abs(c.hz) > 0.3, alongX = Math.abs(c.hx) > Math.abs(c.hz);
      var ex = diag ? 1.5 : alongX ? 1.8 : 0.95, ez = diag ? 1.5 : alongX ? 0.95 : 1.8;
      if (x > p.x - ex - rr && x < p.x + ex + rr && z > p.z - ez - rr && z < p.z + ez + rr) return true;
    }
    return false;
  }
  function pedRect(r, c) { return rectPath(CA[c] + 7.25, CS[r] + 7.25, CA[c + 1] - 7.25, CS[r + 1] - 7.25); }
  // corners of a block's sidewalk loop: 0 NW, 1 NE, 2 SE, 3 SW; each lists [axis, dir, neighbour block, landing corner]
  var PED_X = [[['x', -1, 0, -1, 1], ['z', -1, -1, 0, 3]], [['x', 1, 0, 1, 0], ['z', -1, -1, 0, 2]], [['x', 1, 0, 1, 3], ['z', 1, 1, 0, 1]], [['x', -1, 0, -1, 2], ['z', 1, 1, 0, 0]]];
  function crosswalkAt(x, z) {
    var A = nearest(CA, x), S = nearest(CS, z), dx = Math.abs(x - A), dz = Math.abs(z - S);
    if (dx <= 6 && dz >= 6.2 && dz <= LINE) return { axis: 'x', S: S };   // walking across the avenue
    if (dz <= 6 && dx >= 6.2 && dx <= LINE) return { axis: 'z', S: S };   // walking across the street
    return null;
  }
  function walkOK(axis, S, P) {
    if (STOP_S[S]) return true;
    return axis === 'x' ? (P.ew === 'G' && P.cyc < 22) : (P.ns === 'G' && P.cyc < 7);
  }
  function updateCity(t, dt) {
    var level=host.level(), me=host.player();
    var lv = level, P = sigPhase(t), ns = P.ns, ew = P.ew;
    var on = { R: 0xff2b2b, Y: 0xffe03a, G: 0x39ff7a }, off = { R: 0x3a0a0a, Y: 0x3a320a, G: 0x0a3a1a };
    ['R', 'Y', 'G'].forEach(function (k) { lv.lights['ns' + k].color.setHex(ns === k ? on[k] : off[k]); lv.lights['ew' + k].color.setHex(ew === k ? on[k] : off[k]); });
    var blink = Math.sin(t * 7) > 0;
    [['x', ew, P.cyc >= 22 && P.cyc < 27], ['z', ns, P.cyc >= 7 && P.cyc < 12]].forEach(function (a) {
      var walk = walkOK(a[0], 0, P), flash = a[2];
      lv.pwm[a[0] + 'W'].color.setHex(walk ? 0xffffff : 0x1a1a1a);
      lv.pwm[a[0] + 'H'].color.setHex(walk ? 0x2a1608 : (flash && !blink ? 0x2a1608 : 0xff8a1f));
    });
    lv.antMat.color.setHex(Math.sin(t * 3) > 0.3 ? 0xff2b2b : 0x3a0a0a);
    if (lv.honkT > 0) lv.honkT -= dt;
    if (lv.ticketT > 0) lv.ticketT -= dt;
    // ---- pass 1: place every car and note where it is on its road
    var lanes = {};
    lv.cars.forEach(function (c) {
      var q = loopAt(c.lp, c.s); c.hx = q[2]; c.hz = q[3]; c.straight = q[4]; c.remain = q[6];
      c.g.position.set(q[0], 0, q[1]); c.g.rotation.y = Math.atan2(q[2], q[3]);
      var alongX = Math.abs(q[2]) > Math.abs(q[3]), sg = Math.sign(alongX ? q[2] : q[3]) || 1;
      c.a = (alongX ? q[0] : q[1]) * sg; c.key = (alongX ? 'x' : 'z') + Math.round(alongX ? q[1] : q[0]) + (sg > 0 ? '+' : '-');
      c.alongX = alongX; c.sg = sg; c.perp = alongX ? q[1] : q[0];
      c.best = 1e9; c.bcc = 0;
      if (c.straight) (alongX ? CA : CS).forEach(function (cc) { var d = (c.sg > 0 ? cc - LINE : cc + LINE) * c.sg - (c.a + 1.7); if (d >= -0.3 && d < c.best) { c.best = d; c.bcc = cc; } });
      c.turning = c.straight && c.remain < c.best + 8;
      (lanes[c.key] || (lanes[c.key] = [])).push(c);
    });
    // A flying player must not block cars or collect repeated traffic tickets.
    var obst = (host.impactActive && host.impactActive()) ? [] : [[me.x, me.z, 1]];
    lv.peds.forEach(function (pd) { if (pd.g.visible && pd.mode === 'cross') obst.push([pd.g.position.x, pd.g.position.z, 0]); });
    function towards(o, A, S) { var cAlong = o.alongX ? A : S, cPerp = o.alongX ? S : A; return Math.abs(o.perp - cPerp) < 7 ? (cAlong - (o.alongX ? o.g.position.x : o.g.position.z)) * o.sg : -99; }
    function crossClear(c, A, S) {
      for (var i = 0; i < lv.cars.length; i++) { var o = lv.cars[i]; if (o === c || o.alongX === c.alongX) continue; var d = towards(o, A, S); if (d > -4 && d < 26) return false; }
      for (var j = 1; j < obst.length; j++) if (Math.hypot(obst[j][0] - A, obst[j][1] - S) < 11) return false;
      return true;
    }
    function oncoming(c, A, S) {
      for (var i = 0; i < lv.cars.length; i++) { var o = lv.cars[i]; if (o === c || o.alongX !== c.alongX || o.sg === c.sg || o.turning) continue; var d = towards(o, A, S); if (d > -5 && d < 30 && !(o.v < 0.3 && d > 10)) return true; }
      return false;
    }
    function boxBlocked(c) {
      var front = c.a + 1.7, lane = lanes[c.key] || [];
      for (var i = 0; i < lane.length; i++) { var o = lane[i]; if (o === c || o.a <= c.a) continue; var gap = (o.a - 1.7) - front; if (gap > c.best && gap < c.best + 2 * LINE + 3.8 && o.v < 1.5) return true; }
      return false;
    }
    var youStop = null;
    // ---- pass 2: the rules of the road
    lv.cars.forEach(function (c) {
      var target = c.vmax * limitAt(c.g.position.z), front = c.a + 1.7, px = c.g.position.x, pz = c.g.position.z;
      if (c.straight && c.best < 30) {
        var A = c.alongX ? c.bcc : nearest(CA, c.perp), S = c.alongX ? nearest(CS, c.perp) : c.bcc, key = A + ':' + S;
        if (c.cleared !== key) {
          if (STOP_S[S]) {
            // all-way stop: full stop at the line, then go in the order cars arrived
            var it = lv.inter[key] || (lv.inter[key] = { q: [], busy: 0 });
            if (it.q.length) { var head = lv.carById[it.q[0]]; if (!head || head.cleared === key || head.best > 3) it.q.shift(); }
            if (c.best < 1.0) {
              target = 0;
              if (c.v < 0.15) {
                if (!c.stopT) { c.stopT = t; if (it.q.indexOf(c.id) < 0) it.q.push(c.id); }
                if (t - c.stopT > 1.0 && it.q[0] === c.id && t > it.busy) { c.cleared = key; it.q.shift(); it.busy = t + 2.4; c.stopT = 0; }
              }
            } else if (c.best < 12) target = Math.min(target, 1.3 + c.best * 0.5);
          } else {
            var light = c.alongX ? ew : ns;
            if (c.best < 4.5) {
              if (light === 'R' || (light === 'Y' && c.best > 1.2)) {
                target = 0;
                // right turn on red: full stop first, then go if the cross street and crosswalk are clear
                if (light === 'R' && c.turning && c.lp.cw && c.best < 1.0 && c.v < 0.15) {
                  if (!c.rtorT) c.rtorT = t;
                  if (t - c.rtorT > 1.6 && crossClear(c, A, S)) { c.cleared = key; c.rtorT = 0; }
                } else c.rtorT = 0;
              } else if (c.turning && !c.lp.cw && oncoming(c, A, S)) target = 0;   // left turns yield to oncoming traffic
              else if (!c.turning && boxBlocked(c)) target = 0;                     // don't block the box
              else if (c.best < 1.5) c.cleared = key;
            }
          }
        }
      }
      // the car ahead in this lane
      (lanes[c.key] || []).forEach(function (o) {
        if (o === c) return;
        if (o.a > c.a || (o.a === c.a && o.id > c.id)) { var gap = (o.a - 1.7) - front; if (gap < 2.2) target = 0; else if (gap < 8) target = Math.min(target, o.v); }
      });
      // anyone in the way: you, or people crossing
      obst.forEach(function (ob) {
        var rx = ob[0] - px, rz = ob[1] - pz, al = rx * c.hx + rz * c.hz, lat = Math.abs(rx * c.hz - rz * c.hx);
        if (al > 0.6 && al < 7.5 && lat < 1.7) { target = 0; if (ob[2]) youStop = c; }
      });
      var braking = target < c.v - 0.1 || c.v < 0.2;
      c.v = target < c.v ? Math.max(target, c.v - 9 * dt) : Math.min(target, c.v + 3.2 * dt);
      c.s += c.v * dt;
      // lights: brake lights when slowing or stopped, turn signals before and through a turn
      c.L.tail.color.setHex(braking ? 0xff2b2b : 0x6a1010);
      var sig = (!c.straight || c.remain < 22) ? (c.lp.cw ? 'r' : 'l') : '';
      c.L.bl.color.setHex(sig === 'l' && blink ? 0xffb020 : 0x3a2a08); c.L.br.color.setHex(sig === 'r' && blink ? 0xffb020 : 0x3a2a08);
    });
    // you in the road: legal in a crosswalk on WALK, otherwise a honk and a jaywalking ticket
    if (youStop && youStop.v < 0.5 && !vehicleOn()) {
      var cw0 = crosswalkAt(me.x, me.z), legal = cw0 && (STOP_S[cw0.S] || (cw0.axis === 'x' ? ew === 'G' : ns === 'G'));  // finishing on a flashing hand is fine
      if (!legal && lv.honkT <= 0) {
        lv.honkT = 4; snd('honk', panOf(youStop.g.position.x, youStop.g.position.z), 0.5);
        if (lv.ticketT <= 0) { var ticketNumber = host.ticket(); lv.ticketT = 8; snd('whistle'); updTix(); toast('BEEP BEEP!  JAYWALKING TICKET #' + ticketNumber + '. CROSS AT A CROSSWALK ON THE WALK SIGNAL.', 4); }
        else toast('BEEP BEEP!', 1.2);
      }
    }
    // Cars can drive INTO a stationary player. If the player is already inside
    // a car footprint, normal carAt() movement checks trap them on the hood.
    // Emit an impact once; the player module chooses and animates a clear landing.
    if (!vehicleOn() && typeof host.impact === 'function' &&
        (!host.impactReady || host.impactReady())) {
      for (var ci = 0; ci < lv.cars.length; ci++) {
        var car = lv.cars[ci], cp = car.g.position;
        var diag = Math.abs(car.hx) > 0.3 && Math.abs(car.hz) > 0.3;
        var alongX = Math.abs(car.hx) > Math.abs(car.hz);
        var ex = diag ? 1.5 : alongX ? 1.8 : 0.95;
        var ez = diag ? 1.5 : alongX ? 0.95 : 1.8;
        if (Math.abs(me.x-cp.x) < ex + 0.16 && Math.abs(me.z-cp.z) < ez + 0.16) {
          host.impact({id:car.id,x:cp.x,z:cp.z,hx:car.hx,hz:car.hz,speed:car.v});
          break;
        }
      }
    }
    // ---- people: walk the block, wait at the corner, cross on WALK
    lv.peds.forEach(function (pd) {
      if (!pd.g.visible) return;
      var W = pd.r.x1 - pd.r.x0, moving = true, dx = 0, dz = 0;
      if (pd.mode === 'walk') {
        var prev = pd.s; pd.s += pd.sp * dt * (pd.rev ? -1 : 1);
        var pk = Math.floor(prev / W), nk = Math.floor(pd.s / W);
        if (pd.cross && pk !== nk) {
          var ck = pd.rev ? pk : nk, corner = ((ck % 4) + 4) % 4;
          if (Math.random() < 0.45) {
            var opts = PED_X[corner].filter(function (o) { var r2 = pd.blk[0] + o[2], c2 = pd.blk[1] + o[3]; return r2 >= 0 && r2 < 6 && c2 >= 0 && c2 < 4 && !(r2 === 5 && c2 === 2); });
            if (opts.length) {
              var o = opts[(Math.random() * opts.length) | 0], q0 = rectAt(pd.r, ck * W);
              pd.s = ck * W; pd.mode = 'wait'; pd.waitT = 0; pd.axis = o[0];
              pd.p0 = [q0[0], q0[1]]; pd.p1 = [q0[0] + (o[0] === 'x' ? o[1] * 14.5 : 0), q0[1] + (o[0] === 'z' ? o[1] * 14.5 : 0)];
              pd.S = nearest(CS, o[0] === 'x' ? q0[1] : (pd.p0[1] + pd.p1[1]) / 2); pd.to = [pd.blk[0] + o[2], pd.blk[1] + o[3]]; pd.toCorner = o[4];
            }
          }
        }
        if (pd.mode === 'walk') { var q = rectAt(pd.r, pd.s); pd.g.position.set(q[0], 0, q[1]); dx = q[2] * (pd.rev ? -1 : 1); dz = q[3] * (pd.rev ? -1 : 1); }
      }
      if (pd.mode === 'wait') {
        moving = false; pd.waitT += dt;
        dx = pd.p1[0] - pd.p0[0]; dz = pd.p1[1] - pd.p0[1]; pd.g.position.set(pd.p0[0], 0, pd.p0[1]);
        var clear = true;
        if (STOP_S[pd.S]) lv.cars.forEach(function (c) { if (Math.hypot(c.g.position.x - (pd.p0[0] + pd.p1[0]) / 2, c.g.position.z - (pd.p0[1] + pd.p1[1]) / 2) < 10 && c.v > 0.5) clear = false; });
        if (walkOK(pd.axis, pd.S, P) && clear) { pd.mode = 'cross'; pd.u = 0; }
        else if (pd.waitT > 40) pd.mode = 'walk';
      }
      if (pd.mode === 'cross') {
        pd.u += pd.sp * 1.5 * dt; var f = Math.min(1, pd.u / 14.5);
        dx = pd.p1[0] - pd.p0[0]; dz = pd.p1[1] - pd.p0[1];
        pd.g.position.set(pd.p0[0] + dx * f, 0, pd.p0[1] + dz * f);
        if (f >= 1) { pd.blk = pd.to; pd.r = pedRect(pd.to[0], pd.to[1]); pd.s = pd.toCorner * W; pd.mode = 'walk'; }
      }
      if (dx || dz) pd.g.rotation.y = Math.atan2(dx, dz);
      var ph = t * pd.sp * 6 + pd.ph;
      if (pd.kit) {
        var ud = pd.g.userData, sw = moving ? Math.sin(ph) : 0;
        ud.legs.forEach(function (l, i) { l.rotation.x = (i ? -1 : 1) * 0.5 * sw; });
        ud.arms.forEach(function (a) { a.rotation.x = ((a.userData.side || 1) > 0 ? -1 : 1) * 0.4 * sw; });
        pd.g.position.y = moving ? Math.abs(Math.sin(ph)) * 0.03 : 0;
      } else pd.g.position.y = Math.abs(Math.sin(ph)) * 0.04;
    });
  }


   return Object.freeze({api:1, carAt:carAt, pedestrianRect:pedRect,
       crosswalkAt:crosswalkAt, walkOK:walkOK, frame:updateCity,
       inspect:function(){var lv=host.level();return {cars:(lv.cars||[]).length,pedestrians:(lv.peds||[]).length};}});
 }
 return Object.freeze({API_MAJOR:1,create:create});
});
