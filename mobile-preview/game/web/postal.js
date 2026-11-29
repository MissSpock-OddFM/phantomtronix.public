/* Conveyor Club Postal Service V1.
 * Independent job module: no THREE, DOM or pizza-job dependencies.
 * The host injects its clock, persistence and shared-wallet award function.
 * Keep this file transportable for future mail-job cartridge/module updates.
 */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.ConveyorPostal = factory();
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var STREETS = ['ELM ST','OAK ST','BANK ST','MAIN ST','MARKET ST','DOCK ST'];
  var AVENUES = [6, 40, 74, 108, 142];
  var CROSS = [6, 40, 74, 108, 142, 176, 210];
  var OFFICE = '324 BANK ST';
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function asAddress(a) {
    if (!a || !Array.isArray(a.door) || a.door.length < 2 || !a.label || !a.street) return null;
    return { label: String(a.label), street: String(a.street), num: Number(a.num) || 0,
      door: [Number(a.door[0]), Number(a.door[1])], delivered: false };
  }
  function routeKey(route) { return route.names.join(' / ') + ' | avenue-band ' + route.band; }
  function makeRoute(addresses, streetCount, rand, avoidKey) {
    var n = clamp(Math.floor(streetCount), 2, 4);
    // Two adjacent avenue strips and n neighboring named streets.
    var spans = [];
    for (var start = 0; start <= STREETS.length - n; start++) {
      for (var band = 0; band < 3; band++) {
        var names = STREETS.slice(start, start + n);
        var lo = AVENUES[band] + 6, hi = AVENUES[band + 2] - 6;
        var drops = addresses.map(asAddress).filter(function (a) {
          return a && a.label !== OFFICE && names.indexOf(a.street) >= 0 && a.door[0] > lo && a.door[0] < hi;
        });
        if (drops.length >= 7) spans.push({ names: names, band: band, start: start, drops: drops });
      }
    }
    if (!spans.length) return null;
    // Rotate assignments: don't hand a player the identical street-and-avenue
    // route twice in succession when alternatives exist for this shift tier.
    if (avoidKey && spans.length > 1) {
      var alternatives = spans.filter(function (s) { return routeKey(s) !== avoidKey; });
      if (alternatives.length) spans = alternatives;
    }
    var pick = spans[Math.floor(clamp(rand(), 0, 0.999999) * spans.length)];
    pick.drops.sort(function (a,b) {
      return pick.names.indexOf(a.street) - pick.names.indexOf(b.street) || a.door[0] - b.door[0] || a.num - b.num;
    });
    // The van must be driven from downtown to the postal route and parked.
    // Stage on the avenue near the first assigned street; not inside a building.
    return { streets: pick.names, band: pick.band, drops: pick.drops,
      stage: [AVENUES[pick.band + 1], CROSS[pick.start + 1] + 7],
      // V28.1: keep the advertised 18/21/24-minute tiers. Dense routes
      // earn at most 90 seconds extra for additional mail slots. This covers
      // normal driver delays and a wrong turn without removing the challenge.
      durationSeconds: (n === 2 ? 18 * 60 : n === 3 ? 21 * 60 : 24 * 60) +
        Math.min(90, 25 * Math.max(0, pick.drops.length - (n === 2 ? 10 : n === 3 ? 14 : 18))),
      routeKey: routeKey(pick),
      basePay: n === 2 ? 90 : n === 3 ? 115 : 135,
      rate: 6 };
  }
  function create(opts) {
    opts = opts || {};
    var now = opts.now || Date.now;
    var rand = opts.random || Math.random;
    var read = opts.read || function () { return null; };
    var write = opts.write || function () {};
    var award = opts.award || function () {};
    var storage;
    try { storage = read(); } catch (e) { storage = null; }
    var state = storage && typeof storage === 'object' && storage.schema === 1 ? storage :
      { schema: 1, active: null, lastRouteKey: null, shiftsCompleted: 0, shiftsExpired: 0, totalEarned: 0, deliveredTotal: 0, lastResult: null };
    function save() { write(JSON.parse(JSON.stringify(state))); }
    function active() { return state.active; }
    function remaining() { return active() ? active().deadlineAt === null ? active().durationSeconds : Math.max(0, Math.ceil((active().deadlineAt - now()) / 1000)) : 0; }
    function result(ok, message, more) { return Object.assign({ ok: !!ok, message: message }, more || {}); }
    function settle(kind) {
      var a = active();
      if (!a) return null;
      var done = a.drops.filter(function (x) { return x.delivered; }).length, full = done === a.drops.length;
      if (kind === 'complete' && !full) return null;
      var salary = Math.floor(a.basePay * done / a.drops.length);
      var pieces = a.rate * done;
      var bonus = full && a.mistakes === 0 ? 25 : 0;
      var sum = salary + pieces + bonus;
      var receipt = { id: a.id, reason: full ? 'complete' : kind, paid: sum, base: salary, pieces: pieces,
        bonus: bonus, done: done, total: a.drops.length, mistakes: a.mistakes, streets: a.streets.slice() };
      // Wallet's shift-id receipt makes an interrupted settlement idempotent on recovery.
      // Award BEFORE clearing active state, because the wallet itself remembers this id.
      award(sum, a.id);
      if (full) state.shiftsCompleted++;
      else state.shiftsExpired++;
      state.deliveredTotal += done;
      state.totalEarned += sum;
      state.lastResult = receipt;
      state.active = null;
      save();
      return receipt;
    }
    function tick() {
      if (active() && active().deadlineAt !== null && remaining() <= 0) return { expired: true, receipt: settle('expired') };
      return { expired: false };
    }
    function begin(addresses, streetCount) {
      tick();
      if (active()) return result(false, 'FINISH YOUR CURRENT POSTAL SHIFT FIRST.');
      var plan = makeRoute(addresses, streetCount, rand, state.lastRouteKey);
      if (!plan) return result(false, 'NO VALID POSTAL ROUTES AVAILABLE.');
      var id = 'post-' + now() + '-' + Math.floor(rand() * 1000000000);
      state.lastRouteKey = plan.routeKey;
      state.active = { id: id, routeKey: plan.routeKey, streets: plan.streets, band: plan.band, stage: plan.stage,
        durationSeconds: plan.durationSeconds, deadlineAt: null,
        startAt: null, basePay: plan.basePay, rate: plan.rate, drops: plan.drops,
        parked: false, mistakes: 0, van: [93, 110.7, 0] };
      save();
      return result(true, 'SHIFT ACCEPTED', { shift: snapshot().active });
    }
    function dispatch() {
      var a = active();
      if (!a || a.deadlineAt !== null) return false;
      a.startAt = now(); a.deadlineAt = a.startAt + a.durationSeconds * 1000;
      save(); return true;
    }
    function park(x, z, yaw) {
      var a = active(); if (!a) return result(false, 'NO ACTIVE POSTAL SHIFT.');
      dispatch();
      if (remaining() <= 0) { tick(); return result(false, 'SHIFT EXPIRED.'); }
      a.van = [Number(x), Number(z), Number(yaw) || 0];
      var distance = Math.hypot(x - a.stage[0], z - a.stage[1]);
      if (distance <= 17) { a.parked = true; save(); return result(true, 'AT YOUR MAIL ROUTE. WALK TO THE NUMBERED ADDRESSES.'); }
      save(); return result(false, 'PARK NEAR THE BLUE ROUTE MARKER FIRST.', {distance:Math.round(distance)});
    }
    function deliver(label) {
      if (tick().expired) return result(false, 'SHIFT EXPIRED.');
      var a = active(); if (!a) return result(false, 'NO ACTIVE SHIFT.');
      if (!a.parked) return result(false, 'DRIVE TO YOUR ROUTE AND PARK THE VAN FIRST.');
      var d = a.drops.find(function (x) { return x.label === label; });
      if (!d) { a.mistakes++; save(); return result(false, 'WRONG ADDRESS. CHECK YOUR ROUTE SHEET: ' + label); }
      if (d.delivered) return result(false, 'ALREADY DELIVERED: ' + label);
      d.delivered = true;
      save();
      var delivered = a.drops.filter(function (x) { return x.delivered; }).length;
      if (delivered === a.drops.length) {
        var receipt = settle('complete');
        return result(true, 'ROUTE COMPLETE! POSTAL PAY: $' + receipt.paid, { receipt: receipt, completed: true });
      }
      return result(true, 'MAIL DELIVERED: ' + label + ' (' + delivered + '/' + a.drops.length + ')',
        { delivered: delivered, total: a.drops.length, completed: false });
    }
    function snapshot() { return JSON.parse(JSON.stringify(state)); }
    return { begin:begin, dispatch:dispatch, active:active, remaining:remaining, tick:tick, park:park,
      deliver:deliver, snapshot:snapshot, makeRoute:makeRoute };
  }
  return { create:create, makeRoute:makeRoute };
});
