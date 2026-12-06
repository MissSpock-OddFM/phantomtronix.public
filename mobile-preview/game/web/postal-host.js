/* Conveyor Club Postal Host v1 - Segment S04.
 * Independently packaged host orchestration: the postal engine, post-office
 * world site, van, F interactions, shift HUD, route sheet and saved state.
 * Dependencies are supplied by the game host; no app.js internals are imported.
 * Native world hot-unload is deliberately disabled: old geometry tools are
 * still legacy adapters until shared scene geometry migrates in S07.
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.ConveyorPostalHost = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  function create(host) {
    if (!host || !host.postal || typeof host.postal.create !== 'function' ||
        !host.finance || !host.worldSites || !host.THREE) throw new Error('Postal host needs game services');
    var finance = host.finance, THREE = host.THREE, PI = host.PI, TAU = host.TAU, ARROWS = host.arrows;
    var me = host.player, JOB = host.pizzaJob, document = host.document;
    var toast = host.toast, snd = host.sound, updInv = host.updateInventory;
    var resetMopedMotion = host.resetMotion, hideBeacon = host.hideBeacon, updateCash = host.updateCash;
    var withLevel = host.withLevel, label = host.label, bx = host.box, cyl = host.cylinder;
    var newLevel = host.newLevel, rect = host.rect, rectXZ = host.rectXZ, lines = host.lines, block = host.block, makeRobot = host.robot;
    var enter = host.enter;
    function getCity() { return host.getCity(); }
  // Postal work is an independent, transportable module. A pizza firing does not
  // disqualify the player from postal employment. Both jobs use the same wallet.
  var POST = host.postal.create({
    read: function () { return finance.saves.read('postal'); },
    write: function (state) { finance.saves.write('postal', state); },
    award: function (amount, shiftId) {
      // Ledger credit is idempotent for all shift IDs, not just the last one.
      var result = finance.wallet.credit('postal:' + shiftId, amount, 'postal');
      if (result.credited) {
        finance.employment.update('postal', { lastPaidId: shiftId });
        updateCash();
      }
    }
  });
  var POSTOFFICE = null, POSTVANPARKED = null, POSTVANRIDE = null, postVanIt = null;
  var postalMounted = false, postCool = 0, postHudLast = '', postSheetLast = '', postSheetOpen = false;
  var postEl = document.getElementById('posthud'), postSheetEl = document.getElementById('postsheet');
  function postalDriving() { return !!(POST.active() && postalMounted && host.city() && host.level() === host.city()); }
  function vehicleOn() { return mopedOn() || postalDriving(); }
  function postOpenSheet() {
    postSheetOpen = !postSheetOpen;
    postSheetEl.hidden = !postSheetOpen;
    postSheetLast = ''; updatePostSheet();
  }
  document.getElementById('post-route-btn').addEventListener('click', postOpenSheet);
  document.getElementById('post-sheet-close').addEventListener('click', postOpenSheet);
  function postNearest(a) {
    if (!a) return null;
    var unserved = a.drops.filter(function (d) { return !d.delivered; });
    if (!unserved.length) return null;
    unserved.sort(function (x,y) { return Math.hypot(x.door[0]-me.x,x.door[1]-me.z) - Math.hypot(y.door[0]-me.x,y.door[1]-me.z); });
    return unserved[0];
  }
  function postArrow(target) {
    var dx = target[0] - me.x, dz = target[1] - me.z, sy = Math.sin(me.yaw), cy = Math.cos(me.yaw);
    var a = Math.atan2(dx * cy - dz * sy, -dx * sy - dz * cy);
    return ARROWS()[((Math.round(a / (TAU / 8)) % 8) + 8) % 8];
  }
  function updatePostSheet() {
    if (!postSheetOpen) return;
    var a = POST.active(), key = a ? a.drops.map(function (d) { return d.label + ':' + (+d.delivered); }).join('|') : 'none';
    if (postSheetLast === key) return;
    postSheetLast = key;
    var body = document.getElementById('post-sheet-list'); body.textContent = '';
    if (!a) { body.textContent = 'NO MAIL ROUTE ASSIGNED'; return; }
    a.streets.forEach(function (street) {
      var title = document.createElement('strong'); title.textContent = street; body.appendChild(title);
      a.drops.filter(function (d) { return d.street === street; }).forEach(function (d) {
        var item = document.createElement('span'); item.className = d.delivered ? 'done' : '';
        item.textContent = (d.delivered ? '✓ ' : '□ ') + d.label;
        body.appendChild(item);
      });
    });
  }
  function postToast(r) { if (r && r.message) toast(r.message, r.ok ? 5 : 4); }
  function postStartShift() {
    if (JOB.on) { toast('POSTMASTER: FINISH YOUR PIZZA SHIFT BEFORE TAKING A POSTAL ROUTE.', 5); return; }
    if (POST.active()) { toast('POSTMASTER: YOU ALREADY HAVE A MAIL ROUTE. DRIVE TO THE BLUE ROUTE MARKER AND PARK.', 5); return; }
    getCity();
    var count = 2 + Math.floor(Math.random() * 3);
    var r = POST.begin(host.city().addr, count); if (!r.ok) { postToast(r); return; }
    // Every new shift starts with the independent postal van at the post office.
    if (POSTVANPARKED) POSTVANPARKED.position.set(93, 0, 110.7);
    if (POSTVANPARKED) POSTVANPARKED.rotation.y = PI;
    postHudLast = ''; postSheetLast = '';
    snd('pickup');
    toast('POSTMASTER: SIGNED ON! ' + r.shift.streets.join(' + ') + ' · ' +
      Math.round(r.shift.durationSeconds / 60) + ' MIN SHIFT · ' + r.shift.drops.length +
      ' ADDRESSES. GET IN THE POSTAL VAN OUT FRONT. YOUR CLOCK STARTS WHEN YOU LEAVE.', 9);
  }
  function postDeliver(a) {
    if (postalMounted) { toast('PARK THE VAN AND WALK THE MAIL TO EACH DOOR.', 4); return; }
    if (!POST.active()) return;
    var r = POST.deliver(a.label);
    if (r.ok) snd('change'); else snd('click');
    postToast(r);
    postHudLast = ''; postSheetLast = '';
    if (r.completed) {
      postalMounted = false; if (POSTVANRIDE) POSTVANRIDE.visible = false;
      hideBeacon(); updateCash();
    }
    syncPostMailTargets();
  }
  function postMount() {
    if (!POST.active()) { toast('POSTAL VAN · EMPLOYEES ONLY. SIGN UP INSIDE THE POST OFFICE.', 4); return; }
    if (postalMounted) return;
    postalMounted = true; resetMopedMotion(); host.setView('third'); snd('door'); updInv();
    toast('POSTAL VAN: W/LEFT CLICK GAS · S/RIGHT CLICK BRAKE · A/D STEER · F PARK · DRIVE TO THE BLUE ROUTE MARKER.', 7);
  }
  function postDismount() {
    if (!postalMounted) return;
    // S10.0.1: check BOTH curb legality and the postal engine's fixed
    // 17-unit route-stage contract before dispatching/saving any van location.
    // Do not use POST.park() as a preflight: it starts the shift clock and
    // can persist an invalid position even when its result is not ok.
    var shift = POST.active();
    if (!shift) {
      // An already-expired shift cannot leave the player stuck mounted.
      postalMounted = false; resetMopedMotion(); host.setView('third'); updInv();
      toast('POSTAL SHIFT ENDED. PRESS R ON FOOT TO RETURN THE VAN TO THE DEPOT.',5);
      return;
    }
    if (!shift.stage || !Array.isArray(shift.stage) || shift.stage.length < 2 ||
        !Number.isFinite(shift.stage[0]) || !Number.isFinite(shift.stage[1])) {
      toast('POSTAL ROUTE MARKER UNAVAILABLE · KEEP DRIVING. NO ROUTE DATA WAS CHANGED.',5);
      return;
    }
    var legal = typeof host.parkingCheck === 'function' ?
      host.parkingCheck('postal', me.x, me.z, me.yaw) : {legal:false,reason:'PARKING_NOT_READY'};
    if (!legal || !legal.legal) {
      toast('NO PARKING HERE · FIND A MARKED STREET SPACE. DO NOT BLOCK DOORS.',5);
      return;
    }
    if (Math.hypot(me.x-shift.stage[0],me.z-shift.stage[1])>17) {
      toast('LEGAL SPACE, BUT TOO FAR FROM YOUR MAIL ROUTE · PARK NEAR THE BLUE MARKER.',5);
      return;
    }
    var r = POST.park(me.x, me.z, me.yaw);
    if (!r || !r.ok) {
      // POST.park() can still fail if the route expired during this action.
      // Only dismount on its explicit success; otherwise keep active drivers
      // mounted with their previous saved job/position state intact.
      if (!POST.active()) {
        postalMounted = false; resetMopedMotion(); host.setView('third'); updInv();
      }
      postToast(r);
      return;
    }
    postalMounted = false; resetMopedMotion(); host.setView('third'); snd('door');
    if (POSTVANPARKED) { POSTVANPARKED.position.set(me.x, 0, me.z); POSTVANPARKED.rotation.y = me.yaw + PI; }
    updInv(); postToast(r);
  }
  function recoverVan() {
    // Non-destructive recovery: do NOT generate a new route, reset delivered
    // addresses, settle salary, or rewrite any player-wallet records.
    if (postalMounted) return {ok:false,reason:'MUST_EXIT_VAN_FIRST'};
    if (!POSTVANPARKED) return {ok:false,reason:'VAN_WORLD_UNAVAILABLE'};
    var a=POST.active(),px=POSTVANPARKED.position.x,pz=POSTVANPARKED.position.z;
    if (!a) {
      // Old completed/expired shifts can leave the van stranded at a door.
      POSTVANPARKED.position.set(93,0,110.7);POSTVANPARKED.rotation.y=PI;
      toast('POSTAL VAN RETURNED TO ITS DEPOT. NO MAIL ROUTE WAS MODIFIED.',4);
      return {ok:true,status:'RETURNED_TO_DEPOT'};
    }
    if (typeof host.parkingCheck !== 'function' ||
        typeof host.parkingRecoverySpot !== 'function')
      return {ok:false,reason:'PARKING_SERVICES_UNAVAILABLE'};
    var yaw=Array.isArray(a.van)&&Number.isFinite(a.van[2])?a.van[2]:0;
    var old=host.parkingCheck('postal',px,pz,yaw);
    // A legal curb spot far from the blue marker is NOT a valid delivery
    // stage and must not be treated as recovered (R035 defect follow-up).
    if (old && old.legal && a.parked &&
        Array.isArray(a.stage) && Number.isFinite(a.stage[0]) &&
        Number.isFinite(a.stage[1]) &&
        Math.hypot(px-a.stage[0],pz-a.stage[1])<=17)
      return {ok:true,status:'ALREADY_LEGAL'};
    var slot=host.parkingRecoverySpot('postal',px,pz,a.stage);
    if (!slot) return {ok:false,reason:'NO_ROUTE_SAFE_RECOVERY_STALL'};
    var result=POST.park(slot.x,slot.z,slot.yaw);
    if (!POST.active()) return {ok:false,reason:'ROUTE_EXPIRED_DURING_RECOVERY'};
    if (!result.ok) return {ok:false,reason:'POSTAL_ROUTE_REJECTED_RECOVERY',message:result.message};
    POSTVANPARKED.position.set(slot.x,0,slot.z);POSTVANPARKED.rotation.y=slot.yaw+PI;
    postHudLast='';postSheetLast='';
    toast('VAN RECOVERED TO A LEGAL SPACE NEAR YOUR ROUTE. DELIVERIES PRESERVED.',5);
    return {ok:true,status:'RECOVERED_NEAR_ROUTE',stall:slot.id,position:[slot.x,slot.z]};
  }
  function postInteractVan() {
    if (postalMounted) return postDismount();
    if (!POST.active()) return recoverVan();
    return postMount();
  }
  function postOfficeDoor() { return { x: 91, z: 115.3 }; }
  function postEnterOffice() {
    if (postalMounted) { toast('PARK THE POSTAL VAN BEFORE ENTERING THE POST OFFICE.', 4); return; }
    enter(getPostOffice(), 7, 8.4, 0, 'CITY POST OFFICE · TALK TO THE POSTMASTER TO SIGN UP FOR A MAIL SHIFT.');
  }
  function makePostalVan(){return globalThis.ConveyorDynamicModels.create("city1-postal-van",{THREE,bx,cyl,PI},[]);}
  function buildPostalOutside(lv) {
    withLevel(lv, function () {
      var d = postOfficeDoor();
      // Reuse a genuine preexisting address; no fake extra city block or road overlap.
      label('CITY POST OFFICE', '#4fc3f7', 6.0, 0.72, d.x, 3.8, d.z + 1.25, true, false);
      label('MAIL · ROUTES · EMPLOYMENT', '#ffffff', 4.0, 0.42, d.x, 3.05, d.z + 1.3, true, false);
      // Blue letter box on the front sidewalk.
      globalThis.ConveyorCommercialModels.create("postal-blue-letterbox",{bx},[]);
      lv.postOfficeIt = { x0: d.x-1.5, x1: d.x+1.5, z0: d.z-1.5, z1: d.z+1.4, aim:[[d.x,1.4,d.z]],
        text: 'F · ENTER THE CITY POST OFFICE', act: postEnterOffice };
      lv.interacts.push(lv.postOfficeIt);
      POSTVANPARKED = makePostalVan(); POSTVANRIDE = makePostalVan();
      var a = POST.active(), v = a ? a.van : [93,110.7,PI];
      POSTVANPARKED.position.set(v[0],0,v[1]); POSTVANPARKED.rotation.y = v[2] + PI;
      POSTVANRIDE.visible = false;
      host.scene().add(POSTVANPARKED); host.scene().add(POSTVANRIDE);
      postVanIt = { x0: 0, x1: 0, z0: 0, z1: 0, text: 'F · POSTAL VAN', act: postInteractVan };
      lv.interacts.push(postVanIt);
      lv.postMailIts = [];
    });
  }
  function getPostOffice() { return POSTOFFICE || (POSTOFFICE = buildPostOffice()); }
  function buildPostOffice() {
    var lv = newLevel({ name: 'CITY POST OFFICE', W: 14, D: 11, fogNear: 18, fogFar: 40 });
    withLevel(lv, function () {
      globalThis.ConveyorCommercialModels.create("postal-interior-shell",{rectXZ,lines},[]);
      block(-0.8,0.35,-0.5,11.5);block(13.65,14.8,-0.5,11.5);
      block(-0.8,14.8,-0.5,0.35);
      block(-0.8,6.0,10.65,11.5);block(8.0,14.8,10.65,11.5);
      bx(10,1.08,1.0,0x1b63ad,7,0,3.2);block(2,12,2.7,3.7);
      bx(10,0.10,1.3,0xd7ebff,7,1.08,3.2);
      label('CITY POST OFFICE', '#4fc3f7',7.8,1.0,7,3.55,0.08,false,true);
      label('POSTMASTER · ROUTE SIGN-UP', '#ffe03a',6.0,0.6,7,2.35,2.67,true,false);
      globalThis.ConveyorCommercialModels.create("postal-sorting-cubbies",{bx},[]);
      globalThis.ConveyorCommercialModels.create("postal-sorting-table",{bx,label},[]);
      var clerk=makeRobot(0x2e8de3); clerk.position.set(7,0,1.75);
      label('POSTMASTER', '#ffffff',1.85,0.33,7,2.3,1.6,true,false);
      lv.interacts.push({x0:4,x1:10,z0:4.2,z1:6.15,aim:[[7,1.4,1.75]],text:'F · SIGN UP FOR A POSTAL SHIFT',act:postStartShift});
      lv.triggers.push({x0:6,x1:8,z0:10.15,z1:11.6,go:function(){
        if (postCool>0) return;postCool=1.3;
        enter(host.city(),91,112.1,PI,'POSTAL VAN IS PARKED OUTSIDE. FOLLOW YOUR ROUTE SHEET [P].');
      }});
      globalThis.ConveyorCommercialModels.create("postal-exit-frame",{rect,lines,label},[]);
    });
    return lv;
  }
  function syncPostMailTargets() {
    if (!host.city() || !host.city().postMailIts) return;
    var a = POST.active();
    if (!a && host.city().postMailIts.length) {
      host.city().postMailIts.forEach(function (it) { var k=host.city().interacts.indexOf(it);if(k>=0)host.city().interacts.splice(k,1); });
      host.city().postMailIts=[];
    }
    if (!a || host.city().postMailIts.length) return;
    host.city().addr.forEach(function (addr) {
      if (addr.label==='324 BANK ST') return; // This building houses the post office.
      var d=addr.door;
      var it={x0:d[0]-1.25,x1:d[0]+1.25,z0:d[1]-1.25,z1:d[1]+1.25, aim:[[d[0],1.4,d[1]]],
        text:'F · MAIL SLOT · '+addr.label,
        act:function(){postDeliver(addr);} };
      host.city().postMailIts.push(it);host.city().interacts.push(it);
    });
  }
  function updatePostalFrame(t, dt) {
    if (!host.city()) return;
    if (postCool>0) postCool-=dt;
    var a = POST.active();
    if (a && a.deadlineAt === null && host.level() !== POSTOFFICE) {
      if (POST.dispatch()) toast('POSTAL SHIFT CLOCK STARTED. '+Math.round(a.durationSeconds/60)+' MINUTES TO DELIVER YOUR MAIL.',5);
    }
    var tick=POST.tick();
    if (tick.expired) {
      if (postalMounted) {postalMounted=false;resetMopedMotion();if(host.level()===host.city())host.setView('first');updInv();}
      if (POSTVANPARKED) POSTVANPARKED.position.set(me.x,0,me.z);
      toast('POSTAL SHIFT OVER! '+tick.receipt.done+'/'+tick.receipt.total+
        ' DELIVERIES · $'+tick.receipt.paid+' PAID. INCOMPLETE MAIL RETURNS TO THE DEPOT.',8);
      hideBeacon(); postHudLast='';postSheetLast='';a=null;
    }
    if (postVanIt && POSTVANPARKED) {
      POSTVANPARKED.visible=!postalMounted;
      var pp=postalMounted&&host.level()===host.city()?me:POSTVANPARKED.position;
      postVanIt.x0=pp.x-1.6;postVanIt.x1=pp.x+1.6;
      postVanIt.z0=pp.z-1.7;postVanIt.z1=pp.z+1.7;
      postVanIt.text=postalMounted?'F · PARK THE POSTAL VAN':a?'F · DRIVE POSTAL VAN':'F · POSTAL EMPLOYEES ONLY';
    }
    if (postalMounted && host.level()!==host.city()) {postalMounted=false;resetMopedMotion();updInv();}
    if (POSTVANRIDE) {
      POSTVANRIDE.visible=postalDriving() && host.view()==='third';
      if (POSTVANRIDE.visible) {POSTVANRIDE.position.set(me.x,0,me.z);POSTVANRIDE.rotation.y=me.yaw+PI;}
    }
    syncPostMailTargets();
    if (!a) { if(postEl)postEl.hidden=true; if(postSheetOpen){postSheetOpen=false;postSheetEl.hidden=true;}return; }
    var done=a.drops.filter(function (d){return d.delivered;}).length;
    var remaining=POST.remaining(), next=postNearest(a), dest=a.parked&&next?next.door:a.stage;
    var d=Math.round(Math.hypot(dest[0]-me.x,dest[1]-me.z));
    var secs=Math.floor(remaining%60), mins=Math.floor(remaining/60);
    var timer=a.deadlineAt===null?'READY':mins+':'+('0'+secs).slice(-2);
    var phase=a.parked?'WALK · FIND THE NUMBERED DOORS':'DRIVE · PARK AT ROUTE MARKER';
    var detail=(a.parked&&next?next.label:'ROUTE START')+' · '+d+' M '+postArrow(dest);
    var line='CITY POST · '+timer+' · '+done+'/'+a.drops.length+' DROPS\n'+
      phase+' · '+detail;
    if (postHudLast!==line) {
      postHudLast=line;
      postEl.querySelector('.p1').textContent='CITY POST OFFICE · '+timer+' · '+done+'/'+a.drops.length+' DROPS';
      postEl.querySelector('.p2').textContent=phase;
      postEl.querySelector('.p3').textContent=detail;
      postEl.hidden=false;
    }
    updatePostSheet();
  }

    function registerWorld() { host.worldSites.registerLegacy('legacy.postal', 30, buildPostalOutside); }
    return Object.freeze({
      engine: POST, registerWorld: registerWorld,
      driving: postalDriving, mounted: function () { return postalMounted; },
      officeDoor: postOfficeDoor, office: function () { return POSTOFFICE; },
      parkedVan: function () { return POSTVANPARKED; }, rideVan: function () { return POSTVANRIDE; },
      vanInteraction: function () { return postVanIt; },
      openSheet: postOpenSheet, enterOffice: postEnterOffice, signUp: postStartShift,
      mount: postMount, park: postDismount, recoverVan: recoverVan, interactVan: postInteractVan,
      deliver: postDeliver, frame: updatePostalFrame,
      syncTargets: syncPostMailTargets,
      inspect: function () { return {active:!!POST.active(),mounted:postalMounted,
        officeReady:!!POSTOFFICE,vanReady:!!POSTVANPARKED,mailSites:host.city()&&host.city().postMailIts?host.city().postMailIts.length:0}; }
    });
  }
  return Object.freeze({ API_MAJOR: 1, create: create });
});
