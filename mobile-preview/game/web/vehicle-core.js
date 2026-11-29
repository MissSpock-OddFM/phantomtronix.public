/* Conveyor Club Shared Vehicle Core, API v1 - S07.
 * Vehicle dynamics, mouse steering, model, headlights, brake and indicators.
 * Inert until host calls registerWorld()/step()/frame(); no save-key mutation.
 * Moped company access remains checked against independent pizza employment.
 * Does not claim legacy geometry can be hot-unloaded while mounted.
 */
(function(root,factory){
  'use strict';
  var api=factory();
  if(typeof module==='object' && module.exports) module.exports=api;
  if(root) root.ConveyorVehicleCore=api;
})(typeof globalThis==='object'?globalThis:this,function(){
  'use strict';
  function create(host) {
    if(!host || !host.THREE || !host.worldSites || !host.player ||
       !host.keys || !host.inSolid || !host.carAt || !host.job || !host.city)
      throw new Error('Vehicle core requires host scene, player, input, collision, and jobs');
    var THREE=host.THREE, PI=host.PI;
    // Preserved V27.5 vehicle handling, constants and collision response. Unlike walking, a vehicle cannot strafe:
  // WASD mean throttle/brake/handlebars with velocity and steering inertia.
    var mopedMotion = { speed: 0, steer: 0 };
    var mopedMouse = { throttle: false, brake: false, steer: 0, anchorX: null };
    function resetMopedPointer() {
    mopedMouse.throttle = false; mopedMouse.brake = false;
    mopedMouse.steer = 0; mopedMouse.anchorX = null;
  }
    function resetMopedMotion() {
    mopedMotion.speed = 0; mopedMotion.steer = 0; resetMopedPointer();
  }
    function rideStep(dt) {
      var keys = host.keys(), me = host.player(), inSolid = host.inSolid, carAt = host.carAt;
      var moving = false;
    var gas = !!(keys['w'] || keys['arrowup'] || mopedMouse.throttle);
    var brake = !!(keys['s'] || keys['arrowdown'] || mopedMouse.brake);
    var steer = (keys['a'] || keys['arrowleft'] ? 1 : 0) - (keys['d'] || keys['arrowright'] ? 1 : 0);
    steer = Math.max(-1, Math.min(1, steer + mopedMouse.steer));
    var v = mopedMotion.speed, max = keys['shift'] ? 15 : 10.5;
    // S brakes forward to zero; holding S from a standstill permits slow reverse.
    if (gas && !brake) v = Math.min(max, v + (v < 0 ? 8.5 : 4.0) * dt);
    else if (brake && !gas) v = Math.max(-2.5, v - (v > 0 ? 9.0 : 2.0) * dt);
    else if (v > 0) v = Math.max(0, v - 2.3 * dt);
    else if (v < 0) v = Math.min(0, v + 3.3 * dt);
    // SHIFT released: ease down to the regular cruise limit rather than snapping speed.
    if (v > max) v = Math.max(max, v - 3.5 * dt);
    // Steering smoothing affects yaw only when rolling; it never translates sideways.
    mopedMotion.steer += (steer - mopedMotion.steer) * Math.min(1, dt * 7);
    var prevYaw = me.yaw;
    var speedFraction = Math.min(1, Math.abs(v) / 7);
    me.yaw += mopedMotion.steer * Math.sign(v) * (0.92 * speedFraction) * dt;
    var distance = v * dt;
    var dx = -Math.sin(me.yaw) * distance, dz = -Math.cos(me.yaw) * distance;
    // Moped is a single body: no sliding independently along x and z on impact.
    var nx = me.x + dx, nz = me.z + dz;
    if (!inSolid(nx, nz, 0.42) && !carAt(nx, nz, 0.42)) {
      me.x = nx; me.z = nz;
    } else {
      mopedMotion.speed = 0; moving = false; host.setMoving(false); me.yaw = prevYaw;
      return;
    }
    mopedMotion.speed = v;
    moving = Math.abs(v) > 0.08; host.setMoving(moving);
    // No pedestrian footstep bob or walking sounds while riding.
  }
    function mopedParts(g){return globalThis.ConveyorDynamicModels.create("city1-parked-moped",{host,PI},[g]);}
    // --- the moped: a ride for deliveries, drawn under you in third person and as handlebars in first person ---
  var MOPED = null, BARS = null, MOPED_LIGHTS = null;
  // L operates the moped's headlight while riding, independently of day/night.
  // Reset to OFF on each mount (and on dismount/end shift).
  var mopedHeadlightOn = false;
  function makeMopedLens(parent, x, y, z, w, h, d, color) {
    // Independent of the chosen art renderer: actual luminous lenses in every style.
    var mat = new THREE.MeshBasicMaterial({ color: color, fog: false });
    var mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z); parent.add(mesh); return mesh;
  }
  function makeMopedLightRig(g, world) {
    var rear = makeMopedLens(g, 0, 0.68, -0.84, 0.28, 0.14, 0.055, 0x701010);
    var front = makeMopedLens(g, 0, 0.92, 0.87, 0.20, 0.16, 0.06, 0x5e5140);
    var left = [], right = [];
    [-0.79, 0.80].forEach(function (z) {
      // The bike model's local +Z points forward (world model rotates yaw + PI).
      // Thus its physical LEFT is local +X and RIGHT is local -X.
      left.push(makeMopedLens(g, 0.34, 0.69, z, 0.12, 0.12, 0.065, 0x39210a));
      right.push(makeMopedLens(g, -0.34, 0.69, z, 0.12, 0.12, 0.065, 0x39210a));
    });
    // Separate scene-level light group stays active in first-person view when the
    // bike model is hidden. A translucent road pool also illuminates unlit/voxel art.
    var beamRig = new THREE.Group(), geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([
      -0.20, 0.045, 0.85, -2.10, 0.045, 9.0, 2.10, 0.045, 9.0
    ], 3));
    var beamMat = new THREE.MeshBasicMaterial({
      color: 0xffedb1, transparent: true, opacity: 0.14, depthWrite: false,
      side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false
    });
    var roadPool = new THREE.Mesh(geometry, beamMat);
    roadPool.renderOrder = 2; beamRig.add(roadPool);
    var spot = new THREE.SpotLight(0xffeed1, 1.25, 14, 0.42, 0.65, 1.7);
    spot.position.set(0, 0.93, 0.85);
    var target = new THREE.Object3D();
    target.position.set(0, 0.04, 8.5);
    beamRig.add(spot); beamRig.add(target); spot.target = target;
    beamRig.visible = false; world.add(beamRig);
    return { rear: rear, front: front, left: left, right: right,
      beam: beamRig, roadPool: roadPool, spot: spot };
  }
    function updateMopedLights(t, riding) {
      var keys = host.keys(), me = host.player(), dayLight = host.dayLight();
    var L = MOPED_LIGHTS;
    if (!L) return;
    var night = Math.max(0, Math.min(1, (0.62 - dayLight) / 0.42));
    var braking = riding && !!(keys['s'] || keys['arrowdown'] || mopedMouse.brake);
    L.rear.material.color.setHex(braking ? 0xff1919 : night > 0.12 ? 0x8c151b : 0x42090d);
    L.front.material.color.setHex(riding && mopedHeadlightOn ? 0xfff6c8 : 0x665443);
    var blink = (Math.floor(t * 2.7) % 2) === 0;
    var leftOn = riding && mopedMotion.steer > 0.12 && blink;
    var rightOn = riding && mopedMotion.steer < -0.12 && blink;
    L.left.forEach(function (mesh) { mesh.material.color.setHex(leftOn ? 0xffac16 : 0x39210a); });
    L.right.forEach(function (mesh) { mesh.material.color.setHex(rightOn ? 0xffac16 : 0x39210a); });
    L.beam.visible = riding && mopedHeadlightOn;
    if (L.beam.visible) {
      L.beam.position.set(me.x, 0, me.z);
      L.beam.rotation.y = me.yaw + PI;
      L.roadPool.material.opacity = 0.16;
      L.spot.intensity = 1.4;
    }
  }
    function buildMoped(lv) {
      var withLevel = host.withLevel, cyl = host.cylinder, bx = host.box,
          unlit = host.unlit, mk = host.mk, circ = host.circ;
      var camera = host.camera();
    withLevel(lv, function () {
      var scene = host.scene(), g = new THREE.Group();
      globalThis.ConveyorDynamicModels.create("city1-riding-moped-body",{bx,cyl,unlit,PI},[g]);
      MOPED_LIGHTS = makeMopedLightRig(g, scene);
      g.visible = false; scene.add(g); MOPED = g;
      var bp = [];
      bp.push(-0.36, 0, 0, 0.36, 0, 0, -0.36, 0, 0, -0.42, 0.03, 0.05, 0.36, 0, 0, 0.42, 0.03, 0.05, -0.05, -0.05, 0.02, 0.05, -0.05, 0.02);
      circ(bp, 0, -0.09, 0.0, 0.07, 12); circ(bp, -0.4, 0.14, 0.04, 0.05, 8); circ(bp, 0.4, 0.14, 0.04, 0.05, 8);
      bp.push(-0.36, 0.0, 0, -0.4, 0.1, 0.04, 0.36, 0.0, 0, 0.4, 0.1, 0.04);
      BARS = new THREE.LineSegments(mk(bp), new THREE.LineBasicMaterial({ color: 0xb0b0d0, fog: false })); BARS.position.set(0, -0.48, -0.62); BARS.visible = false;
      camera.add(BARS);
    });
  }
    function mountMoped() {
      var JOB = host.job(), toast = host.toast, snd = host.sound, updInv = host.updateInventory;
    if (JOB.fired) { toast('MOPED ACCESS REVOKED. NAPOLEON FIRED YOU FOR A MISSED DELIVERY.', 4); return; }
    if (!JOB.on) { toast('THE MOPED IS FOR DRIVERS. TALK TO NAPOLEON FIRST, THEN HOP ON.', 4); return; }
    JOB.mounted = true; mopedHeadlightOn = false; resetMopedMotion(); host.setView('third'); snd('door'); updInv();
    toast('MOPED: W OR LEFT CLICK = GAS · S OR RIGHT CLICK = BRAKE · A/D OR MOUSE DRAG = STEER · SHIFT = FASTER · L = HEADLIGHT (OFF) · F = PARK.', 7);
  }
    function dismountMoped() {
      var JOB = host.job(), CITY = host.city(), me = host.player(), PI = host.PI;
      var toast = host.toast, snd = host.sound, updInv = host.updateInventory;
    // S10.0: a mounted moped cannot simply be dropped across a delivery door.
    // Refusal preserves mounted state, momentum and all active player-job saves.
    var permit = typeof host.parkingCheck === 'function' ?
      host.parkingCheck('moped', me.x, me.z, me.yaw) : {legal:true};
    if (!permit || !permit.legal) {
      toast('NO MOPED PARKING HERE · FIND A MARKED CURB SPACE, AWAY FROM DOORS.',5);
      return;
    }
    JOB.mounted = false; mopedHeadlightOn = false; resetMopedMotion(); host.setView(JOB.on ? 'third' : 'first'); snd('door'); updInv();
    if (CITY.parkedMoped) { CITY.parkedMoped.position.set(me.x, 0, me.z); CITY.parkedMoped.rotation.y = me.yaw + PI; }
    toast('MOPED PARKED IN A MARKED SPACE. PRESS F NEXT TO IT TO RIDE AGAIN.', 3);
  }

    function isRiding(){var j=host.job();return !!(j&&j.on&&j.mounted&&host.city()&&host.level()===host.city());}
    function pointerDown(button,x){if(button===0)mopedMouse.throttle=true;
      else if(button===2)mopedMouse.brake=true;else return false;
      if(mopedMouse.anchorX===null)mopedMouse.anchorX=x;return true;}
    function pointerUp(button){if(button===0)mopedMouse.throttle=false;
      if(button===2)mopedMouse.brake=false;
      if(!mopedMouse.throttle&&!mopedMouse.brake){mopedMouse.anchorX=null;mopedMouse.steer=0;}}
    function pointerSteer(x){if(mopedMouse.anchorX!==null)
      mopedMouse.steer=Math.max(-1,Math.min(1,(mopedMouse.anchorX-x)/100));}
    function frame(t,dt){
      var CITY=host.city();if(!CITY)return;
      var level=host.level(), me=host.player(), JOB=host.job(),
          view=host.view(), avatar=host.avatar(), camera=host.camera(),
          moving=host.moving();
      // the moped: parked by the shop (or where you last got off); F next to it to ride, F while riding to get off
    var mi = CITY.mopedIt, pmk = CITY.parkedMoped;
    if (pmk) pmk.visible = !JOB.mounted;
    if (mi && pmk) {
      if (JOB.mounted && level === CITY) { mi.x0 = me.x - 1.2; mi.x1 = me.x + 1.2; mi.z0 = me.z - 1.2; mi.z1 = me.z + 1.2; mi.text = 'F · GET OFF THE MOPED'; }
      else { var q = pmk.position; mi.x0 = q.x - 1.2; mi.x1 = q.x + 1.2; mi.z0 = q.z - 1.2; mi.z1 = q.z + 0.4; mi.text = JOB.fired ? 'F · MOPED ACCESS REVOKED' : JOB.on ? 'F · RIDE THE MOPED' : 'F · THE MOPED · ON SHIFT ONLY'; }
    }
    if (JOB.mounted && level !== CITY) { JOB.mounted = false; mopedHeadlightOn = false; resetMopedMotion(); updInv(); }
    // the moped under you, or the handlebars in front of you
    var ride = isRiding();
    if (MOPED) {
      MOPED.visible = ride && view === 'third';
      // lean into turns: tilt grows with turning rate and speed, eased so it swings rather than snaps
      var rate = (me.yaw - (JOB.lastYaw === undefined ? me.yaw : JOB.lastYaw)) / Math.max(dt, 0.001);
      JOB.lastYaw = me.yaw;
      var spd = ride ? Math.abs(mopedMotion.speed) : 0, want = ride ? -Math.max(-0.5, Math.min(0.5, rate * spd * 0.035)) : 0;
      JOB.lean = (JOB.lean || 0) + (want - (JOB.lean || 0)) * Math.min(1, dt * 6);
      if (MOPED.visible) { MOPED.position.set(me.x, 0, me.z); MOPED.rotation.y = me.yaw + PI; MOPED.rotation.z = JOB.lean + Math.sin(t * 20) * (moving ? 0.01 : 0.003); }
      updateMopedLights(t, ride);
      // the rider leans with the bike: they turn about the same point on the ground, seat height 0.42
      if (avatar && avatar.userData.box) {
        avatar.userData.box.visible = !!JOB.on && !isRiding();
        if (JOB.on && !MOPED.visible && view === 'third') avatar.userData.arms.forEach(function (a) { a.rotation.x = -1.0; a.rotation.z = (a.userData.side || 1) * 0.12; });
      }
      if (avatar) {
        if (MOPED.visible) {
          var L = JOB.lean || 0, th = me.yaw + PI, hs = 0.42, sn = Math.sin(L);
          avatar.position.x += -hs * sn * Math.cos(th); avatar.position.z += hs * sn * Math.sin(th);
          avatar.position.y = hs * Math.cos(L); avatar.rotation.z = L;
        } else avatar.rotation.z = 0;
      }
      if (camera.parent !== level.scene) level.scene.add(camera);
      BARS.visible = ride && view !== 'third';
      if (BARS.visible) BARS.rotation.z = Math.sin(t * 2.2) * 0.02;
    }
    }
    function registerWorld(){host.worldSites().registerLegacy('legacy.moped',20,buildMoped);}
    function resetVisuals(){if(isRiding())throw new Error('Cannot clear vehicle while mounted');
      if(MOPED)MOPED.visible=false;
      if(BARS)BARS.visible=false;
      if(MOPED_LIGHTS)MOPED_LIGHTS.beam.visible=false;
      resetMopedMotion();mopedHeadlightOn=false;}
    function inspect(){return {speed:mopedMotion.speed,steer:mopedMotion.steer,
      headlight:mopedHeadlightOn,mounted:isRiding(),model:!!MOPED};}
    return Object.freeze({API_MAJOR:1,registerWorld:registerWorld,isRiding:isRiding,
      step:rideStep,reset:resetMopedMotion,resetPointer:resetMopedPointer,
      pointerDown:pointerDown,pointerUp:pointerUp,pointerSteer:pointerSteer,
      headlight:function(){return mopedHeadlightOn;},lightsOff:function(){mopedHeadlightOn=false;},
      toggleHeadlight:function(){mopedHeadlightOn=!mopedHeadlightOn;return mopedHeadlightOn;},
      mount:mountMoped,dismount:dismountMoped,parts:mopedParts,build:buildMoped,
      frame:frame,speed:function(){return mopedMotion.speed;},
      model:function(){return MOPED;},resetVisuals:resetVisuals,inspect:inspect});
  }
  return Object.freeze({API_MAJOR:1,create:create});
});
