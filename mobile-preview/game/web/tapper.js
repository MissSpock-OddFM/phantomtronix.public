/* Conveyor Club Bartending Module v1 — original four-lane arcade job.
   Independent pure game rules + a small browser HUD; no source/assets from Tapper.
   UTC-calendar-day hiring so all players get the same venue. Production jobs settle through a single callback. */
(function (root) {
  'use strict';
  var BARS = [
    { id: 'rusty-anchor', name: 'THE RUSTY ANCHOR', district: 'OLD TOWN', color: '#ef9a52' },
    { id: 'electric-fox', name: 'THE ELECTRIC FOX', district: 'MIDTOWN', color: '#ff57b4' },
    { id: 'blue-hour', name: 'BLUE HOUR LOUNGE', district: 'DOWNTOWN', color: '#66d5ff' },
    { id: 'skyline-room', name: 'THE SKYLINE ROOM', district: 'UPTOWN', color: '#a58aff' }
  ];
  var SHIFTS = [
    { label: 'QUIET', seconds: 300, every: 4.2, speed: 0.038, base: 24 },
    { label: 'STEADY', seconds: 420, every: 3.65, speed: 0.044, base: 33 },
    { label: 'BUSY', seconds: 480, every: 3.15, speed: 0.050, base: 44 },
    { label: 'PACKED', seconds: 600, every: 2.75, speed: 0.055, base: 58 }
  ];
  function utcDay(d) {
    d = d || new Date();
    return Math.floor(d.getTime() / 86400000);
  }
  function daily(d) {
    var day = utcDay(d), active = ((day % 4) + 4) % 4;
    // A venue gets a different crowd pattern on successive appearances.
    var crowd = ((Math.floor(day / 4) + active) % 4 + 4) % 4;
    return { day: day, barIndex: active, bar: BARS[active], shift: SHIFTS[crowd], crowd: crowd };
  }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function create(job, now, rand) {
    return {
      day: job.day, barIndex: job.barIndex, crowd: job.crowd,
      started: now, ends: now + job.shift.seconds * 1000, now: now,
      duration: job.shift.seconds, every: job.shift.every, speed: job.shift.speed,
      base: job.shift.base, label: job.shift.label, selected: 0,
      nextSpawn: now + 1900,
      lanes: Array.from({ length: 4 }, function () { return { customers: [], drinks: [], returns: [] }; }),
      served: 0, caught: 0, missed: 0, dropped: 0, shifts: 0, finished: false, receipt: null,
      rand: typeof rand === 'function' ? rand : Math.random
    };
  }
  function activeCustomers(s) { return s.lanes.reduce(function (n, lane) { return n + lane.customers.length; }, 0); }
  function spawn(s) {
    var candidates = [];
    s.lanes.forEach(function (lane, i) {
      if (lane.customers.length < 2 && !lane.drinks.length) candidates.push(i);
    });
    if (candidates.length && activeCustomers(s) < 6) {
      var index = candidates[Math.floor(s.rand() * candidates.length)];
      var lane = s.lanes[index];
      // A second customer follows the first at a safe distance.
      if (!lane.customers.length || lane.customers[lane.customers.length - 1].x < 0.69) {
        lane.customers.push({ x: 0.96, type: Math.floor(s.rand() * 4) });
      }
    }
  }
  function select(s, lane) { if (s.finished) return false; if (lane < 0 || lane > 3 || lane % 1) return false; s.selected = lane; return true; }
  function serve(s) {
    if (s.finished) return false;
    var lane = s.lanes[s.selected];
    if (!lane.customers.length || lane.drinks.length) return false;
    lane.drinks.push({ x: 0.12 });
    return true;
  }
  function catchMug(s) {
    if (s.finished) return false;
    var lane = s.lanes[s.selected];
    var i = lane.returns.findIndex(function (v) { return v.x >= 0.07 && v.x <= 0.40; });
    if (i < 0) return false;
    lane.returns.splice(i, 1); s.caught++; return true;
  }
  function finish(s, reason) {
    if (s.finished) return s.receipt;
    s.finished = true;
    var counted = s.served >= Math.max(8, Math.round(s.duration / 35));
    var tips = counted ? Math.floor(s.served / 7) + Math.floor(s.caught / 12) : 0;
    var wage = counted ? s.base : 0;
    var penalties = counted ? Math.min(wage + tips, s.missed + Math.floor(s.dropped / 5)) : 0;
    var paid = reason === 'complete' ? Math.max(0, wage + tips - penalties) : 0;
    s.receipt = { reason: reason, barIndex: s.barIndex, day: s.day, duration: s.duration,
      label: s.label, served: s.served, caught: s.caught, missed: s.missed,
      dropped: s.dropped, wage: reason === 'complete' && counted ? wage : 0,
      tips: reason === 'complete' && counted ? tips : 0, penalties: penalties, paid: paid };
    return s.receipt;
  }
  function step(s, now) {
    if (s.finished) return s.receipt;
    if (now >= s.ends) return finish(s, 'complete');
    var dt = clamp((now - s.now) / 1000, 0, 0.16);
    s.now = now;
    while (s.nextSpawn <= now) {
      spawn(s);
      s.nextSpawn += s.every * 1000;
    }
    s.lanes.forEach(function (lane) {
      lane.customers.forEach(function (c) { c.x -= s.speed * dt; });
      // Missed customers leave; the rest keep approaching.
      for (var i = lane.customers.length - 1; i >= 0; i--) {
        if (lane.customers[i].x <= 0.10) { lane.customers.splice(i, 1); s.missed++; }
      }
      for (var d = lane.drinks.length - 1; d >= 0; d--) {
        var drink = lane.drinks[d]; drink.x += 0.60 * dt;
        var first = lane.customers[0];
        if (first && drink.x >= first.x - 0.025) {
          lane.drinks.splice(d, 1);
          lane.customers.shift(); s.served++;
          lane.returns.push({ x: Math.max(0.47, first.x) });
        } else if (drink.x > 0.98) {
          lane.drinks.splice(d, 1); s.dropped++;
        }
      }
      for (var r = lane.returns.length - 1; r >= 0; r--) {
        var mug = lane.returns[r]; mug.x -= 0.155 * dt;
        if (mug.x < 0.05) { lane.returns.splice(r, 1); s.dropped++; }
      }
    });
    return null;
  }
  var model = { bars: BARS, shifts: SHIFTS, utcDay: utcDay, daily: daily, create: create,
    select: select, serve: serve, catchMug: catchMug, step: step, finish: finish };
  root.ConveyorTapper = model;
  if (typeof module !== 'undefined' && module.exports) module.exports = model;

  // UI only activates when the full browser game is loaded.
  if (!root.document) return;
  var doc = root.document, overlay = null, canvas = null, g = null, game = null, onFinish = null, settled = false;
  function el(id) { return doc.getElementById(id); }
  function ensure() {
    if (overlay) return;
    overlay = el('tapper-shift'); canvas = el('tapper-board');
    if (!overlay || !canvas) return;
    g = canvas.getContext('2d');
    el('tapper-close').addEventListener('click', function () {
      if (game && !game.finished) {
        if (!el('tapper-close').dataset.confirm) {
          el('tapper-close').dataset.confirm = 'yes';
          el('tapper-close').textContent = 'CONFIRM QUIT · NO PAY'; return;
        }
        settle(model.finish(game, 'quit'));
      }
      close();
    });
    el('tapper-serve').addEventListener('click', function () { if (game) model.serve(game); });
    el('tapper-catch').addEventListener('click', function () { if (game) model.catchMug(game); });
    Array.prototype.forEach.call(doc.querySelectorAll('[data-tapper-lane]'), function (btn) {
      btn.addEventListener('click', function () { if (game) model.select(game, Number(btn.getAttribute('data-tapper-lane'))); paint(); });
    });
    canvas.addEventListener('pointerdown', function (e) {
      if (!game) return;
      var y = (e.clientY - canvas.getBoundingClientRect().top) / canvas.getBoundingClientRect().height;
      model.select(game, clamp(Math.floor((y - (78 / 480)) / (89 / 480)), 0, 3)); paint();
    });
  }
  function onKey(e) {
    if (!game || !overlay || overlay.hidden) return;
    var k = e.key.toLowerCase();
    // The arcade is modal. Never let movement, job interactions or game sound shortcuts
    // leak into the underlying open-world controls while a shift is running.
    e.preventDefault(); e.stopImmediatePropagation();
    if (!['1', '2', '3', '4', ' ', 'enter', 'c', 'escape'].includes(k)) return;
    if (e.type !== 'keydown' || e.repeat) return;
    if ('1234'.includes(k) && k.length === 1) model.select(game, Number(k) - 1);
    else if (k === ' ' || k === 'enter') model.serve(game);
    else if (k === 'c') model.catchMug(game);
    else if (k === 'escape' && game.finished) close();
    paint();
  }
  root.addEventListener('keydown', onKey, true);
  root.addEventListener('keyup', onKey, true);
  function open(barIndex, callback) {
    if (game && overlay && !overlay.hidden) return false;
    ensure(); if (!overlay) return false;
    var shift = model.daily(); if (shift.barIndex !== barIndex) return false;
    game = model.create(shift, root.performance.now()); onFinish = callback; settled = false;
    el('tapper-close').dataset.confirm = ''; el('tapper-close').textContent = 'LEAVE SHIFT · NO PAY';
    el('tapper-venue').textContent = shift.bar.name + ' · ' + shift.shift.label + ' · ' + Math.floor(shift.shift.seconds / 60) + '-MINUTE SHIFT';
    el('tapper-results').textContent = '';
    overlay.hidden = false;
    paint();
    return true;
  }
  function settle(receipt) {
    if (settled) return;
    settled = true;
    if (onFinish) onFinish(receipt);
    el('tapper-results').textContent = receipt.reason === 'complete'
      ? 'SHIFT COMPLETE · ' + receipt.served + ' SERVED · ' + receipt.caught + ' MUGS CAUGHT · $' + receipt.paid + ' PAID'
      : 'SHIFT ABANDONED · NO PAY';
    el('tapper-close').dataset.confirm = ''; el('tapper-close').textContent = 'RETURN TO BAR';
  }
  function close() { if (!overlay) return; overlay.hidden = true; game = null; onFinish = null; settled = false; }
  function fill(x, y, w, h, color) { g.fillStyle = color; g.fillRect(x,y,w,h); }
  function paint() {
    if (!g || !game || overlay.hidden) return;
    var w = canvas.width, h = canvas.height;
    fill(0,0,w,h,'#080e23');
    g.font = 'bold 18px monospace'; g.fillStyle = '#ffe183';
    g.fillText('SELECT 1–4 · SPACE / SERVE · C / CATCH MUGS', 32, 35);
    for (var lane = 0; lane < 4; lane++) {
      var y = 78 + lane * 89, chosen = lane === game.selected, l = game.lanes[lane];
      fill(30,y,w-60,75,chosen?'#193555':'#10192e');
      fill(35,y+5,7,65,chosen?'#ffe183':'#48607d');
      fill(88,y+59,w-140,5,'#9b6291');
      g.font = 'bold 19px monospace'; g.fillStyle = chosen ? '#ffe183' : '#a6c4db';
      g.fillText(String(lane+1), 57, y+43);
      l.customers.forEach(function (c) {
        var x=95+c.x*660;
        fill(x-14,y+15,30,38,['#ff8a92','#77eaff','#a6ff9c','#d5a2ff'][c.type]);
        fill(x-7,y+25,5,5,'#141925');fill(x+5,y+25,5,5,'#141925');
        fill(x-20,y+52,41,4,'#f3e5ce');
      });
      l.drinks.forEach(function (d) { var x=95+d.x*660;fill(x-10,y+28,21,18,'#ffcc57');fill(x+10,y+29,6,12,'#fff5ca'); });
      l.returns.forEach(function (m) {
        var x=95+m.x*660, ready=m.x>=0.07&&m.x<=0.40;
        fill(x-11,y+34,23,18,ready?'#75ffac':'#d1e3fd');
        fill(x+10,y+35,5,9,'#b9cbde');
        if (ready) {g.strokeStyle='#6fff8c';g.strokeRect(x-17,y+29,36,30);}
      });
    }
    g.fillStyle='#89bcda';g.font='bold 13px monospace';
    g.fillText('BAR ← CATCH ZONE',52,461);g.fillText('CUSTOMERS APPROACH ←',560,461);
    var buttons=doc.querySelectorAll('[data-tapper-lane]');
    Array.prototype.forEach.call(buttons,function(b,i){b.classList.toggle('selected',game.selected===i);});
  }
  function frame(now) {
    if (!game || overlay.hidden) return;
    var rec=model.step(game,now);
    if (rec) settle(rec);
    var sec=Math.max(0,Math.ceil((game.ends-now)/1000));
    el('tapper-timer').textContent=Math.floor(sec/60)+':'+('0'+sec%60).slice(-2);
    el('tapper-score').textContent=game.served+' SERVED · '+game.caught+' CAUGHT · '+game.missed+' MISSED';
    paint();
  }
  root.ConveyorTapperUI={open:open,frame:frame,active:function(){return !!(overlay&&!overlay.hidden);},
    close:close,state:function(){return game?{barIndex:game.barIndex,duration:game.duration,served:game.served,caught:game.caught,missed:game.missed,finished:game.finished}:null;}};
})(typeof window !== 'undefined' ? window : globalThis);
