/* Conveyor Club Bartending Host v1 — Segment S05.
 * Extracted four-city-bar world integration, hiring referrals, interiors, bus
 * navigation, shifts and wallet settlements. Tapper rules remain in tapper.js.
 * Browser global: ConveyorBarHost; Node export for contract testing.
 * Legacy geometry is NOT safe to hot-unload; replace/reload cartridge instead.
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.ConveyorBarHost = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  function create(host) {
    if (!host || !host.finance || !host.tapper || !host.ui ||
        !host.worldSites || !host.getCity || !host.enter ||
        !host.pizzaOn || !host.postalActive) throw new Error('Bar host needs core, world, and job services');
    var PI = host.PI, finance = host.finance, tapper = host.tapper, ui = host.ui;
    var toast = host.toast, enter = host.enter, withLevel = host.withLevel;
    var label = host.label, rectZ = host.rectZ, rectXZ = host.rectXZ, rect = host.rect;
    var lines = host.lines, block = host.block, bx = host.box, newLevel = host.newLevel;
    var makeRobot = host.robot;
    function getCity() { return host.getCity(); }
    // ======= FOUR CITY BARS — Tapper-style paid bartending shifts =======
    // All four are attached to EXISTING shop/building facades, not extra city solids.
    // Their street-side use points are on accessible sidewalks.
    var BAR_SPOTS = [
      { name: 'THE RUSTY ANCHOR', district: 'OLD TOWN', x: 14.66, z: 197.5, doorX: 12.75, face: -1, color: '#ef9a52' },
      { name: 'THE ELECTRIC FOX', district: 'MIDTOWN', x: 133.35, z: 152.5, doorX: 135.2, face: 1, color: '#ff57b4' },
      { name: 'BLUE HOUR LOUNGE', district: 'DOWNTOWN', x: 65.56, z: 120.3, doorX: 67.25, face: 1, color: '#66d5ff' },
      { name: 'THE SKYLINE ROOM', district: 'UPTOWN', x: 98.56, z: 91.0, doorX: 100.3, face: 1, color: '#a58aff' }
    ];
    var BAR_ROOMS = [null, null, null, null], BAR_STATS = finance.employment.state('bar');
    function saveBarStats() {
      finance.employment.update('bar', BAR_STATS);
      finance.saves.write('bar', BAR_STATS); // legacy mirrored save; old cartridges can still read it
    }
    function barSchedule() { return tapper.daily(); }
    function barBusOptions() { return BAR_SPOTS.map(function (v, i) { return [v.name, function (instant) { return toBarByBus(i,instant===true); }]; }); }
    function toBarByBus(i,instant) { var b = BAR_SPOTS[i]; var arrived=enter(getCity(), b.doorX, b.z, b.face > 0 ? -PI / 2 : PI / 2, 'THE BUS DROPS YOU AT ' + b.name + '. ASK THE BARTENDER IF THEY ARE HIRING TODAY.',instant===true); if(arrived!==false)host.setSeenCity(true);return arrived; }
    function buildBarsOutside(lv) {
      withLevel(lv, function () {
        lv.bars = [];
        BAR_SPOTS.forEach(function (b, i) {
          var tx = label(b.name, b.color, 4.5, 0.56, b.x + b.face * 0.08, 3.9, b.z, false, false);
          tx.rotation.y = b.face * PI / 2;
          label('BAR · ASK INSIDE', '#ffe49a', 3, 0.36, b.x + b.face * 0.10, 3.08, b.z, false, false).rotation.y = b.face * PI / 2;
          // Emissive entrance-frame outline. The preexisting facade stays solid.
          var frame = [];
          rectZ(frame, b.x + b.face * 0.10, 0, 2.35, b.z - 0.85, b.z + 0.85);
          lines(frame, parseInt(b.color.slice(1), 16));
          var door = { x0: b.doorX - 1.25, x1: b.doorX + 1.25, z0: b.z - 1.3, z1: b.z + 1.3, aim:[[b.x+b.face*.10,1.4,b.z]],
            text: 'F · ENTER ' + b.name, act: function () { enterBar(i); } };
          lv.bars.push(door); lv.interacts.push(door);
        });
      });
    }
    function enterBar(i) {
      if (host.vehicleOn()) { toast('PARK YOUR VEHICLE BEFORE ENTERING THE BAR.', 4); return; }
      var b = BAR_SPOTS[i];
      enter(getBarRoom(i), 8, 12, 0, b.name + ' · TALK TO THE BARTENDER ABOUT WORK.');
    }
    function getBarRoom(i) { return BAR_ROOMS[i] || (BAR_ROOMS[i] = buildBarRoom(i)); }
    function buildBarRoom(i) {
      var b = BAR_SPOTS[i], lv = newLevel({ name: b.name, W: 16, D: 15, fogNear: 14, fogFar: 35 });
      withLevel(lv, function () {
      globalThis.ConveyorCommercialModels.create("bar-interior-shell",{rectXZ,lines},[b]);
        block(-0.8,0.32,-0.8,15.8); block(15.68,16.8,-0.8,15.8);
        block(-0.8,16.8,-0.8,0.32);
        block(-0.8,7,14.68,16); block(9,16.8,14.68,16);
        bx(7, 1.05, 1.15, parseInt(b.color.slice(1),16), 8, 0, 3.2); block(4.5,11.5,2.55,3.8);
        bx(6.9, 0.11, 1.4, 0xf4e6ba, 8, 1.06, 3.2);
        label(b.name, b.color, 8.1, 0.83, 8, 3.35, 0.1, false, true);
        label('BARTENDING · FOUR COUNTERS', '#ffe49a', 7.4, 0.47, 8, 2.45, 2.53, true, false);
        // Four mini-game lanes represented by bar counter bays left and right.
        for(var j=0;j<4;j++) {
          var sideX=j%2===0 ? 1.45 : 14.55, zz=4.7+Math.floor(j/2)*5.1;
      globalThis.ConveyorCommercialModels.create("bar-game-lane",{bx,label,PI},[sideX,zz,j]);
        }
        var manager = makeRobot(0xf6c04d);manager.position.set(8,0,1.75);
        label('BAR MANAGER', '#ffffff', 2.4, 0.38, 8, 2.4, 1.48, true, false);
        lv.interacts.push({ x0: 5, x1: 11, z0: 4.3, z1: 7.7, aim:[[8,1.4,1.75]],
          text: 'F · ASK ABOUT BARTENDING', act: function () { talkBar(i); } });
        lv.triggers.push({x0:7,x1:9,z0:14.20,z1:15.65,go:function(){
          enter(host.city(),b.doorX,b.z,b.face>0?-PI/2:PI/2,'BACK OUTSIDE '+b.name+'.');
        }});
        var arch=[];rect(arch,7,0,9,2.5,14.78);lines(arch,0xffffff);
        label('EXIT', '#ff8a8a', 1.4, 0.42, 8, 2.9, 14.73, true, false);
      });
      return lv;
    }
    function talkBar(i) {
      var b = BAR_SPOTS[i], schedule = barSchedule();
      if (schedule.barIndex !== i) {
        toast('BARTENDER: NOT HIRING HERE TODAY. ' + schedule.bar.name + ' IN ' + schedule.bar.district + ' IS HIRING. ASK AT THEIR BAR!', 8);
        return;
      }
      if (host.pizzaOn() || host.postalActive()) { toast('BARTENDER: FINISH YOUR PIZZA OR POSTAL SHIFT BEFORE CLOCKING IN HERE.', 5); return; }
      // Mint one ID at clock-in; repeating a settlement callback cannot pay twice.
      var barReceiptId = 'bar:' + Date.now() + ':' + Math.floor(Math.random() * 1000000000);
      var opened = ui.open(i, function (receipt) {
        if (receipt.reason === 'complete') {
          var payout = finance.wallet.credit(barReceiptId, receipt.paid, 'bar');
          if (payout.credited) {
            BAR_STATS.completed++; BAR_STATS.earned += receipt.paid; BAR_STATS.last = receipt;
            saveBarStats();
            toast('SHIFT FINISHED AT ' + b.name + '! $' + receipt.paid + ' ADDED TO YOUR CASH.', 8);
          }
        } else toast('BARTENDER: YOU CLOCKED OUT EARLY. NO PAY THIS TIME.', 6);
      });
      if (!opened) toast('BARTENDER: TODAY IS NOT AVAILABLE RIGHT NOW.', 4);
    }
    function registerWorld() {
      host.worldSites().registerLegacy('legacy.bars', 40, buildBarsOutside);
    }
    function bars() {
      var today = barSchedule();
      return BAR_SPOTS.map(function (b,i) { return {
        name:b.name,district:b.district,position:[b.doorX,b.z],hiring:today.barIndex===i
      }; });
    }
    function daily() {
      var today = barSchedule();
      return {name:today.bar.name,district:today.bar.district,day:today.day,
        minutes:today.shift.seconds/60,busyness:today.shift.label};
    }
    function visit(i) { if (!Number.isInteger(i) || i<0 || i>=BAR_SPOTS.length) return false; toBarByBus(i); return true; }
    function enterLocation(i) { if (!Number.isInteger(i) || i<0 || i>=BAR_SPOTS.length) return false; getCity(); enterBar(i); return true; }
    function apply(i) { if (!Number.isInteger(i) || i<0 || i>=BAR_SPOTS.length) return false; talkBar(i); return true; }
    function stats() { return JSON.parse(JSON.stringify(BAR_STATS)); }
    return Object.freeze({ API_MAJOR:1, registerWorld:registerWorld,
      bars:bars, daily:daily, stats:stats, visit:visit, enter:enterLocation,
      apply:apply, active:function(){return ui.state();}, busOptions:barBusOptions,
      inspect:function(){return {rooms:BAR_ROOMS.map(function(r){return !!r;}),
        registered:!!(host.worldSites().status().some(function(v){return v.id==='legacy.bars';}))};}
    });
  }
  return Object.freeze({API_MAJOR:1,create:create});
});
