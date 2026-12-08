(function () {
  var PI = Math.PI, TAU = PI * 2, W = 34, D = 21;
  // Segment 02: shared money, save namespaces, and per-employer status.
  // The module registry owns the service handles; legacy jobs remain in app.js for later extraction.
  var finance = window.ConveyorFinance.create();
  window.ConveyorModules.provide('wallet', finance.wallet);
  window.ConveyorModules.provide('employment', finance.employment);
  window.ConveyorModules.provide('saves', finance.saves);
  // R028: stable resident registry and district policies, independent of jobs and saves.
  var population = window.ConveyorPopulationCore.create({ storage: (function () {
    try { return localStorage; } catch (ignored) { return null; }
  })() });
  window.ConveyorModules.provide('world.population', population);
  // S09.8: addressed commercial directory; independent from jobs, payroll and housing.
  var businesses = window.ConveyorBusinessCore.create();
  window.ConveyorModules.provide('world.businesses', businesses);
  // S09.9 NPC careers are independent of player wallet and employment.
  var npcStorage = null;
  try { npcStorage = localStorage; } catch (ignored) { /* locked storage */ }
  var humanLife = window.ConveyorHumanLifeCore.create({
    population:population,businesses:businesses,storage:npcStorage
  });
  var humanCalendar = window.ConveyorHumanLifeCore.createClock({
    storage:npcStorage,initialHour:18
  });
  window.ConveyorModules.provide('world.human-life',humanLife);
  window.ConveyorModules.provide('world.human-calendar',humanCalendar);
  // R032 hardening: scene-proxy continuity belongs to its own pure adapter.
  var residentPresence = window.ConveyorResidentPresenceCore.create();
  window.ConveyorModules.provide('world.resident-presence',residentPresence);
  // S10.0: independent road/lot parking rules and leisure district geometry.
  var parking = window.ConveyorParkingCore.create();
  var amusementPark = window.ConveyorAmusementParkCore.create();
  window.ConveyorModules.provide('world.parking',parking);
  window.ConveyorModules.provide('world.amusement-park',amusementPark);
  var popSlots = { club: [], 'club-lot': [], 'edsel-yard': [], 'edsel-service': [],
    'city-human': [], 'city-stranger': [], graveyard: [] };
  var popHour = -1, popSceneSignature = '';
  // Live actor footprints are separate from static navigation walls. Registration
  // follows the model's scene and remains valid through style and visibility changes.
  var actorBodies = new WeakMap();
  function registerActor(scene,g,radius){
    var bodies=actorBodies.get(scene);if(!bodies){bodies=new Map();actorBodies.set(scene,bodies);}
    bodies.set(g,radius);return g;
  }
  function actorVisible(scene,g){
    for(var o=g;o;o=o.parent){if(!o.visible)return false;if(o===scene)return true;}
    return false;
  }
  function circleStepClear(x,z,nx,nz,cx,cz,r){
    var ax=x-cx,az=z-cz,dx=nx-x,dz=nz-z,rr=r*r,before=ax*ax+az*az;
    var after=(ax+dx)*(ax+dx)+(az+dz)*(az+dz);
    // A population refresh can reveal a bot at an occupied point: allow escape,
    // never allow a deeper overlap or crossing the centre on the way out.
    if(before<rr-1e-8)return after>before+1e-8 && ax*dx+az*dz>=-1e-8;
    var len=dx*dx+dz*dz,u=len?Math.max(0,Math.min(1,-(ax*dx+az*dz)/len)):0;
    return (ax+u*dx)*(ax+u*dx)+(az+u*dz)*(az+u*dz)>=rr-1e-8;
  }
  function actorStepClear(lv,x,z,nx,nz,r,ignore){
    var bodies=actorBodies.get(lv.scene);if(!bodies)return true;
    for(var [g,bodyR] of bodies){
      if(g===ignore||!actorVisible(lv.scene,g))continue;
      var p=g.position;
      if(p.y>1.5||p.y<-.7)continue; // do not collide with actors on another elevation
      if(!circleStepClear(x,z,nx,nz,p.x,p.z,r+bodyR))return false;
    }return true;
  }
  function clearOfPlayer(lv,x,z,nx,nz,r){
    return level!==lv||!me||vehicleOn()||impactCore.active()||circleStepClear(x,z,nx,nz,me.x,me.z,r+.32);
  }

  // Snapshot moving obstacles for short-lived route plans, not static wall geometry.
  function navigationBodies(lv,ignore){
    var result=[],bodies=actorBodies.get(lv.scene);
    if(bodies)for(var [g,r] of bodies)if(g!==ignore&&actorVisible(lv.scene,g)&&g.position.y<=1.5&&g.position.y>=-.7)result.push([g.position.x,g.position.z,r]);
    if(level===lv&&me&&!vehicleOn()&&!impactCore.active())result.push([me.x,me.z,.32]);
    return result;
  }
  function popTrack(g, group) {
    if (!popSlots[group]) throw new Error('Unknown population visual group ' + group);
    popSlots[group].push(g);
    if(group==='city-human'||group==='city-stranger')registerActor(g.parent,g,.40);
    return g;
  }
  function popRefresh(hour, dayIndex) {
    var h = ((hour % 24) + 24) % 24;
    dayIndex = dayIndex || 0;
    // Existing underground monsters stay in their level, but cannot emerge during daylight.
    if (level && level.zombies) level.zombies.forEach(function (z) { z.g.visible = population.isNight(h); });
    var key = Math.floor(h * 2), sig = (CITY ? 'city' : '') +
      (GY ? 'graveyard' : '') + ':day' + dayIndex;
    if (popHour === key && popSceneSignature === sig) return;
    popHour = key; popSceneSignature = sig;
    [
      ['club','club','bot'], ['club-lot','club-lot','bot'], ['edsel-yard','edsel-yard','bot'],
      ['edsel-service','edsel-yard','service'],
      ['city-human','city','human'], ['city-stranger','city','stranger']
    ].forEach(function (rule) {
      var group = rule[0], models = popSlots[group];
      var isNamedCityHuman = group === 'city-human';
      var lifeReady = humanLife.summary().ok;
      var people = isNamedCityHuman ?
        (lifeReady ?
          residentPresence.reconcile(humanLife.street(h,dayIndex,78),models.length) :
          residentPresence.reconcile([],models.length)) :
        population.select(rule[1],h,models.length,rule[2]);
      // A visiting resident owns their original street mesh until they walk back out.
      var visiting=group==='city-human'||group==='city-stranger'?new Set():new Set(popSlots['club-lot'].filter(g=>g.userData.dinerVisit||g.userData.rainManaged).map(g=>g.userData.residentId));
      var available=people.filter(r=>!r||!visiting.has(r.residentId||r.id));
      models.forEach(function (g,i) {
        if(g.userData.dinerVisit||g.userData.rainManaged)return;
        var resident = available.shift() || null;
        g.userData = g.userData || {};
        g.userData.residentId = resident ? (resident.residentId || resident.id) : null;
        g.userData.npcActivity = isNamedCityHuman && resident ? resident.activity : null;
        g.visible = !!resident;
      });
    });
  }
  function popGreetTargets(){
    var groups=level===club?['club']:level===lot?['club-lot','edsel-yard','edsel-service']:
      (CITY&&level===CITY)?['city-human','city-stranger']:[];
    var targets=[];
    groups.forEach(function(name){popSlots[name].forEach(function(g){
      if(!g.visible||!g.userData||!g.userData.residentId||Math.hypot(me.x-g.position.x,me.z-g.position.z)>1.5)return;
      var id=g.userData.residentId;
      targets.push({key:'resident:'+id,aim:[[g.position.x,g.position.y+1.35,g.position.z]],text:'F · GREET '+id.toUpperCase(),act:function(){
        var was=population.memory(id).meets;
        if(population.remember(id,'Greeted in '+level.name))toast(was?id.toUpperCase()+' REMEMBERS YOU. ('+(was+1)+' MEETINGS)':'YOU MET '+id.toUpperCase()+'. THEY WILL REMEMBER.',3);
        else toast('A STRANGER NODS HELLO.',2);
      }});
    });});return targets;
  }

  // S09: GPU renderer/camera/resize/pixel pipeline owned by render-core.js.
  var renderCore = window.ConveyorRenderCore.create({THREE:THREE,document:document});
  window.ConveyorModules.provide('engine.renderer',renderCore);
  var camera=renderCore.camera, renderer=renderCore.renderer, canvas=renderCore.canvas;
  function applySize(){return renderCore.resize();}

  // ---------- materials: plain glowing lines, and lit lines for dark levels ----------
  var buildDark = false, buildMin = 0;
  var U = {
    uLamps: { value: [] }, uLampI: { value: [] }, uLampN: { value: 0 },
    uPlayer: { value: new THREE.Vector3() }, uCandle: { value: 0 }, uFlash: { value: 0 },
    uDir: { value: new THREE.Vector3(0, 0, -1) }, uBase: { value: 0.24 }, uDay: { value: 0 }
  };
  for (var li = 0; li < 12; li++) { U.uLamps.value.push(new THREE.Vector4(0, 0, 0, 1)); U.uLampI.value.push(0); }
  var LIT_VS = 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
  var LIT_FS = [
    'uniform vec3 uColor; uniform float uMin;',
    'uniform vec4 uLamps[12]; uniform float uLampI[12]; uniform int uLampN;',
    'uniform vec3 uPlayer; uniform float uCandle; uniform float uFlash; uniform vec3 uDir; uniform float uBase; uniform float uDay;',
    'varying vec3 vW;',
    'void main(){',
    '  vec3 d = vW - uPlayer; float dist = length(d); float L = uMin * (1.0 - smoothstep(10.0, 24.0, dist));',
    '  L += uBase * (1.0 - smoothstep(0.5, 1.9, dist));',
    '  if (uCandle > 0.0) L += 1.0 - smoothstep(uCandle * 0.35, uCandle, dist);',
    '  if (uFlash > 0.0) { float c = dot(d / max(dist, 0.001), uDir); L += 1.25 * smoothstep(0.83, 0.95, c) * (1.0 - smoothstep(uFlash * 0.4, uFlash, dist)); }',
    '  for (int i = 0; i < 12; i++) { if (i >= uLampN) break; float ld = length(vW.xz - uLamps[i].xz); L += uLampI[i] * (1.0 - smoothstep(uLamps[i].w * 0.25, uLamps[i].w, ld)); }',
    '  L = max(L, uDay * (1.0 - smoothstep(48.0, 80.0, dist)));',
    '  L = clamp(L, 0.0, 1.0); if (L < 0.015) discard;',
    '  gl_FragColor = vec4(uColor * L, 1.0);',
    '}'].join('\n');
  var litCache = {};
  function litMat(c, min) {
    var k = c + ':' + (min || 0);
    if (!litCache[k]) litCache[k] = new THREE.ShaderMaterial({ vertexShader: LIT_VS, fragmentShader: LIT_FS,
      uniforms: Object.assign({ uColor: { value: new THREE.Color(c) }, uMin: { value: min || 0 } }, U) });
    return litCache[k];
  }
  var lm = {};
  function lineMat(c) { if (buildDark) return litMat(c, buildMin); return lm[c] || (lm[c] = new THREE.LineBasicMaterial({ color: c })); }
  function unlit(fn) { var p = buildDark, pe = emissive; buildDark = false; emissive = true; fn(); buildDark = p; emissive = pe; }

  // ---------- geometry helpers ----------
  var HIDE = new THREE.MeshBasicMaterial({ color: 0x000000, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  // ---------- styles: every solid keeps its neon edge lines and can wear four looks. WORLD and PEOPLE are chosen separately. ----------
  var KM = { neon: 1, low: 1, toon: 1, pixel: 1 }, KMAP = { neon: 'neon', low: 'lowpoly', toon: 'toon', pixel: 'toon' };
  var ST = { world: 'low', people: 'low' }, catNow = 'world', lpMats = {}, emissive = false;
  // a #name on the link picks the look: #neon (or #vector), #lowpoly, #toon
  var HM = { neon: ['neon', 'neon'], vector: ['neon', 'neon'], lowpoly: ['low', 'low'], low: ['low', 'low'], toon: ['toon', 'toon'], '8bit': ['pixel', 'toon'], pixel: ['pixel', 'toon'] };
  function hashStyle() { return HM[(location.hash || '').replace('#', '').toLowerCase()] || null; }
  if (hashStyle()) { ST.world = hashStyle()[0]; ST.people = hashStyle()[1]; }
  CharKit.setStyle(KMAP[ST.people]);
  var INVIS = new THREE.MeshBasicMaterial({ visible: false });
  var OUTL = new THREE.LineBasicMaterial({ color: 0x120a26 });
  var GRAD = new THREE.DataTexture(new Uint8Array([105, 185, 255]), 3, 1, THREE.LuminanceFormat); GRAD.minFilter = GRAD.magFilter = THREE.NearestFilter; GRAD.needsUpdate = true;
  var SH = 'vec3 n = normalize(cross(dFdx(vW), dFdy(vW))); float sh = 0.58 + 0.42 * max(dot(n, normalize(vec3(0.4, 0.9, 0.5))), 0.0); gl_FragColor = vec4(uColor * L * sh * 0.72, 1.0);';
  var LP_FS = LIT_FS.replace('gl_FragColor = vec4(uColor * L, 1.0);', SH);
  var TN_FS = LIT_FS.replace('gl_FragColor = vec4(uColor * L, 1.0);', SH.replace('gl_FragColor', 'sh = floor(sh * 3.0 + 0.35) / 3.0 + 0.12; gl_FragColor'));
  // voxel look for big surfaces: a world-space grid of 0.5 m blocks with seams and per-block brightness, drawn on the existing faces
  var GRID = 'float h3(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 45.164))) * 43758.5453); }\n';
  var GRIDC = 'vec3 n = normalize(cross(dFdx(vW), dFdy(vW))); vec3 an = abs(n); vec3 q = vW / 0.5; vec3 f = abs(fract(q) - 0.5);' +
    ' float e = an.x > 0.5 ? max(f.y, f.z) : (an.y > 0.5 ? max(f.x, f.z) : max(f.x, f.y)); float seam = smoothstep(0.38, 0.5, e); vec3 id = floor(q - n * 0.02);' +
    ' float sh = 0.58 + 0.42 * max(dot(n, normalize(vec3(0.4, 0.9, 0.5))), 0.0); vec3 col = uColor * sh * (0.88 + 0.12 * h3(id)) * (1.0 - 0.5 * seam);';
  var GRID_FS_D = LIT_FS.replace('void main(){', GRID + 'void main(){').replace('gl_FragColor = vec4(uColor * L, 1.0);', GRIDC + ' gl_FragColor = vec4(col * L * 0.72, 1.0);');
  var GRID_FS_L = 'uniform vec3 uColor; uniform vec2 uFog; varying vec3 vW;\n' + GRID + 'void main(){ ' + GRIDC + ' float fg = 1.0 - smoothstep(uFog.x, uFog.y, length(vW - cameraPosition)); gl_FragColor = vec4(col * fg, 1.0); }';
  if (LP_FS === LIT_FS || TN_FS === LIT_FS || GRID_FS_D === LIT_FS) throw new Error('style shader patch missed');
  var RIM = 'float rim = smoothstep(0.52, 0.82, pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 2.2)); outgoingLight += diffuseColor.rgb * rim * 0.32; gl_FragColor = vec4( outgoingLight, diffuseColor.a );';
  var VS_I = 'varying vec3 vW; void main(){ vec4 p = vec4(position, 1.0);\n#ifdef USE_INSTANCING\n p = instanceMatrix * p;\n#endif\n vec4 w = modelMatrix * p; vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
  var VPH = new THREE.MeshPhongMaterial({ color: 0xffffff, flatShading: true, shininess: 4 });
  function colorOf(m) { return m.color ? m.color.getHex() : (m.uniforms && m.uniforms.uColor ? m.uniforms.uColor.value.getHex() : 0xffffff); }
  function mkMat(kind, c, fogOff, dark, min, em, fog) {
    var k = [kind, c, fogOff ? 1 : 0, dark ? 'd' + min : 'l', em ? 'e' : '', fog ? fog.near + '-' + fog.far : ''].join(':'), m;
    if (lpMats[k]) return lpMats[k];
    if (em) m = new THREE.MeshBasicMaterial({ color: c });
    else if (dark) m = new THREE.ShaderMaterial({ vertexShader: LIT_VS, fragmentShader: kind === 'toon' ? TN_FS : kind === 'vox' ? GRID_FS_D : LP_FS, extensions: { derivatives: true },
      uniforms: Object.assign({ uColor: { value: new THREE.Color(c) }, uMin: { value: min } }, U) });
    else if (kind === 'toon') { m = new THREE.MeshToonMaterial({ color: c, gradientMap: GRAD, side: THREE.DoubleSide, fog: !fogOff });
      m.onBeforeCompile = function (sh) { sh.fragmentShader = sh.fragmentShader.replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', RIM); }; }
    else if (kind === 'vox') m = new THREE.ShaderMaterial({ vertexShader: LIT_VS, fragmentShader: GRID_FS_L, extensions: { derivatives: true },
      uniforms: { uColor: { value: new THREE.Color(c) }, uFog: { value: new THREE.Vector2(fogOff || !fog ? 1e6 : fog.near, fogOff || !fog ? 2e6 : fog.far) } } });
    else m = new THREE.MeshPhongMaterial({ color: c, flatShading: true, shininess: 6, specular: 0x0a0a0a, side: THREE.DoubleSide, fog: !fogOff });
    return (lpMats[k] = m);
  }
  function voxMat(u) {    // material for true voxels (people): instanced, lit by the scene or by the darkness shader
    if (!u.dark) return VPH;
    var k = 'vi:' + u.color + ':' + u.min; if (lpMats[k]) return lpMats[k];
    return (lpMats[k] = new THREE.ShaderMaterial({ vertexShader: VS_I, fragmentShader: LP_FS, extensions: { derivatives: true },
      uniforms: Object.assign({ uColor: { value: new THREE.Color(u.color) }, uMin: { value: u.min } }, U) }));
  }
  // toon outline: a slightly larger dark copy drawn from the back faces only, so the dark shows as a thick silhouette line
  var HULL = {};
  function hullMat(u) {
    var k = u.dark ? 'hd:' + u.min : u.fogOff ? 'hn' : 'hl'; if (HULL[k]) return HULL[k];
    return (HULL[k] = u.dark ? new THREE.ShaderMaterial({ vertexShader: LIT_VS, fragmentShader: LIT_FS, side: THREE.BackSide,
      uniforms: Object.assign({ uColor: { value: new THREE.Color(0x4a3a96) }, uMin: { value: u.min } }, U) })
      : new THREE.MeshBasicMaterial({ color: 0x0b0716, side: THREE.BackSide, fog: !u.fogOff }));
  }
  function hullFor(m, u) {
    if (!u.hull) {
      var g = m.geometry; if (!g.boundingBox) g.computeBoundingBox();
      var sz = g.boundingBox.getSize(new THREE.Vector3()), c = g.boundingBox.getCenter(new THREE.Vector3()), t = u.cat === 'people' ? 0.034 : 0.06;
      var sx = Math.min(1.7, 1 + 2 * t / Math.max(sz.x, 0.02)), sy = Math.min(1.7, 1 + 2 * t / Math.max(sz.y, 0.02)), sz2 = Math.min(1.7, 1 + 2 * t / Math.max(sz.z, 0.02));
      var h = new THREE.Mesh(g, hullMat(u)); h.scale.set(sx, sy, sz2); h.position.set(c.x * (1 - sx), c.y * (1 - sy), c.z * (1 - sz2));
      u.hull = h; m.add(h);
    }
    return u.hull;
  }
  // S09: optional 8-bit pixel pipeline is independent of world materials.
  function draw(sc){return renderCore.render(sc,ST.world==='pixel');}
  function applyStyle(m) {
    var u = m.userData, st = ST[u.cat], ed = u.ed;
    if (st === 'pixel') st = 'toon';   // 8-bit uses the toon materials; the pixel look is a whole-screen filter
    if (u.vox) u.vox.visible = false;
    if (u.hull) u.hull.visible = false;
    ed.visible = false; ed.material = u.edMat;
    if (st === 'neon') { m.material = u.hm; ed.visible = true; return; }
    if (st === 'voxel' && u.cat === 'people' && u.shape && !u.em) {
      if (!u.vox) { u.vox = VOX.build(u.shape, 0.085, u.color, voxMat(u), !u.dark); if (u.vox) m.add(u.vox); }
      m.material = INVIS; if (u.vox) u.vox.visible = true; return;
    }
    m.material = mkMat(st === 'voxel' ? 'vox' : st === 'toon' ? 'toon' : 'low', u.color, u.fogOff, u.dark, u.min, u.em, u.fog);
    if (st === 'toon' && !u.em) {
      // City world geometry already has edge outlines. Re-use those instead of
      // duplicating thousands of meshes for toon hulls (large GPU spike).
      if (u.cat === 'world') { ed.material = OUTL; ed.visible = true; }
      else hullFor(m, u).visible = true;
    }
  }
  function styleMesh(m, edges, hideMat, color, fogOff, shape) {
    var u = m.userData; u.cat = catNow; u.color = color; u.fogOff = fogOff; u.hm = hideMat; u.ed = edges; u.edMat = edges.material;
    u.shape = shape; u.dark = buildDark; u.min = buildMin; u.em = emissive; u.fog = scene.fog || null;
    applyStyle(m); return m;
  }
  function mk(pts) { var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); return g; }
  function circ(pts, cx, cy, cz, r, n, plane) {
    for (var i = 0; i < n; i++) {
      var a = i / n * TAU, b = (i + 1) / n * TAU;
      var ca = Math.cos(a) * r, sa = Math.sin(a) * r, cb = Math.cos(b) * r, sb = Math.sin(b) * r;
      if (plane === 'xz') pts.push(cx + ca, cy, cz + sa, cx + cb, cy, cz + sb);
      else pts.push(cx + ca, cy + sa, cz, cx + cb, cy + sb, cz);
    }
  }
  function rect(pts, x0, y0, x1, y1, z) { pts.push(x0, y0, z, x1, y0, z, x1, y0, z, x1, y1, z, x1, y1, z, x0, y1, z, x0, y1, z, x0, y0, z); }
  function bx(w, h, d, color, x, y, z, parent) {
    var geo = new THREE.BoxGeometry(w, h, d), m = new THREE.Mesh(geo, HIDE);
    m.position.set(x, y + h / 2, z);
    var ed = new THREE.LineSegments(new THREE.EdgesGeometry(geo), lineMat(color)); m.add(ed); styleMesh(m, ed, HIDE, color, false, { t: 'box', w: w, h: h, d: d });
    (parent || scene).add(m); return m;
  }
  function cyl(rt, rb, h, seg, color, x, y, z, parent) {
    var geo = new THREE.CylinderGeometry(rt, rb, h, seg), m = new THREE.Mesh(geo, HIDE);
    m.position.set(x, y + h / 2, z);
    var pts = [], i, a;
    circ(pts, 0, h / 2, 0, rt, seg, 'xz'); circ(pts, 0, -h / 2, 0, rb, seg, 'xz');
    var step = Math.max(1, Math.round(seg / 4));
    for (i = 0; i < seg; i += step) { a = i / seg * TAU; pts.push(Math.cos(a) * rt, h / 2, Math.sin(a) * rt, Math.cos(a) * rb, -h / 2, Math.sin(a) * rb); }
    var ed = new THREE.LineSegments(mk(pts), lineMat(color)); m.add(ed); styleMesh(m, ed, HIDE, color, false, { t: 'cyl', rt: rt, rb: rb, h: h });
    (parent || scene).add(m); return m;
  }
  function cone(r, h, color, x, y, z, parent) {
    var geo = new THREE.ConeGeometry(r, h, 8), m = new THREE.Mesh(geo, HIDE), pts = [];
    m.position.set(x, y + h / 2, z); circ(pts, 0, -h / 2, 0, r, 8, 'xz');
    for (var i = 0; i < 4; i++) { var a = i / 4 * TAU; pts.push(0, h / 2, 0, Math.cos(a) * r, -h / 2, Math.sin(a) * r); }
    var ed = new THREE.LineSegments(mk(pts), lineMat(color)); m.add(ed); styleMesh(m, ed, HIDE, color, false, { t: 'cone', r: r, h: h }); (parent || scene).add(m); return m;
  }
  function lines(pts, color, opacity) {
    var mat = (opacity && !buildDark) ? new THREE.LineBasicMaterial({ color: color, transparent: true, opacity: opacity }) : lineMat(color);
    var l = new THREE.LineSegments(mk(pts), mat); scene.add(l); return l;
  }
  function ulines(pts, color, opacity) {
    var l = new THREE.LineSegments(mk(pts), new THREE.LineBasicMaterial({ color: color, transparent: !!opacity, opacity: opacity || 1 })); scene.add(l); return l;
  }
  function label(text, color, w, h, x, y, z, sprite, stroke) {
    var c = document.createElement('canvas'); c.width = 1024; c.height = Math.max(32, Math.round(1024 * h / w));
    var g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height);
    var fs = Math.round(c.height * 0.56);
    g.font = 'bold ' + fs + 'px "Courier New", monospace';
    var mw = g.measureText(text).width, maxW = c.width * 0.88;
    if (mw > maxW) { fs = Math.floor(fs * maxW / mw); g.font = 'bold ' + fs + 'px "Courier New", monospace'; }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = color; g.shadowBlur = Math.max(4, fs * 0.22); g.strokeStyle = color; g.fillStyle = color; g.lineWidth = Math.max(2, fs * 0.07);
    if (stroke) g.strokeText(text, c.width / 2, c.height / 2); else g.fillText(text, c.width / 2, c.height / 2);
    var tex = new THREE.CanvasTexture(c), obj;
    if (sprite) { obj = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })); obj.scale.set(w, h, 1); }
    else { obj = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })); }
    obj.position.set(x, y, z); scene.add(obj); return obj;
  }
  function boxLines(pts, x, y, z, w, h, d) {
    var x0 = x - w / 2, x1 = x + w / 2, y0 = y, y1 = y + h, z0 = z - d / 2, z1 = z + d / 2;
    var c = [[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]];
    [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]].forEach(function (e) {
      pts.push(c[e[0]][0], c[e[0]][1], c[e[0]][2], c[e[1]][0], c[e[1]][1], c[e[1]][2]); });
  }

  // ---------- levels ----------
  function newLevel(o) {
    var s = new THREE.Scene(); s.background = new THREE.Color(0x000000);
    if (!o.dark) s.fog = new THREE.Fog(0x000000, o.fogNear || 14, o.fogFar || 46);
    if (o.dark) {
      var darkAmb = new THREE.AmbientLight(0xffffff, 0.32); s.add(darkAmb);
      if (o.outdoor) { var darkSun = new THREE.DirectionalLight(0xfff2e0, 0.85); s.add(darkSun); s.userData.lights = { amb: darkAmb, sun: darkSun }; }
    }
    else { var amb = new THREE.AmbientLight(0xffffff, 0.62); s.add(amb); var sun = new THREE.DirectionalLight(0xfff2e0, 0.85); sun.position.set(0.5, 1, 0.6); s.add(sun); s.userData.lights = { amb: amb, sun: sun }; }
    return Object.assign({ scene: s, solids: [], wanderers: [], skip: 0, triggers: [], interacts: [], zombies: [], conveyors: [], lamps: [], items: [] }, o);
  }
  var club = newLevel({ name: 'MAIN ROOM', W: W, D: D, skip: 4, bounds: { x0: 1.5, x1: W - 1.5, z0: 7.0, z1: D - 1.2 } });
  var lot = newLevel({ name: 'RIVERFRONT · CLUB PARKING LOT', W: 124, D: 76, mx0: -12, mz0: -46, fogNear: 20, fogFar: 52, bounds: { x0: 5, x1: 37, z0: 5, z1: 19.5 } });
  var geography=window.ConveyorWorldGeography, expandedCemetery;
  var yard = lot, OFFX = 0, YX = 40; // the Edsel yard sits on the same street, 40 m east of the club lot
  lot.zoneName = function (x,z) { if(z<-46&&x<86)return x<24?'OLD TOWN · RIVER BURIAL GROUNDS':'OLD TOWN · FOUNDERS CEMETERY';if(z<-30&&x>=86)return 'EDSEL AVENUE · BIG CITY CONNECTION';var destination=edselNeighborhood?.contains(x,z); if(destination)return 'EDSEL AVE · '+destination.name; return x < YX ? 'RIVERFRONT · CLUB PARKING LOT' : x < 77 ? 'EDSEL MOTOR WORKS · YARD' : 'RIVER ROAD · EDSEL AVE'; };
  var level = club, scene = club.scene, solids = club.solids, wanderers = club.wanderers;
  function withLevel(lv, fn) {
    var ps = solids, pc = scene, pd = buildDark, pm = buildMin;
    solids = lv.solids; scene = lv.scene; buildDark = !!lv.dark; buildMin = lv.moon || 0;
    fn(); solids = ps; scene = pc; buildDark = pd; buildMin = pm;
  }
  function block(x0, x1, z0, z1) { solids.push([x0 + OFFX, x1 + OFFX, z0, z1]); }
  function inSolid(x, z, r, kitchenPlayer=false) {
    for (var i = 0; i < solids.length; i++) { var s = solids[i];
      if (x > s[0] - r && x < s[1] + r && z > s[2] - r && z < s[3] + r) {if(kitchenPlayer&&level===lot&&dinerService?.kitchenObstacle(s,x,z,r)===false)continue;return true;} }
    return false;
  }
  var palette = [0x4fc3f7, 0xff4fa6, 0xffe03a, 0x2ee6d3, 0x8a5cf6, 0xff8a3d, 0x55c25a, 0xff4d5e];
  var smokers = [];
  function makeRobot(color, prop) { var pc = catNow; catNow = 'people'; try { return makeRobot0(color, prop); } finally { catNow = pc; } }
  function makeRobot0(color, prop){return registerActor(scene,globalThis.ConveyorDynamicModels.create("city1-npc-robot",{THREE,bx,unlit,circ,mk,smokers,cyl,scene},[color, prop]),.39);}
  var buildingBinding;
  function buildingModelHost(){return buildingBinding||(buildingBinding=window.ConveyorBuildingModels.bind());}
  function buildingInstancePlace(id,origin,args,host){return streetModelHost().captureDirect(host.scene,id,origin,host.sceneName,function(){return buildingModelHost().place(id,origin,args,host);});}
  function buildingModelContext(){return {THREE,scene,HIDE2,bx,cyl,cone,circ,lines,mk,lineMat,styleMesh,rectZ,rect,solidBox,block,sceneName:scene===lot.scene?'riverfront':scene===club.scene?'club':'city-or-other'};}
  var siteBinding;
  function siteModelHost(){return siteBinding||(siteBinding=window.ConveyorSiteModels.bind());}
  var siteInstanceIds=new Set(["city1-riverfront-distant-crane", "city1-bus-shelter-frame", "city1-riverfront-rail", "city1-lot-west-rail", "city1-lot-floor-grid", "city1-club-exterior-facade", "city1-lot-sidewalk", "city1-lot-road-lines", "city1-lot-parking-markings", "city1-lot-purple-bench", "city1-lot-orange-marker", "city1-lot-violet-marker", "city1-lot-green-container", "city1-edsel-yard-grid", "city1-edsel-plant-facade", "city1-edsel-sidewalk", "city1-edsel-road-lines", "city1-edsel-parking-markings", "city1-edsel-orange-barrel", "city1-riverroad-sidewalk", "city1-riverroad-lane-markings", "city1-parts-depot-exterior", "city1-warehouse-west-north", "city1-warehouse-west-center", "city1-warehouse-west-south", "city1-vector-mall-parking-lines", "city1-bigcity-edsel-ave-lines", "city1-bigcity-cemetery-arch"]);
  function siteInstancePlace(id,origin,args,host){if(!siteInstanceIds.has(id))return siteModelHost().place(id,origin,args,host);return streetModelHost().captureDirect(host.scene,id,origin,host.sceneName,function(){return siteModelHost().place(id,origin,args,host);});}
  function siteModelContext(){return {scene,THREE,bx,cyl,lines,rect,rectZ,solidBox,block,label,PI,offset:OFFX,sceneName:scene===lot.scene||scene.parent===lot.scene?'riverfront':'city-or-other'};}
  var interiorBinding;
  function interiorModelHost(){return interiorBinding||(interiorBinding=window.ConveyorInteriorModels.bind());}
  function interiorModelContext(zone){return {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU,zone:zone};}
  function car(x, z, color) {
    buildingInstancePlace("city1-parked-car",[x,0,z],[x,z,color],buildingModelContext());
    block(x - 0.85, x + 0.85, z - 1.6, z + 1.6);
  }
  function lamp(x, z) {
    buildingInstancePlace("city1-street-lamp-pole",[x,0,z],[x,z],buildingModelContext());
    lampCone(x, z, 4.5);
    block(x - 0.15, x + 0.15, z - 0.15, z + 0.15);
  }
  function stars() {
    var sp = [], col = [], cs = [[0.31, 0.76, 0.97], [0.85, 0.92, 1], [1, 0.95, 0.7], [0.6, 0.5, 1]];
    for (var i = 0; i < 900; i++) {
      var az = Math.random() * TAU, el = Math.asin(0.05 + 0.95 * Math.pow(Math.random(), 0.8)), r = 95;
      sp.push(Math.cos(az) * Math.cos(el) * r, Math.sin(el) * r, Math.sin(az) * Math.cos(el) * r);
      var c = cs[(Math.random() * cs.length) | 0], k = 0.45 + Math.random() * 0.55; col.push(c[0] * k, c[1] * k, c[2] * k);
    }
    var g = mk(sp); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    var pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 2, sizeAttenuation: false, vertexColors: true, fog: false }));
    scene.add(pts); scene.userData.sky = pts;
  }
  // a street lamp throws a soft cone of light and a pool on the ground
  function lampCone(x, z, h) {
    var cn = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.ConeGeometry(1.6, h, 10, 1, true)), new THREE.LineBasicMaterial({ color: 0xffe03a, transparent: true, opacity: 0.1 }));
    cn.position.set(x, h / 2, z); scene.add(cn); (scene.userData.lampMats = scene.userData.lampMats || []).push(cn.material);
    var pl = []; circ(pl, x, 0.02, z, 1.6, 20, 'xz'); circ(pl, x, 0.02, z, 0.9, 16, 'xz'); lines(pl, 0x6b5a1a);
  }


  // ---------- shared street pieces: the river across the road, bus shelters, speech bubbles ----------
  function riverfront(lv, x0, x1) {
    var r = [], x, z;
    var railParent=scene,railGroup=new THREE.Group();railGroup.position.z=4;railParent.add(railGroup);scene=railGroup;siteInstancePlace("city1-riverfront-rail",[x0,0,24.4],[r,x0,x1],siteModelContext());scene=railParent;
    lv.water = [];
    for (var row = 0; row < 9; row++) {
      var wp = [], zz = 29.6 + row * 1.9 + Math.random() * 0.5, off = Math.random() * 2.4, len = 0.5 + Math.random() * 0.8;
      for (x = x0 - 14 + off; x < x1 + 14; x += 2.4) wp.push(x, -0.6, zz, x + len, -0.6, zz);
      var wl = lines(wp, row % 3 === 0 ? 0x2ee6d3 : 0x2a7fa8); lv.water.push({ l: wl, sp: 0.25 + Math.random() * 0.35 });
    }
    // far bank: old warehouses and a crane, a few lit windows
    var fb = [], lit = [], bxL = x0 - 12;
    while (bxL < x1 + 12) {
      var bw = 4 + Math.random() * 5, bh = 3 + Math.random() * 6, zb = 44 + Math.random() * 3;
      solidBox(bxL + bw / 2, -0.5, zb, bw, bh, 3, 0x3a2a78, true);
      for (var k = 0; k < 3; k++) if (Math.random() < 0.6) { var wx = bxL + 0.6 + Math.random() * (bw - 1.4), wy = 0.5 + Math.random() * (bh - 1.5); rect(lit, wx, wy, wx + 0.5, wy + 0.6, zb - 1.52); }
      bxL += bw + 0.6 + Math.random() * 2;
    }
    scene.add(new THREE.LineSegments(mk(lit), new THREE.LineBasicMaterial({ color: 0xffe03a, fog: false })));
    var cr = [], cx = x0 + (x1 - x0) * 0.7;
    siteInstancePlace("city1-riverfront-distant-crane",[cx,0,46],[cr,cx],siteModelContext());
  }
  function solidBox(x, y0, z, w, h, d, color, noFog) {
    if (recB) recB.push({ x: x, y0: y0, z: z, w: w, h: h, d: d, color: color });
    var geo = new THREE.BoxGeometry(w, h, d), m = new THREE.Mesh(geo, HIDE); m.position.set(x, y0 + h / 2, z);
    var ed = new THREE.LineSegments(new THREE.EdgesGeometry(geo), noFog ? new THREE.LineBasicMaterial({ color: color, fog: false }) : lineMat(color)); m.add(ed); styleMesh(m, ed, HIDE, color, noFog);
    scene.add(m); return m;
  }
  function skyline() {
    var win = [];
    function tower(x, z, w, d, h) { solidBox(x, -0.5, z, w, h, d, 0x2c2160, true); for (var k = 0; k < 6; k++) if (Math.random() < 0.55) { var wy = 1 + Math.random() * (h - 2), wx = x - w / 2 + 0.6 + Math.random() * (w - 1.2); win.push(wx, wy, z + d / 2 + 0.05, wx + 0.5, wy, z + d / 2 + 0.05); if (x < -20) win.push(x + w / 2 + 0.05, wy, z - 0.3, x + w / 2 + 0.05, wy, z + 0.2); } }
    var x; // north horizon now uses the real adjoining city.
    for (var z = -10; z < 30; z += 8 + Math.random() * 5) tower(126 + Math.random() * 14, z, 6, 5 + Math.random() * 4, 10 + Math.random() * 24);
    for (z = -6; z < 40; z += 6 + Math.random() * 4) tower(-38 - Math.random() * 6, z, 6, 5, 4 + Math.random() * 5);
    scene.add(new THREE.LineSegments(mk(win), new THREE.LineBasicMaterial({ color: 0x8a7a3a, fog: false })));
  }
  // The same transit network graphic is used by the physical screen and full view.
  function transitRoutes() { return [
    {id:'09',color:'#78d6d5',interval:15,names:['THE CONVEYOR CLUB','EDSEL MOTOR WORKS','THE BIG CITY']},
    {id:'12',color:'#e4b46c',interval:20,names:['THE BIG CITY',"LITTLE NAPOLEON'S",'CITY POST OFFICE']},
    {id:'21',color:'#b798ef',interval:30,names:['THE BIG CITY','THE RUSTY ANCHOR','THE ELECTRIC FOX','BLUE HOUR LOUNGE','THE SKYLINE ROOM']}
  ]; }
  function transitBoard(c, stop, full) {
    c.width=1024;c.height=512;var g=c.getContext('2d');
    function text(t,x,y,size,color){g.fillStyle=color||'#b9e8e8';g.font='bold '+size+'px monospace';g.fillText(t,x,y);}
    function line(points,color){g.strokeStyle=color;g.lineWidth=5;g.beginPath();points.forEach(function(p,i){if(i)g.lineTo(p[0],p[1]);else g.moveTo(p[0],p[1]);});g.stroke();}
    function station(x,y,name,dx,dy){g.fillStyle='#13242c';g.strokeStyle='#c2e6e5';g.lineWidth=3;g.beginPath();g.arc(x,y,7,0,Math.PI*2);g.fill();g.stroke();text(name,x+dx,y+dy,17);}
    g.fillStyle='#111c24';g.fillRect(0,0,1024,512);g.strokeStyle='#76c6c8';g.lineWidth=3;g.strokeRect(5,5,1014,502);
    g.strokeRect(22,18,65,43);text('C.L',31,47,24,'#78d6d5');text('C.LINK / CITY TRANSIT',105,45,29,'#e1f3f4');text('NETWORK / '+stop,24,84,19,'#78d6d5');
    geography.atlas(g,[22,100,540,350],{route:true,labels:true,font:17});g.textAlign='left';
    text('WORLD GEOGRAPHY',585,129,24,'#e1f3f4');text('EDSEL AVE / ONE ROAD',585,169,20);text('CEMETERY / FOOT ROUTES',585,200,20);text('● EXISTING BUS STOPS',585,250,20,'#ffe2a4');text('– – PROPOSED R09 LOOP',585,281,20,'#e3b65b');text('PHYSICAL RIDES: NOT YET ACTIVE',585,323,17);text('DESTINATION SHORTCUTS AVAILABLE',585,353,17);text(full?'SELECT DESTINATION':'F · FULL VIEW',585,414,21,'#e4b46c');text('GEOGRAPHIC ALIGNMENT / METRES',585,448,17);
    g.strokeStyle='#76c6c8';g.lineWidth=1;g.beginPath();g.moveTo(24,458);g.lineTo(1000,458);g.stroke();text('NORTH ↑',24,487,20,'#e4b46c');text('OLD TOWN / BIG CITY',650,487,18);
  }
  // Street signs are opaque, physical plates, never camera-facing sprites.
  function streetSignFace(x,y,z,w,h,rows,back,kind) {
    var c=document.createElement('canvas');c.width=768;c.height=Math.round(768*h/w);
    var g=c.getContext('2d'), cw=c.width,ch=c.height;
    var bus=kind==='bus';g.fillStyle=bus?'#e4b46c':'#152b36';g.fillRect(0,0,cw,ch);
    g.strokeStyle=bus?'#17232b':'#8bd4d4';g.lineWidth=8;g.strokeRect(12,12,cw-24,ch-24);
    g.fillStyle=bus?'#17232b':'#e3f3ef';g.textAlign='center';g.textBaseline='middle';
    rows.forEach(function(row,i){var fs=Math.floor(ch/(rows.length+0.7)*(bus&&i===0?0.83:0.64));g.font='bold '+fs+'px monospace';var measured=g.measureText(row).width;if(measured>cw-56){fs=Math.floor(fs*(cw-56)/measured);g.font='bold '+fs+'px monospace';}g.fillText(row,cw/2,ch*(i+0.5)/rows.length);});
    var face=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)}));
    face.position.set(x,y,z);if(back)face.rotation.y=PI;scene.add(face);return face;
  }
  function streetSignPair(x,y,z,w,h,front,back,kind) {
    streetSignFace(x,y,z+0.027,w,h,front,false,kind);
    streetSignFace(x,y,z-0.027,w,h,back,true,kind);
  }
  function sidewalkDirectionSign(x,z,west,east) {
    // Poles sit beyond the existing curb collision boundary, not in the walkway.
    // Meet the bottom of the plate; neither sign face intersects its post.
    cyl(0.055,0.055,1.97,6,0x8298a1,x,0,z);
    var plate=new THREE.Mesh(new THREE.BoxGeometry(3.0,0.76,0.05),new THREE.MeshBasicMaterial({color:0x152b36}));
    plate.position.set(x,2.35,z);scene.add(plate);
    streetSignPair(x,2.35,z,2.96,0.72,['← '+west,east+' →'],[west+' →','← '+east],'direction');
  }
  function shelter(x, z, route, stop) {
    // The existing shelter factory supplies the frame, pole, blank plate and collisions.
    // Its old floating and roof labels are replaced by the two actual sign faces.
    var host=siteModelContext();host.label=function(){};
    // The factory post previously reached through the double-sided sign face.
    // Keep its footprint and collision, but end it at the plate's lower edge.
    var factoryCylinder=host.cyl;
    host.cyl=function(rt,rb,h,seg,color,px,py,pz,parent){
      if(Math.abs(px-(x+2.6))<1e-6 && Math.abs(pz-(z+0.6))<1e-6 && py===0 && h>2.50) h=2.50;
      return factoryCylinder.call(this,rt,rb,h,seg,color,px,py,pz,parent);
    };
    siteInstancePlace("city1-bus-shelter-frame",[x,0,z],[x,z,route],host);
    streetSignPair(x+2.6,2.85,z+0.6,0.68,0.68,['BUS STOP',stop,'CITY TRANSIT'],['BUS STOP',stop,'CITY TRANSIT'],'bus');
    var c=document.createElement('canvas');transitBoard(c,stop);
    var screen=new THREE.Mesh(new THREE.PlaneGeometry(3.35,1.675),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),fog:false}));
    screen.position.set(x,1.48,z-0.65);scene.add(screen);
  }
  function bubble(x, y, z) {
    var c = document.createElement('canvas'); c.width = 128; c.height = 96;
    var g = c.getContext('2d'); g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.shadowColor = '#4fc3f7'; g.shadowBlur = 8;
    g.beginPath(); g.ellipse(64, 40, 54, 30, 0, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(40, 66); g.lineTo(30, 90); g.lineTo(56, 69); g.stroke();
    g.fillStyle = '#ffffff'; [40, 64, 88].forEach(function (cx) { g.beginPath(); g.arc(cx, 40, 6, 0, TAU); g.fill(); });
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
    sp.scale.set(0.55, 0.42, 1); sp.position.set(x, y, z); scene.add(sp); return sp;
  }
  var bubbles = [];

  // ======================= MAIN ROOM =======================
  (function floorAndShell() {
    interiorModelHost().place("city-club-main-room-shell",[0,0,0],[W,D],interiorModelContext("club"));
    block(-1, 0.4, -1, D + 1); block(W - 0.4, W + 1, -1, D + 1); block(-1, W + 1, -1, 0.4); block(-1, W + 1, D - 0.4, D + 1);
  })();
  label('THE CONVEYOR CLUB', '#ff7ac0', 7.4, 1.05, 19.15, 3.25, 0.08, false, true);

  (function bar() {
    interiorModelHost().place("city-club-bar-counter",[9.1,0,5.4],[],interiorModelContext("club"));
    var i; interiorModelHost().place("city-club-back-bar-display",[9.1,0,0.5],[],interiorModelContext("club"));
    [4.5, 6.5, 8.5, 10.5, 12.5, 14.5].forEach(function (x) {
      interiorModelHost().place("city-club-bar-stool",[x,0,6.5],[x],interiorModelContext("club"));
    });
    for (i = 0; i < 9; i++) bx(1.8, 0.35 * (i + 1), 0.55, 0x4fc3f7, 2.0, 0, 5.2 - i * 0.55);
    var rl = []; rl.push(1.0, 1.2, 5.4, 1.0, 3.6, 0.5, 2.95, 1.2, 5.4, 2.95, 3.6, 0.5); lines(rl, 0xffe03a);
    label('UP', '#ffe03a', 1.2, 0.6, 2.0, 3.9, 0.9, true, false);
    block(1, 3, 0.4, 5.7);
  })();
  function boxLines(pts, x, y, z, w, h, d) {
    var x0 = x - w / 2, x1 = x + w / 2, y0 = y, y1 = y + h, z0 = z - d / 2, z1 = z + d / 2;
    var c = [[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]];
    [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]].forEach(function (e) {
      pts.push(c[e[0]][0], c[e[0]][1], c[e[0]][2], c[e[1]][0], c[e[1]][1], c[e[1]][2]);
    });
  }

  (function arcades() {
    function cabinet(x, body, screenCol) {
      interiorModelHost().place("city-club-arcade-cabinet",[x,0,1.4],[x,body,screenCol],interiorModelContext("club"));
    }
    cabinet(17.5, 0xff4fa6, 0x2ee6d3); cabinet(21.6, 0x4fc3f7, 0xffe03a);
    interiorModelHost().place("city-club-center-arcade-feature",[19.6,0,1.4],[],interiorModelContext("club"));
  })();

  var speakerRings = [];
  (function stage() {
    interiorModelHost().place("city-club-stage-platform",[27.1,0,3.75],[],interiorModelContext("club"));
    [23.7, 30.5].forEach(function (x) {
      bx(1.2, 2.6, 1.0, 0x8a6bff, x, 0.6, 2.2);
      [0.6, 1.5, 2.4].forEach(function (y) {
        var p = []; circ(p, 0, 0, 0, 0.3, 12, 'xy'); circ(p, 0, 0, 0, 0.15, 10, 'xy');
        var l = new THREE.LineSegments(mk(p), lineMat(0xff4fa6)); l.position.set(x, y + 0.6 + 0.25, 2.71); scene.add(l); speakerRings.push(l);
      });
    });
    [-1.5, 0, 1.5].forEach(function (dx, i) {
      var cone = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.ConeGeometry(1.1, 3.2, 8, 1, true)),
        new THREE.LineBasicMaterial({ color: [0xff4fa6, 0x2ee6d3, 0xffe03a][i], transparent: true, opacity: 0.55 }));
      cone.position.set(27.1 + dx * 2, 2.4, 4.2); scene.add(cone);
    });
    block(23.1, 31.1, 0.4, 6.6);
  })();

  [[5.5, 9.6], [11.5, 9.6], [5.5, 13.6], [11.5, 13.6]].forEach(function (t) {
    interiorModelHost().place("city-club-table-four-stools",[t[0],0,t[1]],[t],interiorModelContext("club"));
    block(t[0] - 1.0, t[0] + 1.0, t[1] - 1.0, t[1] + 1.0);
  });

  (function hub() {
    interiorModelHost().place("city-club-central-hub",[8.5,0,17.6],[],interiorModelContext("club"));
    block(7.0, 10.0, 16.1, 19.1);
  })();

  var tiles = [], tilePal = [0xff4fa6, 0x2ee6d3, 0xffe03a, 0x8a5cf6, 0x4fc3f7, 0x55c25a];
  (function dance() {
    for (var i = 0; i < 13; i++) for (var j = 0; j < 9; j++) {
      var x = 19.5 + i, z = 8.5 + j, s = 0.46;
      var l = new THREE.LineSegments(mk([x - s, 0.01, z - s, x + s, 0.01, z - s, x + s, 0.01, z - s, x + s, 0.01, z + s,
        x + s, 0.01, z + s, x - s, 0.01, z + s, x - s, 0.01, z + s, x - s, 0.01, z - s]),
        new THREE.LineBasicMaterial({ color: tilePal[(i + j) % tilePal.length] }));
      scene.add(l); tiles.push(l);
    }
  })();

  // exit door: the one by the dance floor, leads out to the lot
  (function exit() {
    interiorModelHost().place("city-club-exit-frame",[32.1,0,20.5],[],interiorModelContext("club"));
    var c = document.createElement('canvas'); c.width = 512; c.height = 160;
    var g = c.getContext('2d');
    g.fillStyle = '#c40000'; g.fillRect(0, 0, 512, 160);
    g.strokeStyle = '#ffffff'; g.lineWidth = 8; g.strokeRect(10, 10, 492, 140);
    g.font = 'bold 96px "Courier New", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#ffffff'; g.shadowColor = '#ff3b3b'; g.shadowBlur = 20;
    g.fillText('EXIT', 256, 84);
    var sign = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.69), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) }));
    sign.position.set(32.1, 2.8, 20.35); sign.rotation.y = Math.PI; scene.add(sign);
  })();

  var robots = [];
  function addFixed(x, z, color, name, face, y) {
    var r = makeRobot(color); r.position.set(x, y || 0, z); r.rotation.y = face || 0;
    if (name) label(name, '#' + ('000000' + color.toString(16)).slice(-6), 1.6, 0.4, x, 2.1 + (y || 0), z, true, false);
    robots.push({ g: r, base: r.position.y, ph: Math.random() * 6 });
    popTrack(r, 'club'); return r;
  }
  addFixed(10.9, 4.3, 0xffe03a, 'BAR-1', 0, 0.45); addFixed(13.5, 4.3, 0xff8a3d, 'BAR-3', 0, 0.45); addFixed(7.2, 4.3, 0x2ee6d3, 'BAR-2', 0, 0.45);
  for (var bi = 0; bi < 3; bi++) robots[bi].bar = true;
  addFixed(25.2, 2.8, 0x4fc3f7, null, 0, 0.6); addFixed(27.1, 3.4, 0xff4fa6, null, 0, 0.6); addFixed(29.0, 2.8, 0xffe03a, null, 0, 0.6);
  label('SERVO-18', '#4fc3f7', 1.6, 0.4, 25.2, 2.7, 2.8, true, false);
  (function spawnClub() {
    var n = 0, tries = 0;
    while (n < 14 && tries++ < 400) {
      var x = 2 + Math.random() * (W - 4), z = 7.2 + Math.random() * (D - 8.5);
      if (inSolid(x, z, 0.45)) continue;
      var r = makeRobot(palette[n % palette.length], Math.random() < 0.45 ? 'drink' : null); r.position.set(x, 0, z);
      wanderers.push({ g: r, tx: x, tz: z, sp: 0.5 + Math.random() * 0.5, ph: Math.random() * 6, wait: Math.random() * 3 });
      popTrack(r, 'club'); n++;
    }
  })();

  club.interacts.push({ x0: 0.6, x1: 3.4, z0: 5.6, z1: 7.4, aim:[[2,1.05,5.75]], text: 'UPSTAIRS · VIP LOUNGE · CLOSED FOR NOW', act: function () { toast('A VELVET ROPE BLOCKS THE STAIRS. THE VIP LOUNGE IS STILL BEING BUILT.', 4); } });
  (function rope() { var rp = []; for (var k = 0; k < 8; k++) { var a0 = k / 8 * PI, a1 = (k + 1) / 8 * PI; rp.push(1.1 + k * 0.225, 0.95 - Math.sin(a0) * 0.18, 5.75, 1.1 + (k + 1) * 0.225, 0.95 - Math.sin(a1) * 0.18, 5.75); }
    lines(rp, 0xff2b2b); cyl(0.05, 0.05, 1.0, 6, 0xffe03a, 1.1, 0, 5.75); cyl(0.05, 0.05, 1.0, 6, 0xffe03a, 2.9, 0, 5.75); })();
  club.triggers.push({ x0: 31.0, x1: 33.2, z0: 19.2, z1: 22, go: function () { enter(lot, 30, 5.4, PI); } });

  // ======================= RIVERFRONT LOT =======================
  withLevel(lot, function () {
    var p = [], i, x, z;
    siteInstancePlace("city1-lot-floor-grid",[4,0,3.2],[p],siteModelContext());
    stars();
    riverfront(lot, -12, 100);
    // west: the river turns the corner here; railing, bank and water, the far bank beyond
    // West shoreline follows the new embankment; water remains outside the rail.
    for (var col=0;col<12;col++){var wp2=[],xx=-13.4-col*2.4-Math.random()*.6,off2=Math.random()*2.4,ln2=.5+Math.random()*.8;for(z=-46+off2;z<30;z+=2.4)wp2.push(xx,-.6,z,xx,-.6,Math.min(z+ln2,30));lot.water.push({l:lines(wp2,col%3===0?0x2ee6d3:0x2a7fa8),sp:.2+Math.random()*.3,ax:'z'});}
    skyline();
    var f = [];
    siteInstancePlace("city1-club-exterior-facade",[22,0,-3.8],[f],siteModelContext());
    block(3.9, 28.8, -1, 3.2); block(31.2, 40.1, -1, 3.2);
    var cb = []; cb.push(4, 0.15, 4.6, 40, 0.15, 4.6); lines(cb, 0xff7ac0);
    // sidewalk along the street, then the road
    siteInstancePlace("city1-lot-sidewalk",[4,0,19.9],[],siteModelContext());

    siteInstancePlace("city1-lot-parking-markings",[7,0,6.4],[],siteModelContext());
    car(9, 8, 0xff4fa6); car(13, 8, 0x2ee6d3); car(21, 15, 0xffe03a); car(25, 8, 0x8a5cf6); car(29, 15, 0x4fc3f7);
    // bus shelter at the curb
    shelter(35, 19.0, 'CITY TRANSIT · CLUB', 'CLUB' );
    // Seat is solid at robot body height; roof remains passable underneath.
    block(33.7,36.3,18.325,18.775);
    // R211: roof geometry and precipitation exclusion share the same footprint.
    for(const a of hotelCanopies()){
      bx(a.width,.16,a.depth,0x54283e,a.x,a.y,a.z);
      bx(a.width+.08,.24,.10,0xc99a50,a.x,a.y-.13,a.z+a.depth/2-.03);
      for(const dx of [-a.width/2+.15,a.width/2-.15])bx(.10,.18,a.depth,0xc99a50,a.x+dx,a.y-.17,a.z);
    }
    // R238: clear freestanding club-front seating; shelter seat stays.
    siteInstancePlace("city1-lot-orange-marker",[24.1,0,4.9],[],siteModelContext());block(23.92,24.28,4.72,5.08);
    siteInstancePlace("city1-lot-violet-marker",[20.5,0,5.7],[],siteModelContext());
    siteInstancePlace("city1-lot-green-container",[8,0,18.6],[],siteModelContext());
    lamp(6.5, 6.2); lamp(38.5, 12); lamp(20, 19.2);
    sidewalkDirectionSign(39.0,27.6,'CONVEYOR CLUB','EDSEL MOTOR WORKS');
    // edges: river (west), building (north), street (south), sidewalk gap east
    block(4, 41, 28.2, 30);
    var g1 = makeRobot(0x4fc3f7, 'cig'); g1.position.set(21.6, 0, 4.9); g1.rotation.y = PI / 2;
    var g2 = makeRobot(0xff4fa6, 'cig'); g2.position.set(23.2, 0, 4.9); g2.rotation.y = -PI / 2;
    robots.push({ g: g1, base: 0, ph: 0 }, { g: g2, base: 0, ph: 2 });
    popTrack(g1, 'club-lot'); popTrack(g2, 'club-lot');
    for(const g of [g1,g2])lot.wanderers.push({g,tx:g.position.x,tz:g.position.z,sp:.75,ph:0,wait:0,stationary:true});
    bubbles.push({ s: bubble(21.4, 2.05, 4.9), ph: 0, owner:g1 }, { s: bubble(23.4, 2.05, 4.9), ph: 1.6, owner:g2 });
    var n = 0, tries = 0;
    while (n < 9 && tries++ < 400) {
      var wx = 6 + Math.random() * 30, wz = 5.3 + Math.random() * 13.5;
      if (inSolid(wx, wz, 0.45)) continue;
      var r = makeRobot(palette[n % palette.length], Math.random() < 0.7 ? 'cig' : null); r.position.set(wx, 0, wz);
      lot.wanderers.push({ g: r, tx: wx, tz: wz, sp: 0.5 + Math.random() * 0.5, ph: Math.random() * 6, wait: Math.random() * 3 });
      popTrack(r, 'club-lot'); n++;
    }
  });
  lot.triggers.push({ x0: 28.8, x1: 31.2, z0: -1, z1: 3.4, go: function () { enter(club, 32.1, 18.4, 0); } });
  lot.interacts.push({ x0: 19.4, x1: 24.6, z0: 14.0, z1: 18.0, aim:[[0,1.5,16]], aimDirection:true, text: 'F · TAKE A PHOTO OF THE RIVER', act: function () { requestPhoto('RIVERFRONT · CLUB PARKING LOT'); } });
  lot.interacts.push({ x0: 32.6, x1: 37.4, z0: 18.0, z1: 21.9, aim:busAim(35,19), text: 'F · FULL VIEW', busTerminal: true,
    act: function () { busMenu('CLUB', transitOptions('CLUB')); } });

  // ======================= EDSEL YARD =======================
  withLevel(lot, function () {
    var yg = new THREE.Group(); yg.position.x = YX; scene.add(yg); scene = yg; OFFX = YX;
    var p = [], x, z, i;
    for(x=10;x<=36;x+=2)p.push(x,0,3.2,x,0,19.9);for(z=3.2;z<=19.9;z+=2)p.push(9,0,z,36,0,z);lines(p,0x2a1a55);
    // Relocated facade: 27m wide instead of 36m, entrance at world x62.5.
    var plantParent=scene,plantGroup=new THREE.Group();plantGroup.position.x=9;plantGroup.scale.x=.75;plantParent.add(plantGroup);scene=plantGroup;
    siteInstancePlace("city1-edsel-plant-facade",[18,0,-3.8],[],Object.assign(siteModelContext(),{offset:YX+4.5,sceneName:'riverfront'}));scene=plantParent;
    block(9,21.675,-1,3.2);block(23.325,36,-1,3.2);block(9,36,-10.8,-1);
    // fences, sidewalk, road
    var fe=[];for(const [fx,a,b] of [[9,3.2,7.3],[9,9.7,19.9],[35.8,3.2,4.4],[35.8,6.4,19.9]]){for(let zz=a;zz<=b;zz+=.75)fe.push(fx,0,zz,fx,1.4,zz);fe.push(fx,1.4,a,fx,1.4,b,fx,.7,a,fx,.7,b);}
    var gg = []; gg.push(35.8, 0, 4.4, 35.8, 2.4, 4.4, 35.8, 0, 6.4, 35.8, 2.4, 6.4, 35.8, 2.4, 4.4, 35.8, 2.7, 5.4, 35.8, 2.7, 5.4, 35.8, 2.4, 6.4); lines(gg, 0x9cff6a);
    label('GRAVEYARD →', '#9cff6a', 2.2, 0.4, 34.9, 2.9, 5.4, true, false);
    lines(fe, 0x6b6b8a);
    // Restore the ordinary plant yard. The street loop now runs outside it.
    var curb=[];for(let xx=9;xx<36;xx+=1.5)curb.push(xx,.01,19.9,xx,.01,21.9);curb.push(9,.12,19.9,36,.12,19.9);lines(curb,0xb08bff);
    block(8.9,9.1,3.2,7.3);block(8.9,9.1,9.7,19.9);block(35.6,37,-1,4.4);block(35.6,37,6.4,19.9);block(-1,37,28.2,30);
    const parking=[];for(const px of [12,16,24,28,32])parking.push(px,.016,11.5,px,.016,16.5);parking.push(12,.016,11.5,32,.016,11.5,12,.016,16.5,32,.016,16.5);lines(parking,0x6b8cff);car(14,14,0x6b8cff);car(26,14,0xb08bff);
    // junk and weeds
    [[10.5, 4.3], [31.5, 4.4], [12.5, 5.2]].forEach(function (b) { siteInstancePlace("city1-edsel-orange-barrel",[b[0],0,b[1]],[b],siteModelContext()); });
    var wd = []; for (i = 0; i < 40; i++) { var wx = 10 + Math.random() * 24, wz = 4 + Math.random() * 15; wd.push(wx, 0, wz, wx - 0.08, 0.22, wz, wx, 0, wz, wx + 0.1, 0.25, wz, wx, 0, wz, wx + 0.02, 0.3, wz); }
    lines(wd, 0x55c25a);
    lamp(15, 19.2); lamp(33, 19.2);
    shelter(30, 19.0, 'CITY TRANSIT · EDSEL', 'EDSEL');

    var arr = []; [-6, 6].forEach(function (ax) { for (var k = 0; k < 3; k++) { var x0 = ax + k * 1.2 - 1.2, d = ax > 0 ? 1 : -1; arr.push(x0, 0.02, 20.4, x0 + d * 0.5, 0.02, 20.9, x0 + d * 0.5, 0.02, 20.9, x0, 0.02, 21.4); } }); lines(arr, 0xffe03a);

    sidewalkDirectionSign(33.4,27.6,'EDSEL MOTOR WORKS','THE BIG CITY');

    OFFX = 0;
  });
  // R028: recognizable Edsel district population proxies. Their identities and
  // hours are stored by population-core; off-duty bots go home to the plant.
  withLevel(lot, function () {
    for (var ep = 0; ep < 6; ep++) {
      var ex = 52 + (ep % 3) * 9, ez = ep < 3 ? 10.0 : 18.0;
      var eg = makeRobot(palette[(ep + 3) % palette.length], ep >= 4 ? 'broom' : null);
      eg.position.set(ex, 0, ez);
      lot.wanderers.push({ g: eg, tx: ex, tz: ez, sp: 0.45 + ep * 0.04,
        ph: ep, wait: ep * 0.4, bounds: { x0: 50.2, x1: 73.0, z0: 7.5, z1: 19.2 } });
      popTrack(eg, ep >= 4 ? 'edsel-service' : 'edsel-yard');
    }
  });
  // R017: Old Parts Depot adaptive reuse. Real apertures, fixed collision
  // geometry and a bounded visitor encounter, all on the Riverfront level.
  function buildPartsLoft(T, world, addSolid, makeLabel) {
    const root=new T.Group();root.name='EDSEL PARTS DEPOT • THE FOUNDRY LOFT';world.add(root);
    const mats=new Map(), colliders=[], guests=[];
    function mat(c,glow=false){const key=c+':'+glow;if(!mats.has(key))mats.set(key,glow?new T.MeshBasicMaterial({color:c}):new T.MeshPhongMaterial({color:c,flatShading:true,shininess:12}));return mats.get(key);}
    function box(n,x,y,z,w,h,d,c,glow=false,parent=root){const o=new T.Mesh(new T.BoxGeometry(w,h,d),mat(c,glow));o.name=n;o.position.set(x,y+h/2,z);parent.add(o);return o;}
    function cylinder(n,x,y,z,rt,rb,h,c,parent=root,glow=false){const o=new T.Mesh(new T.CylinderGeometry(rt,rb,h,12),mat(c,glow));o.name=n;o.position.set(x,y+h/2,z);parent.add(o);return o;}
    function solid(x0,x1,z0,z1){colliders.push([x0,x1,z0,z1]);addSolid(x0,x1,z0,z1);}
    function text(n,c,w,h,x,y,z,rot=0){const o=makeLabel(n,c,w,h,x,y,z,false,false);root.add(o);o.rotation.y=rot;return o;}
    const brick=0x66383d, steel=0x202c38, gold=0xb88b57, oak=0x9b694c, cream=0xe6d7bd, cyan=0x62dad1, coral=0xf28d6c;
    // Existing building footprint x=78..86,z=9..19.4, height 7.
    box('concrete foundation',82,-.10,14.2,8,.10,10.4,0x53545b);
    box('polished concrete floor',82,0,14.2,7.7,.035,10.1,0x807672);
    box('rear masonry',82,0,9.12,8,7,.24,brick);solid(78,86,9,9.24);
    box('west masonry',78.12,0,14.2,.24,7,10.4,brick);solid(78,78.24,9,19.4);
    box('flat roof',82,6.82,14.2,8.12,.18,10.52,steel);
    // East side: steel-framed, genuinely transparent factory windows.
    box('east foundation wall',85.88,0,14.2,.24,.64,10.4,brick);
    box('east floor beam',85.88,2.95,14.2,.24,.45,10.4,brick);
    box('east upper cornice',85.88,5.97,14.2,.24,1.03,10.4,brick);
    for(const z of [9.18,11.65,14.2,16.75,19.22])box('east brick pier',85.88,.64,z,.24,5.33,.25,brick);
    solid(85.76,86,9,19.4);
    const glass=new T.MeshBasicMaterial({color:0xb6e5e3,transparent:true,opacity:.09,depthWrite:false,side:T.DoubleSide});
    function pane(x,y,z,w,h,east){const o=new T.Mesh(new T.PlaneGeometry(w,h),glass);o.name='clear industrial glass';o.position.set(x,y+h/2,z);if(east)o.rotation.y=Math.PI/2;root.add(o);
      for(let k=1;k<3;k++){let a=(k/3-.5)*w;box('window mullion',x+(east?0:a),y,z+(east?a:0),east?.075:.055,h,east?.055:.075,steel);}
      box('window transom',x,y+h*.54,z,east?.075:w,.055,east?w:.075,steel);}
    for(const z of [10.415,12.925,15.475,17.985])for(const y of [.64,3.4])pane(85.91,y,z,2.16,y<1?2.31:2.57,true);
    // Front: two huge display windows each side of a real open entrance.
    for(const x of [78.15,80.65,83.35,85.85])box('front brick pilaster',x,0,19.28,.27,7,.24,brick);
    for(const x of [79.40,84.60]){box('front sill',x,0,19.28,2.28,.64,.24,brick);pane(x,.64,19.33,2.23,2.31,false);}
    for(const x of [79.4,82,84.6])pane(x,3.4,19.33,2.25,2.57,false);
    box('front floor lintel',82,2.95,19.28,8,.45,.24,brick);box('front sign fascia',82,5.97,19.28,8,1.03,.24,brick);
    solid(78,80.785,19.16,19.4);solid(83.215,86,19.16,19.4);
    text('THE FOUNDRY LOFT','#ffd89c',7,.53,82,6.53,19.43);
    text('EDSEL PARTS DEPOT • EST. 1972','#a5d9d4',6.9,.26,82,6.13,19.43);
    text('FOUNDRY LOFT','#ffd89c',7,.48,86.025,6.51,14.2,Math.PI/2);
    text('PRIVATE EVENT / BY INVITATION','#ffcc92',2.30,.26,82,2.75,19.43);
    // Open glass doors swing inward, secured against the foyer walls for the party.
    for(const x of [81.02,82.98]){
      const door=new T.Group();door.name='open steel and glass entry door';door.position.set(x,0,18.75);door.rotation.y=Math.PI/2;root.add(door);
      for(const q of [-.47,.47])box('door stile',q,0,0,.065,2.50,.075,steel,false,door);
      for(const y of [0,1.12,2.44])box('door rail',0,y,0,.94,.06,.075,steel,false,door);
      const pane=new T.Mesh(new T.PlaneGeometry(.88,2.36),glass);pane.position.y=1.25;door.add(pane);
      box('door pull',.36,1.03,.06,.04,.30,.05,gold,false,door);
    }
    solid(80.98,81.06,18.25,19.25);solid(82.94,83.02,18.25,19.25);
    // Industrial mezzanine, open double-height gallery and visible staircase.
    box('mezzanine floor',82,3.08,11.65,7.52,.23,4.72,oak);
    box('mezzanine front steel beam',82,3.04,14.03,7.55,.29,.15,steel);
    for(let i=0;i<8;i++)box('mezzanine rail post',78.55+i*.98,3.31,13.97,.055,.92,.055,steel);
    box('mezzanine rail',82,4.18,13.97,7.28,.075,.075,steel);box('mezzanine rail mid',82,3.77,13.97,7.28,.045,.045,steel);
    for(let i=0;i<15;i++)box('steel stair tread',79.0,.22*i,17.0-i*.22,1.0,.13,.29,steel);
    solid(78.48,79.52,13.7,17.2);
    box('stair stringer',78.5,.1,15.5,.08,.14,4.8,steel).rotation.x=.78;
    // Warm pendant pools and industrial pipes; local lights without shadows.
    for(const x of [80.4,83.8])for(const z of [11.0,15.0]){
      const upper=z<12?6.55:6.48,low=z<12?5.8:4.7;
      cylinder('pendant cord',x,low,z,.023,.023,upper-low,steel);
      cylinder('enameled pendant shade',x,low-.18,z,.13,.34,.18,steel);
      cylinder('warm pendant diffuser',x,low-.21,z,.24,.24,.035,0xffd69a,root,true);
    }
    box('exposed overhead duct',82,6.45,14.2,6.6,.24,.34,0x84898c);
    // Warm accent lighting, separate from the rest of the city.
    const light=new T.PointLight(0xffc28a,1.05,9,1.5);light.position.set(82,2.6,13.7);root.add(light);
    const light2=new T.PointLight(0xffcda0,.85,7,1.5);light2.position.set(82,5.1,11.6);root.add(light2);
    // Kitchen: walnut cabinets, stainless fridge, range, island / cocktail bar.
    box('kitchen cabinetry',81.1,0,9.64,4.5,.92,.72,oak);box('stone worktop',81.1,.92,9.64,4.58,.075,.8,cream);solid(78.85,83.35,9.27,10.04);
    for(let i=0;i<5;i++){box('cabinet face',79.3+i*.88,.1,10.015,.82,.71,.035,0x604536);box('brass pull',79.3+i*.88,.68,10.052,.24,.035,.04,gold);}
    box('stainless refrigerator',84.8,0,9.76,1.04,2.12,1.03,0x889399);solid(84.28,85.32,9.24,10.28);box('fridge handle',84.55,.94,10.30,.045,.8,.075,steel);
    box('range cooktop',80.8,1.0,9.64,1.15,.045,.65,steel);for(const x of [80.52,81.08])for(const z of [9.48,9.78])cylinder('burner',x,1.05,z,.115,.115,.015,0x222328);
    box('copper backsplash',81.1,1.03,9.29,4.3,.52,.035,0xaf7450);
    box('bar island',81.2,0,11.4,3.2,1.04,.87,0x4c3730);box('bar counter',81.2,1.04,11.4,3.42,.09,1.04,cream);solid(79.49,82.91,10.88,11.92);
    for(const x of [80.1,81.2,82.3]){cylinder('bar stool pedestal',x,0,12.55,.13,.22,.71,steel);cylinder('bar stool seat',x,.71,12.55,.28,.28,.12,0x7d394d);solid(x-.28,x+.28,12.27,12.83);}
    for(const x of [80.55,80.78,81.01]){cylinder('cocktail glass',x,1.13,11.29,.085,.045,.18,cyan);}
    // Oversized pool table with balls and pockets; lounge and large wall screen.
    const px=83.92,pz=14.40;
    for(const x of [px-.57,px+.57])for(const z of [pz-.98,pz+.98])box('pool table leg',x,0,z,.15,.78,.15,oak);
    box('pool table frame',px,.72,pz,1.56,.23,2.72,oak);box('pool felt',px,.95,pz,1.29,.055,2.45,0x277f71);solid(px-.78,px+.78,pz-1.36,pz+1.36);
    for(const x of [px-.72,px+.72])box('pool side rail',x,.95,pz,.13,.12,2.72,gold);for(const z of [pz-1.29,pz+1.29])box('pool end rail',px,.95,z,1.56,.12,.13,gold);
    for(const x of [px-.59,px+.59])for(const z of [pz-1.15,pz,pz+1.15])cylinder('pool pocket',x,1.013,z,.085,.085,.01,0x11151c);
    [0xf8e4c4,0xffcf56,0xff5d68,0x6da6ed,0x24252a,0xf4974d].forEach((c,i)=>{const ball=new T.Mesh(new T.SphereGeometry(.056,10,8),mat(c));ball.position.set(px+(i%3-1)*.12,1.06,pz-.48+Math.floor(i/3)*.12);root.add(ball);});
    function sofa(x,z,y,rot){const g=new T.Group();g.name='velvet sofa';g.position.set(x,y,z);g.rotation.y=rot;root.add(g);box('sofa base',0,0,0,1.95,.42,.8,0x245d65,false,g);box('sofa back',0,.42,-.33,1.95,.65,.16,0x245d65,false,g);for(const q of [-.90,.90])box('armrest',q,.42,0,.15,.26,.80,0x245d65,false,g);for(const q of [-.48,.48])box('seat cushion',q,.42,.04,.87,.13,.6,0x368089,false,g);return g;}
    sofa(80.0,15.0,0,Math.PI/2);solid(79.6,80.4,14.025,15.975);
    box('coffee table',81.12,.32,14.95,.76,.09,1.03,oak);solid(80.74,81.50,14.435,15.465);
    box('large TV frame',78.29,1.25,12.55,.12,1.32,2.34,steel);
    box('large TV picture',78.37,1.31,12.55,.035,1.20,2.17,0x182b48,true);
    const tvbars=[];for(let i=0;i<7;i++)tvbars.push(box('TV visualizer',78.394,1.41,11.76+i*.25,.014,.15,.17,i%2?cyan:coral,true));
    sofa(82.65,10.9,3.31,0);box('upper gallery rug',82.4,3.31,12.3,3.6,.025,2.1,0x89535c);
    // Original abstract art, record collection and plants.
    for(const [x,y,z,rot,c] of [[78.28,2.05,10.9,Math.PI/2,coral],[78.28,4.5,12.0,Math.PI/2,cyan],[84.3,4.35,9.28,0,0xffcf76]]){
      const g=new T.Group();g.name='abstract gallery art';g.position.set(x,y,z);g.rotation.y=rot;root.add(g);box('art frame',0,0,0,1.1,1.28,.065,steel,false,g);box('canvas',0,.06,.04,.98,1.16,.025,cream,true,g);box('abstract color field',-.13,.15,.06,.34,.78,.02,c,true,g).rotation.z=.34;box('abstract stripe',.16,.49,.075,.29,.53,.02,0x354459,true,g).rotation.z=-.42;
    }
    function plant(x,z,y=0){cylinder('ceramic planter',x,y,z,.22,.17,.34,0xd18c60);for(let i=0;i<5;i++){const a=i*2.4;const o=box('plant leaf',x+Math.cos(a)*.11,y+.30,z+Math.sin(a)*.11,.095,.43,.075,0x477f54);o.rotation.z=Math.sin(a)*.5;o.rotation.x=Math.cos(a)*.45;}}
    plant(84.95,10.75);solid(84.73,85.17,10.53,10.97);plant(84.95,12.8,3.31);plant(78.55,18.55);solid(78.33,78.77,18.33,18.77);
    // A velvet rope makes the private boundary physical; foyer remains walkable.
    for(const x of [80.45,83.55]){cylinder('velvet rope post',x,0,16.48,.065,.18,1.02,gold);}
    for(const x of [81.02,82.98]){box('burgundy velvet rope',x,.76,16.48,.78,.10,.08,0x7c2945);solid(x-.39,x+.39,16.40,16.56);} // central invited-guest passage
    // Side partitions hide security until the guest steps in; never block exit.
    box('left foyer partition',80.55,0,17.95,.20,2.8,2.75,brick);solid(80.45,80.65,16.575,19.325);
    box('security alcove partition',83.45,0,18.44,.20,2.8,1.74,brick);solid(83.35,83.55,17.57,19.31);
    // Close the side access around the vestibule, not the windows.
    solid(78.24,80.45,16.40,16.56);solid(83.7,85.76,16.40,16.56);
    // Security bot and several party guests, with their own idle gestures.
    function bot(n,x,z,y,c,big=false){const g=new T.Group();g.name=n;g.position.set(x,y,z);root.add(g);const s=big?1.32:1;
      const B=(name,x,y,z,w,h,d,col,par=g,glow=false)=>box(name,x*s,y*s,z*s,w*s,h*s,d*s,col,glow,par);
      for(const q of [-.18,.18]){B('boot',q,0,.055,.27,.15,.4,steel);B('leg',q,.15,0,.19,.52,.22,0x606a78);}
      B('jacket',0,.65,0,big?.72:.51,.57,.37,c);B('shirt',0,.74,.195,.19,.37,.025,cream);B('tie',0,.78,.22,.075,.28,.025,0x822f45);
      B('neck',0,1.22,0,.16,.12,.16,steel);const head=new T.Group();head.position.y=1.34*s;g.add(head);
      B('head',0,0,0,.47,.35,.39,0xb7bec6,head);B('visor',0,.13,.205,.39,.115,.035,steel,head);for(const q of [-.10,.10])B('eye',q,.155,.228,.064,.043,.018,big?0xffab5b:cyan,head,true);
      B('mouth',0,.067,.207,.19,.028,.02,steel,head);B('hat',0,.35,0,.50,.08,.42,big?steel:c,head);
      const arms=[];for(const q of [-1,1]){const a=new T.Group();a.position.set(q*(big?.44:.34)*s,1.14*s,0);g.add(a);B('sleeve',0,-.34,0,.17,.34,.19,c,a);B('hand',0,-.47,0,.15,.14,.16,0xb7bec6,a);arms.push(a);}
      if(big){B('SECURITY badge',-.22,.99,.202,.12,.10,.023,gold);B('earpiece',.255,1.48,0,.07,.13,.10,steel);}
      return {g,head,arms};}
    const guard=bot('FOUNDRY SECURITY',84.45,18.25,0,0x303743,true);guard.g.rotation.y=-Math.PI/2;
    // A small group socializing on both floors; visual idles only, no wander routes.
    [[80.65,13.48,0,0x983f67,.9],[81.85,13.60,0,0x527ba4,-.9],[84.25,12.15,0,0xbb8254,0],[84.9,11.35,3.31,0x8161a5,-1.2],[81.0,12.45,3.31,0x557c70,1.0],[82.2,12.65,3.31,0xb35454,-1]].forEach((a,i)=>{const p=bot('gallery guest '+(i+1),a[0],a[1],a[2],a[3]);p.g.rotation.y=a[4];guests.push(p);});
    const home=[84.45,18.25];let phase='idle',elapsed=0,stalled=0,cool=0;
    function moveGuard(x,z,dt,speed=2.4){const p=guard.g.position,d=Math.hypot(x-p.x,z-p.z);if(d>.001){let n=Math.min(d,speed*dt);p.x+=(x-p.x)*n/d;p.z+=(z-p.z)*n/d;return d-n<.02;}return true;}
    const guardEyes=[];guard.g.traverse(m=>{if(m.name==='eye'&&m.material?.color){const original=m.material;m.material=original.clone();guardEyes.push([m,original.color.clone()]);}});
    let guardAngerAt=null;
    function guardAnger(on,t=0){if(on&&guardAngerAt===null)guardAngerAt=t;if(!on)guardAngerAt=null;const u=on?.5+.5*Math.cos(Math.PI*2*Math.max(0,t-guardAngerAt)/1.10):0;const hex=(Math.round(125+130*u)<<16)|(Math.round(8+24*u)<<8)|Math.round(8+24*u);for(const [m,color] of guardEyes){m.material.color.copy(color);if(on)m.material.color.setHex(hex);if(m.material.emissive)m.material.emissive.copy(m.material.color);}}
    function reset(){guardAnger(false);phase='idle';elapsed=0;stalled=0;guard.g.position.set(home[0],0,home[1]);guard.g.rotation.y=-Math.PI/2;guard.arms.forEach(a=>a.rotation.x=0);}
    function inFoyer(p){return p.x>80.96&&p.x<83.04&&p.z>16.80&&p.z<19.27;}
    function frame(t,dt,active,p,ops){
      if(!active){if(phase!=='idle')reset();return false;}
      if(Math.hypot(p.x-82,p.z-14.2)<28){guests.forEach((g,i)=>{g.head.rotation.y=.23*Math.sin(t*.7+i);g.arms[0].rotation.x=-.20-.38*Math.max(0,Math.sin(t*1.1+i*2));g.arms[1].rotation.x=-.11*Math.sin(t*.8+i);});tvbars.forEach((b,i)=>{const h=.13+.63*(.5+.5*Math.sin(t*2.4+i*1.4));b.scale.y=h/.15;b.position.y=1.41+h/2;});}
      guardAnger(phase==='escort',t);
      cool=Math.max(0,cool-dt);
      if(!ops.available){if(phase!=='idle')reset();return false;}
      if(phase==='idle'){if(cool===0&&inFoyer(p)&&p.z<18.72){phase='reveal';elapsed=0;}return false;}
      if(!inFoyer(p)&&phase!=='escort'&&phase!=='return'&&p.z>=19.27){phase='return';elapsed=0;return false;}
      if(phase==='escort'&&(p.x<80.75||p.x>83.25||p.z<16.75||p.z>20.5)){reset();return false;}
      elapsed+=dt;
      if(phase==='reveal'){
        // Step around the partition's inner end, then appear at the rope.
        if(guard.g.position.z>16.93&&guard.g.position.x>83.95)moveGuard(84.45,16.90,dt,4.0);else moveGuard(83.23,16.90,dt,4.0);
        if(elapsed>=.85){phase='ask';elapsed=0;ops.notice('BOUNCER · Hey! Do you have an invitation?',3.1);}
      }else if(phase==='ask'){
        moveGuard(83.23,16.90,dt,4.0);
        guard.g.rotation.y=Math.atan2(p.x-guard.g.position.x,p.z-guard.g.position.z);guard.arms[0].rotation.x=-.58;
        if(elapsed>=3.2){phase='escort';guardAnger(true,t);elapsed=0;stalled=0;ops.notice('BOUNCER · No invitation? Out you go. Private party!',4);}
      }else if(phase==='escort'){
        // Player is steered along a clear vestibule path; never move through a wall.
        if(p.z>=20.04){phase='return';guardAnger(false);elapsed=0;cool=1.5;return false;}
        const tx=82,tz=20.12,align=Math.abs(p.x-tx)>.045&&p.z<19.65;
        const dx=align?tx-p.x:0,dz=align?0:tz-p.z,d=Math.hypot(dx,dz),step=Math.min(d,2.15*dt);
        if(d>0&&ops.clear(p.x,p.z,p.x+dx/d*step,p.z+dz/d*step)){
          p.x+=dx/d*step;p.z+=dz/d*step;stalled=0;ops.walk(dt);
        }else{stalled+=dt;}
        guard.g.rotation.y=Math.atan2(p.x-guard.g.position.x,p.z-guard.g.position.z);guard.arms[0].rotation.x=-1.05;guard.arms[1].rotation.x=-.52;
        if(p.z>18.25)moveGuard(82.78,Math.min(18.9,p.z-1.25),dt,2.15);
        if(stalled>1.8||elapsed>7.5){phase='return';guardAnger(false);elapsed=0;cool=2;ops.notice('BOUNCER · Please leave through the entrance.',3);return false;}
        return true;
      }else if(phase==='return'){
        // Walk back via the inner end of the alcove, not through its wall.
        guard.arms.forEach(a=>a.rotation.x=0);const gp=guard.g.position;
        if(gp.x<83.95&&gp.z>16.96)moveGuard(gp.x,16.90,dt);
        else if(gp.x<84.40)moveGuard(84.45,16.90,dt);
        else if(moveGuard(home[0],home[1],dt))reset();
      }
      return false;
    }
    return {root,frame,colliders,guard,guests,state:()=>phase};
  }

  var partsLoft, edselNeighborhood;
  // River Road keeps going east past the plant, then Edsel Ave turns north to the Big City
  withLevel(lot, function () {
    var x, z, sw = [], rd = [];
    siteInstancePlace("city1-riverroad-sidewalk",[76,0,19.9],[sw],siteModelContext());

    // west side: the old parts depot on the corner, a path from the graveyard gate behind it, warehouses up the avenue
    partsLoft=buildPartsLoft(THREE,scene,block,label);
    registerActor(scene,partsLoft.guard.g,.53);
    partsLoft.guests.filter(a=>a.g.position.y<1).forEach(a=>registerActor(scene,a.g,.39));
    var pa = []; pa.push(76.2, 0.01, 4.4, 86, 0.01, -2, 76.2, 0.01, 6.4, 86, 0.01, 0); lines(pa, 0x555577);
    edselNeighborhood=window.ConveyorEdselNeighborhood.install({THREE,lot,block,label});
    block(76, 100, 28.2, 30); // Edsel Avenue continues north.
    lamp(87.7, 12); lamp(87.7, -8); lamp(98.3, 4); lamp(98.3, -18);
    label('THE BIG CITY ↑', '#ffe03a', 3.4, 0.6, 93, 4.2, 12, true, false);
    cyl(0.05, 0.05, 2.6, 6, 0x8a8aa6, 87.4, 0, 19.3); block(87.3, 87.5, 19.2, 19.4);
    label('EDSEL AVE', '#4fc3f7', 1.6, 0.3, 87.4, 2.75, 19.36, false, false);
  });
  // Exterior seam crossings use registered world coordinates, not travel triggers.
  yard.triggers.push({ x0: YX + 21.675, x1: YX + 23.325, z0: -1, z1: 3.45, go: function () { var f = getFloor(1); enter(f, f.spawnUp[0], f.spawnUp[1], f.spawnUpYaw); } });
  // The plant gate now leads into the actual cemetery via the rear pedestrian alley.
  yard.interacts.push({ x0: YX + 27.6, x1: YX + 32.4, z0: 18.0, z1: 21.9, aim:busAim(YX+30,19), text: 'F · FULL VIEW', busTerminal: true,
    act: function () { busMenu('EDSEL', transitOptions('EDSEL')); } });

  // ======================= EDSEL PLANT FLOORS (maze) =======================
  var FLOORS = 5, floors = {};
  var inv = { candle: false, flashlight: false }, light = 'none', lightOn = false;
  function rng(seed) { var s = seed >>> 0; return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
  function getFloor(n) { return floors[n] || (floors[n] = buildFloor(n)); }
  function makeZombie() { var pc = catNow; catNow = 'people'; try { return makeZombie0(); } finally { catNow = pc; } }
  function makeZombie0(){return globalThis.ConveyorDynamicModels.create("edsel-zombie",{THREE,bx,unlit,mk,lineMat,scene},[]);}
  function buildFloor(n) {
    var CW = 11, CD = 8, S = 4, T = 0.4, H = 2.6, FW = CW * S, FD = CD * S, R = rng(4242 + n * 977);
    var lv = newLevel({ name: n === 1 ? 'EDSEL MOTOR WORKS · ASSEMBLY' : 'EDSEL MOTOR WORKS · SUB-LEVEL ' + (n - 1), W: FW, D: FD, dark: true });
    lv.floor = n; lv.maze = { CW: CW, CD: CD, S: S }; lv.explored = new Uint8Array(CW * CD); lv.segs = [];
    function idx(i, j) { return j * CW + i; }
    var wE = new Uint8Array(CW * CD).fill(1), wS = new Uint8Array(CW * CD).fill(1), seen = new Uint8Array(CW * CD);
    var start = [5, CD - 1], stack = [start]; seen[idx(5, CD - 1)] = 1;
    while (stack.length) {
      var c = stack[stack.length - 1], i = c[0], j = c[1], nb = [];
      if (i > 0 && !seen[idx(i - 1, j)]) nb.push([i - 1, j, 'W']); if (i < CW - 1 && !seen[idx(i + 1, j)]) nb.push([i + 1, j, 'E']);
      if (j > 0 && !seen[idx(i, j - 1)]) nb.push([i, j - 1, 'N']); if (j < CD - 1 && !seen[idx(i, j + 1)]) nb.push([i, j + 1, 'S']);
      if (!nb.length) { stack.pop(); continue; }
      var k = nb[(R() * nb.length) | 0];
      if (k[2] === 'E') wE[idx(i, j)] = 0; else if (k[2] === 'W') wE[idx(i - 1, j)] = 0; else if (k[2] === 'S') wS[idx(i, j)] = 0; else wS[idx(i, j - 1)] = 0;
      seen[idx(k[0], k[1])] = 1; stack.push([k[0], k[1]]);
    }
    for (var e = 0; e < 14; e++) { if (R() < 0.5) wE[idx((R() * (CW - 1)) | 0, (R() * CD) | 0)] = 0; else wS[idx((R() * CW) | 0, (R() * (CD - 1)) | 0)] = 0; }
    function open(i, j, d) {
      if (d === 'E') return i < CW - 1 && !wE[idx(i, j)]; if (d === 'W') return i > 0 && !wE[idx(i - 1, j)];
      if (d === 'S') return j < CD - 1 && !wS[idx(i, j)]; return j > 0 && !wS[idx(i, j - 1)];
    }
    var DIRS = [['N', 0, -1], ['E', 1, 0], ['W', -1, 0], ['S', 0, 1]];
    lv.open = open; lv.DIRS = DIRS;
    var dist = new Int16Array(CW * CD).fill(-1), q = [start]; dist[idx(start[0], start[1])] = 0;
    while (q.length) { var c2 = q.shift(); DIRS.forEach(function (dd) { if (open(c2[0], c2[1], dd[0])) { var ni = c2[0] + dd[1], nj = c2[1] + dd[2]; if (dist[idx(ni, nj)] < 0) { dist[idx(ni, nj)] = dist[idx(c2[0], c2[1])] + 1; q.push([ni, nj]); } } }); }
    var far = 0; for (var a = 0; a < CW * CD; a++) if (dist[a] > dist[far]) far = a;
    var endC = [far % CW, (far / CW) | 0];
    function cc(i, j) { return [(i + 0.5) * S, (j + 0.5) * S]; }
    var used = {}; used[idx(start[0], start[1])] = 1; used[far] = 1;
    var sc = cc(start[0], start[1]), ec = cc(endC[0], endC[1]);
    lv.spawnUp = [sc[0], FD - 2.2];
    lv.spawnUpYaw = 0;
    ['N','E','W'].some(function (k) { if (open(start[0], start[1], k)) { var d0 = DIRS.filter(function (q) { return q[0] === k; })[0]; lv.spawnUpYaw = Math.atan2(-d0[1], -d0[2]); return true; } return false; });
    lv.endCell = far;
    DIRS.some(function (dd) { if (open(endC[0], endC[1], dd[0])) { lv.spawnDown = [ec[0] + dd[1] * 1.7, ec[1] + dd[2] * 1.7, Math.atan2(-dd[1], -dd[2])]; return true; } return false; });

    withLevel(lv, function () {
      var p = [], x, z;
      interiorModelHost().place("edsel-maze-floor-grid",[0,0,0],[p,FW,FD],interiorModelContext("edsel"));
      var det = [];
      // R046: Interior factory walls MUST occlude maze cells from both sides.
      // The global style pipeline's outlines/shaders can expose the opposite
      // room in dark mode. This material is intentionally opaque in ALL styles.
      // Collision, generated maze doors and cells stay exactly as before.
      var edselWallMat = new THREE.MeshBasicMaterial({
        color:0x16494d,side:THREE.DoubleSide,
        transparent:false,depthTest:true,depthWrite:true
      });
      function solidEdselWall(w, h, d, x, z) {
        return interiorModelHost().place("edsel-opaque-wall-panel",[x,0,z],[w,h,d,x,z,edselWallMat],interiorModelContext("edsel"));
      }
      function wall(x0, x1, z0, z1, cells) {
        var w = x1 - x0, d = z1 - z0, horiz = w > d;
        solidEdselWall(w,H,d,(x0+x1)/2,(z0+z1)/2);
        block(x0, x1, z0, z1); lv.segs.push([x0, x1, z0, z1, cells]);
        interiorModelHost().place("edsel-industrial-wall-trim",[(x0+x1)/2,0,(z0+z1)/2],[det,horiz,w,d,x0,x1,z0,z1],interiorModelContext("edsel"));
      }
      wall(-T / 2, FW + T / 2, -T / 2, T / 2, []); wall(-T / 2, FW + T / 2, FD - T / 2, FD + T / 2, []);
      wall(-T / 2, T / 2, -T / 2, FD + T / 2, []); wall(FW - T / 2, FW + T / 2, -T / 2, FD + T / 2, []);
      for (var jj = 0; jj < CD; jj++) for (var ii = 0; ii < CW; ii++) {
        if (ii < CW - 1 && wE[idx(ii, jj)]) wall((ii + 1) * S - T / 2, (ii + 1) * S + T / 2, jj * S - T / 2, (jj + 1) * S + T / 2, [idx(ii, jj), idx(ii + 1, jj)]);
        if (jj < CD - 1 && wS[idx(ii, jj)]) wall(ii * S - T / 2, (ii + 1) * S + T / 2, (jj + 1) * S - T / 2, (jj + 1) * S + T / 2, [idx(ii, jj), idx(ii, jj + 1)]);
      }
      lines(det, 0xffb02e);
      // stairs up (start cell, south wall)
      unlit(function () {
        if (n === 1) {
          interiorModelHost().place("edsel-red-yard-exit-frame",[sc[0],0,FD],[sc,FD],interiorModelContext("edsel"));
          label('EXIT · YARD', '#ff3b3b', 1.6, 0.42, sc[0], 2.62, FD - 0.22, false, false).rotation.y = PI;
        } else {
          interiorModelHost().place("edsel-upstairs-wireframe",[sc[0],0,FD],[sc,FD],interiorModelContext("edsel"));
          label('▲ UP', '#4fc3f7', 1.2, 0.45, sc[0], 2.1, FD - 0.22, false, false).rotation.y = PI;
        }
        if (n < FLOORS) {
          interiorModelHost().place("edsel-downstairs-wireframe",[ec[0],0,ec[1]],[ec],interiorModelContext("edsel"));
          label('▼ DOWN', '#39ff7a', 1.5, 0.45, ec[0], 1.7, ec[1], true, false);
        } else {
          label('END OF THE LINE · FOR NOW', '#ff3b3b', 3.4, 0.5, ec[0], 1.7, ec[1], true, false);
        }
      });
      // lamps (always one by the stairs)
      var lampCells = [idx(start[0], start[1])], nl = n === 1 ? 9 : Math.max(3, 10 - Math.round(n * 1.5));
      for (var t3 = 0; t3 < 60 && lampCells.length < Math.min(11, nl + 1); t3++) { var ci = (R() * CW * CD) | 0; if (lampCells.indexOf(ci) < 0) lampCells.push(ci); }
      lampCells.forEach(function (ci, k) {
        var c0 = cc(ci % CW, (ci / CW) | 0), lx = c0[0] + (R() - 0.5) * 1.4, lz = c0[1] + (R() - 0.5) * 1.4 - (k === 0 ? 0.6 : 0);
        unlit(function () {
          interiorModelHost().place("edsel-hanging-lamp-hardware",[lx,2.5,lz],[lx,lz],interiorModelContext("edsel"));
          var cn = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.ConeGeometry(1.4, 2.4, 8, 1, true)), new THREE.LineBasicMaterial({ color: 0xffe03a, transparent: true, opacity: 0.18 }));
          cn.position.set(lx, 1.4, lz); scene.add(cn);
        });
        lv.lamps.push({ x: lx, z: lz, r: 5 + R() * 2.5, base: 0.75 + R() * 0.25, flick: k > 0 && R() < 0.45, ph: R() * 10 });
      });
      // conveyors on straight runs
      var nconv = 4 + n, tries = 0;
      while (lv.conveyors.length < nconv && tries++ < 300) {
        var hz = R() < 0.5, ci2 = (R() * CW) | 0, cj2 = (R() * CD) | 0;
        if (hz) { if (ci2 > CW - 3 || !open(ci2, cj2, 'E') || !open(ci2 + 1, cj2, 'E')) continue; }
        else { if (cj2 > CD - 3 || !open(ci2, cj2, 'S') || !open(ci2, cj2 + 1, 'S')) continue; }
        var cells = hz ? [idx(ci2, cj2), idx(ci2 + 1, cj2), idx(ci2 + 2, cj2)] : [idx(ci2, cj2), idx(ci2, cj2 + 1), idx(ci2, cj2 + 2)];
        if (cells.some(function (cl) { return used[cl]; })) continue;
        cells.forEach(function (cl) { used[cl] = 1; });
        var a0 = cc(ci2, cj2), sgn = R() < 0.5 ? 1 : -1;
        var cv = hz ? { x0: a0[0], x1: a0[0] + 2 * S, z0: a0[1] - 0.8, z1: a0[1] + 0.8, dx: sgn, dz: 0 } : { x0: a0[0] - 0.8, x1: a0[0] + 0.8, z0: a0[1], z1: a0[1] + 2 * S, dx: 0, dz: sgn };
        cv.speed = 1.4 + R() * (1.2 + n * 0.35);
        buildConveyor(cv); lv.conveyors.push(cv);
      }
      // items: candle on the first floor, flashlight on the second
      function placeItem(kind) {
        var target = Math.max(3, Math.round(dist[far] * 0.55)), best = -1;
        for (var t2 = 0; t2 < CW * CD; t2++) { if (used[t2]) continue; if (best < 0 || Math.abs(dist[t2] - target) < Math.abs(dist[best] - target)) best = t2; }
        used[best] = 1;
        var c3 = cc(best % CW, (best / CW) | 0), gI = new THREE.Group(); gI.position.set(c3[0], 0, c3[1]); scene.add(gI);
        unlit(function () {
          bx(0.5, 0.42, 0.5, 0xb07a4a, 0, 0, 0, gI);
          if (kind === 'candle') { cyl(0.05, 0.05, 0.2, 8, 0xffffff, 0, 0.42, 0, gI); cone(0.04, 0.1, 0xff8a3d, 0, 0.64, 0, gI); }
          else { bx(0.11, 0.11, 0.34, 0xffe03a, 0, 0.42, 0, gI); var ln = []; circ(ln, 0, 0.475, 0.175, 0.07, 10, 'xy'); var l2 = new THREE.LineSegments(mk(ln), new THREE.LineBasicMaterial({ color: 0xffffff })); gI.add(l2); }
          label(kind === 'candle' ? 'CANDLE' : 'FLASHLIGHT', '#ffe03a', 1.4, 0.32, c3[0], 1.25, c3[1], true, false);
        });
        var lampRef = { x: c3[0], z: c3[1], r: 2.4, base: 0.55, flick: false, ph: 0 }; lv.lamps.push(lampRef);
        lv.items.push({ kind: kind, g: gI, x: c3[0], z: c3[1], lamp: lampRef, label: scene.children[scene.children.length - 1] });
      }
      if (n === 1 && !inv.candle) placeItem('candle');
      if (n === 2 && !inv.flashlight) placeItem('flashlight');
      // zombies on the lower floors
      if (n >= 2) {
        var nz = 2 + 2 * (n - 1);
        for (var zc = 0, t4 = 0; zc < nz && t4 < 300; t4++) {
          var ci3 = (R() * CW * CD) | 0; if (dist[ci3] < 3) continue;
          var c4 = cc(ci3 % CW, (ci3 / CW) | 0), zg = makeZombie();
          zg.position.set(c4[0] + (R() - 0.5), 0, c4[1] + (R() - 0.5));
          lv.zombies.push({ g: zg, state: 'wander', tx: zg.position.x, tz: zg.position.z, ph: R() * 6 });
          zc++;
        }
      }
    });
    lv.triggers.push({ x0: sc[0] - 1.2, x1: sc[0] + 1.2, z0: FD - 0.9, z1: FD + 1, go: n === 1
      ? function () { enter(lot, YX + 22.5, 5.0, PI); }
      : function () { var f = getFloor(n - 1); enter(f, f.spawnDown[0], f.spawnDown[1], f.spawnDown[2]); } });
    if (n < FLOORS) lv.triggers.push({ x0: ec[0] - 0.8, x1: ec[0] + 0.8, z0: ec[1] - 0.8, z1: ec[1] + 0.8, go: function () { var f = getFloor(n + 1); enter(f, f.spawnUp[0], f.spawnUp[1], f.spawnUpYaw); } });
    lv.cellOf = function (x, z) { return [Math.max(0, Math.min(CW - 1, Math.floor(x / S))), Math.max(0, Math.min(CD - 1, Math.floor(z / S)))]; };
    lv.cc = cc; lv.idx = idx;
    return lv;
  }
  function buildConveyor(cv) {
    interiorModelHost().place("edsel-conveyor-deck-outline",[cv.x0,0,cv.z0],[cv],interiorModelContext("edsel"));
    var hz = cv.dx !== 0, len = hz ? cv.x1 - cv.x0 : cv.z1 - cv.z0, n = Math.floor(len / 0.9);
    cv.len = len; cv.chevs = [];
    var g = hz ? mk([-0.25, 0.04, -0.55, 0.15, 0.04, 0, 0.15, 0.04, 0, -0.25, 0.04, 0.55]) : mk([-0.55, 0.04, -0.25, 0, 0.04, 0.15, 0, 0.04, 0.15, 0.55, 0.04, -0.25]);
    for (var k = 0; k < n; k++) {
      interiorModelHost().place("edsel-conveyor-chevron",[(cv.x0+cv.x1)/2,0,(cv.z0+cv.z1)/2],[cv,g,hz],interiorModelContext("edsel"));
    }
  }

  // ======================= OLD TOWN GRAVEYARD (ghost maze, north of the plant) =======================
  var GY = null, seenGY = false;
  function getGraveyard() { return GY || (GY = buildGraveyard()); }
  function makeGhost() {
    var g = new THREE.Group(), p = [], k, i, a;
    var mat = new THREE.LineBasicMaterial({ color: 0xcff6ff, transparent: true, opacity: 0.1, depthWrite: false });
    var emat = new THREE.LineBasicMaterial({ color: 0x2ee6d3, transparent: true, opacity: 0.1, depthWrite: false });
    for (k = 1; k <= 3; k++) { var an = k / 3 * PI / 2; circ(p, 0, 1.25 + 0.32 * Math.cos(an), 0, 0.32 * Math.sin(an), 12, 'xz'); }
    for (i = 0; i < 6; i++) { a = i / 6 * TAU;
      for (k = 0; k < 3; k++) { var a0 = k / 3 * PI / 2, a1 = (k + 1) / 3 * PI / 2;
        p.push(Math.cos(a) * 0.32 * Math.sin(a0), 1.25 + 0.32 * Math.cos(a0), Math.sin(a) * 0.32 * Math.sin(a0), Math.cos(a) * 0.32 * Math.sin(a1), 1.25 + 0.32 * Math.cos(a1), Math.sin(a) * 0.32 * Math.sin(a1)); } }
    circ(p, 0, 0.9, 0, 0.38, 12, 'xz'); circ(p, 0, 0.55, 0, 0.45, 12, 'xz');
    var hem = [];
    for (i = 0; i <= 12; i++) { a = i / 12 * TAU; hem.push([Math.cos(a) * 0.52, 0.12 + (i % 2) * 0.16, Math.sin(a) * 0.52]); }
    for (i = 0; i < 12; i++) { p.push(hem[i][0], hem[i][1], hem[i][2], hem[i + 1][0], hem[i + 1][1], hem[i + 1][2]);
      a = i / 12 * TAU; if (i % 2 === 0) p.push(Math.cos(a) * 0.32, 1.25, Math.sin(a) * 0.32, hem[i][0], hem[i][1], hem[i][2]); }
    p.push(-0.36, 1.0, 0, -0.62, 0.75, 0.2, 0.36, 1.0, 0, 0.62, 0.75, 0.2);
    g.add(new THREE.LineSegments(mk(p), mat));
    var e = []; circ(e, -0.11, 1.34, 0.3, 0.06, 8, 'xy'); circ(e, 0.11, 1.34, 0.3, 0.06, 8, 'xy'); circ(e, 0, 1.16, 0.31, 0.07, 8, 'xy');
    g.add(new THREE.LineSegments(mk(e), emat));
    g.userData = { mat: mat, emat: emat }; scene.add(g); return g;
  }
  function buildGraveyard() {
    var CW = 9, CD = 9, S = 4, T = 0.7, H = 2.1, OZ = 6, FW = CW * S, MD = CD * S, FD = OZ + MD + 4, R = rng(1313);
    var lv = newLevel({ name: 'OLD TOWN GRAVEYARD', W: FW, D: FD, dark: true, outdoor: true, moon: 0.16 });
    lv.maze = { CW: CW, CD: CD, S: S, OZ: OZ }; lv.explored = new Uint8Array(CW * CD); lv.segs = [];
    lv.ghosts = []; lv.bells = []; lv.gates = []; lv.mb = { x0: 0.6, x1: FW - 0.6, z0: OZ + 0.6, z1: OZ + MD - 0.6 };
    function idx(i, j) { return j * CW + i; }
    var wE = new Uint8Array(CW * CD).fill(1), wS = new Uint8Array(CW * CD).fill(1), seen = new Uint8Array(CW * CD);
    var start = [4, CD - 1], stack = [start]; seen[idx(4, CD - 1)] = 1;
    while (stack.length) {
      var c = stack[stack.length - 1], i = c[0], j = c[1], nb = [];
      if (i > 0 && !seen[idx(i - 1, j)]) nb.push([i - 1, j, 'W']); if (i < CW - 1 && !seen[idx(i + 1, j)]) nb.push([i + 1, j, 'E']);
      if (j > 0 && !seen[idx(i, j - 1)]) nb.push([i, j - 1, 'N']); if (j < CD - 1 && !seen[idx(i, j + 1)]) nb.push([i, j + 1, 'S']);
      if (!nb.length) { stack.pop(); continue; }
      var k = nb[(R() * nb.length) | 0];
      if (k[2] === 'E') wE[idx(i, j)] = 0; else if (k[2] === 'W') wE[idx(i - 1, j)] = 0; else if (k[2] === 'S') wS[idx(i, j)] = 0; else wS[idx(i, j - 1)] = 0;
      seen[idx(k[0], k[1])] = 1; stack.push([k[0], k[1]]);
    }
    for (var e0 = 0; e0 < 5; e0++) { if (R() < 0.5) wE[idx((R() * (CW - 1)) | 0, (R() * CD) | 0)] = 0; else wS[idx((R() * CW) | 0, (R() * (CD - 1)) | 0)] = 0; }
    function open(i, j, d) {
      if (d === 'E') return i < CW - 1 && !wE[idx(i, j)]; if (d === 'W') return i > 0 && !wE[idx(i - 1, j)];
      if (d === 'S') return j < CD - 1 && !wS[idx(i, j)]; return j > 0 && !wS[idx(i, j - 1)];
    }
    var DIRS = [['N', 0, -1], ['E', 1, 0], ['W', -1, 0], ['S', 0, 1]];
    lv.open = open; lv.DIRS = DIRS;
    var dist = new Int16Array(CW * CD).fill(-1), q = [start]; dist[idx(start[0], start[1])] = 0;
    while (q.length) { var c2 = q.shift(); DIRS.forEach(function (dd) { if (open(c2[0], c2[1], dd[0])) { var ni = c2[0] + dd[1], nj = c2[1] + dd[2]; if (dist[idx(ni, nj)] < 0) { dist[idx(ni, nj)] = dist[idx(c2[0], c2[1])] + 1; q.push([ni, nj]); } } }); }
    var exI = 0; for (var a = 0; a < CW; a++) if (dist[idx(a, 0)] > dist[idx(exI, 0)]) exI = a;
    var exC = [exI, 0]; lv.endCell = idx(exI, 0);
    // solution path (exit back to start)
    var path = [exC.slice()], cur = exC.slice();
    while (dist[idx(cur[0], cur[1])] > 0) {
      DIRS.some(function (dd) { if (open(cur[0], cur[1], dd[0])) { var ni = cur[0] + dd[1], nj = cur[1] + dd[2]; if (dist[idx(ni, nj)] === dist[idx(cur[0], cur[1])] - 1) { cur = [ni, nj]; return true; } } return false; });
      path.push(cur.slice());
    }
    path.reverse();
    function cc(i, j) { return [(i + 0.5) * S, OZ + (j + 0.5) * S]; }
    var used = {}; used[idx(start[0], start[1])] = 1; used[lv.endCell] = 1;
    var bellCells = [0.3, 0.58, 0.85].map(function (f) { var pc = path[Math.max(1, Math.min(path.length - 2, Math.round(path.length * f)))]; used[idx(pc[0], pc[1])] = 1; return pc; });
    // shortcut gates: closed walls between cells far apart along the maze
    var cand = [];
    for (var jj = 0; jj < CD; jj++) for (var ii = 0; ii < CW; ii++) {
      if (ii < CW - 1 && wE[idx(ii, jj)]) cand.push([Math.abs(dist[idx(ii, jj)] - dist[idx(ii + 1, jj)]), 'E', ii, jj]);
      if (jj < CD - 1 && wS[idx(ii, jj)]) cand.push([Math.abs(dist[idx(ii, jj)] - dist[idx(ii, jj + 1)]), 'S', ii, jj]);
    }
    cand.sort(function (x, y) { return y[0] - x[0]; });
    var picks = [];
    cand.forEach(function (cd) { if (picks.length < 3 && cd[0] >= 6 && picks.every(function (p0) { return Math.abs(p0[2] - cd[2]) + Math.abs(p0[3] - cd[3]) > 3; })) picks.push(cd); });
    picks.forEach(function (pk) { if (pk[1] === 'E') wE[idx(pk[2], pk[3])] = 2; else wS[idx(pk[2], pk[3])] = 2; });
    var sc = cc(start[0], start[1]), ec = cc(exI, 0);
    lv.spawnUp = [sc[0], FD - 2.5]; lv.spawnUpYaw = 0; lv.check = [sc[0], FD - 2.5, 0];

    withLevel(lv, function () {
      var p = [], x, z;
      interiorModelHost().place("oldtown-cemetery-floor-grid",[0,0,0],[p,FW,FD],interiorModelContext("oldtown"));
      var det = [];
      function hedge(x0, x1, z0, z1, cells) {
        if (x1 - x0 < 0.05 || z1 - z0 < 0.05) return;
        var w = x1 - x0, d = z1 - z0, horiz = w > d;
        interiorModelHost().place("oldtown-hedge-panel",[(x0+x1)/2,0,(z0+z1)/2],[det,horiz,w,d,x0,x1,z0,z1,H,lv,cells],interiorModelContext("oldtown"));
      }
      function ironGate(x0, x1, z0, z1, cells, tall) {
        var g = interiorModelHost().place("oldtown-iron-gate-lattice",[(x0+x1)/2,0,(z0+z1)/2],[x0,x1,z0,z1,tall,H],interiorModelContext("oldtown"));
        var sol = [x0, x1, z0, z1]; solids.push(sol);
        var seg = [x0, x1, z0, z1, cells]; seg.gate = true; lv.segs.push(seg);
        return { g: g, solid: sol, seg: seg };
      }
      // perimeter with an entrance (south) and the north gate
      var g0 = start[0] * S + 0.8, g1 = (start[0] + 1) * S - 0.8, n0 = exI * S + 0.8, n1 = (exI + 1) * S - 0.8;
      hedge(-T / 2, n0, OZ - T / 2, OZ + T / 2, []); hedge(n1, FW + T / 2, OZ - T / 2, OZ + T / 2, []);
      hedge(-T / 2, g0, OZ + MD - T / 2, OZ + MD + T / 2, []); hedge(g1, FW + T / 2, OZ + MD - T / 2, OZ + MD + T / 2, []);
      hedge(-T / 2, T / 2, OZ - T / 2, OZ + MD + T / 2, []); hedge(FW - T / 2, FW + T / 2, OZ - T / 2, OZ + MD + T / 2, []);
      lv.exitGate = ironGate(n0, n1, OZ - 0.12, OZ + 0.12, [], true);
      for (jj = 0; jj < CD; jj++) for (ii = 0; ii < CW; ii++) {
        var zA = OZ + jj * S, zB = OZ + (jj + 1) * S;
        if (ii < CW - 1 && wE[idx(ii, jj)] === 1) hedge((ii + 1) * S - T / 2, (ii + 1) * S + T / 2, zA - T / 2, zB + T / 2, [idx(ii, jj), idx(ii + 1, jj)]);
        if (ii < CW - 1 && wE[idx(ii, jj)] === 2) {
          hedge((ii + 1) * S - T / 2, (ii + 1) * S + T / 2, zA - T / 2, zA + 0.5, []); hedge((ii + 1) * S - T / 2, (ii + 1) * S + T / 2, zB - 0.5, zB + T / 2, []);
          var gtE = ironGate((ii + 1) * S - 0.12, (ii + 1) * S + 0.12, zA + 0.5, zB - 0.5, [idx(ii, jj), idx(ii + 1, jj)]); gtE.wall = ['E', idx(ii, jj)]; lv.gates.push(gtE);
        }
        if (jj < CD - 1 && wS[idx(ii, jj)] === 1) hedge(ii * S - T / 2, (ii + 1) * S + T / 2, zB - T / 2, zB + T / 2, [idx(ii, jj), idx(ii, jj + 1)]);
        if (jj < CD - 1 && wS[idx(ii, jj)] === 2) {
          hedge(ii * S - T / 2, ii * S + 0.5, zB - T / 2, zB + T / 2, []); hedge((ii + 1) * S - 0.5, (ii + 1) * S + T / 2, zB - T / 2, zB + T / 2, []);
          var gtS = ironGate(ii * S + 0.5, (ii + 1) * S - 0.5, zB - 0.12, zB + 0.12, [idx(ii, jj), idx(ii, jj + 1)]); gtS.wall = ['S', idx(ii, jj)]; lv.gates.push(gtS);
        }
      }
      lines(det, 0x39ff7a);
      // headstones, crosses, dead trees
      function stone(x, z, rot) {
        interiorModelHost().place("city1-graveyard-headstone",[x,0,z],[x,z,rot],interiorModelContext("oldtown"));
      }
      function cross(x, z) { interiorModelHost().place("city1-graveyard-cross",[x,0,z],[x,z],interiorModelContext("oldtown")); }
      function tree(x, z) {
        interiorModelHost().place("oldtown-dead-tree-trunk",[x,0,z],[x,z],interiorModelContext("oldtown"));
        var b = []; for (var k3 = 0; k3 < 5; k3++) { var an = R() * TAU, y0 = 1.3 + R() * 0.7, l = 0.6 + R() * 0.6, bx1 = x + Math.cos(an) * l, bz1 = z + Math.sin(an) * l, by1 = y0 + 0.4 + R() * 0.4;
          b.push(x, y0, z, bx1, by1, bz1, bx1, by1, bz1, bx1 + Math.cos(an + 0.6) * 0.3, by1 + 0.25, bz1 + Math.sin(an + 0.6) * 0.3); }
        lines(b, 0xb07a4a);
      }
      var corners = [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]];
      for (jj = 0; jj < CD; jj++) for (ii = 0; ii < CW; ii++) {
        if (used[idx(ii, jj)]) continue;
        var c0 = cc(ii, jj), r0 = R();
        if (r0 < 0.5) { var cn = corners[(R() * 4) | 0]; stone(c0[0] + cn[0], c0[1] + cn[1], (R() - 0.5) * 0.5); if (R() < 0.4) { var cn2 = corners[(R() * 4) | 0]; if (cn2 !== cn) cross(c0[0] + cn2[0], c0[1] + cn2[1]); } }
        else if (r0 < 0.62) { var cn3 = corners[(R() * 4) | 0]; tree(c0[0] + cn3[0], c0[1] + cn3[1]); }
      }
      // grave lanterns
      var lanterns = 0;
      for (var t4 = 0; t4 < 80 && lanterns < 5; t4++) {
        var ci = (R() * CW * CD) | 0; if (used[ci] || dist[ci] < 2) continue; used[ci] = 1; lanterns++;
        var c1 = cc(ci % CW, (ci / CW) | 0), lx = c1[0] + 1.1, lz = c1[1] - 1.1;
        unlit(function () { interiorModelHost().place("oldtown-lantern-hardware",[lx,0,lz],[lx,lz],interiorModelContext("oldtown")); });
        block(lx - 0.15, lx + 0.15, lz - 0.15, lz + 0.15);
        lv.lamps.push({ x: lx, z: lz, r: 3.4, base: 0.55, flick: true, ph: R() * 10 });
      }
      // bells
      bellCells.forEach(function (bcell, k4) {
        var c3 = cc(bcell[0], bcell[1]), bxp = c3[0] + 0.9, bzp = c3[1] + 0.9;
        var piv = new THREE.Group();
        unlit(function () {
          interiorModelHost().place("oldtown-bell-support",[bxp,0,bzp],[bxp,bzp],interiorModelContext("oldtown"));
          piv.position.set(bxp, 2.3, bzp); scene.add(piv);
          cone(0.26, 0.42, 0xffe03a, 0, -0.5, 0, piv);
          label('BELL ' + (k4 + 1), '#ffe03a', 1.1, 0.32, bxp, 2.75, bzp, true, false);
        });
        block(bxp - 0.12, bxp + 0.12, bzp - 0.12, bzp + 0.12);
        var lampRef = { x: bxp, z: bzp, r: 2.2, base: 0.35, flick: false, ph: 0 }; lv.lamps.push(lampRef);
        var bl = { k: k4, x: bxp, z: bzp, piv: piv, lamp: lampRef, rung: false, swing: 0 };
        bl.act = { x0: bxp - 1.4, x1: bxp + 1.4, z0: bzp - 1.4, z1: bzp + 1.4, aim:[[bxp,1.8,bzp]], text: 'PRESS F · RING BELL ' + (k4 + 1), act: function () { ringBell(lv, bl); } };
        lv.interacts.push(bl.act); lv.bells.push(bl);
      });
      // Short gate approaches: no walkable sidewalk across the north edge.
      hedge(n0 - T, n0, 3.3, OZ, []); hedge(n1, n1 + T, 3.3, OZ, []);
      // entrance path and arch (south)
      unlit(function () {
        interiorModelHost().place("oldtown-entrance-path",[sc[0],0,OZ+MD],[sc,OZ,MD,FD],interiorModelContext("oldtown"));
        interiorModelHost().place("oldtown-cemetery-entrance-arch",[sc[0],0,OZ+MD+0.6],[sc,OZ,MD],interiorModelContext("oldtown"));
        label('OLD TOWN CEMETERY', '#9cff6a', 3.2, 0.45, sc[0], 3.95, OZ + MD + 0.6, true, false);
        label('↓ EDSEL PLANT', '#ffe03a', 1.8, 0.35, sc[0], 1.6, FD - 0.4, true, false);
        // Gate-aligned approach only; the street belongs to the city scene.
        ulines([n0,0.03,4,n0,0.03,OZ,n1,0.03,4,n1,0.03,OZ], 0x888888);
        label('THE BIG CITY ↑', '#ffe03a', 2.6, 0.5, ec[0], 2.3, 3.4, true, false);
      });
      stars();
      // One reusable model, never admitted to the population scheduler.
      // The encounter is rolled once per visit, separately from maze generation.
      lv.ghostCells = [];
      for (var ci4 = 0; ci4 < CW * CD; ci4++) {
        if (dist[ci4] >= 5 && !used[ci4]) lv.ghostCells.push(cc(ci4 % CW, (ci4 / CW) | 0));
      }
      var gg = makeGhost(); gg.visible = false;
      lv.ghostModel = gg; var gg2=makeGhost();gg2.visible=false;lv.ghostModels=[gg,gg2];
    });
    // edges
    lv.solids.push([-3, 0.2, -3, FD + 3], [FW - 0.2, FW + 3, -3, FD + 3], [-3, FW + 3, -3, 1.4]);
    lv.solids.push([-3, sc[0] - 1.3, OZ + MD, FD + 3], [sc[0] + 1.3, FW + 3, OZ + MD, FD + 3]);
    lv.triggers.push({ x0: sc[0] - 1.3, x1: sc[0] + 1.3, z0: FD - 1.5, z1: FD + 3, go: function () { enter(lot,66,-61.1,0,'OLD TOWN CEMETERY · FOUNDERS WALK'); } });
    lv.northX = ec[0];
    lv.northSpawnZ = 4.8;
    lv.solids.push([-3, ec[0] - 1.2, -3, OZ], [ec[0] + 1.2, FW + 3, -3, OZ]);
    lv.triggers.push({ x0: ec[0] - 1.2, x1: ec[0] + 1.2, z0: 1.4, z1: 4.1, go: function () { enter(lot,66,-61.1,0,'OLD TOWN CEMETERY · FOUNDERS WALK'); } });
    lv.unlatch = { x0: ec[0] - 1.8, x1: ec[0] + 1.8, z0: 3.0, z1: 5.9, aim:[[ec[0],1.2,3.0]], text: 'PRESS F · UNLATCH THE GATE', act: function () {
      if (!lv.exitOpen) { openGate(lv, lv.exitGate); lv.exitOpen = true; snd('gate'); toast('THE GATE UNLATCHES FROM THIS SIDE. THE GRAVEYARD IS OPEN.', 4); }
      var ui = lv.interacts.indexOf(lv.unlatch); if (ui >= 0) lv.interacts.splice(ui, 1); } };
    lv.interacts.push(lv.unlatch);
    lv.cellOf = function (x, z) { return [Math.max(0, Math.min(CW - 1, Math.floor(x / S))), Math.max(0, Math.min(CD - 1, Math.floor((z - OZ) / S)))]; };
    lv.cc = cc; lv.idx = idx; lv.wE = wE; lv.wS = wS;
    return lv;
  }
  function openGate(lv, gt) {
    var i = lv.solids.indexOf(gt.solid); if (i >= 0) lv.solids.splice(i, 1);
    gt.g.visible = false; gt.seg.opened = true;
    if (gt.wall) { if (gt.wall[0] === 'E') lv.wE[gt.wall[1]] = 0; else lv.wS[gt.wall[1]] = 0; }
  }
  function ringBell(lv, bl) {
    if (bl.rung) return;
    snd('bell'); setTimeout(function () { snd('gate'); }, 900);
    bl.rung = true; bl.swing = 1; bl.lamp.r = 4.8; bl.lamp.base = 0.95;
    lv.interacts.splice(lv.interacts.indexOf(bl.act), 1);
    lv.check = [me.x, me.z, me.yaw];
    var n = lv.bells.filter(function (b) { return b.rung; }).length;
    if (lv.gates[bl.k]) openGate(lv, lv.gates[bl.k]);
    if (n === 3) { openGate(lv, lv.exitGate); lv.exitOpen = true; var ui = lv.interacts.indexOf(lv.unlatch); if (ui >= 0) lv.interacts.splice(ui, 1); toast('BONG! ALL THREE BELLS RANG. THE NORTH GATE SWINGS OPEN.', 6); }
    else toast('BONG! (' + n + '/3)  A SIDE GATE CREAKS OPEN SOMEWHERE. GHOSTS KEEP AWAY FROM A RUNG BELL.', 5);
  }
  function beginGraveyardVisit(lv) {
    lv.ghostModels.forEach(g=>g.visible=false);lv.ghosts.length=0;lv.dryGhostRoll=Math.random()<.5;syncGraveyardGhosts(lv,population.isNight(curTod(0)*24),['rain','storm'].includes(curWeather(0)));
  }
  function syncGraveyardGhosts(lv,night,wet){
    const count=!night?0:wet?2:lv.dryGhostRoll?1:0;
    while(lv.ghosts.length>count)lv.ghosts.pop().g.visible=false;
    while(lv.ghosts.length<count&&lv.ghostCells.length){const i=lv.ghosts.length,g=lv.ghostModels[i];let cells=lv.ghostCells;if(i){const p=lv.ghosts[0].g.position;cells=cells.slice().sort((a,b)=>Math.hypot(b[0]-p.x,b[1]-p.z)-Math.hypot(a[0]-p.x,a[1]-p.z)).slice(0,Math.max(1,Math.floor(cells.length/4)));}const c=cells[Math.floor(Math.random()*cells.length)];g.position.set(c[0],.3,c[1]);g.userData.mat.opacity=.1;g.userData.emat.opacity=.1;g.visible=true;lv.ghosts.push({g,tx:c[0],tz:c[1],ph:Math.random()*TAU,burn:0});}
  }
  function ghostCaught(lv) {
    snd('caught');
    invuln = 2.5; fade(true);
    me.x = lv.check[0]; me.z = lv.check[1]; me.yaw = lv.check[2]; me.pitch = 0;
    toast(lv.bells.some(function (b) { return b.rung; }) ? 'A GHOST PASSED THROUGH YOU. YOU COME TO BY THE LAST BELL YOU RANG.' : 'A GHOST PASSED THROUGH YOU. YOU COME TO AT THE CEMETERY GATE.', 4);
  }
  function updateGraveyard(t, dt) {
    var lv = level, b = lv.mb;
    if (lv.roadT > 0) lv.roadT -= dt;
    lv.bells.forEach(function (bl) { if (bl.swing > 0) { bl.swing = Math.max(0, bl.swing - dt * 0.35); } bl.piv.rotation.z = bl.swing * 0.6 * Math.sin(t * 7); });
    // The global clock is advanced before this update; daylight suppresses every ghost action.
    var night = population.isNight(curTod(0) * 24);
    syncGraveyardGhosts(lv,night,['rain','storm'].includes(curWeather(0)));
    if (!night) return;
    var inMaze = me.x >= b.x0 && me.x <= b.x1 && me.z >= b.z0 && me.z <= b.z1;
    var fx = -Math.sin(me.yaw), fz = -Math.cos(me.yaw);
    lv.ghosts.forEach(function (gh) {
      var p = gh.g.position, dx = me.x - p.x, dz = me.z - p.z, d = Math.hypot(dx, dz) || 0.001;
      var lit = 0, glow = 0;
      if (lightOn && light === 'candle' && d < 4.4) lit = 1 - (d / 4.4) * 0.6;
      if (lightOn && light === 'flashlight' && d < 15) { var cs = (-dx * fx - dz * fz) / d; if (cs > 0.87 && los(me.x, me.z, p.x, p.z)) lit = Math.max(lit, 1 - (d / 15) * 0.5); }
      var near = null;
      lv.lamps.forEach(function (lp) { if (lp.base > 0.1) { var ld = Math.hypot(p.x - lp.x, p.z - lp.z); if (ld < lp.r) glow = Math.max(glow, (1 - ld / lp.r) * lp.base); } });
      lv.bells.forEach(function (bl) { if (bl.rung && Math.hypot(p.x - bl.x, p.z - bl.z) < 4.6) near = bl; });
      var sp, vx, vz;
      if (near) { var ax = p.x - near.x, az = p.z - near.z, ad = Math.hypot(ax, az) || 0.001; vx = ax / ad; vz = az / ad; sp = 1.6; }
      else if (lit > 0.25) { vx = -dx / d; vz = -dz / d; sp = 2.3; gh.burn = Math.min(1, gh.burn + dt * 3); }
      else if (d < 12) { vx = dx / d; vz = dz / d; sp = 1.2; gh.g.rotation.y = Math.atan2(dx, dz); }
      else {
        var tx = gh.tx - p.x, tz = gh.tz - p.z, td = Math.hypot(tx, tz);
        if (td < 0.5) { gh.tx = b.x0 + Math.random() * (b.x1 - b.x0); gh.tz = b.z0 + Math.random() * (b.z1 - b.z0); vx = 0; vz = 0; sp = 0; }
        else { vx = tx / td; vz = tz / td; sp = 0.6; gh.g.rotation.y = Math.atan2(tx, tz); }
      }
      if(d>=12&&!near&&lit<=.25){for(const other of lv.ghosts){if(other===gh)continue;const ox=p.x-other.g.position.x,oz=p.z-other.g.position.z,od=Math.hypot(ox,oz);if(od>.01&&od<6){vx+=ox/od*(6-od)/6;vz+=oz/od*(6-od)/6;}}}
      p.x = Math.max(b.x0, Math.min(b.x1, p.x + vx * sp * dt)); p.z = Math.max(b.z0, Math.min(b.z1, p.z + vz * sp * dt));
      p.y = 0.3 + 0.15 * Math.sin(t * 2 + gh.ph);
      gh.burn = Math.max(0, gh.burn - dt * 0.8);
      var vis = 0.05 + 0.6 * Math.max(lit, glow) + (d < 3.2 ? (3.2 - d) / 3.2 * 0.3 : 0) + gh.burn * 0.3;
      vis = Math.min(0.95, vis * (0.8 + 0.2 * Math.sin(t * 7 + gh.ph)));
      gh.g.userData.mat.opacity = vis; gh.g.userData.emat.opacity = Math.min(1, vis * 1.3);
      gh.g.userData.mat.color.setHex(gh.burn > 0.3 ? 0xffffff : 0xcff6ff);
      gh.wT = (gh.wT === undefined ? 1 + Math.random() * 4 : gh.wT) - dt;
      if (inMaze && gh.wT <= 0 && d < 15) { var shr = lit > 0.25; snd('wail', panOf(p.x, p.z), (shr ? 0.5 : 0.35) * Math.max(0.15, 1 - d / 15), shr); gh.wT = (shr ? 1.2 : 3) + Math.random() * 3; }
      if (inMaze && d < 0.7 && invuln <= 0 && lit <= 0.25 && !near) ghostCaught(lv);
    });
  }

  // ======================= THE BIG CITY (past the graveyard's north gate) =======================
  // Grid: avenues run north-south at CA, streets east-west at CS; blocks sit between them (22 m), roads are 12 m.
  // Rows from north (0) to south (5): suburbs + mall, suburbs, uptown, downtown, midtown, old town edge.
  var CITY = null, seenCity = false;
  // Old Town alley at x=31: the city-side mouth of the cemetery shortcut.
  var CITY_CEMETERY = Object.freeze({ x:31, left:29.6, right:32.4, gateZ:229.2, spawnZ:228.35, triggerZ:229.6 });
  function cityCemeteryGate() {
    var a=CITY_CEMETERY, x=a.x, z=a.gateZ;
    // Stone pillars and lintel; the iron gates stand open against the alley walls.
    bx(0.24,2.85,0.28,0x9390a4,x-1.22,0,z);
    bx(0.24,2.85,0.28,0x9390a4,x+1.22,0,z);
    bx(2.68,0.38,0.32,0x9390a4,x,2.85,z);
    unlit(function () {
      var plaque=nameTex('OLD TOWN CEMETERY');
      signPlane(plaque,2.38,0.29,x,3.04,z-0.166,PI);
      signPlane(plaque,2.38,0.29,x,3.04,z+0.166,0);
      [-1,1].forEach(function(side){
        var sx=x+side*1.22, p=[];
        // Each leaf opens parallel to the alley, never across the walkable opening.
        for(var i=0;i<=6;i++){var zz=z-i*0.18;p.push(sx,0.12,zz,sx,2.24,zz);}
        [0.18,1.05,2.10].forEach(function(y){p.push(sx,y,z,sx,y,z-1.08);});
        lines(p,0x739c83);
        bx(0.16,0.22,0.18,0xffd68c,sx,2.49,z-0.20);
      });
    });
    block(x-1.34,x-1.10,z-1.12,z+0.14);
    block(x+1.10,x+1.34,z-1.12,z+0.14);
    var path=[];path.push(a.left,0.03,216,a.left,0.03,z,a.right,0.03,216,a.right,0.03,z);lines(path,0x8a8aa6);
  }
  var CA = [6, 40, 74, 108, 142], CS = [6, 40, 74, 108, 142, 176, 210];
  var CROWS = ['SUBURBS', 'SUBURBS', 'UPTOWN', 'DOWNTOWN', 'MIDTOWN', 'OLD TOWN EDGE'];
  var AVN = ['1ST AVE', '2ND AVE', 'CENTRAL AVE', '4TH AVE', 'EDSEL AVE'], STN = ['MALL RD', 'ELM ST', 'OAK ST', 'BANK ST', 'MAIN ST', 'MARKET ST', 'DOCK ST'];
  var STOP_S = { 6: 1, 40: 1 };              // the suburbs use all-way stop signs instead of lights
  var LIMIT = [20, 20, 30, 30, 25, 25];      // mph by row, north to south
  var LINE = 8.6;                            // stop line distance from an intersection's centre (crosswalks sit inside it)
  function nearest(arr, v) { var b = arr[0]; arr.forEach(function (a) { if (Math.abs(a - v) < Math.abs(b - v)) b = a; }); return b; }
  function rowAtZ(z) { return Math.max(0, Math.min(5, Math.floor((z - 6) / 34))); }
  function limitAt(z) { return LIMIT[rowAtZ(z)] * 0.27; }
  function sigPhase(t) { var cyc = t % 30; return { cyc: cyc, ns: cyc < 12 ? 'G' : cyc < 15 ? 'Y' : 'R', ew: cyc < 15 ? 'R' : cyc < 27 ? 'G' : 'Y' }; }
  var TEXC = {};
  function signTex(key, w, h, draw) {
    if (TEXC[key]) return TEXC[key];
    var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d'); draw(g, w, h);
    var tex = new THREE.CanvasTexture(c); TEXC[key] = { tex: tex, mat: new THREE.MeshBasicMaterial({ map: tex, transparent: true }) }; return TEXC[key];
  }
  function signPlane(tx, w, h, x, y, z, ry) { var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), tx.mat); m.position.set(x, y, z); m.rotation.y = ry || 0; scene.add(m); return m; }
  function fitFont(g, text, maxW, fs) { g.font = 'bold ' + fs + 'px "Courier New", monospace'; while (g.measureText(text).width > maxW && fs > 10) { fs -= 2; g.font = 'bold ' + fs + 'px "Courier New", monospace'; } }
  function nameTex(name) { return signTex('n:' + name, 256, 48, function (g, w, h) { g.fillStyle = '#0b5a32'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitFont(g, name, w - 22, 28); g.fillText(name, w / 2, h / 2 + 1); }); }
  function stopTex() { return signTex('stop', 128, 128, function (g, w, h) { g.beginPath(); for (var i = 0; i < 8; i++) { var a = (i + 0.5) / 8 * TAU, x = w / 2 + Math.cos(a) * 60, y = h / 2 + Math.sin(a) * 60; if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.closePath(); g.fillStyle = '#c40000'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 5; g.stroke(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 40px "Courier New", monospace'; g.fillText('STOP', w / 2, h / 2 + 2); }); }
  function allWayTex() { return signTex('allway', 128, 40, function (g, w, h) { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#c40000'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 24px "Courier New", monospace'; g.fillText('ALL-WAY', w / 2, h / 2 + 1); }); }
  function speedTex(mph) { return signTex('sp' + mph, 96, 128, function (g, w, h) { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#000'; g.lineWidth = 4; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = '#000'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 17px "Courier New", monospace'; g.fillText('SPEED', w / 2, 26); g.fillText('LIMIT', w / 2, 46); g.font = 'bold 52px "Courier New", monospace'; g.fillText(String(mph), w / 2, 92); }); }
  function glyph(arr, place, kind) {
    function seg(u0, v0, u1, v1) { var a = place(u0, v0), b = place(u1, v1); arr.push(a[0], a[1], a[2], b[0], b[1], b[2]); }
    if (kind === 'walk') {
      for (var i = 0; i < 6; i++) { var a0 = i / 6 * TAU, a1 = (i + 1) / 6 * TAU; seg(Math.cos(a0) * 0.025, 0.09 + Math.sin(a0) * 0.025, Math.cos(a1) * 0.025, 0.09 + Math.sin(a1) * 0.025); }
      seg(0, 0.06, 0.01, -0.02); seg(0.01, -0.02, -0.04, -0.1); seg(0.01, -0.02, 0.05, -0.09); seg(0, 0.045, -0.045, 0.0); seg(0, 0.045, 0.045, 0.02);
    } else {
      seg(-0.04, -0.07, 0.04, -0.07); seg(0.04, -0.07, 0.04, 0.02); seg(-0.04, -0.07, -0.04, 0.02);
      [-0.03, -0.01, 0.01, 0.03].forEach(function (f) { seg(f, 0.02, f, 0.08); }); seg(-0.04, -0.02, -0.065, 0.02);
    }
  }
  var CITY_MSG = 'THE BIG CITY. IT GETS NICER THE FARTHER YOU GET FROM THE RIVER: OLD TOWN, MIDTOWN, DOWNTOWN, UPTOWN, THEN THE SUBURBS AND THE VECTOR MALL. WATCH FOR TRAFFIC. PARK IN MARKED SPACES. ON FOOT, R RECOVERS A STRANDED POSTAL VAN.';
  // S05: all bar locations/interiors/hiring/settlements now live in bar-host.js.
  // Dependencies are injected lazily so the postal engine and city can boot later.
  var barHost = window.ConveyorBarHost.create({
    PI: PI, finance: finance, tapper: window.ConveyorTapper, ui: window.ConveyorTapperUI,
    worldSites: function () { return worldSites; }, getCity: getCity,
    city: function () { return CITY; }, setSeenCity: function (v) { seenCity = v; },
    enter: enter, vehicleOn: vehicleOn,
    pizzaOn: function () { return !!(JOB && JOB.on); },
    postalActive: function () { return !!(POST && POST.active()); },
    withLevel: withLevel, label: label, rectZ: rectZ, rectXZ: rectXZ,
    rect: rect, lines: lines, block: block, box: bx, newLevel: newLevel,
    robot: makeRobot, toast: toast
  });
  window.ConveyorModules.provide('bar.host', barHost);
  // R177: the public bus network and personal terminal share one destination directory.
  function transitOptions(stop) {
    var destinations=[
      ['THE CONVEYOR CLUB',function(instant){return enter(lot,31.0,20.9,.08,'THE BUS DROPS YOU BACK AT THE CLUB.',instant===true);}],
      ['EDSEL MOTOR WORKS',function(instant){return enter(lot,YX+26.5,20.9,.45,'THE BUS DROPS YOU AT THE OLD EDSEL PLANT.',instant===true);}],
      ['THE BIG CITY',toCityByBus],["LITTLE NAPOLEON'S",toPizzaByBus],['CITY POST OFFICE',toPostByBus]
    ].concat(barHost.busOptions());
    var excluded={'CLUB':'THE CONVEYOR CLUB','EDSEL':'EDSEL MOTOR WORKS','BIG CITY':'THE BIG CITY'}[stop];
    return destinations.filter(function(o){return o[0]!==excluded;});
  }
  // Segment 03: single world-site registry. Future local site scripts can register
  // new shops/doors/colliders without editing this engine or getCity().
  var worldSites = window.ConveyorWorldContent;
  window.ConveyorModules.provide('world.content', worldSites);
  // Transitional adapters keep the existing exact build order and game behavior.
  // They must move out of app.js when jobs are extracted in segments 04–07.
  var sharedCore = window.ConveyorSharedCore.create();
  window.ConveyorModules.provide('engine.input',sharedCore.input);
  window.ConveyorModules.provide('engine.hud',sharedCore.hud);
  window.ConveyorModules.provide('world.lifecycle',sharedCore.world);
  var vehicleCore = window.ConveyorVehicleCore.create({
    THREE:THREE, PI:PI, worldSites:function(){return worldSites;},
    player:function(){return me;},keys:function(){return keys;},
    job:function(){return JOB;},city:function(){return CITY;},
    level:function(){return level;},scene:function(){return scene;},
    camera:function(){return camera;},avatar:function(){return avatar;},
    view:function(){return view;},setView:function(v){view=v;},
    inSolid:inSolid,carAt:carAt,setMoving:function(v){moving=v;},
    moving:function(){return moving;},dayLight:function(){return dayLight;},
    toast:toast,sound:snd,updateInventory:updInv,
    withLevel:withLevel,cylinder:cyl,box:bx,unlit:unlit,
    mk:mk,circ:circ,world:worldSites,getCity:getCity,
    parkingCheck:function(kind,x,z,yaw){getCity();return parking.classify(kind,x,z,yaw,'city');}
  });
  window.ConveyorModules.provide('vehicle.core',vehicleCore);
  vehicleCore.registerWorld();
  barHost.registerWorld();
  // The park itself lives in another level, connected through a tiny reversible
  // City world-site entrance, so no addressed blocks or homes are overwritten.
  var spaceExplorerHost = null;
  var amusementHost = window.ConveyorAmusementParkHost.create({
    THREE:THREE,park:amusementPark,parking:parking,
    worldSites:worldSites,newLevel:newLevel,withLevel:withLevel,
    box:bx,cylinder:cyl,label:label,lines:lines,block:block,
    city:function(){return CITY;},enter:enter,toast:toast,
    vehicleOn:vehicleOn,
    // Ride logic is owned by its separate host, NOT the park's renderer.
    rideEnter:function(id){return id==='space-explorer' && !!spaceExplorerHost &&
      spaceExplorerHost.enter();},
    rideStatus:function(){return spaceExplorerHost?spaceExplorerHost.summary():{playablePrototype:false};}
  });
  window.ConveyorModules.provide('world.amusement-park-host',amusementHost);
  amusementHost.registerWorld();
  spaceExplorerHost = window.ConveyorSpaceExplorerHost.create({
    stories:window.ConveyorSpaceExplorerStories,
    engine:window.ConveyorSpaceExplorerEngine,
    operations:window.ConveyorSpaceExplorerOperations,
    effects:window.ConveyorSpaceExplorerFXHost,
    challenges:window.ConveyorSpaceExplorerChallenges,
    crew:window.ConveyorSpaceExplorerCrew,
    director:window.ConveyorSilentTideDirector,
    panel:window.ConveyorSpaceExplorerPanel,document:document,
    newLevel:newLevel,withLevel:withLevel,box:bx,cylinder:cyl,
    label:label,lines:lines,block:block,enter:enter,toast:toast,
    fairground:function(){return amusementHost.level();}
  });
  window.ConveyorModules.provide('world.space-explorer',spaceExplorerHost);
  function paintCityParking(city){
    var marks=[];
    parking.all('city').forEach(function(p){
      if(p.kind!=='street')return;
      var x=p.x,z=p.z,halfW=p.width/2,halfL=p.length/2;
      var ax=p.yaw===0?halfW:halfL,az=p.yaw===0?halfL:halfW,y=0.068;
      marks.push(x-ax,y,z-az,x+ax,y,z-az,x+ax,y,z-az,x+ax,y,z+az,
        x+ax,y,z+az,x-ax,y,z+az,x-ax,y,z+az,x-ax,y,z-az);
    });
    withLevel(city,function(){if(marks.length)lines(marks,0xa9b9d5,0.65);});
  }
  function getCity() { if (!CITY) {
    recB = []; recW = []; CITY = buildCity(); CITY.bldgs = recB; CITY.wins = recW; recB = recW = null;
    buildAddresses(CITY);
    var protectedVenues=barHost.bars().map(function(b){
      return {x:b.position[0],z:b.position[1],label:'bar:'+b.name,radius:5.5};
    });
    protectedVenues.push({x:91,z:115.3,label:'postal-office',radius:5.5});
    if(CITY.pizza)protectedVenues.push({x:CITY.pizza.fx+CITY.pizza.side*1.3,
      z:CITY.pizza.z+1.5,label:'pizza-shop',radius:5.5});
    var parkingBind=parking.configureCity(CITY.addr,protectedVenues);
    if(!parkingBind.ok)console.warn('City parking unavailable: '+parkingBind.status);
    population.assignHomes(CITY.addr); // existing housing remains authoritative
    var businessBinding = businesses.bind(CITY.addr);
    if (!businessBinding.ok) console.warn('City business directory unavailable: ' + businessBinding.status);
    var lifeBinding = humanLife.bind();
    if (!lifeBinding.ok) console.warn('Human life schedules unavailable: ' + lifeBinding.status);
    detailCity(CITY);
    if(parkingBind.ok)paintCityParking(CITY);
    worldSites.attach(CITY, {notify: toast});
    if (businessBinding.ok) mountBusinessSigns(CITY);
    streetModelHost().finishDirect();
  } return CITY; }
  function mountBusinessSigns(city) {
    // Visual names for ONLY previously unsigned, non-residential storefronts.
    // Existing pizza, bar, post office, and original shop signs remain untouched.
    withLevel(city, function () {
      businesses.list().forEach(function (b) {
        if (!b.addedSign) return;
        var x=b.facade[0], z=b.facade[1], w=b.facade[2], d=b.facade[3], h=b.facade[4];
        var px=x, pz=z, ry=0;
        if (b.face==='east') { px=x+w/2+0.085; ry=PI/2; }
        else if (b.face==='west') { px=x-w/2-0.085; ry=-PI/2; }
        else if (b.face==='south') { pz=z+d/2+0.085; ry=0; }
        else { pz=z-d/2-0.085; ry=PI; }
        // Existing numbered plaques occupy 2.72–3.56m; keep names above them,
        // while staying below the 4m Old Town shop roofline.
        var y=Math.min(Math.max(3.78,h-0.34),4.1);
        var sign=label(b.name,b.district==='OLD TOWN'?'#ffe03a':'#b9f6ff',3.4,0.36,px,y,pz,false,false);
        sign.rotation.y=ry;
        sign.userData.businessId=b.id;
        sign.userData.businessAddress=b.address;
      });
    });
  }
  function toPostByBus(instant) { var c = getCity(); var arrived=enter(c, 91, 110.4, PI, 'THE BUS STOPS BY THE CITY POST OFFICE ON BANK STREET. VISIT THE COUNTER TO SIGN UP FOR A MAIL ROUTE.',instant===true); if(arrived!==false)seenCity=true; return arrived; }
  function toPizzaByBus(instant) { var c = getCity(); var v = c.pizza.view; var arrived=enter(c, v.x, v.z, v.yaw, "THE BUS DROPS YOU ACROSS THE STREET FROM LITTLE NAPOLEON'S, ON 1ST AVE. CROSS AT THE CROSSWALK ON THE WALK SIGNAL.",instant===true); if(arrived!==false)seenCity=true; return arrived; }
  function toCityByBus(instant) { var c = getCity(); var arrived=enter(c, 87.5, 203.0, PI / 2, 'THE BUS DROPS YOU IN THE BIG CITY, ON THE OLD TOWN EDGE. WATCH FOR TRAFFIC.',instant===true); if(arrived!==false)seenCity=true; return arrived; }
  function rectZ(p, x, y0, y1, z0, z1) { p.push(x, y0, z0, x, y0, z1, x, y0, z1, x, y1, z1, x, y1, z1, x, y1, z0, x, y1, z0, x, y0, z0); }
  function rectXZ(p, x0, z0, x1, z1, y) { p.push(x0, y, z0, x1, y, z0, x1, y, z0, x1, y, z1, x1, y, z1, x0, y, z1, x0, y, z1, x0, y, z0); }
  var HIDE2 = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  function winFaces(Wn, x, z, w, d, y0, h, fh, litFrac, boarded) {
    for (var y = y0; y + 1.6 < h; y += fh) {
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (f) {
        var len = f[0] ? d : w;
        for (var u = -len / 2 + 1.0; u + 1.0 < len / 2 - 0.4; u += 2.2) {
          var lit = Math.random() < litFrac, arr = lit ? Wn.lit : Wn.dark, brd = boarded && !lit && Math.random() < 0.35;
          if (f[0]) {
            var fx = x + f[0] * (w / 2 + 0.03); rectZ(arr, fx, y, y + 1.3, z + u, z + u + 1.0);
            if (lit) arr.push(fx, y + 0.45, z + u, fx, y + 0.45, z + u + 1.0, fx, y + 0.9, z + u, fx, y + 0.9, z + u + 1.0);
            if (brd) Wn.board.push(fx, y, z + u, fx, y + 1.3, z + u + 1.0, fx, y + 1.3, z + u, fx, y, z + u + 1.0);
            if (recW && !brd) recW.push([fx, y + 0.65, z + u + 0.5, f[0], 0, lit]);
          } else {
            var fz = z + f[1] * (d / 2 + 0.03); rect(arr, x + u, y, x + u + 1.0, y + 1.3, fz);
            if (lit) arr.push(x + u, y + 0.45, fz, x + u + 1.0, y + 0.45, fz, x + u, y + 0.9, fz, x + u + 1.0, y + 0.9, fz);
            if (brd) Wn.board.push(x + u, y, fz, x + u + 1.0, y + 1.3, fz, x + u, y + 1.3, fz, x + u + 1.0, y, fz);
            if (recW && !brd) recW.push([x + u + 0.5, y + 0.65, fz, 0, f[1], lit]);
          }
        }
      });
    }
  }
  function roof(x, y, z, w, d, rh, color) {
    buildingInstancePlace("city1-house-pitched-roof",[x,y,z],[x,y,z,w,d,rh,color],buildingModelContext());
  }
  function matBox(w, h, d, mat, x, y, z, parent) { var geo = new THREE.BoxGeometry(w, h, d), m = new THREE.Mesh(geo, HIDE); m.position.set(x, y + h / 2, z); var ed = new THREE.LineSegments(new THREE.EdgesGeometry(geo), mat); m.add(ed); styleMesh(m, ed, HIDE, colorOf(mat)); parent.add(m); return m; }
  function makeMovingCar(color){return globalThis.ConveyorDynamicModels.create("city1-moving-car",{THREE,scene,bx,matBox,mk},[color]);}
  // a loop is four straights joined by quarter-circle turns inside the intersections
  function makeLoop(a0, a1, s0, s1, cw) {
    var A0 = CA[a0], A1 = CA[a1], S0 = CS[s0], S1 = CS[s1], o = 2.5, R = cw ? 3.0 : 4.5, pts, dirs = [], pcs = [], L = 0, i;
    pts = cw ? [[A0 + o, S0 + o], [A1 - o, S0 + o], [A1 - o, S1 - o], [A0 + o, S1 - o]] : [[A1 + o, S0 - o], [A0 - o, S0 - o], [A0 - o, S1 + o], [A1 + o, S1 + o]];
    for (i = 0; i < 4; i++) { var p0 = pts[i], p1 = pts[(i + 1) % 4]; dirs.push([Math.sign(p1[0] - p0[0]), Math.sign(p1[1] - p0[1])]); }
    for (i = 0; i < 4; i++) {
      var p = pts[i], q = pts[(i + 1) % 4], d = dirs[i], dn = dirs[(i + 1) % 4], len = Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]) - 2 * R;
      pcs.push({ t: 0, x: p[0] + d[0] * R, z: p[1] + d[1] * R, dx: d[0], dz: d[1], len: len, s0: L }); L += len;
      pcs.push({ t: 1, cx: q[0] - d[0] * R + dn[0] * R, cz: q[1] - d[1] * R + dn[1] * R, u0: [-dn[0], -dn[1]], u1: d, R: R, len: PI * R / 2, s0: L }); L += PI * R / 2;
    }
    return { pcs: pcs, L: L, cw: cw };
  }
  function loopAt(lp, s) {
    s = ((s % lp.L) + lp.L) % lp.L;
    for (var i = 0; i < lp.pcs.length; i++) {
      var pc = lp.pcs[i]; if (s >= pc.s0 + pc.len && i < lp.pcs.length - 1) continue;
      var u = s - pc.s0;
      if (pc.t === 0) return [pc.x + pc.dx * u, pc.z + pc.dz * u, pc.dx, pc.dz, true, i, pc.len - u];
      var th = u / pc.R, c = Math.cos(th), sn = Math.sin(th);
      return [pc.cx + pc.R * (pc.u0[0] * c + pc.u1[0] * sn), pc.cz + pc.R * (pc.u0[1] * c + pc.u1[1] * sn), -pc.u0[0] * sn + pc.u1[0] * c, -pc.u0[1] * sn + pc.u1[1] * c, false, i, pc.len - u];
    }
  }
  function rectPath(x0, z0, x1, z1) { return { x0: x0, z0: z0, x1: x1, z1: z1, L: 2 * ((x1 - x0) + (z1 - z0)) }; }
  function rectAt(r, s) {
    var w = r.x1 - r.x0, h = r.z1 - r.z0; s = ((s % r.L) + r.L) % r.L;
    if (s < w) return [r.x0 + s, r.z0, 1, 0]; s -= w;
    if (s < h) return [r.x1, r.z0 + s, 0, 1]; s -= h;
    if (s < w) return [r.x1 - s, r.z1, -1, 0]; s -= w;
    return [r.x0, r.z1 - s, 0, -1];
  }
  function buildCity() {
    var W2 = 148, D2 = 232;
    var lv = newLevel({ name: 'THE BIG CITY', W: W2, D: D2, fogNear: 26, fogFar: 100, bounds: { x0: 2, x1: W2 - 2, z0: 2, z1: 214 } });
    lv.cars = []; lv.peds = []; lv.blinkers = [];
    lv.zoneName = function (x, z) {
      if (z > 216) return x > 130 ? 'BIG CITY · EDSEL AVE' : 'BIG CITY · CEMETERY ALLEY';
      var r = Math.max(0, Math.min(5, Math.floor((z - 6) / 34)));
      if (r === 0 && x > 40 && x < 74) return 'BIG CITY · VECTOR MALL';
      return 'BIG CITY · ' + CROWS[r];
    };
    var LT = {}; ['nsR', 'nsY', 'nsG', 'ewR', 'ewY', 'ewG'].forEach(function (k) { LT[k] = new THREE.LineBasicMaterial({ color: 0x222222 }); });
    lv.lights = LT; lv.antMat = new THREE.LineBasicMaterial({ color: 0xff2b2b });
    withLevel(lv, function () {
      stars();
      var Wn = { dark: [], lit: [], board: [] }, road = [], curb = [], walk = [], zebra = [], pave = [], gutter = [], slab = [], i, j, k, x, z;
      // roads: centre lines between intersections, curbs, crosswalks
      siteInstancePlace("city1-bigcity-road-centerlines",[0,0,0],[road,CA,CS],siteModelContext());
      siteInstancePlace("city1-bigcity-crosswalks",[0,0,0],[zebra,CA,CS],siteModelContext());
      // traffic lights: one pole per intersection, heads show N-S state on two faces and E-W on the other two
      var lp = { nsR: [], nsY: [], nsG: [], ewR: [], ewY: [], ewG: [] };
      var pw = { xW: [], xH: [], zW: [], zH: [] }, stl = [];
      CA.forEach(function (A, ai) { CS.forEach(function (S, si) {
        // stop lines on every approach, just before the crosswalk
        stl.push(A, 0.03, S + LINE, A + 6, 0.03, S + LINE, A - 6, 0.03, S - LINE, A, 0.03, S - LINE, A - LINE, 0.03, S, A - LINE, 0.03, S + 6, A + LINE, 0.03, S - 6, A + LINE, 0.03, S);
        if (STOP_S[S]) {
          // all-way stop: a sign on the right of each approach, facing the oncoming driver
          [[A + 6.7, S + 6.7, 0], [A - 6.7, S - 6.7, PI], [A - 6.7, S + 6.7, -PI / 2], [A + 6.7, S - 6.7, PI / 2]].forEach(function (sg) {
            cyl(0.04, 0.04, 2.6, 6, 0x8a8aa6, sg[0], 0, sg[1]); block(sg[0] - 0.08, sg[0] + 0.08, sg[1] - 0.08, sg[1] + 0.08);
            signPlane(stopTex(), 0.72, 0.72, sg[0] + Math.sin(sg[2]) * 0.05, 2.25, sg[1] + Math.cos(sg[2]) * 0.05, sg[2]);
            signPlane(allWayTex(), 0.5, 0.16, sg[0] + Math.sin(sg[2]) * 0.05, 1.76, sg[1] + Math.cos(sg[2]) * 0.05, sg[2]);
            var oc = []; circ(oc, 0, 0, 0, 0.37, 8, 'xy'); var ol = new THREE.LineSegments(mk(oc), lineMat(0xb0b0d0)); ol.position.set(sg[0], 2.25, sg[1]); ol.rotation.set(0, sg[2], PI / 8); scene.add(ol);
          });
          var nx = A + 6.7, nz = S - 6.7;
          signPlane(nameTex(STN[si]), 1.5, 0.28, nx, 2.95, nz + 0.02, 0); signPlane(nameTex(STN[si]), 1.5, 0.28, nx, 2.95, nz - 0.02, PI);
          signPlane(nameTex(AVN[ai]), 1.5, 0.28, nx + 0.02, 3.25, nz, PI / 2); signPlane(nameTex(AVN[ai]), 1.5, 0.28, nx - 0.02, 3.25, nz, -PI / 2);
          return;
        }
        var px = A + 6.45, pz = S - 6.45;
        cyl(0.07, 0.07, 4.0, 6, 0x8a8aa6, px, 0, pz); block(px - 0.12, px + 0.12, pz - 0.12, pz + 0.12);
        // street names on the pole: the cross street faces the avenue traffic and the other way round
        signPlane(nameTex(STN[si]), 1.6, 0.3, px, 3.45, pz + 0.09, 0); signPlane(nameTex(STN[si]), 1.6, 0.3, px, 3.45, pz - 0.09, PI);
        signPlane(nameTex(AVN[ai]), 1.6, 0.3, px + 0.09, 3.8, pz, PI / 2); signPlane(nameTex(AVN[ai]), 1.6, 0.3, px - 0.09, 3.8, pz, -PI / 2);
        // pedestrian signal: faces along x for people crossing the avenue, along z for people crossing the street
        bx(0.26, 0.3, 0.26, 0x8a8aa6, px, 2.55, pz);
        [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(function (f) {
          var place = f[0] === 0 ? function (u, v) { return [px + u * f[1], 2.7 + v, pz + f[1] * 0.135]; } : function (u, v) { return [px + f[0] * 0.135, 2.7 + v, pz - u * f[0]]; };
          var ax = f[0] === 0 ? 'z' : 'x'; glyph(pw[ax + 'W'], place, 'walk'); glyph(pw[ax + 'H'], place, 'hand');
        });
        bx(0.42, 1.2, 0.42, 0x8a8aa6, px, 4.0, pz);
        [['R', 4.95], ['Y', 4.6], ['G', 4.25]].forEach(function (L) {
          [-1, 1].forEach(function (sd) {
            rect(lp['ns' + L[0]], px - 0.12, L[1] - 0.12, px + 0.12, L[1] + 0.12, pz + sd * 0.22); rect(lp['ns' + L[0]], px - 0.06, L[1] - 0.06, px + 0.06, L[1] + 0.06, pz + sd * 0.22);
            rectZ(lp['ew' + L[0]], px + sd * 0.22, L[1] - 0.12, L[1] + 0.12, pz - 0.12, pz + 0.12); rectZ(lp['ew' + L[0]], px + sd * 0.22, L[1] - 0.06, L[1] + 0.06, pz - 0.06, pz + 0.06);
          });
        });
      }); });
      Object.keys(lp).forEach(function (kk) { scene.add(new THREE.LineSegments(mk(lp[kk]), LT[kk])); });
      lv.pwm = {}; Object.keys(pw).forEach(function (kk) { lv.pwm[kk] = new THREE.LineBasicMaterial({ color: 0x1a1a1a }); scene.add(new THREE.LineSegments(mk(pw[kk]), lv.pwm[kk])); });
      lines(stl, 0xd8d8e8);
      // posted speed limits along every avenue, once per row in each direction
      CA.forEach(function (A) { for (var r0 = 0; r0 < 6; r0++) {
        var zm = CS[r0] + 17, mph = LIMIT[r0];
        [[A + 6.55, zm + 5, 0], [A - 6.55, zm - 5, PI]].forEach(function (sg) {
          cyl(0.04, 0.04, 2.2, 6, 0x8a8aa6, sg[0], 0, sg[1]); block(sg[0] - 0.08, sg[0] + 0.08, sg[1] - 0.08, sg[1] + 0.08);
          signPlane(speedTex(mph), 0.48, 0.64, sg[0] + Math.sin(sg[2]) * 0.05, 1.9, sg[1] + Math.cos(sg[2]) * 0.05, sg[2]);
          var bk = []; rect(bk, -0.24, -0.32, 0.24, 0.32, 0); var bl2 = new THREE.LineSegments(mk(bk), lineMat(0xb0b0d0)); bl2.position.set(sg[0], 1.9, sg[1]); bl2.rotation.y = sg[2]; scene.add(bl2);
        });
      } });
      // blocks
      var SHABBY = ['PAWN', 'DINER', 'LAUNDRY', 'RECORDS', 'DONUTS', 'BAIL BONDS'], SHOPS = ['PIZZA', 'ARCADE', 'BOOKS', 'HOTEL', 'COFFEE', 'TOYS', 'NOODLES', 'RADIO', 'CINEMA', 'FLOWERS'];
      var si = 0, ss = 0, signC = { shabby: '#ff8a3d', shop: '#2ee6d3' };
      function shopFront(x, z, w, d, side, color, sign, sc) {
        // side: -1 = west face, 1 = east face
        var fx = x + side * (w / 2 + 0.04), sp = [];
        buildingInstancePlace((side<0?"city1-shopfront-west-decor":"city1-shopfront-east-decor"),[x,0,z],[fx,sp,z,d,side,color],buildingModelContext());
        // Preserve which numbered building already carries a legacy shop sign.
        // The post office and four bars are protected separately in business-core.
        if (sign && recB && recB.length) {
          var tagged = recB[recB.length-1];
          if (tagged.x===x && tagged.z===z && !tagged.house)
            tagged.legacyShopSign = sign==='PIZZA' ? "LITTLE NAPOLEON'S" : sign;
        }
        if (sign === 'PIZZA' && !lv.pizza) { lv.pizza = { x: x, z: z, w: w, d: d, side: side, fx: fx }; sign = "LITTLE NAPOLEON'S"; sc = '#ff4fa6'; }
        if (sign) label(sign, sc, 3.4, 0.6, fx + side * 0.03, 3.45, z, false, false).rotation.y = side * PI / 2;
      }
      function lamps4(b0x, b0z, b1x, b1z, noSouth) { var mx = (b0x + b1x) / 2, mz = (b0z + b1z) / 2; lamp(mx, b0z + 0.45); if (!noSouth) lamp(mx, b1z - 0.45); lamp(b0x + 0.45, mz); lamp(b1x - 0.45, mz); }
      function house(x, z, faceZ, color) {
        if (recB) recB.push({ x: x, y0: 0, z: z, w: 5.6, h: 2.8, d: 4.6, color: color, house: true, faceZ: faceZ });
        buildingInstancePlace("city1-house-body",[x,0,z],[x,z,color],buildingModelContext()); block(x - 2.8, x + 2.8, z - 2.3, z + 2.3);
        roof(x, 2.8, z, 6.0, 5.0, 1.6, color);
        var fz = z + faceZ * 2.32, hp = [];
        buildingInstancePlace("city1-house-front-entry",[x,0,fz],[x,fz,hp],buildingModelContext());
        buildingInstancePlace("city1-house-yard-tree",[x+3.1,0,z-faceZ*1.6],[x,z,faceZ],buildingModelContext()); block(x + 2.9, x + 3.3, z - faceZ * 1.6 - 0.2, z - faceZ * 1.6 + 0.2);
        var fe2 = [], fzz = z + faceZ * 3.7;
        buildingInstancePlace("city1-house-yard-fence",[x,0,fzz],[x,fzz,fe2],buildingModelContext());
        buildingInstancePlace("city1-house-yard-path",[x,0,fz],[x,fz,fzz],buildingModelContext());
      }
      for (var r = 0; r < 6; r++) for (var c = 0; c < 4; c++) {
        var b0x = CA[c] + 6, b1x = CA[c + 1] - 6, b0z = CS[r] + 6, b1z = CS[r + 1] - 6, ix0 = b0x + 2.5, iz0 = b0z + 2.5;
        rectXZ(curb, b0x, b0z, b1x, b1z, 0.12); rectXZ(walk, b0x + 2.5, b0z + 2.5, b1x - 2.5, b1z - 2.5, 0.02);
        // paving: slab joints across the sidewalk band (2.5 m wide, 1.5 m slabs) and a seam along each kerb
        var pw0 = 2.5, sl = 1.5, ip0 = b0x + pw0, ip1 = b1x - pw0, jp0 = b0z + pw0, jp1 = b1z - pw0;
        for (x = b0x; x <= b1x + 0.01; x += sl) { pave.push(x, 0.025, b0z, x, 0.025, b0z + pw0, x, 0.025, b1z - pw0, x, 0.025, b1z); }
        for (z = b0z; z <= b1z + 0.01; z += sl) { pave.push(b0x, 0.025, z, b0x + pw0, 0.025, z, b1x - pw0, 0.025, z, b1x, 0.025, z); }
        pave.push(b0x + 0.6, 0.025, b0z + 1.25, b1x - 0.6, 0.025, b0z + 1.25, b0x + 0.6, 0.025, b1z - 1.25, b1x - 0.6, 0.025, b1z - 1.25);
        pave.push(b0x + 1.25, 0.025, b0z + 0.6, b0x + 1.25, 0.025, b1z - 0.6, b1x - 1.25, 0.025, b0z + 0.6, b1x - 1.25, 0.025, b1z - 0.6);
        // the sidewalk surface itself: four filled strips around each block, lifted just above the ground
        var sx0 = b0x, sx1 = b1x, sz0 = b0z, sz1 = b1z, q4 = function (ax, az, bx2, bz2) { slab.push(ax, 0.015, az, bx2, 0.015, az, bx2, 0.015, bz2, ax, 0.015, az, bx2, 0.015, bz2, ax, 0.015, bz2); };
        q4(sx0, sz0, sx1, sz0 + pw0); q4(sx0, sz1 - pw0, sx1, sz1); q4(sx0, sz0 + pw0, sx0 + pw0, sz1 - pw0); q4(sx1 - pw0, sz0 + pw0, sx1, sz1 - pw0);
        // a gutter line 0.6 m in from each kerb, on the road side
        gutter.push(b0x - 0.6, 0.03, b0z - 0.6, b1x + 0.6, 0.03, b0z - 0.6, b0x - 0.6, 0.03, b1z + 0.6, b1x + 0.6, 0.03, b1z + 0.6);
        lamps4(b0x, b0z, b1x, b1z, r === 5 && c === 2);
        var style = r === 5 ? 'shabby' : r === 4 ? 'shop' : r === 3 ? 'office' : r === 2 ? 'tower' : 'house';
        if (r === 0 && c === 1) style = 'mall'; if (r === 0 && c === 2) style = 'parking';
        if (style === 'shabby' || style === 'shop') {
          for (var lx = 0; lx < 2; lx++) for (var lz = 0; lz < 2; lz++) {
            var w = 7.6, d = 7.6, h = style === 'shabby' ? 4 + Math.random() * 4 : 7 + Math.random() * 7;
            var cx = ix0 + 4 + lx * 9, cz = iz0 + 4 + lz * 9;
            var col = style === 'shabby' ? [0x8a3b5b, 0xb06a3a, 0x6b5a8a][(Math.random() * 3) | 0] : [0x2ee6d3, 0x4fc3f7, 0x39ff7a][(Math.random() * 3) | 0];
            buildingInstancePlace((style==='shabby'?"city1-shabby-shell":"city1-shop-shell"),[cx,0,cz],[cx,cz,w,h,d,col],buildingModelContext()); block(cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2);
            winFaces(Wn, cx, cz, w, d, 3.4, h, 3.0, style === 'shabby' ? 0.12 : 0.3, style === 'shabby');
            var side = lx === 0 ? -1 : 1, sign = null;
            if (style === 'shabby' && lz === 1 && lx === (r + c) % 2) sign = SHABBY[(si++) % SHABBY.length];
            if (style === 'shop' && lz === (lx + c) % 2) sign = SHOPS[(ss++) % SHOPS.length];
            shopFront(cx, cz, w, d, side, col, sign, signC[style]);
            if (style === 'shabby' && Math.random() < 0.6) { var tx2 = cx + side * (w / 2 + 0.9), tz2 = cz - 2.6; cyl(0.28, 0.24, 0.8, 8, 0x55c25a, tx2, 0, tz2); block(tx2 - 0.3, tx2 + 0.3, tz2 - 0.3, tz2 + 0.3); }
          }
        } else if (style === 'office') {
          [0, 1].forEach(function (hz) {
            var w = 17, d = 7.6, h = 14 + Math.random() * 10, cx = ix0 + 8.5, cz = iz0 + 3.8 + hz * 9.4;
            buildingInstancePlace("city1-office-shell",[cx,0,cz],[cx,cz,w,h,d],buildingModelContext()); block(cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2);
            winFaces(Wn, cx, cz, w, d, 3.2, h, 3.0, 0.32, false);
            buildingInstancePlace("city1-office-entry-frames",[cx,0,cz],[cx,cz,w],buildingModelContext());
          });
        } else if (style === 'tower') {
          var cx3 = ix0 + 8.5, cz3 = iz0 + 8.5, h1 = 8 + Math.random() * 4, h2 = h1 + 14 + Math.random() * 12, h3 = h2 + 6 + Math.random() * 6;
          buildingInstancePlace("city1-tiered-tower-shell",[cx3,0,cz3],[cx3,cz3,h1,h2,h3],buildingModelContext());
          winFaces(Wn, cx3, cz3, 15, 15, 3.4, h1, 3.0, 0.4, false); winFaces(Wn, cx3, cz3, 11, 11, h1 + 1, h2, 3.0, 0.5, false); winFaces(Wn, cx3, cz3, 7, 7, h2 + 1, h3, 3.0, 0.55, false);
          var an = []; an.push(cx3, h3, cz3, cx3, h3 + 4, cz3); lines(an, 0xb0b0d0);
          var ab = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), HIDE); ab.position.set(cx3, h3 + 4.1, cz3);
          ab.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(0.2, 0.2, 0.2)), lv.antMat)); scene.add(ab);
          buildingInstancePlace("city1-tower-entrance-panels",[cx3,0,cz3],[cx3,cz3],buildingModelContext());
        } else if (style === 'house') {
          var hc = [0xb08bff, 0x8a5cf6, 0x2ee6d3, 0xff7ac0];
          for (var hx = 0; hx < 2; hx++) for (var hz2 = 0; hz2 < 2; hz2++) house(ix0 + 4 + hx * 9, iz0 + 4 + hz2 * 9, hz2 === 0 ? -1 : 1, hc[(hx + hz2 + c) % 4]);
        } else if (style === 'mall') {
          var mx = (b0x + b1x) / 2, mz = (b0z + b1z) / 2 - 0.5;
          buildingInstancePlace("city1-vector-mall-shell",[mx,0,mz],[mx,mz],buildingModelContext());
          var gl = [], fz = mz + 7.04; rect(gl, mx - 3, 0, mx + 3, 3.4, fz); for (var q2 = mx - 2.25; q2 < mx + 3; q2 += 0.75) gl.push(q2, 0, fz, q2, 3.4, fz);
          [0.9, 2.2].forEach(function (yy) { gl.push(mx - 8.5, 4.6 + yy, fz, mx + 8.5, 4.6 + yy, fz); }); lines(gl, 0xb9f6ff);
          label('VECTOR MALL', '#ff4fa6', 9, 1.4, mx, 6.0, fz + 0.03, false, true);
          label('OPENING SOON', '#ffe03a', 3.4, 0.5, mx, 3.9, fz + 0.03, false, false);
          lv.interacts.push({ x0: mx - 3.5, x1: mx + 3.5, z0: fz, z1: fz + 2.2, aim:[-1.8,0,1.8].map(function(v){return [mx+v,1.5,fz];}), text: 'VECTOR MALL · OPENING SOON', act: function () { toast('THE DOORS ARE LOCKED. THROUGH THE GLASS YOU SEE ESCALATORS AND EMPTY SHOPS. OPENING SOON.', 4); } });
        } else if (style === 'parking') {
          siteInstancePlace("city1-vector-mall-parking-lines",[b0x,0,b0z],[b0x,b1x,b0z,b1z],siteModelContext());
          [[b0x + 5.4, b0z + 6.8, 0xff4fa6], [b0x + 11, b0z + 6.8, 0x2ee6d3], [b0x + 13.8, b1z - 6.8, 0xffe03a], [b0x + 8.2, b1z - 6.8, 0x8a5cf6], [b1x - 5.4, b0z + 6.8, 0x4fc3f7]].forEach(function (cr) { car(cr[0], cr[1], cr[2]); });
          label('MALL PARKING', '#4fc3f7', 3.0, 0.45, (b0x + b1x) / 2, 2.6, b1z - 1.2, true, false);
        }
      }
      // the city keeps going past the edge roads: a ring of buildings matching each district
      var RH = [4, 4, 26, 16, 9, 5], RC = [0xb08bff, 0xb08bff, 0xffe03a, 0x4fc3f7, 0x2ee6d3, 0x8a3b5b];
      function rowOf(zz) { return Math.max(0, Math.min(5, Math.floor((zz - 6) / 34))); }
      function ringB(x, z, w, d) {
        var r2 = z < 0 ? 0 : rowOf(z), h = RH[r2] * (0.75 + Math.random() * 0.5), col = RC[r2];
        if (r2 <= 1) { solidBox(x, 0, z, w * 0.7, 3, d * 0.6, col); roof(x, 3, z, w * 0.75, d * 0.65, 1.6, col); return; }
        solidBox(x, 0, z, w, h, d, col); winFaces(Wn, x, z, w, d, 1.4, h, 3.0, r2 === 5 ? 0.12 : 0.35, r2 === 5);
      }
      for (z = 2; z < 214; z += 11) { ringB(-7.5, z + 4.5, 11, 9.4); ringB(W2 + 7.5, z + 4.5, 11, 9.4); }
      for (x = -12; x < W2 + 12; x += 11) ringB(x + 4.5, -7.5, 9.4, 11);
      for (x = -12; x < W2 + 12; x += 11) {
        if (x + 9.4 > 134 && x < 150) continue; // Edsel Avenue stays open.
        var center=x+4.5;
        // Widen just the two buildings flanking the pictured alley (25.5 and 36.5).
        ringB(center,223.5,(center===25.5||center===36.5)?8.2:9.4,11);
      }
      curb.push(0.4, 0.12, 0, 0.4, 0.12, 216, W2 - 0.4, 0.12, 0, W2 - 0.4, 0.12, 216, 0, 0.12, 0.4, W2, 0.12, 0.4, 0, 0.12, 215.6, CITY_CEMETERY.left, 0.12, 215.6, CITY_CEMETERY.right, 0.12, 215.6, 136, 0.12, 215.6);
      // Edsel Ave comes in at the south-east corner from River Road
      siteInstancePlace("city1-bigcity-edsel-ave-lines",[136,0,216],[],siteModelContext());
      label('↓ EDSEL AVE · RIVER ROAD', '#4fc3f7', 3.4, 0.42, 142, 2.2, 230.5, true, false);
      lamp(135.4, 224); lamp(147.2, 224);
      if (slab.length) { var sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(slab, 3)); var sm = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ color: 0x2a1f6e, side: THREE.DoubleSide })); scene.add(sm); }
      lines(road, 0xffe03a); lines(curb, 0xd9a8ff); lines(walk, 0x3a2a78); lines(pave, 0x6f5cd6); lines(gutter, 0x3d2c8a); lines(zebra, 0xd8d8e8);
      lines(Wn.dark, 0x3a4a7a); lines(Wn.lit, 0xffe03a); lines(Wn.board, 0xb07a4a);
      // Cemetery shortcut meets the city at the end of the Old Town alley.
      cityCemeteryGate();
      // bus shelter on the old town edge
      shelter(91, 202.7, 'CITY TRANSIT · BIG CITY', 'BIG CITY');
      // traffic: loops around blocks, clockwise (right turns) and counter-clockwise (left turns)
      var palC = [0xff4fa6, 0x2ee6d3, 0xffe03a, 0x8a5cf6, 0x4fc3f7, 0xff8a3d, 0x39ff7a, 0xffffff];
      var loops = [[0, 4, 0, 6, true], [0, 4, 0, 6, false], [1, 3, 1, 5, true], [1, 3, 1, 5, false], [0, 2, 2, 6, true], [2, 4, 2, 6, false], [0, 2, 0, 3, false], [2, 4, 0, 3, true], [1, 2, 3, 6, true], [2, 3, 3, 6, false], [0, 1, 4, 6, false], [3, 4, 4, 6, true], [1, 4, 5, 6, true], [0, 3, 5, 6, false], [0, 4, 3, 4, true], [0, 4, 2, 3, false]];
      var id = 0;
      loops.forEach(function (L) {
        var lpth = makeLoop(L[0], L[1], L[2], L[3], L[4]), n = Math.max(1, Math.min(4, Math.round(lpth.L / 150)));
        for (var q = 0; q < n; q++) {
          var cg = makeMovingCar(palC[(id * 3 + q) % palC.length]);
          lv.cars.push({ id: id++, lp: lpth, s: lpth.L * q / n + Math.random() * 8, v: 0, vmax: Math.random() < 0.12 ? 1.12 : 0.88 + Math.random() * 0.14, g: cg, L: cg.userData.lights });
        }
      });
      // Big City sidewalk residents are humans; all bots, including service bots, stay near Edsel
      var pedBlocks = [];
      for (r = 0; r < 6; r++) for (c = 0; c < 4; c++) if (!(r === 5 && c === 2)) pedBlocks.push([r, c]);
      for (k = 0; k < 29; k++) {
        var bk2 = pedBlocks[(Math.random() * pedBlocks.length) | 0], pth = pedRect(bk2[0], bk2[1]);
        var pg = CharKit.build(CharKit.randomSpec('human')); scene.add(pg);
        lv.peds.push({ g: pg, blk: bk2, r: pth, s: Math.random() * pth.L, sp: 1.0 + Math.random() * 0.6, rev: Math.random() < 0.5, kit: true, cross: true, mode: 'walk', ph: Math.random() * 6 });
        popTrack(pg, k < 26 ? 'city-human' : 'city-stranger');
      }
    });
    // edges: the city ends in fog at the sides; the cemetery road leads south
    lv.solids.push([-6, 0.4, -6, D2 + 6], [W2 - 0.4, W2 + 6, -6, D2 + 6], [-6, W2 + 6, -6, 0.4], [-6, CITY_CEMETERY.left, 216, D2 + 6], [CITY_CEMETERY.right, 136, 216, D2 + 6], [-1000,1000,233,1000]);
    lv.spawnUp = [CITY_CEMETERY.x, CITY_CEMETERY.spawnZ];
    // Road and cemetery alley cross the common geographic seam.
    withLevel(lv,()=>geography.installCity({T:THREE,lv,label}));
    lv.interacts.push({ x0: 88.6, x1: 93.4, z0: 201.8, z1: 205.2, aim:busAim(91,202.7), text: 'F · FULL VIEW', busTerminal: true,
      act: function () { busMenu('BIG CITY', transitOptions('BIG CITY')); } });
    lv.honkT = 0; lv.ticketT = 0; lv.inter = {};
    lv.carById = {}; lv.cars.forEach(function (c) { lv.carById[c.id] = c; });
    return lv;
  }
  // S09: city traffic rules, street signals, road users and pedestrian crossings
  // are now provided by traffic-core.js. Shared game supplies stable services.
  var trafficCore=window.ConveyorTrafficCore.create({
    CA:CA,CS:CS,LINE:LINE,STOP_S:STOP_S,
    level:function(){return level;},player:function(){return me;},
    rectPath:rectPath,rectAt:rectAt,nearest:nearest,loopAt:loopAt,
    sigPhase:sigPhase,limitAt:limitAt,
    vehicleOn:vehicleOn,sound:snd,panOf:panOf,toast:toast,updateTickets:updTix,
    ticket:function(){return ++tickets;},
    impact:function(car){var hit=impactCore.hit(car);if(hit)snd('impact',panOf(car.x,car.z),Math.max(0.35,Math.min(0.75,0.35+(car.speed||0)*0.09)));return hit;},
    impactActive:function(){return impactCore.active();},
    impactReady:function(){return impactCore.canHit();}
  });
  window.ConveyorModules.provide('world.traffic',trafficCore);
  function carAt(x,z,r){return trafficCore.carAt(x,z,r);}
  function pedRect(r,c){return trafficCore.pedestrianRect(r,c);}
  function crosswalkAt(x,z){return trafficCore.crosswalkAt(x,z);}
  function walkOK(axis,S,P){return trafficCore.walkOK(axis,S,P);}
  function updateCity(t,dt){return trafficCore.frame(t,dt);}

  // ======================= PLAYER, HUD, LOOP =======================
  var me = { x: 16.6, z: 17.2, yaw: 0, pitch: 0, bob: 0 }, invuln = 0;
  // S09.4: an impact must land on clear ground; a car may move INTO a walker
  // even though normal walking correctly refuses moving INTO cars.
  var impactCore = window.ConveyorImpactCore.create({
    player:function(){return me;},level:function(){return level;},
    inSolid:inSolid,carAt:carAt,vehicleOn:vehicleOn
  });
  window.ConveyorModules.provide('player.impact',impactCore);
  function snd(name) { var S = window.SND; if (S && S[name]) S[name].apply(S, Array.prototype.slice.call(arguments, 1)); }
  function panOf(x, z) { var dx = x - me.x, dz = z - me.z, d = Math.hypot(dx, dz) || 1; return (dx * Math.cos(me.yaw) - dz * Math.sin(me.yaw)) / d; }
  var keys = sharedCore.input.keys, curAct = null, curAim = null, useBtn = null;
  // R164: the diner shares the outdoor level and ordinary interaction HUD.
  var dinerSeating=null, dinerSeat=null, dinerFDown=false, dinerService=null;
  // R170: one center-of-view interaction policy for static and moving objects.
  // 22 degrees from the view axis. Approach/range gates remain independent.
  var USE_ANGLE=22*Math.PI/180,USE_DOT=Math.cos(USE_ANGLE);
  // R187: the indicator reflects the actual selected F target, never a separate pick list.
  var focusIndicator=document.getElementById('cc-focus-indicator'),focusProjection=new THREE.Vector3();
  function focusStrength(target){
    if(!target||!Number.isFinite(target.dot))return null;
    if(Number.isFinite(target.focusStrength))return Math.max(0,Math.min(1,target.focusStrength));
    // Angle rather than dot-product fraction gives a perceptually even falloff.
    return Math.max(0,Math.min(1,1-Math.acos(Math.max(-1,Math.min(1,target.dot)))/USE_ANGLE));
  }
  function hideFocusIndicator(){if(focusIndicator)focusIndicator.hidden=true;}
  function updateFocusIndicator(target){
    if(!focusIndicator)return;
    if(menuOpen||personalOpen||dinerMenuOpen()||mapSize===4||impactCore.active()||
      (window.BOOTH&&BOOTH.active)||(window.ConveyorTapperUI&&ConveyorTapperUI.active())||
      !document.getElementById('start').hidden){hideFocusIndicator();return;}
    var strength=focusStrength(target),left=50,top=50;
    // In third person, the camera looks at the avatar, not down the player's aim axis.
    // Project the same player-eye ray instead of implying that the camera centre is the target.
    if(view==='third'&&!dinerSeat){
      var e=interactionEye(),d=target&&Number.isFinite(target.distance)?target.distance:3.2;
      focusProjection.set(e.x+e.fx*d,e.y+e.fy*d,e.z+e.fz*d).project(camera);
      if(!Number.isFinite(focusProjection.x)||Math.abs(focusProjection.x)>.98||Math.abs(focusProjection.y)>.98||focusProjection.z< -1||focusProjection.z>1){hideFocusIndicator();return;}
      left=(focusProjection.x+1)*50;top=(1-focusProjection.y)*50;
    }
    focusIndicator.hidden=false;focusIndicator.style.left=left+'%';focusIndicator.style.top=top+'%';
    focusIndicator.toggleAttribute('data-target',strength!==null);
    focusIndicator.style.opacity=(strength===null?.38:.38+.62*strength).toFixed(3);
    focusIndicator.style.setProperty('--cc-focus-glow',((strength||0)*8).toFixed(2)+'px');
  }
  function interactionEye(){
    var y=dinerSeat?dinerSeat.seat.eye:1.5+Math.sin(me.bob)*.035+impactCore.height()*.52;
    return {x:me.x,y:y+window.ConveyorRecovery.groundHeight(level,me.x,me.z),z:me.z,
      fx:-Math.sin(me.yaw)*Math.cos(me.pitch),fy:Math.sin(me.pitch),fz:-Math.cos(me.yaw)*Math.cos(me.pitch)};
  }
  function bestAim(points,eye){
    var best=null;
    for(var p of points){
      var dx=p[0]-eye.x,dy=p[1]-eye.y,dz=p[2]-eye.z,d=Math.hypot(dx,dy,dz);
      if(d<.015)continue;
      var dot=(dx*eye.fx+dy*eye.fy+dz*eye.fz)/d;
      if(dot<USE_DOT)continue;
      // Angular alignment wins; distance breaks nearly exact angular ties.
      if(!best||dot>best.dot+1e-7||(Math.abs(dot-best.dot)<=1e-7&&d<best.distance))best={dot:dot,distance:d};
    }
    return best;
  }
  function betterUse(a,b){return !b||a.dot>b.dot+1e-7||(Math.abs(a.dot-b.dot)<=1e-7&&a.distance<b.distance);}
  function busAim(x,z){return [-1.1,0,1.1].map(function(dx){return [x+dx,1.48,z-.65];});}
  function insideApproach(it){return me.x>it.x0&&me.x<it.x1&&me.z>it.z0&&me.z<it.z1;}
  function selectUseTarget(){
    // These are actions on the player's current state, not objects in the world.
    if(dinerSeat){var seatedBest=null,seatedEye=interactionEye();if(dinerService)for(var item of [...dinerService.itemTargets(dinerSeat),...dinerService.socialTargets(dinerSeat),dinerService.talkTarget(me.x,me.z)].filter(Boolean)){var score=bestAim(item.aim,seatedEye);if(score&&betterUse(score,seatedBest))seatedBest={...item,...score};}return seatedBest||{text:'F · STAND UP',act:standDiner,key:'stand',dinerSeat:true};}
    if(mopedOn())return {text:'F · GET OFF THE MOPED',act:dismountMoped,key:'dismount'};
    if(postalDriving())return {text:'F · PARK THE POSTAL VAN',act:postInteractVan,key:'park'};
    if(impactCore.active())return null;
    var eye=interactionEye(),best=null;
    if(level===lot&&dinerService&&!vehicleOn()){var surface=dinerService.surfaceIntent(eye,me.x,me.z);if(surface)return surface.target?{...surface.target,...bestAim(surface.target.aim,eye)}:null;}
    function offer(it,points,key,score){
      score=score||bestAim(points,eye);if(score&&betterUse(score,best))best={...it,...score,key:key};
    }
    var lifts=level===lot&&window.ConveyorA2ElevatorAlcove;
    if(lifts&&lifts.inside(me.x,me.z)!==null){
      var hitButton=lifts.rayButton(me.x,me.z,{x:eye.x,y:eye.y,z:eye.z},{x:eye.fx,y:eye.fy,z:eye.fz},true);
      if(!hitButton)return null;var n=hitButton.n;
      return {text:'F · SELECT FLOOR '+(n<0?'B'+(-n):n),key:'floor-'+n,dot:hitButton.dot,distance:hitButton.distance,focusStrength:hitButton.focusStrength,act:function(){if(lifts.press(me.x,me.z,n))snd('click');}};
    }
    for(var it of level.interacts){
      if(!insideApproach(it)||!it.text||typeof it.act!=='function')continue;
      // Vehicle targets use their real moving anchors, below, rather than a stale rectangle.
      if(CITY&&level===CITY&&(it===CITY.mopedIt||it===CITY.postVanIt||it.act===postInteractVan||/POSTAL VAN|POSTAL EMPLOYEES ONLY/.test(it.text)))continue;
      var points=it.aim;
      // Legacy registrations are supported, but never proximity-only. New objects supply explicit 3D anchors.
      if(!points)points=[[(it.x0+it.x1)/2,1.5,(it.z0+it.z1)/2]];
      if(it.busTerminal&&me.z<points[0][2])continue;
      if(it.aimDirection)points=[[eye.x-10,eye.y,eye.z]];
      offer(it,points,it);
    }
    if(lifts&&lifts.target(me.x,me.z)!==null){
      // Both adjacent cars compete by aim instead of choosing by the player's z coordinate.
      [1.30,3.78].forEach(function(centre,bay){
        var p=lifts.group.position, x=p.x+1.095,z=p.z+centre,buttonZ=p.z+2.54+(bay===0?-.17:.17);
        var pts=[[x,1.5,z],[x,1.5,z-.48],[x,1.5,z+.48],[x,1.32,buttonZ]];
        offer({text:'F · CALL ELEVATOR',elevatorCall:true,act:function(){if(lifts.call(bay))snd('click');}},pts,'lift-'+bay);
      });
    }
    var hit=dinerSeatTarget();
    if(hit){let id=hit.group.id;offer({text:'F · SIT AT '+hit.group.label,dinerSeat:true,act:function(){sitDiner(id);}},null,'seat-'+id,hit.aimScore);}
    if(level===lot&&dinerService&&!vehicleOn())for(var serviceTarget of dinerService.targets(me.x,me.z))offer(serviceTarget,serviceTarget.aim,serviceTarget.key);
    var movingTargets=aimTargets(eye).concat(popGreetTargets());
    for(var target of movingTargets)offer(target,target.aim,target.key);
    return best;
  }
  var dinerDialog=document.getElementById('diner-dialog'),dinerDialogue=document.getElementById('diner-dialogue'),dinerChoices=document.getElementById('diner-menu-choices'),dinerStatus=document.getElementById('diner-order-status'),dinerClose=document.getElementById('diner-close'),dinerAsk=document.getElementById('diner-ask-status'),dinerConversation=null;
  function dinerMenuOpen(){return !dinerDialog.hidden;}
  function dinerSpeak(text){try{if(window.SND?.muted||!window.speechSynthesis||!window.SpeechSynthesisUtterance)return;var voice=speechSynthesis.getVoices().find(v=>v.localService&&/^en/i.test(v.lang));if(!voice)return;var u=new SpeechSynthesisUtterance(text);u.voice=voice;u.rate=.95;u.volume=.72;speechSynthesis.speak(u);}catch(_){}}
  var dinerSocialButtons=document.createElement('div');dinerSocialButtons.id='diner-social-choices';dinerSocialButtons.hidden=true;dinerSocialButtons.style.cssText='display:flex;gap:12px;flex-wrap:wrap;margin:12px 0';dinerSocialButtons.innerHTML='<button type="button">CHAT</button><button type="button">NOT RIGHT NOW</button>';dinerChoices.after(dinerSocialButtons);var dinerSocialCtx=null;
  function openDinerSocial(ctx){if(menuOpen||personalOpen||dinerMenuOpen())return;dinerSocialCtx=ctx;dinerConversation=null;dinerDialog.hidden=false;dinerChoices.hidden=true;dinerAsk.hidden=true;dinerSocialButtons.hidden=false;dinerSocialButtons.style.display='flex';dinerSocialButtons.querySelectorAll('button').forEach(b=>b.disabled=false);dinerSocialButtons.children[0].disabled=ctx.willing===false;dinerDialogue.textContent=ctx.greeting;dinerStatus.textContent=ctx.id.toUpperCase();sharedCore.input.clear();drag=false;dinerSpeak(ctx.greeting);dinerSocialButtons.querySelector(ctx.willing===false?'button:nth-child(2)':'button').focus();updateUsePrompt();}
  dinerSocialButtons.children[0].addEventListener('click',()=>{if(!dinerSocialCtx)return;dinerDialogue.textContent=dinerSocialCtx.reply();dinerSpeak(dinerDialogue.textContent);dinerSocialButtons.children[0].disabled=true;dinerClose.focus();});dinerSocialButtons.children[1].addEventListener('click',()=>{dinerSocialCtx?.decline();closeDinerMenu();});dinerSocialButtons.style.display='none';
  function openDinerMenu(ctx){if(menuOpen||dinerMenuOpen())return;dinerSocialCtx=null;dinerSocialButtons.hidden=true;dinerSocialButtons.style.display='none';dinerConversation=ctx;dinerDialog.hidden=false;dinerChoices.hidden=ctx.count>=ctx.limit;dinerAsk.hidden=!ctx.ownCount;dinerDialogue.textContent=ctx.ownCount?'You already have an order in. Would you like to add something or check on it?':ctx.count>=ctx.limit?'I’m sorry, the kitchen is rather busy. Please try again in a little while.':'Hello, welcome to the Automaton Diner! What can I get for you?';dinerStatus.textContent=ctx.summary;sharedCore.input.clear();drag=false;dinerSpeak(dinerDialogue.textContent);(dinerChoices.hidden?(dinerAsk.hidden?dinerClose:dinerAsk):dinerChoices.querySelector('button')).focus();updateUsePrompt();}
  function closeDinerMenu(){dinerDialog.hidden=true;dinerConversation=null;dinerSocialCtx=null;dinerSocialButtons.hidden=true;dinerSocialButtons.style.display='none';sharedCore.input.clear();canvas.focus({preventScroll:true});updateUsePrompt();}
  function chooseDinerMeal(kind){if(!dinerConversation||dinerChoices.hidden)return;var n=dinerConversation.order(kind);if(!n){dinerDialogue.textContent='The kitchen is full. Please collect an order first.';return;}dinerChoices.hidden=true;dinerDialogue.textContent='Thank you! '+(dinerConversation.tableService?'Make yourself comfortable. I’ll bring order '+n+' to your seat.':'Have a seat. I’ll call you when order '+n+' is ready.');dinerStatus.textContent=dinerConversation.summaryNow();dinerAsk.hidden=false;dinerSpeak(dinerDialogue.textContent);dinerClose.focus();}
  dinerChoices.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>chooseDinerMeal(b.dataset.meal)));dinerClose.addEventListener('click',closeDinerMenu);
  function askDinerStatus(){if(!dinerConversation||dinerAsk.hidden)return;dinerDialogue.textContent=dinerConversation.status();dinerStatus.textContent=dinerConversation.summaryNow();dinerSpeak(dinerDialogue.textContent);}
  dinerAsk.addEventListener('click',askDinerStatus);
  function dinerMenuKey(e){var k=e.key.toLowerCase();if(k==='f'||k==='escape'){e.preventDefault();if(!e.repeat&&!dinerFDown){if(k==='f')dinerFDown=true;closeDinerMenu();}}else if(k==='1'||k==='2'){e.preventDefault();if(!e.repeat)chooseDinerMeal(k==='1'?'burger':'soup');}else if(k==='3'){e.preventDefault();if(!e.repeat)askDinerStatus();}else if(k==='tab'){var b=[...dinerDialog.querySelectorAll('button')].filter(x=>!x.closest('[hidden]')),i=b.indexOf(document.activeElement);if((e.shiftKey&&i===0)||(!e.shiftKey&&i===b.length-1)){e.preventDefault();b[e.shiftKey?b.length-1:0].focus();}}else if(k!=='enter'&&k!==' ')e.preventDefault();}
  function dinerAudible(){return level===lot&&me.x>4&&me.x<21.4&&me.z>-10.8&&me.z<3.2;}
  function updateUsePrompt(){
    curAct=(menuOpen||personalOpen||dinerMenuOpen()||r006Host?.testWing?.isOpen())?null:selectUseTarget();curAim=null;
    promptEl.textContent=curAct?curAct.text:'';promptEl.classList.toggle('on',!!curAct);
    if(!useBtn)useBtn=document.getElementById('t-use');
    if(useBtn)useBtn.classList.toggle('lit',!!curAct);
    updateFocusIndicator(curAct);
  }

  function dinerStandingClear(x,z){
    return !inSolid(x,z,.32)&&!carAt(x,z,.32)&&actorStepClear(level,x,z,x,z,.32)&&!level.triggers.some(function(t){return x>t.x0-.32&&x<t.x1+.32&&z>t.z0-.32&&z<t.z1+.32;});
  }
  function clearDinerSeat(){
    if(!dinerSeat)return;
    if(dinerService)dinerService.leave(dinerSeat);
    dinerSeating.release(dinerSeat.seat.id,me);view=dinerSeat.previousView;dinerSeat=null;
    sharedCore.input.clear();moving=false;me.bob=0;curAct=null;curAim=null;
  }
  function dinerSeatTarget(){
    return level===lot&&dinerSeating&&!vehicleOn()&&!impactCore.active()&&dinerStandingClear(me.x,me.z)?dinerSeating.target(me.x,me.z,me.yaw,function(points){return bestAim(points,interactionEye());},function(s){return !dinerService||dinerService.canSeat(s);},!dinerService||!dinerService.carried()):null;
  }
  function sitDiner(groupId){
    var hit=dinerSeatTarget();if(!hit||hit.group.id!==groupId||!dinerSeating.reserve(hit.seat.id,me))return;
    dinerSeat={seat:hit.seat,group:hit.group,entry:{x:me.x,z:me.z},previousView:view};
    me.x=hit.seat.x;me.z=hit.seat.z;me.yaw=hit.seat.yaw;me.pitch=0;me.bob=0;
    if(dinerService)dinerService.sit(dinerSeat);
    sharedCore.input.clear();moving=false;view='first';curAct=null;curAim=null;
  }
  function standDiner(){
    if(!dinerSeat)return;
    var state=dinerSeat,origin=window.ConveyorModels.automatonDinerFurnishings.origin;
    // Prefer the exact legal position from which the player sat. A local aisle fallback
    // is only needed if a dynamic obstacle has since occupied that position.
    var spots=[state.entry];
    if(state.group.id==='window-counter'){
      for(var dz of [11.65,11.45,11.25])for(var dx of [0,-.4,.4,-.8,.8])spots.push({x:state.seat.x+dx,z:origin.z+dz});
    }else{
      for(var x of [4.42,4.62,4.82,5.02])for(var off of [0,-.4,.4,-.8,.8])spots.push({x:origin.x+x,z:origin.z+state.group.centreZ+off});
    }
    var spot=spots.find(function(p){return dinerStandingClear(p.x,p.z);});
    if(!spot)return; // remain safely seated rather than materialize inside an obstacle
    clearDinerSeat();me.x=spot.x;me.z=spot.z;
  }
  var whereEl = document.getElementById('where'), promptEl = document.getElementById('prompt'), toastEl = document.getElementById('toast');
  var invEl = document.getElementById('inv'), fadeEl = document.getElementById('fade');
  var toastTimer = 0, tickets = 0, tixEl = document.getElementById('tix');
  function updTix() { tixEl.textContent = tickets ? 'JAYWALKING TICKETS: ' + tickets : ''; }
  function toast(msg, secs) { toastEl.textContent = msg; toastEl.classList.add('on'); toastTimer = secs || 4.5; }
  function fade(red) {
    fadeEl.className = red ? 'on red' : 'on';
    requestAnimationFrame(function () { requestAnimationFrame(function () { fadeEl.className = red ? 'red' : ''; }); });
  }
  function updInv() {
    if (postalDriving()) { invEl.textContent = 'POSTAL VAN · F PARK · DELIVER MAIL ON FOOT · [P] ROUTE'; return; }
    if (mopedOn()) {
      invEl.textContent = 'MOPED HEADLIGHT: ' + (vehicleCore.headlight() ? 'ON' : 'OFF') + '  [L]';
      return;
    }
    if (!inv.candle && !inv.flashlight) { invEl.textContent = level.dark ? 'NO LIGHT · FIND ONE' : ''; return; }
    var s = 'LIGHT: ' + (lightOn ? light.toUpperCase() : 'OFF') + '   ';
    if (inv.candle) s += '[1] CANDLE  '; if (inv.flashlight) s += '[2] FLASHLIGHT  ';
    invEl.textContent = s + '[L] ON/OFF';
  }
  sharedCore.hud.register('inventory',updInv);
  sharedCore.hud.register('cash',updateCash);
  var seenFloor = {};
  function enter(lv, x, z, yaw, msg, instant) {
    if(instant===true){
      if(personalTravelProblem())return false;
      var landing=personalLanding(lv,x,z);if(!landing)return false;x=landing[0];z=landing[1];
      msg='PERSONAL TERMINAL · ARRIVED';
    }
    var previousLevel = level;
    r006Host?.testWing?.close();
    clearDinerSeat();
    impactCore.reset(); // never carry airborne player motion across a bus/door
    level = lv; solids = lv.solids;
    if (lv === GY && previousLevel !== lv) beginGraveyardVisit(lv);
    me.x = x; me.z = z; me.yaw = yaw; me.pitch = 0;
    if (avatar) lv.scene.add(avatar);
    whereEl.textContent = lv.name; fade(false); updInv();
    snd(msg && msg.indexOf('BUS') >= 0 ? 'bus' : 'door');
    if (msg) toast(msg);
    else if (lv.floor && !seenFloor[lv.floor]) {
      seenFloor[lv.floor] = 1;
      toast(lv.floor === 1 ? 'DUST, DEAD ASSEMBLY LINES, A FEW LIGHTS. CONVEYORS STILL RUN. THE STAIRS DOWN ARE SOMEWHERE AHEAD.'
        : 'SOMETHING SHUFFLES IN THE DARK. STAY NEAR THE LIGHT.', 6);
    }
    // R441: Game-authored location transitions, independent of Mixcloud.
    // The player starts outdoors: no playback request during boot.
    if (previousLevel !== lv) {
      window.dispatchEvent(new CustomEvent('cc:world-location', {detail: Object.freeze({
        area:lv === club ? 'club' : 'other',
        previousArea:previousLevel === club ? 'club' : 'other',
        name:lv.name
      })}));
    }
  }
  function crossExterior(){
    if(level!==lot&&level!==CITY)return;const from=level===lot?'old':'city';const c=geography.crossing(from,me.x,me.z);if(!c)return;
    if(vehicleOn()){me.z=Math.min(me.z,231.5);return;}
    const next=c.region==='city'?getCity():lot;const [x,z]=c.position;
    impactCore.reset();level=next;solids=next.solids;me.x=x;me.z=z;if(avatar)next.scene.add(avatar);if(camera.parent&&camera.parent!==next.scene)next.scene.add(camera);next.scene.updateMatrixWorld(true);whereEl.textContent=next.name;updInv();if(next===CITY)seenCity=true;
  }
  function drawExterior(){
    // Neighbor scenes remain independent simulation regions; draw both in their
    // common coordinates only close to the boundary, with one active sky and light rig.
    let other=null,dx=0,dz=0;if(level===lot&&me.z<-72){other=getCity();[dx,dz]=geography.G.cityOffset;}else if(level===CITY&&me.z>192){other=lot;[dx,dz]=geography.G.cityOffset.map(x=>-x);}
    if(!other){draw(level.scene);return;}const sc=other.scene,hidden=[];for(const o of sc.children){if(o.isLight||o===sc.userData.sky||o===sc.userData.rig?.g||o===RAIN||o===SNOW||o===camera){hidden.push([o,o.visible]);o.visible=false;}}
    const old=sc.position.clone();sc.position.set(dx,0,dz);level.scene.add(sc);try{draw(level.scene);}finally{level.scene.remove(sc);sc.position.copy(old);for(const [o,v] of hidden)o.visible=v;}
  }
  addEventListener('keydown', function (e) {
    if (r006Host?.testWing?.isOpen()) { if(e.key==='Escape'){e.preventDefault();r006Host.testWing.close();} return; }
    if (window.BOOTH && BOOTH.active) return;
    if (mapEditor && !mapEditor.hidden) return;
    if(dinerMenuOpen()){dinerMenuKey(e);return;}
    if (menuOpen) { menuKey(e); return; }
    var k = e.key.toLowerCase();
    if(k==='t'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!/^(INPUT|TEXTAREA|SELECT)$/.test(e.target&&e.target.tagName||'')){e.preventDefault();if(!e.repeat&&!(window.ConveyorTapperUI&&ConveyorTapperUI.active()))openPersonal();return;}
    if(k==='f'){
      e.preventDefault();
      if(e.repeat||dinerFDown)return;
      dinerFDown=true;
      // Revalidate at keypress: no stale target after a turn, movement, or scene change.
      var shown=curAct;updateUsePrompt();
      if(curAct&&((shown&&shown.key===curAct.key)||curAct.immediateUse===true))curAct.act();
      updateUsePrompt();return;
    }
    if(k==='v'&&dinerSeat){e.preventDefault();return;}
    // Existing direct cabin-number shortcut remains intact.
    var lift=level===lot&&!vehicleOn()&&window.ConveyorA2ElevatorAlcove;
    if(lift&&lift.inside(me.x,me.z)!==null&&/^[1-5]$/.test(k)){
      e.preventDefault();if(!e.repeat&&lift.press(me.x,me.z,Number(k)))snd('click');return;
    }
    sharedCore.input.press(k);
    if (k === 'm') { var son = window.SND ? SND.toggle() : false; toast(son ? 'SOUND ON  [M]' : 'SOUND OFF  [M]', 2); }
    if (k === 'v') { view = view === 'first' ? 'third' : 'first'; toast(view === 'third' ? 'THIRD PERSON  [V] SWITCH BACK' : 'FIRST PERSON  [V] SWITCH', 2); }
    if (e.key.indexOf('Arrow') === 0) e.preventDefault();
    if (k === 'p' && !e.repeat && POST.active()) { postOpenSheet(); }
    // S10.0 roadside rescue. R only works on foot in Big City; a legal active
    // postal route cannot be teleported or reset to bypass its delivery clock.
    if (k === 'r' && !e.repeat && CITY && level === CITY && !vehicleOn()) {
      var rescue = postalHost.recoverVan();
      if (rescue && rescue.status === 'ALREADY_LEGAL')
        toast('POSTAL VAN ALREADY PARKED LEGALLY. PRESS F TO DRIVE IT.',3);
      else if (rescue && !rescue.ok)
        toast('POSTAL RECOVERY UNAVAILABLE: ' + rescue.reason,4);
    }
    if (k === 'b' && !e.repeat && curAct && (curAct.busTerminal || curAct.once)) { changeClothes(); return; }
    if (k === '1' && inv.candle) { light = 'candle'; lightOn = true; updInv(); snd('click'); }
    if (k === '2' && inv.flashlight) { light = 'flashlight'; lightOn = true; updInv(); snd('click'); }
    if (k === 'l' && !e.repeat) {
      if (mopedOn()) {
        vehicleCore.toggleHeadlight();
        updInv(); snd('click');
        toast('MOPED HEADLIGHT ' + (vehicleCore.headlight() ? 'ON' : 'OFF') + '  [L]', 2);
      } else if (light !== 'none') {
        lightOn = !lightOn; updInv(); snd('click');
      }
    }
  });
  addEventListener('keyup', function (e) { if(e.key.toLowerCase()==='f')dinerFDown=false; sharedCore.input.release(e.key); });
  addEventListener('blur', function () { dinerFDown=false; sharedCore.input.clear(); vehicleCore.resetPointer(); drag = false; });
  var drag = false, lx = 0, ly = 0, liftPointerStart=null;
  canvas.addEventListener('pointerdown', function (e) { if (r006Host?.testWing?.isOpen() || (window.BOOTH && BOOTH.active) || menuOpen || personalOpen || dinerMenuOpen()) return; drag = true; lx = e.clientX; ly = e.clientY; liftPointerStart=e.button===0?{x:e.clientX,y:e.clientY,moved:false}:null; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', function (e) {
    if (!drag) return;
    if(liftPointerStart&&Math.hypot(e.clientX-liftPointerStart.x,e.clientY-liftPointerStart.y)>5)liftPointerStart.moved=true;
    if (vehicleOn()) {
      // Mouse drag steers the handlebars, not the rider's world position or heading.
      // Heading changes only in rideStep(), according to actual speed.
      vehicleCore.pointerSteer(e.clientX);
    } else me.yaw -= (e.clientX - lx) * 0.005;
    me.pitch = Math.max(-0.9, Math.min(0.9, me.pitch - (e.clientY - ly) * 0.004));
    lx = e.clientX; ly = e.clientY;
  });
  function endDrag() { drag = false; liftPointerStart=null; }
  canvas.addEventListener('pointerup', function(e){
    var lift=level===lot&&!vehicleOn()&&window.ConveyorA2ElevatorAlcove;
    if(lift&&liftPointerStart&&!liftPointerStart.moved&&e.button===0&&!menuOpen&&!personalOpen&&!(window.BOOTH&&BOOTH.active)&&lift.inside(me.x,me.z)!==null){
      var rect=canvas.getBoundingClientRect();
      if(rect.width>0&&rect.height>0){
        var ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),camera);
        var n=lift.rayButton(me.x,me.z,ray.ray.origin,ray.ray.direction);
        if(n!==null&&lift.press(me.x,me.z,n))snd('click');
      }
    }
    endDrag();
  }); canvas.addEventListener('pointercancel', function () { endDrag(); resetMopedPointer(); });
  // Mouse ride controls are active ONLY while mounted, and only over the game canvas.
  // Use mousedown/up (not pointerdown/up) so simultaneous left+right buttons work.
  canvas.addEventListener('mousedown', function (e) {
    if (!vehicleOn() || menuOpen || personalOpen || (window.BOOTH && BOOTH.active)) return;
    if (!vehicleCore.pointerDown(e.button,e.clientX)) return;
    e.preventDefault();
  });
  addEventListener('mouseup', function (e) {
    vehicleCore.pointerUp(e.button);
  });
  canvas.addEventListener('contextmenu', function (e) { if (vehicleOn()) e.preventDefault(); });

  var glow = document.createElement('canvas'), gctx = glow.getContext('2d');
  glow.id = 'glow'; document.body.appendChild(glow);
  function glowSize() { glow.width = Math.max(2, Math.floor(innerWidth / 3)); glow.height = Math.max(2, Math.floor(innerHeight / 3)); }
  glowSize();
  addEventListener('resize', function () { applySize(); glowSize(); });

  // ---------- minimap (maze floors reveal only where you've been) ----------
  var map = document.getElementById('map'), mctx = map.getContext('2d');
  // R168: drag-to-place personal map pins; preserve R167 world coordinates and storage.
  var mapSizes = ['small', 'medium', 'large', 'extra-large', 'extra-extra-large'], mapWidths = [190, 285, 380, 570, 1140], mapSize = 0;
  var mapPinKey='ccv-personal-map-pins-v1', mapPins=[], mapPinLimit=500, pinDraft=null, pinDrag=null, pinArmed=false;
  var pinColors=[['Sky blue','#77dfff'],['Red','#ff6262'],['Orange','#ff9e43'],['Yellow','#ffe03a'],['Green','#74ff94'],['Purple','#c49aff'],['Pink','#ff8bd6'],['White','#ffffff']];
  function pinColor(c){return pinColors.some(function(p){return p[1]===c;})?c:pinColors[0][1];}
  function fillPinColors(select){pinColors.forEach(function(p){var o=document.createElement('option');o.value=p[1];o.textContent=p[0];select.appendChild(o);});}
  var pinIcon='<svg viewBox="0 0 24 32" aria-hidden="true"><path fill="currentColor" stroke="#10212a" stroke-width="1.5" d="M12 30C9 24 2 17 2 11a10 10 0 1 1 20 0c0 6-7 13-10 19Z"/><circle cx="12" cy="11" r="3.5" fill="#10212a"/></svg>';
  function mapSceneKey(lv){return lv.name;}
  function mapProjection(lv){if(mapSize===4&&(lv===lot||lv===CITY)){var m=Math.min(180/169,116/374),x=5+(180-169*m)/2+49*m,z=4+344*m;return {ms:m,ox:x+(lv===CITY?-49*m:0),oz:z+(lv===CITY?-344*m:0)};}var ms=Math.min(180/lv.W,116/lv.D);return {ms:ms,ox:5-(lv.mx0||0)*ms,oz:4-(lv.mz0||0)*ms};}
  function mapPoint(lv,x,z){var p=mapProjection(lv);return {x:p.ox+x*p.ms,z:p.oz+z*p.ms};}
  function mapWorld(lv,x,z){var p=mapProjection(lv);return {x:(x-p.ox)/p.ms,z:(z-p.oz)/p.ms};}
  function pinInBounds(lv,p){var z0=lv.mz0||0;return Number.isFinite(p.x)&&Number.isFinite(p.z)&&p.x>=(lv.mx0||0)&&p.x<=(lv.mx0||0)+lv.W&&p.z>=z0&&p.z<=z0+lv.D;}
  function cleanPinLabel(label){return typeof label==='string'?label.replace(/[\x00-\x1f\x7f]/g,' ').trim().slice(0,48):'';}
  function loadMapPins(){try {var raw=JSON.parse(localStorage.getItem(mapPinKey)||'[]');if(Array.isArray(raw))mapPins=raw.filter(function(p){return p&&typeof p.scene==='string'&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&cleanPinLabel(p.label);}).slice(0,mapPinLimit).map(function(p){return {scene:p.scene,x:p.x,z:p.z,label:cleanPinLabel(p.label),color:pinColor(p.color)};});}catch(ignored){}}
  function saveMapPins(){try{localStorage.setItem(mapPinKey,JSON.stringify(mapPins));return true;}catch(ignored){return false;}}
  function scenePins(lv){return mapPins.filter(function(p){return p.scene===mapSceneKey(lv)&&pinInBounds(lv,p);});}
  loadMapPins();
  var mapTools=document.createElement('div');mapTools.id='cc-map-tools';mapTools.hidden=true;
  mapTools.innerHTML='<button type="button" id="cc-map-add" aria-label="Drag a new pin onto the map, or activate then select a location" aria-pressed="false">'+pinIcon+'<span>NEW PIN</span></button><label class="cc-map-color-label">COLOR <select id="cc-map-color" aria-label="New pin color"></select></label><span id="cc-map-pin-hint" role="status">DRAG PIN · CLICK PIN TO EDIT · CLICK MAP TO RESIZE</span>';
  document.body.appendChild(mapTools);
  var pinTool=mapTools.querySelector('#cc-map-add'), pinPalette=mapTools.querySelector('#cc-map-color');fillPinColors(pinPalette);
  function syncPinColor(){pinTool.style.setProperty('--pin-color',pinColor(pinPalette.value));}
  pinPalette.addEventListener('change',syncPinColor);syncPinColor();
  var pinGhost=document.createElement('div');pinGhost.id='cc-map-pin-ghost';pinGhost.innerHTML=pinIcon;pinGhost.hidden=true;pinGhost.setAttribute('aria-hidden','true');document.body.appendChild(pinGhost);
  var mapEditor=document.createElement('form');mapEditor.id='cc-map-editor';mapEditor.hidden=true;mapEditor.setAttribute('aria-label','Personal map pin');
  mapEditor.innerHTML='<label for="cc-map-pin-label" id="cc-map-editor-title">NEW MAP PIN</label><input id="cc-map-pin-label" maxlength="48" autocomplete="off" placeholder="Name this place" required><label class="cc-map-color-label">COLOR <select id="cc-map-edit-color" aria-label="Pin color"></select></label><div><button type="submit">SAVE</button><button type="button" id="cc-map-delete">DELETE</button><button type="button" id="cc-map-cancel">CANCEL</button></div>';
  document.body.appendChild(mapEditor);
  var pinInput=mapEditor.querySelector('input'), pinDelete=mapEditor.querySelector('#cc-map-delete'), pinHint=mapTools.querySelector('#cc-map-pin-hint');
  var pinEditColor=mapEditor.querySelector('#cc-map-edit-color');fillPinColors(pinEditColor);
  function pinStatus(text){pinHint.textContent=text||'DRAG PIN · CLICK PIN TO EDIT · CLICK MAP TO RESIZE';}
  function setPinArmed(on){pinArmed=on;pinTool.setAttribute('aria-pressed',String(on));map.classList.toggle('cc-pin-armed',on);}
  function clearPinDrag(){var d=pinDrag;pinDrag=null;pinGhost.hidden=true;if(d&&pinTool.hasPointerCapture(d.id))pinTool.releasePointerCapture(d.id);}
  function cancelPinPlacement(){clearPinDrag();setPinArmed(false);}
  function armPin(){if(mapSize!==4||!mapEditor.hidden)return;setPinArmed(!pinArmed);pinStatus(pinArmed?'SELECT A LOCATION ON THE MAP':null);}
  function dropWorld(e){var pt=mapClickPoint(e);if(!pt||pt.x<0||pt.x>190||pt.z<0||pt.z>124||mapTools.contains(document.elementFromPoint(e.clientX,e.clientY)))return null;var world=mapWorld(level,pt.x,pt.z);return pinInBounds(level,world)?world:null;}
  pinTool.addEventListener('pointerdown',function(e){if(e.button!==0||!e.isPrimary||mapSize!==4||!mapEditor.hidden||pinDrag)return;e.preventDefault();e.stopPropagation();setPinArmed(false);sharedCore.input.clear();dinerFDown=false;drag=false;vehicleCore.resetPointer();pinDrag={id:e.pointerId,x:e.clientX,y:e.clientY,scene:mapSceneKey(level),color:pinColor(pinPalette.value),moved:false};pinTool.setPointerCapture(e.pointerId);});
  pinTool.addEventListener('pointermove',function(e){if(!pinDrag||e.pointerId!==pinDrag.id)return;e.preventDefault();if(Math.hypot(e.clientX-pinDrag.x,e.clientY-pinDrag.y)>5)pinDrag.moved=true;if(pinDrag.moved){pinGhost.hidden=false;pinGhost.style.color=pinDrag.color;pinGhost.style.left=e.clientX+'px';pinGhost.style.top=e.clientY+'px';pinGhost.classList.toggle('invalid',!dropWorld(e));}});
  pinTool.addEventListener('pointerup',function(e){if(!pinDrag||e.pointerId!==pinDrag.id)return;e.preventDefault();e.stopPropagation();var d=pinDrag,world=d.moved&&d.scene===mapSceneKey(level)&&mapSize===4?dropWorld(e):null;clearPinDrag();if(world){openPinEditor(null,world,d.color);pinStatus('NAME YOUR NEW PIN');}else if(!d.moved&&d.scene===mapSceneKey(level))armPin();else pinStatus('DROP INSIDE THE MAPPED AREA');});
  pinTool.addEventListener('pointercancel',cancelPinPlacement);pinTool.addEventListener('lostpointercapture',function(){if(pinDrag)cancelPinPlacement();});
  pinTool.addEventListener('click',function(e){e.stopPropagation();if(e.detail===0)armPin();});
  addEventListener('blur',cancelPinPlacement);
  function closePinEditor(){pinDraft=null;mapEditor.hidden=true;pinInput.value='';}
  function openPinEditor(existing,point,color){
    cancelPinPlacement();
    if(!existing&&mapPins.length>=mapPinLimit){pinStatus('PIN LIMIT REACHED · DELETE AN OLD PIN');return;}
    sharedCore.input.clear();dinerFDown=false;drag=false;vehicleCore.resetPointer();
    pinDraft={existing:existing,scene:mapSceneKey(level),x:point.x,z:point.z,color:pinColor(existing?existing.color:color||pinPalette.value)};
    mapEditor.querySelector('#cc-map-editor-title').textContent=existing?'EDIT MAP PIN':'NEW MAP PIN';pinEditColor.value=pinDraft.color;pinDelete.hidden=!existing;pinInput.value=existing?existing.label:'';mapEditor.hidden=false;pinInput.focus();pinInput.select();
  }
  function commitMapPin(){
    if(!pinDraft||pinDraft.scene!==mapSceneKey(level)||mapSize!==4){closePinEditor();return;}
    var label=cleanPinLabel(pinInput.value);if(!label){pinInput.focus();return;}
    var color=pinColor(pinEditColor.value);if(pinDraft.existing){pinDraft.existing.label=label;pinDraft.existing.color=color;}else mapPins.push({scene:pinDraft.scene,x:pinDraft.x,z:pinDraft.z,label:label,color:color});
    var ok=saveMapPins();closePinEditor();pinStatus(ok?'PIN SAVED · DRAG ANOTHER PIN':'PIN SAVED FOR THIS SESSION ONLY');
  }
  mapEditor.addEventListener('submit',function(e){e.preventDefault();e.stopPropagation();commitMapPin();});
  pinDelete.addEventListener('click',function(){if(pinDraft&&pinDraft.existing&&pinDraft.scene===mapSceneKey(level)){mapPins=mapPins.filter(function(p){return p!==pinDraft.existing;});var ok=saveMapPins();closePinEditor();pinStatus(ok?'PIN DELETED':'DELETED FOR THIS SESSION ONLY');}});
  mapEditor.querySelector('#cc-map-cancel').addEventListener('click',closePinEditor);
  [mapEditor,mapTools].forEach(function(el){['keydown','keyup'].forEach(function(type){el.addEventListener(type,function(e){e.stopPropagation();if(type==='keydown'&&e.key==='Escape'){e.preventDefault();closePinEditor();cancelPinPlacement();pinStatus();map.blur();}});});});
  try { var savedMapSize = mapSizes.indexOf(localStorage.getItem('ccv-map-size')); if (savedMapSize >= 0) mapSize = savedMapSize; } catch (ignored) { }
  function applyMapSize() {
    var size = mapSizes[mapSize], width = mapWidths[mapSize];
    map.width = width; map.height = Math.round(width * 124 / 190);
    document.body.dataset.ccMapSize = size;
    var label = mapSize===4?'Full map. Click blank map space to return to small. Drag a new pin from the toolbar, or select an existing pin to edit.':'Map: ' + size + ' (' + (mapSize + 1) + '/5). Click to change size.';
    map.setAttribute('aria-label', label); map.title = mapSize===4?'':label;mapTools.hidden=mapSize!==4;cancelPinPlacement();closePinEditor();pinStatus();
  }
  function cycleMapSize() {
    mapSize = (mapSize + 1) % mapSizes.length; applyMapSize();
    try { localStorage.setItem('ccv-map-size', mapSizes[mapSize]); } catch (ignored) { }
  }
  function mapClickPoint(e){var r=map.getBoundingClientRect(),style=getComputedStyle(map),l=parseFloat(style.borderLeftWidth)||0,t=parseFloat(style.borderTopWidth)||0,w=r.width-l-(parseFloat(style.borderRightWidth)||0),h=r.height-t-(parseFloat(style.borderBottomWidth)||0);if(w<=0||h<=0)return null;return {x:(e.clientX-r.left-l)*190/w,z:(e.clientY-r.top-t)*124/h,sx:w/190,sz:h/124};}
  // Text is measured in screen pixels and converted to logical map units.
  function pinMetrics(){var sx=Math.max(1,map.clientWidth)/190,sz=Math.max(1,map.clientHeight)/124;return {sx:sx,sz:sz,font:map.clientWidth<600?20:26};}
  function pinLayout(g,lv){
    var m=pinMetrics(),font=m.font/m.sx,pad=6/m.sx,py=4/m.sz,lineHeight=(m.font+5)/m.sz,maxW=Math.min(105,Math.max(30,420/m.sx)),placed=[];
    g.font='bold '+font+'px monospace';
    return scenePins(lv).map(function(pin){var pt=mapPoint(lv,pin.x,pin.z),lines=[],line='';
      Array.from(pin.label).forEach(function(ch){if(line&&g.measureText(line+ch).width>maxW){lines.push(line);line='';}line+=ch;});if(line)lines.push(line);
      var w=Math.max.apply(null,lines.map(function(t){return g.measureText(t).width;}))+2*pad,h=lineHeight*lines.length+2*py;
      var dx=15/m.sx,dy=25/m.sz;
      var options=[{x:pt.x+dx,z:pt.z-dy-h/2},{x:pt.x-w-dx,z:pt.z-dy-h/2},{x:pt.x+dx,z:pt.z+py},{x:pt.x-w-dx,z:pt.z+py},{x:pt.x-w/2,z:pt.z-dy-h-8/m.sz},{x:pt.x-w/2,z:pt.z+8/m.sz}];
      var boxes=options.map(function(r){return {x:Math.max(1,Math.min(189-w,r.x)),z:Math.max(1,Math.min(123-h,r.z)),w:w,h:h};});
      var box=boxes.find(function(r){return !placed.some(function(o){return r.x<o.x+o.w&&r.x+r.w>o.x&&r.z<o.z+o.h&&r.z+r.h>o.z;});})||boxes[0];placed.push(box);return {pin:pin,pt:pt,box:box,lines:lines,pad:pad,py:py,lineHeight:lineHeight};});
  }
  function hitMapPin(pt){mctx.save();var layout=pinLayout(mctx,level);mctx.restore();var best=null,d=15;layout.forEach(function(a){var dx=(a.pt.x-pt.x)*pt.sx,dz=(a.pt.z-pt.z)*pt.sz;var dist=Math.min(Math.hypot(dx,dz),Math.hypot(dx,dz-15));if(dist<d){best=a.pin;d=dist;}});if(best)return best;for(var i=layout.length-1;i>=0;i--){var b=layout[i].box;if(pt.x>=b.x&&pt.x<=b.x+b.w&&pt.z>=b.z&&pt.z<=b.z+b.h)return layout[i].pin;}return null;}
  map.setAttribute('role', 'button'); map.tabIndex = 0;
  map.addEventListener('click', function (e) {
    e.stopPropagation();if(mapSize!==4){cycleMapSize();if(e.detail)map.blur();return;}
    if(!mapEditor.hidden)return;var pt=mapClickPoint(e);if(!pt)return;var hit=hitMapPin(pt),world=mapWorld(level,pt.x,pt.z);
    if(pinArmed){if(pinInBounds(level,world))openPinEditor(null,world,pinPalette.value);else pinStatus('SELECT INSIDE THE MAPPED AREA');}else if(hit)openPinEditor(hit,hit);else cycleMapSize();map.blur();
  });
  map.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ' && !(mapSize===4&&e.key==='Escape')) return;
    e.preventDefault(); e.stopPropagation(); if (!e.repeat){if(mapSize===4&&pinArmed){cancelPinPlacement();pinStatus();}else cycleMapSize();}
  });
  map.addEventListener('keyup', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); } });
  function drawMapPin(g,pt,color,full){
    var m=pinMetrics(),rx=full?10/m.sx:.9,ry=full?10/m.sz:.9;
    g.save();g.translate(pt.x,pt.z);g.scale(rx,ry);g.fillStyle=pinColor(color);g.strokeStyle='#10212a';g.lineWidth=.16;g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-.45,-.8,-1,-1.45,-1,-2);g.arc(0,-2,1,Math.PI,0);g.bezierCurveTo(1,-1.45,.45,-.8,0,0);g.closePath();g.fill();g.stroke();if(full){g.fillStyle='#10212a';g.beginPath();g.arc(0,-2,.33,0,Math.PI*2);g.fill();}g.restore();
  }
  function drawPersonalPins(g){
    if(pinDraft&&pinDraft.scene!==mapSceneKey(level))closePinEditor();if(pinDrag&&pinDrag.scene!==mapSceneKey(level))cancelPinPlacement();
    g.save();var full=mapSize===4;
    if(full){pinLayout(g,level).forEach(function(a){var pt=a.pt,b=a.box,color=pinColor(a.pin.color);g.strokeStyle=color;g.lineWidth=.3;g.beginPath();g.moveTo(pt.x,pt.z);g.lineTo(b.x+b.w/2,b.z+b.h/2);g.stroke();g.fillStyle='rgba(8,19,27,.97)';g.fillRect(b.x,b.z,b.w,b.h);g.strokeRect(b.x,b.z,b.w,b.h);g.fillStyle='#ffffff';g.textAlign='left';g.textBaseline='middle';a.lines.forEach(function(line,i){g.fillText(line,b.x+a.pad,b.z+a.py+(i+.5)*a.lineHeight);});});}
    scenePins(level).forEach(function(pin){drawMapPin(g,mapPoint(level,pin.x,pin.z),pin.color,full);});if(full&&pinDraft&&!pinDraft.existing)drawMapPin(g,mapPoint(level,pinDraft.x,pinDraft.z),pinEditColor.value,true);g.restore();
  }
  applyMapSize();
  function drawMap() {
    var g = mctx, ms = Math.min(180 / level.W, 116 / level.D), ox = 5, oz = 4;
    g.setTransform(map.width / 190, 0, 0, map.height / 124, 0, 0);
    g.clearRect(0, 0, 190, 124);
    var proj=mapProjection(level);ms=proj.ms;ox=proj.ox;oz=proj.oz;
    if(mapSize===4&&(level===lot||level===CITY)){geography.atlas(g,[5,4,180,116],{route:false,labels:true,font:3.3});}else{g.strokeStyle='#6b3fd1';g.strokeRect(5,4,level.W*ms,level.D*ms);}
    if(level.transitLoop){const p=level.transitLoop.path;g.strokeStyle='#e3b65b';g.lineWidth=1.15;g.beginPath();p.forEach((q,i)=>i?g.lineTo(ox+q.x*ms,oz+q.z*ms):g.moveTo(ox+q.x*ms,oz+q.z*ms));g.stroke();g.lineWidth=1;}
    if (level.maze) {
      var ex = level.explored, m = level.maze;
      g.fillStyle = 'rgba(57,255,122,0.10)';
      for (var c = 0; c < ex.length; c++) if (ex[c]) g.fillRect(ox + (c % m.CW) * m.S * ms, oz + ((m.OZ || 0) + ((c / m.CW) | 0) * m.S) * ms, m.S * ms, m.S * ms);
      g.strokeStyle = '#2ee6d3';
      level.segs.forEach(function (s) { if (s.opened) return; g.strokeStyle = s.gate ? '#b0b0d0' : (level.ghosts ? '#1fbf5a' : '#2ee6d3'); if (!s[4].length || ex[s[4][0]] || ex[s[4][1]]) g.strokeRect(ox + s[0] * ms, oz + s[2] * ms, (s[1] - s[0]) * ms, (s[3] - s[2]) * ms); });
      if (ex[level.endCell]) { var e2 = level.cc(level.endCell % m.CW, (level.endCell / m.CW) | 0); g.fillStyle = level.ghosts ? (level.exitOpen ? '#39ff7a' : '#ff3b3b') : level.floor < FLOORS ? '#39ff7a' : '#ff3b3b'; g.fillRect(ox + e2[0] * ms - 3, oz + e2[1] * ms - 3, 6, 6); }
      (level.bells || []).forEach(function (bl) { var cb = level.cellOf(bl.x, bl.z); if (ex[level.idx(cb[0], cb[1])]) { g.fillStyle = bl.rung ? '#39ff7a' : '#ffe03a'; g.fillRect(ox + bl.x * ms - 2.5, oz + bl.z * ms - 2.5, 5, 5); } });
      level.items.forEach(function (it) { if (!it.got) { var ce = level.cellOf(it.x, it.z); if (ex[level.idx(ce[0], ce[1])]) { g.fillStyle = '#ffe03a'; g.fillRect(ox + it.x * ms - 2, oz + it.z * ms - 2, 4, 4); } } });
    } else {
      g.strokeStyle = '#39ff7a';
      level.solids.slice(level.skip).filter(s=>Math.abs(s[1]-s[0])<400&&Math.abs(s[3]-s[2])<400).forEach(function (s) { g.strokeRect(ox + s[0] * ms, oz + s[2] * ms, (s[1] - s[0]) * ms, (s[3] - s[2]) * ms); });
      g.fillStyle = '#ff7ac0';
      level.wanderers.forEach(function (w) { g.fillRect(ox + w.g.position.x * ms - 1.5, oz + w.g.position.z * ms - 1.5, 3, 3); });
      (level.peds || []).forEach(function (w) { g.fillRect(ox + w.g.position.x * ms - 1, oz + w.g.position.z * ms - 1, 2, 2); });
      g.fillStyle = '#ffffff'; (level.cars || []).forEach(function (cr) { g.fillRect(ox + cr.g.position.x * ms - 1.5, oz + cr.g.position.z * ms - 1.5, 3, 3); });
    }
    if (level.atlasLabels) { g.fillStyle = "#ffe2a4"; g.font = "6px sans-serif"; g.textAlign = "center"; level.atlasLabels.forEach(function(mark){g.fillText(mark.text,ox+mark.x*ms,oz+mark.z*ms);}); g.textAlign = "start"; }
    jobMap(g, ox, oz, ms);
    drawPersonalPins(g);
    g.fillStyle = '#ffe03a';
    var px = ox + me.x * ms, pz = oz + me.z * ms;
    g.beginPath(); g.moveTo(px - Math.sin(me.yaw) * 6, pz - Math.cos(me.yaw) * 6);
    g.lineTo(px + Math.cos(me.yaw) * 3.5 + Math.sin(me.yaw) * 3, pz - Math.sin(me.yaw) * 3.5 + Math.cos(me.yaw) * 3);
    g.lineTo(px - Math.cos(me.yaw) * 3.5 + Math.sin(me.yaw) * 3, pz + Math.sin(me.yaw) * 3.5 + Math.cos(me.yaw) * 3);
    g.closePath(); g.fill();
  }

  // ---------- simulation ----------
  function onConveyor(x, z) {
    for (var i = 0; i < level.conveyors.length; i++) { var c = level.conveyors[i]; if (x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1) return c; }
    return null;
  }
  // S07: vehicle dynamics now belong to independent vehicle-core.js.
  function resetMopedPointer(){ return vehicleCore.resetPointer(); }
  function resetMopedMotion(){ return vehicleCore.reset(); }
  function rideStep(dt){ return vehicleCore.step(dt); }
  function step(dt) {
    if(r006Host?.testWing?.isOpen()){moving=false;return;}
    if(level===lot&&dinerService?.forcedKitchenExit(dt,me)){moving=true;me.bob+=dt*8;return;}
    if(partsLoft?.frame(clock.elapsedTime,dt,level===lot,me,{available:!personalOpen&&!dinerMenuOpen()&&!dinerSeat&&!vehicleOn()&&!impactCore.active(),notice:toast,clear:(x,z,nx,nz)=>!inSolid(nx,nz,.32,true)&&!carAt(nx,nz,.32)&&actorStepClear(lot,x,z,nx,nz,.32,partsLoft.guard.g),walk:d=>{me.bob+=d*8;}})){moving=true;return;}
    if(personalOpen||dinerMenuOpen()){moving=false;return;}
    if(dinerSeat){
      me.x=dinerSeat.seat.x;me.z=dinerSeat.seat.z;moving=false;me.bob=0;
      me.yaw+=((keys['a']||keys['q']||keys['arrowleft']?1:0)-(keys['d']||keys['e']||keys['arrowright']?1:0))*1.9*dt;
      return;
    }
    if (vehicleOn()) { rideStep(dt); return; }
    if (impactCore.step(dt)) { moving = false; return; } // airborne after car hit
    impactCore.safeHere(); // remember ground clear of moving vehicles
    // On foot A/D rotate the character; sideways strafing is never allowed.
    var turn = (keys['a'] || keys['q'] || keys['arrowleft'] ? 1 : 0) - (keys['d'] || keys['e'] || keys['arrowright'] ? 1 : 0);
    me.yaw += turn * 1.9 * dt;
    var f = (keys['w'] || keys['arrowup'] ? 1 : 0) - (keys['s'] || keys['arrowdown'] ? 1 : 0);
    var sp = (keys['shift'] ? 6.0 : 3.2) * dt;
    var dx = -Math.sin(me.yaw) * f * sp, dz = -Math.cos(me.yaw) * f * sp;
    var cv = onConveyor(me.x, me.z);
    if (cv) { dx += cv.dx * cv.speed * dt; dz += cv.dz * cv.speed * dt; }
    var oldX=me.x,oldZ=me.z;
    // Short, axis-separated substeps preserve wall sliding and prevent running
    // through narrow obstacles. Actor checks sweep each segment, not just its end.
    var count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.09));dx/=count;dz/=count;
    function tryWalk(nx,nz){if(!(level===lot&&nx>80.65&&nx<83.35&&nz<16.96&&nz>15.45&&me.z>=16.96)&&!inSolid(nx,nz,.32,true)&&!carAt(nx,nz,.32)&&actorStepClear(level,me.x,me.z,nx,nz,.32)&&
      (level!==lot||!dinerService||dinerService.allowsStep(me.x,me.z,nx,nz,me.yaw))){me.x=nx;me.z=nz;}}
    for(var i=0;i<count;i++){if(dx)tryWalk(me.x+dx,me.z);if(dz)tryWalk(me.x,me.z+dz);}
    moving = !!f && Math.hypot(me.x-oldX,me.z-oldZ)>1e-6;
    var pb = me.bob;
    if (moving) me.bob += dt * (keys['shift'] ? 12 : 8);
    if (Math.floor(me.bob / PI) !== Math.floor(pb / PI)) snd('step', level === club ? 'club' : level.floor ? 'metal' : level.ghosts ? 'grass' : 'street');
  }
  // R016: bounded, swept roaming. Ordinary wandering does not require a distant
  // goal; choose a directly reachable local target and abandon blocked attempts.
  function wanderDepth(x,z,r){var sum=0;for(var q of solids){var d=Math.min(x-q[0]+r,q[1]+r-x,z-q[2]+r,q[3]+r-z);if(d>0)sum+=d;}return sum;}
  function wanderSegment(w,x,z,nx,nz,escape){
    var n=Math.max(1,Math.ceil(Math.hypot(nx-x,nz-z)/.08)),prev=wanderDepth(x,z,.39);
    for(var i=1;i<=n;i++){var u=i/n,px=x+(nx-x)*u,pz=z+(nz-z)*u,dep=wanderDepth(px,pz,.39);if(dep>1e-7&&(!escape||dep>=prev-1e-8))return false;prev=dep;}
    return actorStepClear(level,x,z,nx,nz,.39,w.g)&&clearOfPlayer(level,x,z,nx,nz,.39);
  }
  function pickTarget(w) {
    var b=w.bounds||level.bounds;if(level===lot&&!w.bounds)b={x0:b.x0,x1:b.x1,z0:b.z0,z1:21.5};
    var p=w.g.position,escape=wanderDepth(p.x,p.z,.39)>1e-7,start=Math.random()*TAU;
    // Search near first; a failed goal does not cause a robot to push into a wall.
    var radii=escape?[.45,.8,1.2,1.8]:[2.8,1.7,.85,.45];
    for(var d of radii)for(var j=0;j<16;j++){var a=start+j*TAU/16,x=p.x+Math.cos(a)*d,z=p.z+Math.sin(a)*d;
      if(x<b.x0+.39||x>b.x1-.39||z<b.z0+.39||z>b.z1-.39||wanderDepth(x,z,.39)>1e-7)continue;
      if(wanderSegment(w,p.x,p.z,x,z,escape)){w.tx=x;w.tz=z;return true;}}
    w.tx=p.x;w.tz=p.z;return false;
  }
  function los(x0, z0, x1, z1) {
    var d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / 0.35);
    for (var k = 1; k < n; k++) { var t = k / n; if (inSolid(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, 0)) return false; }
    return true;
  }
  function pickZTarget(zb) {
    var c = level.cellOf(zb.g.position.x, zb.g.position.z), opts = [];
    level.DIRS.forEach(function (d) { if (level.open(c[0], c[1], d[0])) opts.push(d); });
    if (!opts.length) return;
    var d = opts[(Math.random() * opts.length) | 0], t = level.cc(c[0] + d[1], c[1] + d[2]);
    zb.tx = t[0] + (Math.random() - 0.5) * 1.2; zb.tz = t[1] + (Math.random() - 0.5) * 1.2;
  }
  function caught() {
    snd('caught');
    invuln = 2.5; fade(true);
    me.x = level.spawnUp[0]; me.z = level.spawnUp[1]; me.yaw = level.spawnUpYaw || 0; me.pitch = 0;
    toast('A ZOMBIE GRABBED YOU. YOU RAN BACK TO THE STAIRS.', 4);
  }
  function updateZombies(t, dt) {
    if (!population.isNight(curTod(0) * 24)) {
      level.zombies.forEach(function (zb) { zb.g.visible = false; }); return;
    }
    level.zombies.forEach(function (zb) { zb.g.visible = true; });
    level.zombies.forEach(function (zb) {
      var p = zb.g.position, dx = me.x - p.x, dz = me.z - p.z, d = Math.hypot(dx, dz);
      if (d < 8.5 && los(p.x, p.z, me.x, me.z)) { zb.state = 'chase'; zb.tx = me.x; zb.tz = me.z; }
      var sp = zb.state === 'chase' ? 1.45 + 0.12 * level.floor : 0.55;
      var tx = zb.tx - p.x, tz = zb.tz - p.z, td = Math.hypot(tx, tz);
      if (td < 0.3) { if (zb.state === 'chase') zb.state = 'wander'; pickZTarget(zb); }
      else {
        var nx = p.x + tx / td * sp * dt, nz = p.z + tz / td * sp * dt, moved = false;
        if (!inSolid(nx, p.z, 0.3)) { p.x = nx; moved = true; }
        if (!inSolid(p.x, nz, 0.3)) { p.z = nz; moved = true; }
        if (!moved) pickZTarget(zb);
        zb.g.rotation.y = Math.atan2(tx, tz);
      }
      var cv = onConveyor(p.x, p.z);
      if (cv) { var cx = cv.dx * cv.speed * dt, cz = cv.dz * cv.speed * dt; if (!inSolid(p.x + cx, p.z, 0.3)) p.x += cx; if (!inSolid(p.x, p.z + cz, 0.3)) p.z += cz; }
      p.y = Math.abs(Math.sin(t * 4 + zb.ph)) * 0.04;
      zb.g.userData.arms.forEach(function (a) { a.rotation.x = -1.35 + 0.12 * Math.sin(t * 3 + zb.ph + a.userData.sd); });
      zb.g.userData.eyes.forEach(function (e) { e.visible = d < 6.5; });
      zb.gT = (zb.gT === undefined ? Math.random() * 3 : zb.gT) - dt;
      if (zb.gT <= 0 && d < 16) { snd('groan', panOf(p.x, p.z), (zb.state === 'chase' ? 0.6 : 0.3) * Math.max(0.12, 1 - d / 16)); zb.gT = (zb.state === 'chase' ? 1.6 : 3.5) + Math.random() * 2.5; }
      if (d < 0.6 && invuln <= 0) caught();
    });
  }
  function updateDarkness(t) {
    var L = level.lamps, n = Math.min(12, L.length);
    U.uLampN.value = n;
    for (var i = 0; i < n; i++) {
      var f = 1, lp = L[i];
      if (lp.flick) { f = 0.55 + 0.45 * Math.max(0, Math.sin(t * 13 + lp.ph) * Math.sin(t * 7.3 + lp.ph * 2)); if (Math.sin(t * 2.1 + lp.ph) > 0.93) f *= 0.1; }
      U.uLamps.value[i].set(lp.x, 2.5, lp.z, lp.r); U.uLampI.value[i] = lp.base * f;
    }
    U.uPlayer.value.set(me.x, 1.5, me.z);
    U.uCandle.value = (lightOn && light === 'candle') ? 4.6 + Math.sin(t * 9) * 0.25 : 0;
    U.uFlash.value = (lightOn && light === 'flashlight') ? 18 : 0;
    U.uDir.value.set(-Math.sin(me.yaw) * Math.cos(me.pitch), Math.sin(me.pitch), -Math.cos(me.yaw) * Math.cos(me.pitch));
  }

  // ---------- your character: built with CharKit, changed at any bus stop ----------
  var view = 'first', avatar = null, avatarSpec = null, moving = false, walkPh = 0;
  try { avatarSpec = CharKit.sanitize(JSON.parse(localStorage.getItem('ccv-player') || 'null')); } catch (e) { avatarSpec = null; }
  if (!avatarSpec) avatarSpec = CharKit.defaultSpec('human');
  function buildAvatar() {
    if (avatar && avatar.parent) avatar.parent.remove(avatar);
    avatar = avatarSpec ? CharKit.build(avatarSpec) : null;
    if (avatar) { avatar.visible = false; attachBox(avatar); level.scene.add(avatar); }
  }
  // the delivery box, held in front of the chest; the arms are posed to hold it (see updateJob)
  function attachBox(av) {
    var g = new THREE.Group(); g.position.set(0, 1.0, 0.36); av.add(g);
    bx(0.5, 0.07, 0.5, 0xfff4e0, 0, 0, 0, g);
    bx(0.52, 0.012, 0.52, 0xff2b2b, 0, 0.07, 0, g);
    bx(0.12, 0.03, 0.52, 0xff2b2b, 0, 0.075, 0, g);
    g.visible = false; av.userData.box = g;
  }
  function animateAvatar(t, dt) {
    var ud = avatar.userData, sw;
    if (moving) walkPh += dt * (keys['shift'] ? 11 : 7);
    sw = moving ? Math.sin(walkPh) : 0;
    ud.legs.forEach(function (l, i) { l.rotation.x += ((i ? -1 : 1) * 0.55 * sw - l.rotation.x) * 0.3; });
    ud.arms.forEach(function (a) { var sd = a.userData.side || 1; a.rotation.z = sd * (0.07 + 0.03 * Math.sin(t * 1.6)); a.rotation.x += ((sd > 0 ? -1 : 1) * 0.45 * sw - a.rotation.x) * 0.3; });
    if (ud.head) ud.head.rotation.y = moving ? 0 : Math.sin(t * 0.6) * 0.15;
    avatar.position.y = moving ? Math.abs(Math.sin(walkPh)) * 0.04 : Math.sin(t * 1.6) * 0.006;
    ud.fx.forEach(function (f) {
      if (f.k === 'hover') f.o.scale.setScalar(1 + 0.15 * Math.sin(t * 18));
      else if (f.k === 'flame') f.o.scale.y = 0.7 + Math.random() * 0.6;
      else if (f.k === 'wing') f.o.rotation.y = f.sd * 0.3 * Math.sin(t * 3);
      else if (f.k === 'wheel') f.o.rotation.x = moving ? walkPh : 0;
    });
  }
  var menuOpen = false, menuOpts = [], busEl = document.getElementById('busmenu');
  var busMinute=-1, busAnimation=null, busClosing=false;
  function transitTime(m) {m=((m%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');}
  function transitSchedule(name,minute) {
    var routes=transitRoutes(),r=routes.find(function(v){return v.names.indexOf(name)!==-1;})||routes[0];
    var next=Math.ceil(minute/r.interval)*r.interval;
    return {route:r.id,next:transitTime(next),following:transitTime(next+r.interval),interval:r.interval};
  }
  function updateTransitSchedule() {
    if(!menuOpen||personalOpen)return;var m=Math.floor(curTod(0)*1440);if(m===busMinute)return;busMinute=m;
    document.getElementById('bm-clock').textContent=transitTime(m)+' / LOCAL';
    Array.from(document.getElementById('bm-list').children).forEach(function(b,i){b.querySelector('.bm-times').textContent='DIRECT TRANSFER';});
  }
  function busZoom(stop) {
    var coords=stop==='CLUB'?[35,19]:stop==='EDSEL'?[YX+30,19]:[91,202.7];
    var w=innerWidth,h=innerHeight;camera.updateMatrixWorld();
    var a=new THREE.Vector3(coords[0]-1.675,2.3175,coords[1]-0.65).project(camera), b=new THREE.Vector3(coords[0]+1.675,0.6425,coords[1]-0.65).project(camera);
    var left=(a.x+1)*w/2,top=(1-a.y)*h/2,sw=(b.x-a.x)*w/2,sh=(a.y-b.y)*h/2;
    if(![left,top,sw,sh].every(Number.isFinite)||a.z>1||b.z>1||a.z< -1||b.z< -1||sw<20||sh<15||left>w||top>h||left+sw<0||top+sh<0){left=w*.38;top=h*.36;sw=w*.24;sh=h*.28;}
    if(busEl.animate && !(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)){
      busEl.getAnimations().forEach(function(a){a.cancel();});
      // Retain the opening animation and its projected screen rectangle so
      // dismissal can travel along precisely the same path in reverse.
      busAnimation=busEl.animate([{transform:'translate('+left+'px,'+top+'px) scale('+Math.min(1,sw/w)+','+Math.min(1,sh/h)+')'},{transform:'none'}],{duration:420,easing:'cubic-bezier(.2,.8,.2,1)',fill:'both'});
    }
  }
  function busMenu(stop,opts,personal) {
    if(menuOpen)return;menuOpen=true;personalOpen=personal===true;busClosing=false;menuOpts=opts;busMinute=-1;drag=false;sharedCore.input.clear();snd('click');
    document.getElementById('bm-stop').textContent=personalOpen?'PERSONAL TERMINAL / TELEPORT':stop+' / SERVICE DIRECTORY';
    document.getElementById('bm-clock').textContent=personalOpen?'INSTANT TRAVEL':'';
    document.getElementById('bm-legend').textContent=personalOpen?'DESTINATION / SELECT TO TELEPORT':'DESTINATION / DIRECT TRANSFER';
    document.getElementById('bm-info').textContent=personalOpen?'PERSONAL TERMINAL · INSTANT TRAVEL':'LOCAL TIME · DIRECT TRANSFER · PHYSICAL BUS ROUTE IN DEVELOPMENT';
    document.getElementById('bm-close').textContent=personalOpen?'T / ESC · RETURN TO STREET':'F / ESC · RETURN TO STREET';
    personalStatus.hidden=true;personalStatus.textContent='';
    transitBoard(document.getElementById('bm-network'),personalOpen?'PERSONAL':stop,true);
    var list=document.getElementById('bm-list');list.textContent='';
    opts.forEach(function(o,i){var b=document.createElement('button');b.type='button';var name=document.createElement('span');name.textContent=(i+1)+' · '+o[0];var times=document.createElement('span');times.className='bm-times';times.textContent=personalOpen?'TELEPORT':'';b.append(name,times);b.addEventListener('click',function(){chooseBusDestination(i);});list.appendChild(b);});
    updateTransitSchedule();busEl.classList.remove('hidden');if(!personalOpen)busZoom(stop);list.firstChild.focus({preventScroll:true});updateUsePrompt();
  }
  function creatorPage(page){
    creatorTab=page;var list=document.getElementById('bm-list');list.textContent='';
    var tabs=page==='travel'?[['BUS DISPATCH',()=>creatorPage('bus')],['EVENT LAB',()=>creatorPage('events')]]:page==='events'?[['BUS STOP TELEPORT',()=>creatorPage('travel')],['GLOBAL WEATHER',()=>creatorPage('weather')],['DINER EVENTS',()=>creatorPage('diner')]]:[['BACK',()=>creatorPage(page==='bus'?'travel':'events')]];
    var opts=page==='travel'?transitOptions().map(o=>[o[0],o[1],'travel']):page==='bus'?[['SUMMON TO CLUB STOP',()=>riverBus.summon('CLUB'),'event'],['SUMMON TO EDSEL STOP',()=>riverBus.summon('EDSEL'),'event']]:page==='weather'?[['CLEAR',()=>setWeather('clear')],['RAIN',()=>setWeather('rain')],['THUNDERSTORM',()=>setWeather('storm')],['FOG',()=>setWeather('fog')],['SNOW',()=>setWeather('snow')],['AUTO WEATHER',()=>setWeather('auto')]].map(o=>[o[0],()=>{o[1]();return {ok:true,message:'WEATHER UPDATED · '+o[0]};},'event']):page==='diner'?[['RAINING CATS AND DOGS',()=>{if(!dinerService)return {ok:false,message:'DINER UNAVAILABLE'};var r=dinerService.creatorEvent('cats-dogs');if(r.ok)setWeather('storm');return r;},'event'],['FOOD FIGHT',()=>dinerService?dinerService.creatorEvent('food-fight'):{ok:false,message:'DINER UNAVAILABLE'},'event']]:[];
    menuOpts=tabs.map(o=>[o[0],o[1],'page']).concat(opts);
    document.getElementById('bm-stop').textContent='CREATOR TERMINAL / '+({'travel':'TRAVEL','events':'EVENT LAB','weather':'GLOBAL WEATHER','diner':'DINER EVENTS','bus':'BUS DISPATCH'}[page]);
    document.getElementById('bm-legend').textContent=page==='travel'?'SELECT DESTINATION OR CREATOR TOOL':page==='events'?'REGISTERED EVENT LOCATIONS':'SELECT TO TRIGGER LIVE GAME LOGIC';
    document.getElementById('bm-info').textContent=page==='bus'?'ON-DEMAND RIVERFRONT SERVICE · ONE BUS · 30 SECOND STOP':page==='diner'?'DINER · EVENTS MAY WAIT FOR ACTORS AND DOORS':page==='events'?'GLOBAL / DINER · OTHER LOCATIONS NOT REGISTERED YET':'CREATOR TOOLS · T / ESC TO CLOSE';
    personalStatus.hidden=true;personalStatus.textContent='';
    if(page==='bus'){personalStatus.hidden=false;personalStatus.textContent=riverBus.status();}
    if(page==='diner'&&dinerService){var e=dinerService.inspect().creatorEvents;personalStatus.hidden=false;personalStatus.textContent='CATS & DOGS: '+e.catsDogs.toUpperCase()+' / FOOD FIGHT: '+e.foodFight.toUpperCase();}
    menuOpts.forEach(function(o,i){var b=document.createElement('button');b.type='button';var name=document.createElement('span');name.textContent=(i+1)+' · '+o[0];var times=document.createElement('span');times.className='bm-times';times.textContent=o[2]==='travel'?'TELEPORT':o[2]==='page'?'OPEN':'TRIGGER';b.append(name,times);b.addEventListener('click',function(){chooseBusDestination(i);});list.appendChild(b);});
    list.firstChild?.focus({preventScroll:true});
  }
  var creatorTab='travel';
  function chooseBusDestination(i){
    if(busClosing||!menuOpen||!menuOpts[i])return;
    if(personalOpen&&menuOpts[i][2]==='page'){menuOpts[i][1]();return;}
    if(personalOpen&&menuOpts[i][2]==='event'){var r=menuOpts[i][1]();if(r.ok){closeMenu();toast(r.message,5);updateUsePrompt();}else{personalStatus.hidden=false;personalStatus.textContent=r.message;}return;}
    var go=menuOpts[i][1];
    if(!personalOpen){closeMenu();go();return;}
    var reason=personalTravelProblem();if(reason){personalStatus.hidden=false;personalStatus.textContent=reason;return;}
    if(go(true)===false){personalStatus.hidden=false;personalStatus.textContent='ARRIVAL POINT BLOCKED · TRY AGAIN';return;}
    closeMenu();updateUsePrompt();
  }
  // Immediate teardown is still used for travel and non-dismissal transitions.
  function closeMenu() {
    var animation=busAnimation;busAnimation=null;busClosing=false;
    if(animation){animation.onfinish=null;animation.oncancel=null;animation.cancel();}
    if(busEl.getAnimations)busEl.getAnimations().forEach(function(a){a.cancel();});
    menuOpen=false;personalOpen=false;personalStatus.hidden=true;personalStatus.textContent='';busEl.classList.add('hidden');
    busEl.querySelectorAll('button').forEach(function(b){b.disabled=false;});
    sharedCore.input.clear();canvas.focus&&canvas.focus({preventScroll:true});
  }
  function dismissBusMenu() {
    if(!menuOpen||busClosing)return;
    var animation=busAnimation;
    function done(){closeMenu();updateUsePrompt();}
    if(!animation||typeof animation.reverse!=='function'||animation.currentTime===null||animation.currentTime<=0||
       (window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)){done();return;}
    busClosing=true;drag=false;sharedCore.input.clear();
    busEl.querySelectorAll('button').forEach(function(b){b.disabled=true;});
    // Keep menuOpen true until the last frame: movement and F targeting remain
    // suspended, and the same animation can reverse even halfway through opening.
    function finish(){if(busAnimation===animation&&busClosing)done();}
    animation.onfinish=finish;animation.oncancel=finish;
    try{animation.reverse();}catch(e){finish();}
  }
  function changeClothes() {
    closeMenu();
    document.body.classList.add('booth');
    BOOTH.open(renderer, avatarSpec, function (spec) {
      document.body.classList.remove('booth'); sharedCore.input.clear(); drag = false; applySize(); glowSize();
      // The character maker hides the focused button when it closes: return focus to the game.
      canvas.tabIndex = 0; canvas.focus({ preventScroll: true });
      if (!spec) { toast('PLAYER PROFILE UNCHANGED.', 3); return; }
      avatarSpec = spec;
      try { localStorage.setItem('ccv-player', JSON.stringify(spec)); } catch (e) { /* storage blocked: keep for this session */ }
      buildAvatar(); view = 'third'; snd('change');
      toast('PLAYER PROFILE UPDATED: ' + (spec.name || spec.type.toUpperCase()) + '!   [V] FIRST / THIRD PERSON', 6);
    });
  }
  function menuKey(e) {
    // F is a toggle for the transit terminal. Share the world F latch so
    // holding F through the opening or closing transition never toggles twice.
    if(personalOpen&&e.key.toLowerCase()==='t'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();if(!e.repeat)dismissBusMenu();return;}
    if (e.key.toLowerCase() === 'f') {
      e.preventDefault();
      if (e.repeat || dinerFDown) return;
      dinerFDown = true;
      dismissBusMenu();
      return;
    }
    if(busClosing){e.preventDefault();return;}
    var n = parseInt(e.key, 10);
    if (n >= 1 && n <= menuOpts.length) { e.preventDefault();if(!e.repeat)chooseBusDestination(n-1); }
    else if (e.key === 'Escape') { e.preventDefault(); dismissBusMenu(); }
    else if(e.key==='Tab') { var buttons=Array.from(busEl.querySelectorAll('button')).filter(function(el){return !el.closest('[hidden]');});var i=buttons.indexOf(document.activeElement);if((!e.shiftKey&&i===buttons.length-1)||(e.shiftKey&&i===0)){e.preventDefault();buttons[e.shiftKey?buttons.length-1:0].focus();} }
  }
  document.getElementById('bm-close').addEventListener('click', dismissBusMenu);
  // Single-player development: personal transit is available to every profile.
  // Future inventory/identity permissions belong at the terminal entry and travel boundary.
  var personalOpen=false;
  var personalStatus=document.getElementById('bm-personal-status');
  // Remove only the obsolete local enrollment value, leaving all player data intact.
  try{localStorage.removeItem('ccv-personal-terminal-owner-v1');}catch(_){}
  function personalTravelProblem(){
    if(vehicleOn())return 'PARK OR DISMOUNT FIRST';
    if(impactCore.active())return 'WAIT UNTIL YOU ARE BACK ON YOUR FEET';
    if((JOB&&JOB.on)||(POST&&POST.active()))return 'FINISH YOUR ACTIVE WORK SHIFT FIRST';
    if(dinerService&&dinerService.inspect().phase==='carried')return 'SET DOWN OR RETURN YOUR FOOD TRAY FIRST';
    if(level.spaceExplorer)return 'EXIT THE SPACE EXPLORER FIRST';
    return '';
  }
  function personalLanding(lv,x,z){
    if(personalLandingClear(lv,x,z))return [x,z];
    // Stay beside the existing arrival point, never jump across a street.
    var sidewalk=lv===CITY&&Math.abs(x-nearest(CA,x))>=6&&Math.abs(z-nearest(CS,z))>=6;
    var points=[];for(var ix=-6;ix<=6;ix++)for(var iz=-6;iz<=6;iz++){var dx=ix*.25,dz=iz*.25;if(dx*dx+dz*dz<=2.25)points.push([x+dx,z+dz,dx*dx+dz*dz]);}
    points.sort(function(a,b){return a[2]-b[2];});
    return points.find(function(p){return (!sidewalk||(Math.abs(p[0]-nearest(CA,p[0]))>=6.15&&Math.abs(p[1]-nearest(CS,p[1]))>=6.15))&&personalLandingClear(lv,p[0],p[1]);})||null;
  }
  function personalLandingClear(lv,x,z){
    var r=.32;
    if(lv.solids.some(function(s){return x>s[0]-r&&x<s[1]+r&&z>s[2]-r&&z<s[3]+r;}))return false;
    if(!actorStepClear(lv,x,z,x,z,r))return false;
    if(lv.triggers.some(function(t){return x>t.x0-r&&x<t.x1+r&&z>t.z0-r&&z<t.z1+r;}))return false;
    return !(lv.cars||[]).some(function(c){var p=c.g.position,diag=Math.abs(c.hx)>.3&&Math.abs(c.hz)>.3,alongX=Math.abs(c.hx)>Math.abs(c.hz),ex=diag?1.5:alongX?1.8:.95,ez=diag?1.5:alongX?.95:1.8;return Math.abs(x-p.x)<ex+r&&Math.abs(z-p.z)<ez+r;});
  }
  function openPersonal(){
    if(menuOpen)return;
    busMenu('PERSONAL',transitOptions(),true);creatorPage('travel');
  }
  buildAvatar();

  var djVolumeAt=0,djVolumeNotice=false,djFallback=false,djGain=0,djArea='other';
  var djNative=window.location.protocol==='quinplugin:'&&window.location.hostname==='conveyor-club';
  function updateDjStatus(){
    var core=window.ConveyorDjRotationCore;if(!core||!djNative)return;
    try{
      var state=JSON.parse(localStorage.getItem(core.VOLUME_STATUS_KEY)||'null'),fresh=state&&Number.isFinite(state.at)&&Math.abs(Date.now()-state.at)<4000;
      djFallback=!!(fresh&&state.mode==='fallback');
      if(fresh&&state.state==='unavailable'&&!djVolumeNotice){djVolumeNotice=true;toast('CLUB MIX VOLUME CONTROL UNAVAILABLE · '+String(state.reason||'').slice(0,90),5);}
    }catch(_){djFallback=false;}
    window.SND?.setMusicSuppressed?.(!djFallback||!!window.__CC_FM_ACTIVE__?.());
  }
  if(djNative){window.SND?.setMusicSuppressed?.(true);window.addEventListener('storage',function(e){if(e.key===window.ConveyorDjRotationCore?.VOLUME_STATUS_KEY)updateDjStatus();});}
  function publishDjWorld(){
    var core=window.ConveyorDjRotationCore,now=Date.now();if(!core||!djNative||now-djVolumeAt<250)return;
    djVolumeAt=now;
    try{
      djArea=level===club?'club':level===lot?'lot':level===r006Host?.foyer?'foyer':'other';
      djGain=core.zoneGain(djArea,me.x,me.z,djArea==='lot'&&dinerSheltered(),dinerService?.jukeboxAudio);
      localStorage.setItem(core.WORLD_VOLUME_KEY,JSON.stringify({at:now,sound:!window.SND?.muted,radio:!!window.__CC_FM_ACTIVE__?.(),outside:djArea==='lot'||djArea==='other',gain:djGain}));
      updateDjStatus();
    }catch(_){djFallback=false;window.SND?.setMusicSuppressed?.(true);}
  }
  function soundFrame() {
    if (!window.SND) return;
    publishDjWorld();
    var o = { music: 0, lp: 16000 };
    if (level === club) {
      var dd = Math.hypot(me.x - 25.5, me.z - 12.5); o.music = 0.6 - Math.min(0.32, dd * 0.018); o.lp = 14000; o.crowd = 0.035;
    } else if (level === lot) {
      var dc = Math.hypot(me.x - 30, me.z - 3.2); if (dc < 34) { o.music = 0.34 * (1 - dc / 34); o.lp = 300; }
      o.river = 0.08 + 0.4 * Math.max(0, 1 - Math.max(0, 28.4 - me.z) / 26) + (me.x < 14 ? 0.25 * (1 - me.x / 14) : 0);
      o.wind = 0.03; if (me.x > 84) o.traffic = 0.04 + 0.12 * Math.max(0, -me.z / 30);
    } else if (level.floor) {
      o.drone = 0.045 + 0.015 * level.floor; o.drips = 0.005; o.hum = onConveyor(me.x, me.z) ? 0.09 : 0;
    } else if (level.ghosts) {
      o.wind = 0.2; o.owl = population.isNight(curTod(0) * 24) ? 0.0015 : 0;
    } else if (level.cars) {
      o.traffic = 0.11; o.wind = 0.03; o.horns = 0.0012;
      var nd = 1e9, nv = 0; level.cars.forEach(function (c) { var d2 = Math.hypot(c.g.position.x - me.x, c.g.position.z - me.z); if (d2 < nd) { nd = d2; nv = c.v; } });
      o.engine = 0.3 * Math.max(0, 1 - nd / 18); o.engineSpeed = nv;
    }
    envSound(o);
    // Only the verified existing mix is the soundtrack in the new mode.
    // Keep every environmental and one-shot sound independent.
    if(djNative){
      // Preserve the original synth as a fallback only, across the same audible area.
      o.music=djFallback&&!window.__CC_FM_ACTIVE__?.()?djGain*.6:0;
      o.lp=djArea==='club'?14000:djArea==='foyer'?420:300;
    }
    SND.update(o);
  }
  var clock = new THREE.Clock(), lastBeat = -1;
  function loop() {
    var realDt = clock.getDelta(), dt = Math.min(realDt, 0.05), t = clock.elapsedTime;
    publishDjWorld();
    if (window.BOOTH && BOOTH.active) { hideFocusIndicator(); BOOTH.frame(t, dt); gctx.drawImage(canvas, 0, 0, glow.width, glow.height); requestAnimationFrame(loop); return; }
    // Bartending is a self-contained arcade shift. Freeze walking and city simulation
    // while its overlay is open; the shift timer itself uses real elapsed time.
    if (window.ConveyorTapperUI && ConveyorTapperUI.active()) { hideFocusIndicator(); sharedCore.input.clear(); ConveyorTapperUI.frame(performance.now()); requestAnimationFrame(loop); return; }
    if (menuOpen) { sharedCore.input.clear(); updateTransitSchedule(); }
    step(dt);
    crossExterior();
    if (riverBus) riverBus.frame(dt);
    if (level.spaceExplorer && spaceExplorerHost) spaceExplorerHost.frame(dt);
    if (invuln > 0) invuln -= dt;
    if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) toastEl.classList.remove('on'); }
    for (var i = 0; !personalOpen && !dinerMenuOpen() && !dinerSeat && i < level.triggers.length; i++) { var tr = level.triggers[i]; if (me.x > tr.x0 && me.x < tr.x1 && me.z > tr.z0 && me.z < tr.z1) { tr.go(); break; } }
    // Keep elevator mechanics independent of whether the player is looking at them.
    if(window.ConveyorA2ElevatorAlcove){
      window.ConveyorA2ElevatorAlcove.frame(t,level===lot?me.x:Infinity,level===lot?me.z:Infinity,function(bay){if(level===lot&&Math.hypot(me.x-18.35,me.z-(-3.2+[1.30,3.78][bay]))<9)snd('bell');});
    }
    level.wanderers.forEach(function (w) {
      if (!w.g.visible || w.g.userData.dinerVisit || w.g.userData.rainManaged || w.stationary) return;
      var p = w.g.position;
      if (w.wait > 0) { w.wait -= dt; }
      else {
        var dx = w.tx - p.x, dz = w.tz - p.z, d = Math.sqrt(dx * dx + dz * dz);
        if (d < 0.25) { w.wait = 1 + Math.random() * 3; pickTarget(w); }
        else {
          var step=Math.min(d,w.sp*dt),nx=p.x+dx/d*step,nz=p.z+dz/d*step;
          if(!wanderSegment(w,p.x,p.z,nx,nz,wanderDepth(p.x,p.z,.39)>1e-7)){w.wanderBlocked=(w.wanderBlocked||0)+1;w.wait=.35+Math.random()*.5;pickTarget(w);}
          else {p.x=nx;p.z=nz;w.wanderBlocked=0;var h=Math.atan2(dx,dz),turn=Math.atan2(Math.sin(h-w.g.rotation.y),Math.cos(h-w.g.rotation.y));w.g.rotation.y+=turn*(1-Math.exp(-dt*12));}
        }
      }
      p.y = (w.wait > 0 ? 0 : Math.abs(Math.sin(t * 7 + w.ph)) * 0.05);
    });
    robots.forEach(function (r) { if(!r.g.userData.dinerVisit&&!r.g.userData.rainManaged)r.g.position.y = r.base + Math.abs(Math.sin(t * 3 + r.ph)) * 0.05; });
    if (level === club) {
      // dancers: anyone on the dance floor bobs and sways on the beat, arms up and down; each one out of step a little
      var bp = t * Math.PI * 2 * 2;
      club.wanderers.forEach(function (w) {
        var px = w.g.position.x, pz = w.g.position.z;
        if (px > 19.2 && px < 32.6 && pz > 8.2 && pz < 17.6) {
          var ph3 = w.ph || 0, ch = w.g.children;
          w.g.position.y = Math.abs(Math.sin(bp + ph3)) * 0.07;
          w.g.rotation.z = Math.sin(bp + ph3) * 0.06;
          if (ch[3]) ch[3].rotation.x = Math.sin(bp + ph3) * 1.1;
          if (ch[4]) ch[4].rotation.x = -Math.sin(bp + ph3 + 1.2) * 1.1;
        } else { w.g.rotation.z = 0; }
      });
      // bartenders: pour for a moment every few seconds, wipe the bar otherwise, and glance around
      robots.forEach(function (r) {
        if (!r.bar) return;
        var pour = ((t + r.ph) % 4) < 1.5, ch = r.g.children;
        if (ch[4]) ch[4].rotation.x = pour ? -1.1 : Math.sin(t * 2.5 + r.ph) * 0.35;
        if (ch[3]) ch[3].rotation.x = pour ? 0.15 : Math.sin(t * 1.6 + r.ph) * 0.35;
        if (ch[5]) ch[5].rotation.y = Math.sin(t * 0.7 + r.ph) * 0.5;
      });
      var beat = Math.floor(t * 2);
      if (beat !== lastBeat) { lastBeat = beat; for (var k = 0; k < 20; k++) tiles[(Math.random() * tiles.length) | 0].material = lineMat(tilePal[(Math.random() * tilePal.length) | 0]); }
      var pulse = Math.pow(1 - ((t * 2) % 1), 2);
      speakerRings.forEach(function (r) { r.scale.setScalar(1 + 0.18 * pulse); });
    }
    level.conveyors.forEach(function (cv) {
      var off = (t * cv.speed) % 0.9, hz = cv.dx !== 0, dir = hz ? cv.dx : cv.dz;
      cv.chevs.forEach(function (ch, k) {
        var s = (k * 0.9 + off) % cv.len, v = dir > 0 ? s : cv.len - s;
        if (hz) ch.position.x = cv.x0 + v; else ch.position.z = cv.z0 + v;
      });
    });
    (level.water || []).forEach(function (w) { if (w.ax === 'z') w.l.position.z = (t * w.sp) % 2.4; else w.l.position.x = (t * w.sp) % 2.4; });
    if (level === lot) {
      smokers.forEach(function (sm) {
        sm.tip.scale.setScalar(0.8 + 0.4 * Math.abs(Math.sin(t * 1.3 + sm.ph)));
        var c = ((t + sm.ph) % 3.2) / 3.2; sm.puff.position.y = 1.14 + c * 0.7; sm.puff.scale.setScalar(1 + c * 4); sm.puff.material.opacity = c < 0.05 ? c * 12 : 0.6 * (1 - c);
      });
      bubbles.forEach(function (b) { var on = Math.sin(t * 1.1 + b.ph) > -0.2; b.s.visible = on&&(!b.owner||(b.owner.visible&&!b.owner.userData.dinerVisit&&!b.owner.userData.rainManaged&&Math.hypot(b.s.position.x-b.owner.position.x,b.s.position.z-b.owner.position.z)<.7)); b.s.position.y = 2.05 + 0.04 * Math.sin(t * 3 + b.ph); });
    }
    if (level.zombies.length) updateZombies(t, dt);
    if (level.cars) updateCity(t, dt);
    soundFrame();
    if (level.zoneName) { var zn = level.zoneName(me.x, me.z); if (whereEl.textContent !== zn) whereEl.textContent = zn; }
    level.items.forEach(function (it) {
      if (it.got) return;
      it.g.rotation.y = t * 0.8; it.g.position.y = 0.04 * Math.sin(t * 2);
      if (Math.hypot(me.x - it.x, me.z - it.z) < 0.9) {
        it.got = true; level.scene.remove(it.g); if (it.label) level.scene.remove(it.label); it.lamp.base = 0;
        inv[it.kind] = true; light = it.kind; lightOn = true; updInv(); snd('pickup');
        toast(it.kind === 'candle' ? 'YOU FOUND A CANDLE. IT LIGHTS A SMALL CIRCLE AROUND YOU.  [L] ON/OFF'
          : 'YOU FOUND A FLASHLIGHT. IT THROWS A BEAM WHERE YOU LOOK.  [1]/[2] SWITCH LIGHTS', 6);
      }
    });
    if (level.maze && (!level.ghosts || (me.z >= level.maze.OZ && me.z < level.maze.OZ + level.maze.CD * level.maze.S))) {
      var c = level.cellOf(me.x, me.z), id = level.idx(c[0], c[1]); level.explored[id] = 1;
      level.DIRS.forEach(function (d) { if (level.open(c[0], c[1], d[0])) level.explored[level.idx(c[0] + d[1], c[1] + d[2])] = 1; });
    }
    if (!dinerSeat && view === 'third' && avatar) {
      avatar.visible = true; avatar.position.set(me.x, 0, me.z); avatar.rotation.y = me.yaw + PI;
      animateAvatar(t, dt);
      if (impactCore.active()) {
        avatar.position.y += impactCore.height();
        avatar.rotation.x = -Math.sin(Math.PI * impactCore.progress()) * 0.48;
      } else avatar.rotation.x = 0;
      if (vehicleOn()) seatAvatar();
      var hd = avatar.userData.height, rid = vehicleOn(), ty = rid ? hd * 0.7 : hd * 0.82, sy = Math.sin(me.yaw), cy = Math.cos(me.yaw), dist = rid ? 7.5 + hd * 0.6 : 2.6 + hd * 0.5;
      for (var k2 = 1; k2 <= 24; k2++) { var sd = k2 / 24 * dist; if (inSolid(me.x + sy * sd, me.z + cy * sd, 0.18)) { dist = Math.max(0.5, (k2 - 1) / 24 * dist); break; } }
      camera.position.set(me.x + sy * dist, Math.max(0.35, ty + (rid ? 2.6 : 0.55) - me.pitch * 2.2), me.z + cy * dist);
      camera.lookAt(me.x, ty, me.z);
    } else {
      if (avatar) avatar.visible = false;
      camera.position.set(me.x, dinerSeat ? dinerSeat.seat.eye : 1.5 + Math.sin(me.bob) * 0.035 + impactCore.height() * 0.52, me.z);
      camera.rotation.set(me.pitch, me.yaw, 0);
    }
    camera.position.y+=window.ConveyorRecovery.groundHeight(level,me.x,me.z);if(view==='third'&&avatar)avatar.position.y+=window.ConveyorRecovery.groundHeight(level,me.x,me.z);
    camera.updateMatrixWorld();
    if(dinerService)dinerService.frame(dt,level===lot,camera,dinerSeat,me,realDt);
    if (level.scene.userData.sky) level.scene.userData.sky.position.set(camera.position.x, 0, camera.position.z);
    if (level.dark) updateDarkness(t);
    updateEnv(t, dt);
    U.uDay.value = level === GY ? dayLight : 0;
    if (level.ghosts) updateGraveyard(t, dt);
    if (r006Host) r006Host.animate(level,t,me.x,me.z);
    updateUsePrompt();
    if(expandedCemetery){if(level===lot){if(expandedCemetery.frame(dt,t,me.x,me.z,population.isNight(curTod(0)*24),['rain','storm'].includes(curWeather(0))))toast('A GHOST DRIFTS THROUGH THE OLD BURIAL GROUNDS.',4);expandedCemetery.moon.intensity=population.isNight(curTod(0)*24)?1.9:0;}else expandedCemetery.ghosts.forEach(g=>g.visible=false);}
    drawExterior();
    if (snapReq) { snapReq = false; snapImg.getContext('2d').drawImage(canvas, 0, 0, snapImg.width, snapImg.height); showPhoto(); }
    updatePFX(t, dt);
    if (photoT > 0) { photoT -= dt; if (photoT <= 0 && photoEl) photoEl.hidden = true; }
    gctx.drawImage(canvas, 0, 0, glow.width, glow.height);
    drawMap();
    requestAnimationFrame(loop);
  }
  // ======================= SKY, WEATHER AND STREET LIFE (outdoor levels: the riverfront lot and the Big City) =======================
  var SKYM = { auto: 1, day: 1, dusk: 1, night: 1 }, WXM = { auto: 1, clear: 1, rain: 1, storm: 1, fog: 1, snow: 1 };
  var ENV = { sky: 'auto', weather: 'auto', tod: 0, dayLen: 86400, wAuto: 'clear', wTimer: 90, offset:0 };
  function saveEnv() {
    try { localStorage.setItem('ccv-env', JSON.stringify({ sky: ENV.sky, weather: ENV.weather })); } catch (e) { /* storage blocked */ }
    document.body.dispatchEvent(new CustomEvent('ccv-env', { detail: { sky: ENV.sky, weather: ENV.weather } }));
  }
  var WX = { rain: 0, snow: 0, fog: 0, storm: 0 }, flash = 0, nextBolt = 7, thunderAt = -1, dayLight = 0;
  function outdoor(lv) { return lv === lot || (!!CITY && lv === CITY) || (!!GY && lv === GY); }
  function smooth(a, b, x) { var u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); }
  function curTod(dt) {
    // Local wall-clock time, independent of GPU frame rate or game overlays.
    var now=new Date(Date.now()+ENV.offset);ENV.tod=(now.getHours()*3600+now.getMinutes()*60+now.getSeconds()+now.getMilliseconds()/1000)/ENV.dayLen;
    return ENV.sky === 'day' ? 0.52 : ENV.sky === 'dusk' ? 0.762 : ENV.sky === 'night' ? 0.95 : ENV.tod;
  }
  function curWeather(dt) {
    if (ENV.weather !== 'auto') return ENV.weather;
    ENV.wTimer -= dt;
    if (ENV.wTimer <= 0) { var r = Math.random(); ENV.wAuto = r < 0.5 ? 'clear' : r < 0.72 ? 'rain' : r < 0.82 ? 'storm' : r < 0.93 ? 'fog' : 'snow'; ENV.wTimer = 120 + Math.random() * 180; }
    return ENV.wAuto;
  }
  // --- sky dome, sun and moon: one rig per outdoor scene, centred on the camera ---
  var DOME_VS = 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  var DOME_FS = 'uniform vec3 uZ; uniform vec3 uH; uniform vec3 uG; uniform float uFlash; varying vec3 vP;\n' +
    'void main(){ float h = clamp(vP.y, 0.0, 1.0); vec3 c = vP.y >= 0.0 ? mix(uH, uZ, pow(h, 0.55)) : mix(uH, uG, smoothstep(0.0, 0.1, -vP.y)); c = mix(c, vec3(0.86, 0.9, 1.0), uFlash * 0.85); gl_FragColor = vec4(c, 1.0); }';
  function skyRig(lv) {
    var sc = lv.scene; if (sc.userData.rig) return sc.userData.rig;
    var g = new THREE.Group();
    var mat = new THREE.ShaderMaterial({ vertexShader: DOME_VS, fragmentShader: DOME_FS, side: THREE.BackSide, depthWrite: false, depthTest: false,
      uniforms: { uZ: { value: new THREE.Color(0) }, uH: { value: new THREE.Color(0) }, uG: { value: new THREE.Color(0) }, uFlash: { value: 0 } } });
    var dome = new THREE.Mesh(new THREE.SphereGeometry(105, 24, 12), mat); dome.renderOrder = -10; dome.frustumCulled = false; g.add(dome);
    var sp = [], i, a; circ(sp, 0, 0, 0, 4.4, 28); circ(sp, 0, 0, 0, 3.1, 22);
    for (i = 0; i < 12; i++) { a = i / 12 * TAU; sp.push(Math.cos(a) * 5.4, Math.sin(a) * 5.4, 0, Math.cos(a) * 7.2, Math.sin(a) * 7.2, 0); }
    var sun = new THREE.LineSegments(mk(sp), new THREE.LineBasicMaterial({ color: 0xffc34a, fog: false, transparent: true, depthWrite: false, depthTest: true })); sun.renderOrder = -9;
    var mp = []; circ(mp, 0, 0, 0, 3.0, 26); circ(mp, 0.9, 0.7, 0, 0.6, 10); circ(mp, -1.0, -0.4, 0, 0.45, 8); circ(mp, 0.4, -1.3, 0, 0.35, 8);
    var moon = new THREE.LineSegments(mk(mp), new THREE.LineBasicMaterial({ color: 0xd8e4ff, fog: false, transparent: true, depthWrite: false, depthTest: true })); moon.renderOrder = -9;
    g.add(sun); g.add(moon); sc.add(g);
    return (sc.userData.rig = { g: g, dome: mat, sun: sun, moon: moon });
  }
  var PAL = { gn: 0x000000, gyn: 0x0a0d1c, gy: 0x2b2a3a, nZ: 0x000000, nH: 0x07051a, dZ: 0x1a0f3d, dH: 0xff5e3a, yZn: 0x0b2a5e, yHn: 0x2f63a6, yZ: 0x3a78d0, yH: 0xa9d2f2, gD: 0x8a94a6, gN: 0x1a1c26 };
  Object.keys(PAL).forEach(function (k) { PAL[k] = new THREE.Color(PAL[k]); });
  var cZ = new THREE.Color(), cH = new THREE.Color(), cT = new THREE.Color(), cG = new THREE.Color(), WHITE = new THREE.Color(0xffffff);
  var sunDir = new THREE.Vector3(), AXZ = new THREE.Vector3(0, 0, 1), negDir = new THREE.Vector3();
  function updateSky(lv, tod, dt, t) {
    var sc = lv.scene, rig = skyRig(lv), e = Math.sin((tod - 0.25) * TAU), dl = smooth(-0.12, 0.3, e);
    var dusk = Math.max(0, 1 - Math.abs(e) / 0.28) * (1 - WX.storm * 0.7), neon = ST.world === 'neon';
    var gray = Math.min(1, WX.storm * 0.8 + WX.fog * 0.75 + WX.rain * 0.35 + WX.snow * 0.4);
    dayLight = dl;
    rig.g.position.copy(camera.position);
    cZ.copy(PAL.nZ).lerp(neon ? PAL.yZn : PAL.yZ, dl).lerp(PAL.dZ, dusk * 0.8);
    cH.copy(PAL.nH).lerp(neon ? PAL.yHn : PAL.yH, dl).lerp(PAL.dH, dusk * 0.85);
    cT.copy(PAL.gN).lerp(PAL.gD, dl * (1 - WX.storm * 0.5)); cH.lerp(cT, gray); cZ.lerp(cT, gray * 0.8);
    // lightning in a storm: a flash, then thunder a moment later
    if (WX.storm > 0.6) { nextBolt -= dt; if (nextBolt <= 0) { flash = 1; nextBolt = 6 + Math.random() * 12; thunderAt = t + 0.6 + Math.random() * 1.8; } }
    flash = Math.max(0, flash - dt * 5);
    if (thunderAt > 0 && t >= thunderAt) { thunderAt = -1; if(!dinerSheltered())snd('thunder'); }
    var fl = flash > 0.55 || (flash > 0.15 && flash < 0.3) ? flash : 0;     // a double flicker
    cG.copy(PAL.gn).lerp(neon ? PAL.gyn : PAL.gy, dl).lerp(cT, gray * 0.35);
    rig.dome.uniforms.uZ.value.copy(cZ); rig.dome.uniforms.uH.value.copy(cH); rig.dome.uniforms.uG.value.copy(cG); rig.dome.uniforms.uFlash.value = fl;
    glow.style.opacity = neon ? String(0.9 * (1 - 0.75 * dl)) : '';
    sc.background.copy(cH);
    if (sc.fog) {
      if (!sc.userData.fog0) sc.userData.fog0 = [sc.fog.near, sc.fog.far];
      var f0 = sc.userData.fog0;
      sc.fog.color.copy(cH).lerp(WHITE, fl * 0.5);
      sc.fog.near = f0[0] * (1 - WX.fog * 0.8 - WX.snow * 0.3); sc.fog.far = f0[1] * (1 - WX.fog * 0.62 - WX.rain * 0.12 - WX.snow * 0.3);
    }
    var a = (tod - 0.25) * TAU; sunDir.set(Math.cos(a), Math.sin(a), 0.38).normalize(); negDir.copy(sunDir).negate();
    // Put sky discs beyond playable geometry, never among nearby street objects.
    rig.sun.position.copy(sunDir).multiplyScalar(112); rig.sun.quaternion.setFromUnitVectors(AXZ, negDir);
    // Below-horizon sun must not draw over the road, sidewalks or foreground.
    rig.sun.visible = e > 0.025; rig.sun.material.opacity = Math.max(0, 1 - gray * 1.2);
    rig.moon.position.copy(negDir).multiplyScalar(112); rig.moon.quaternion.setFromUnitVectors(AXZ, sunDir);
    rig.moon.visible = e < -0.025; rig.moon.material.opacity = Math.max(0, 1 - gray * 1.2);
    var sky = sc.userData.sky;
    if (sky) { if (!sky.material.transparent) { sky.material.transparent = true; sky.material.needsUpdate = true; } sky.material.opacity = (1 - dl) * (1 - gray); sky.visible = sky.material.opacity > 0.02; }
    var L = sc.userData.lights;
    if (L) {
      L.amb.intensity = 0.5 + 0.28 * dl + fl * 0.9;
      L.sun.intensity = (0.45 + 0.55 * dl) * (1 - gray * 0.4);
      L.sun.color.setRGB(1, 0.84 + 0.16 * (1 - dusk), 0.68 + 0.32 * (1 - dusk));
      L.sun.position.copy(e > 0 ? sunDir : negDir);
    }
    (sc.userData.lampMats || []).forEach(function (m) { m.opacity = 0.025 + 0.09 * (1 - dl); });
  }
  // --- rain and snow: a box of drops that follows the camera ---
  var RAIN = null, SNOW = null, RN = 1100, SN = 700;
  function precip(isSnow) {
    if (isSnow ? SNOW : RAIN) return isSnow ? SNOW : RAIN;
    var n = isSnow ? SN : RN, g = new THREE.BufferGeometry(), v = new Float32Array(n), o;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * (isSnow ? 3 : 6)), 3));
    for (var i = 0; i < n; i++) v[i] = isSnow ? 0.7 + Math.random() * 0.7 : 15 + Math.random() * 7;
    if (isSnow) o = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xf4f8ff, size: 0.09, transparent: true, opacity: 0.9 }));
    else o = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xa9c8ff, transparent: true, opacity: 0.5 }));
    o.frustumCulled = false; o.userData.v = v;
    if (isSnow) SNOW = o; else RAIN = o;
    return o;
  }
  function dinerSheltered(){return level===lot&&!!r006Host?.dinerWeather.sheltered(me.x,me.z);}
  function hotelCanopies(){return hotelCanopies.cached||(hotelCanopies.cached=[
    // Panoramic window spans world x 4.9..14.1; top y=3.05.
    {x:9.5,width:9.5,y:3.43,z:4.23,depth:2.1},
    {x:26.8,width:3.1,y:2.82,z:4.23,depth:2.1}
  ]);}
  function dinerRainBlocked(x,z){return level===lot&&(!!edselNeighborhood?.contains(x,z)||!!r006Host?.dinerWeather.contains(x,z)||
    (x>=33&&x<=37&&z>=18.2&&z<=19.8)||hotelCanopies().some(a=>Math.abs(x-a.x)<=a.width/2&&Math.abs(z-a.z)<=a.depth/2));}
  function updatePrecip(isSnow, amount, dt, t) {
    var o = precip(isSnow), sc = level.scene;
    if (amount < 0.03) { o.visible = false; return; }
    if (o.parent !== sc) sc.add(o);
    o.visible = true; o.material.opacity = (isSnow ? 0.9 : 0.5) * (level.dark ? 0.45 : 1);
    var n = isSnow ? SN : RN, act = Math.floor(n * Math.min(1, amount)), p = o.geometry.attributes.position.array, v = o.userData.v;
    var cx = camera.position.x, cz = camera.position.z, R = 22, len = 0.55;
    o.geometry.setDrawRange(0, act * (isSnow ? 1 : 2));
    for (var i = 0; i < act; i++) {
      var s = isSnow ? i * 3 : i * 6, x = p[s], y = p[s + 1], z = p[s + 2];
      y -= v[i] * dt;
      if (isSnow) { x += Math.sin(t * 0.9 + i) * 0.4 * dt; z += Math.cos(t * 0.7 + i * 1.3) * 0.3 * dt; }
      if (y < 0 || Math.abs(x - cx) > R || Math.abs(z - cz) > R) { x = cx + (Math.random() * 2 - 1) * R; z = cz + (Math.random() * 2 - 1) * R; y = y < 0 ? 12 + Math.random() * 4 : Math.random() * 14; }
      // Weather belongs outside the roof footprint. Keep outside precipitation visible through the windows.
      if(dinerRainBlocked(x,z)||(!isSnow&&dinerRainBlocked(x+.05,z+.02))){
        do { x=cx+(Math.random()*2-1)*R; z=cz+(Math.random()*2-1)*R; } while(dinerRainBlocked(x,z)||(!isSnow&&dinerRainBlocked(x+.05,z+.02)));
        y=12+Math.random()*4;
      }
      p[s] = x; p[s + 1] = y; p[s + 2] = z;
      if (!isSnow) { p[s + 3] = x + 0.05; p[s + 4] = y + len; p[s + 5] = z + 0.02; }
    }
    o.geometry.attributes.position.needsUpdate = true;
  }
  // --- street life ---
  var BMAT = new THREE.LineBasicMaterial({ color: 0xe8f0ff });
  function makeBird(){return globalThis.ConveyorLifeModels.create("city1-flying-bird",{THREE,mk,BMAT,scene},[]);}
  function flock(L, cx, cz, y, r, n) {
    var f = { cx: cx, cz: cz, y: y, r: r, sp: (0.16 + Math.random() * 0.12) * (Math.random() < 0.5 ? -1 : 1), ph: Math.random() * TAU, birds: [] };
    for (var i = 0; i < n; i++) f.birds.push({ g: makeBird(), o: [(Math.random() - 0.5) * 5, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 5], ph: Math.random() * TAU });
    L.flocks.push(f);
  }
  function asPeople(fn) { var pc = catNow; catNow = 'people'; try { return fn(); } finally { catNow = pc; } }
  function makePigeon(){return globalThis.ConveyorLifeModels.create("city1-pigeon",{asPeople,THREE,bx,scene},[]);}
  function pigeons(L, x, z, n) {
    var f = { home: [x, z], ps: [] };
    for (var i = 0; i < n; i++) { var g = makePigeon(); f.ps.push({ g: g, x: x + (Math.random() - 0.5) * 2.4, z: z + (Math.random() - 0.5) * 2.4, y: 0, ph: Math.random() * 6, st: 'peck', vx: 0, vy: 0, vz: 0, back: 0 }); }
    L.pigeons.push(f);
  }
  function makeCat(c){return globalThis.ConveyorLifeModels.create("city1-cat",{asPeople,THREE,bx,cone,unlit,scene},[c]);}
  function makeDog(c){return globalThis.ConveyorLifeModels.create("city1-dog",{asPeople,THREE,bx,scene},[c]);}
  function makeFerry(){return globalThis.ConveyorLifeModels.create("city1-ferry",{THREE,bx,cyl,unlit,rect,mk,circ,scene},[]);}
  function makePlane(){return globalThis.ConveyorLifeModels.create("city1-aircraft",{THREE,mk,scene},[]);}
  function steam(L, x, z) {
    var puffs = [];
    for (var q = 0; q < 3; q++) { var pr = []; circ(pr, 0, 0, 0, 0.3, 12, 'xz'); var pf = new THREE.LineSegments(mk(pr), new THREE.LineBasicMaterial({ color: 0xdfe6ff, transparent: true, opacity: 0 })); pf.position.set(x, 0.05, z); scene.add(pf); puffs.push(pf); }
    var ring = []; circ(ring, x, 0.025, z, 0.45, 14, 'xz'); lines(ring, 0x6b6b80);
    L.steam.push({ puffs: puffs, ph: Math.random() * 4 });
  }
  function buildLife(lv) {
    var L = lv.life = { flocks: [], pigeons: [], cats: [], dogs: [], steam: [], ferry: null, plane: null, flies: null, hornCd: 12, umbs: [] };
    withLevel(lv, function () {
      if (lv === lot) {
        flock(L, 55, 33, 9, 14, 7); flock(L, 20, 30, 12, 9, 5);
        pigeons(L, 12, 16.5, 5); pigeons(L, 33, 7.5, 4);
        L.cats.push({ g: makeCat(0xff8a3d), x: 10, z: 12, tx: 10, tz: 12, wait: 2, mode: 'wander', area: [6, 36, 6, 19] });
        var fe = makeFerry(); L.ferry = { g: fe, x: -10, dir: 1, pause: 0 }; fe.position.set(-10, -0.6, 34);
        L.plane = { g: makePlane(), t: 0, from: null, to: null };
      } else if (lv === CITY) {
        flock(L, 40, 60, 18, 16, 8); flock(L, 110, 140, 22, 20, 7); flock(L, 75, 190, 15, 12, 6);
        for (var k = 0; k < 7; k++) { var r = (Math.random() * 6) | 0, c = (Math.random() * 4) | 0; pigeons(L, CA[c] + 9.2 + Math.random() * 3, CS[r] + 8.6, 3 + ((Math.random() * 3) | 0)); }
        for (k = 0; k < 4; k++) { var cr = (Math.random() * 6) | 0, cc = (Math.random() * 4) | 0; L.cats.push({ g: makeCat([0x3a3a46, 0xff8a3d, 0xf2f2ff, 0x8a7a6a][k]), path: pedRect(cr, cc), s: Math.random() * 80, wait: 0, mode: 'path', rev: Math.random() < 0.5 }); }
        lv.peds.filter(function (pd) { return pd.kit; }).slice(0, 5).forEach(function (pd, i) {
          var leash = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xffe03a }));
          leash.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3)); leash.frustumCulled = false; scene.add(leash);
          var dg = makeDog([0xb07a4a, 0xf2f2ff, 0x3a3a46, 0xd8b070, 0x8a5cf6][i]); dg.position.copy(pd.g.position);
          L.dogs.push({ g: dg, pd: pd, leash: leash, lx: pd.g.position.x, lz: pd.g.position.z, hx: 0, hz: 1 });
        });
        for (k = 0; k < 9; k++) { var A = CA[(Math.random() * CA.length) | 0], S = CS[(Math.random() * (CS.length - 1)) | 0]; steam(L, A + (Math.random() < 0.5 ? -2.4 : 2.4), S + 14 + Math.random() * 10); }
        L.plane = { g: makePlane(), t: 0, from: null, to: null };
      } else if (lv === GY) {
        var fg = new THREE.BufferGeometry(), FN = 60;
        fg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(FN * 3), 3)); fg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(FN * 3), 3));
        var fp = new THREE.Points(fg, new THREE.PointsMaterial({ size: 0.13, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
        fp.frustumCulled = false; scene.add(fp);
        var seeds = []; for (k = 0; k < FN; k++) seeds.push({ x: 0, z: 0, y: 0, ph: Math.random() * TAU, sp: 0.4 + Math.random() * 0.6, live: false });
        L.flies = { p: fp, s: seeds };
      }
    });
  }
  var tmpV = new THREE.Vector3();
  function updateLife(lv, t, dt, wet=false) {
    var L = lv.life; if (!L) return;
    var day = dayLight, night = 1 - day;
    // Do not create/remove wildlife. Use staggered shelter absences for unmodeled shelters.
    if(L.wet!==wet){L.wet=wet;L.wetElapsed=0;[...L.flocks.flatMap(f=>f.birds),...L.pigeons.flatMap(f=>f.ps),...L.cats,...L.dogs].forEach(a=>a.shelterDelay=2+Math.random()*12);}L.wetElapsed=(L.wetElapsed||0)+dt;
    function sheltered(a){if(L.wetElapsed>=(a.shelterDelay||0))a.weatherHidden=wet;return !!a.weatherHidden;}

    BMAT.color.setHex(night > 0.6 ? 0x9b7bff : 0xe8f0ff);
    L.flocks.forEach(function (f) {
      var bat = night > 0.6; f.ph += f.sp * dt * (bat ? 1.5 : 1);
      var bx0 = f.cx + Math.cos(f.ph) * f.r, bz0 = f.cz + Math.sin(f.ph) * f.r, by = f.y + Math.sin(f.ph * 2) * 1.5 - (bat ? 5 : 0), sg = f.sp > 0 ? 1 : -1;
      var tx = -Math.sin(f.ph) * sg, tz = Math.cos(f.ph) * sg, hd = Math.atan2(tx, tz);
      f.birds.forEach(function (b) {
        b.g.visible=!sheltered(b);if(!b.g.visible)return;var w = bat ? 1.4 : 0.5;
        b.g.position.set(bx0 + b.o[0] + Math.sin(t * 0.8 + b.ph) * w, by + b.o[1] + Math.sin(t * 1.3 + b.ph) * 0.4 * w, bz0 + b.o[2] + Math.cos(t * 0.7 + b.ph) * w);
        b.g.rotation.y = hd; var fl = Math.sin(t * (bat ? 18 : 9) + b.ph) * (bat ? 0.8 : 0.55);
        b.g.userData.wl.rotation.z = fl; b.g.userData.wr.rotation.z = -fl;
      });
    });
    L.pigeons.forEach(function (f) {
      f.ps.forEach(function (p) {
        if(sheltered(p)){p.g.visible=false;return;}p.g.visible=p.st!=='gone';var d = Math.hypot(me.x - p.x, me.z - p.z);
        if (p.st === 'feed') {
          var fdx = p.fx - p.x, fdz = p.fz - p.z, fd = Math.hypot(fdx, fdz);
          if (fd > 0.12) { p.x += fdx / fd * Math.min(fd, 1.3 * dt); p.z += fdz / fd * Math.min(fd, 1.3 * dt); p.g.rotation.y = Math.atan2(fdx, fdz); p.g.userData.head.rotation.x = 0; }
          else { p.ph += dt; p.g.userData.head.rotation.x = Math.max(0, Math.sin(p.ph * 6)) * 0.8; }
          p.feedT -= dt; if (p.feedT <= 0) p.st = 'peck';
        } else if (p.st === 'peck') {
          if (d < 2.6) { p.st = 'fly'; var ax = p.x - me.x, az = p.z - me.z, al = Math.hypot(ax, az) || 1; p.vx = ax / al * 3 + (Math.random() - 0.5) * 2; p.vz = az / al * 3 + (Math.random() - 0.5) * 2; p.vy = 2.6 + Math.random(); if (Math.random() < 0.3) snd('click'); }
          else { p.ph += dt; p.g.userData.head.rotation.x = Math.max(0, Math.sin(p.ph * 5)) * 0.7; if (Math.random() < dt * 0.4) { p.x += (Math.random() - 0.5) * 0.5; p.z += (Math.random() - 0.5) * 0.5; p.g.rotation.y = Math.random() * TAU; } }
        } else if (p.st === 'fly') {
          p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt; p.vy += 0.6 * dt; p.g.rotation.y = Math.atan2(p.vx, p.vz);
          if (p.y > 14) { p.st = 'gone'; p.back = 20 + Math.random() * 20; p.g.visible = false; }
        } else { p.back -= dt; if (p.back <= 0 && Math.hypot(me.x - f.home[0], me.z - f.home[1]) > 9) { p.st = 'peck'; p.x = f.home[0] + (Math.random() - 0.5) * 2.4; p.z = f.home[1] + (Math.random() - 0.5) * 2.4; p.y = 0; p.g.visible = true; } }
        p.g.position.set(p.x, p.y, p.z);
      });
    });
    L.cats.forEach(function (c) {
      var g = c.g;if(c.dinerManaged){g.visible=true;g.userData.tail.rotation.x=c.dinerSleeping?.05+.025*Math.sin(t*1.5):.5+Math.sin(t*6)*.25;return;}if(sheltered(c)){g.visible=false;return;}g.visible=true;var d = Math.hypot(me.x - g.position.x, me.z - g.position.z), sp = 0.9, moving = false;
      if (c.mode === 'path') {
        if (c.wait > 0) c.wait -= dt;
        else { c.s += (c.rev ? -1 : 1) * (d < 2.2 ? 3 : sp) * dt; moving = true; if (Math.random() < dt * 0.08) c.wait = 2 + Math.random() * 5; }
        var q = rectAt(c.path, ((c.s % c.path.L) + c.path.L) % c.path.L); g.position.set(q[0], 0, q[1]); g.rotation.y = Math.atan2(q[2] * (c.rev ? -1 : 1), q[3] * (c.rev ? -1 : 1));
      } else {
        var dx = c.tx - c.x, dz = c.tz - c.z, dd = Math.hypot(dx, dz), run = d < 2.2;
        if (run) { c.tx = c.x + (c.x - me.x) * 2; c.tz = c.z + (c.z - me.z) * 2; c.wait = 0; dx = c.tx - c.x; dz = c.tz - c.z; dd = Math.hypot(dx, dz); }
        if (c.wait > 0) c.wait -= dt;
        else if (dd < 0.2) { c.wait = 1.5 + Math.random() * 5; c.tx = c.area[0] + Math.random() * (c.area[1] - c.area[0]); c.tz = c.area[2] + Math.random() * (c.area[3] - c.area[2]); }
        else {
          var s2 = (run ? 3.2 : sp) * dt, nx = c.x + dx / dd * s2, nz = c.z + dz / dd * s2;
          nx = Math.max(c.area[0], Math.min(c.area[1], nx)); nz = Math.max(c.area[2], Math.min(c.area[3], nz));
          if (inSolid(nx, nz, 0.3)) { c.tx = c.area[0] + Math.random() * (c.area[1] - c.area[0]); c.tz = c.area[2] + Math.random() * (c.area[3] - c.area[2]); }
          else { c.x = nx; c.z = nz; moving = true; g.rotation.y = Math.atan2(dx, dz); }
        }
        g.position.set(c.x, 0, c.z);
      }
      g.userData.tail.rotation.x = 0.5 + Math.sin(t * (moving ? 6 : 2)) * 0.25;
      g.userData.tail.rotation.y = Math.sin(t * 1.7) * 0.4;
      g.userData.head.rotation.y = moving ? 0 : Math.sin(t * 0.5 + g.position.x) * 0.5;
      g.position.y = moving ? Math.abs(Math.sin(t * 10)) * 0.02 : 0;
    });
    L.dogs.forEach(function (dg) {
      var hide=sheltered(dg);dg.g.visible=!hide&&dg.pd.g.visible;dg.leash.visible=dg.g.visible;if(!dg.g.visible)return;var p = dg.pd.g.position, mx = p.x - dg.lx, mz = p.z - dg.lz, ml = Math.hypot(mx, mz);
      if (ml > 0.001) { dg.hx = mx / ml; dg.hz = mz / ml; }
      dg.lx = p.x; dg.lz = p.z;
      var tx = p.x - dg.hx * 1.0 + dg.hz * 0.45, tz = p.z - dg.hz * 1.0 - dg.hx * 0.45, g = dg.g, k = Math.min(1, dt * 4);
      var ox = g.position.x, oz = g.position.z; g.position.x += (tx - g.position.x) * k; g.position.z += (tz - g.position.z) * k;
      var vx = g.position.x - ox, vz = g.position.z - oz, moving = Math.hypot(vx, vz) > 0.002;
      g.rotation.y = Math.atan2(p.x - g.position.x, p.z - g.position.z);
      g.position.y = moving ? Math.abs(Math.sin(t * 11)) * 0.03 : 0;
      if (dg.petT > 0) { dg.petT -= dt; g.userData.tail.rotation.z = Math.sin(t * 22) * 0.9; } else g.userData.tail.rotation.z = Math.sin(t * (moving ? 14 : 6)) * 0.5;
      var a = dg.leash.geometry.attributes.position.array, hh = (dg.pd.g.userData.height || 1.7) * 0.5;
      a[0] = p.x + dg.hz * 0.3; a[1] = hh; a[2] = p.z - dg.hx * 0.3;
      tmpV.set(0, 0.36, 0.22).applyEuler(g.rotation); a[3] = g.position.x + tmpV.x; a[4] = g.position.y + tmpV.y; a[5] = g.position.z + tmpV.z;
      dg.leash.geometry.attributes.position.needsUpdate = true;
    });
    L.steam.forEach(function (st) {
      st.puffs.forEach(function (pf, i) {
        var c = ((t * 0.35 + st.ph + i / 3) % 1);
        pf.position.y = 0.05 + c * 2.6; pf.scale.setScalar(1 + c * 3); pf.material.opacity = (c < 0.1 ? c * 6 : 0.6 * (1 - c)) * (0.55 + 0.45 * (WX.rain + WX.snow + night * 0.5));
      });
    });
    if (L.ferry) {
      var F = L.ferry, fg = F.g;
      if (F.pause > 0) { F.pause -= dt; }
      else { var px0 = F.x; F.x += F.dir * 2.6 * dt; if ((px0 - 62) * (F.x - 62) <= 0 && F.dock !== F.dir) { F.x = 62; F.pause = 7; F.dock = F.dir; snd('horn'); } if (F.x > 125 || F.x < -25) { F.dir = -F.dir; F.pause = 4; F.dock = 0; } }
      fg.position.set(F.x, -0.6 + Math.sin(t * 1.3) * 0.06, 34);
      fg.rotation.y = F.dir > 0 ? 0 : PI; fg.rotation.z = Math.sin(t * 0.9) * 0.02;
      fg.userData.wake.visible = F.pause <= 0; fg.userData.wake.scale.x = 0.85 + 0.15 * Math.sin(t * 2);
      fg.userData.puffs.forEach(function (pf, i) {
        var c = ((t * 0.4 + i / 3) % 1); pf.position.set(1.6 - c * 2.4, 1.9 + c * 2.2, 0); pf.scale.setScalar(1 + c * 4); pf.material.opacity = c < 0.08 ? c * 8 : 0.6 * (1 - c);
      });
      L.hornCd -= dt;
      if (L.hornCd <= 0 && Math.abs(F.x - me.x) < 40) { snd('horn'); L.hornCd = 35 + Math.random() * 40; }
    }
    if (L.plane) {
      var P = L.plane;
      if (!P.from || P.t >= 1) {
        var a0 = Math.random() * TAU, cx2 = me.x, cz2 = me.z;
        P.from = [cx2 + Math.cos(a0) * 140, 55 + Math.random() * 15, cz2 + Math.sin(a0) * 140]; P.to = [cx2 - Math.cos(a0) * 140, P.from[1], cz2 - Math.sin(a0) * 140]; P.t = 0; P.dur = 60 + Math.random() * 40;
      }
      P.t += dt / P.dur;
      var g2 = P.g; g2.position.set(P.from[0] + (P.to[0] - P.from[0]) * P.t, P.from[1], P.from[2] + (P.to[2] - P.from[2]) * P.t);
      g2.rotation.y = Math.atan2(P.to[0] - P.from[0], P.to[2] - P.from[2]);
      g2.userData.lights.material.opacity = (Math.sin(t * 6) > 0.6) ? 1 : 0.15;
    }
    if (L.flies) {
      var fl = L.flies, pa = fl.p.geometry.attributes.position.array, ca = fl.p.geometry.attributes.color.array;
      fl.s.forEach(function (s, i) {
        if (!s.live || Math.hypot(s.x - me.x, s.z - me.z) > 14) { s.x = me.x + (Math.random() * 2 - 1) * 12; s.z = me.z + (Math.random() * 2 - 1) * 12; s.y = 0.4 + Math.random() * 1.8; s.live = true; }
        s.x += Math.sin(t * s.sp + s.ph) * 0.25 * dt; s.z += Math.cos(t * s.sp * 0.8 + s.ph) * 0.25 * dt; s.y += Math.sin(t * s.sp * 1.3 + s.ph) * 0.12 * dt;
        var glow = Math.max(0, Math.sin(t * 1.6 * s.sp + s.ph * 3)); glow = glow * glow;
        pa[i * 3] = s.x; pa[i * 3 + 1] = s.y; pa[i * 3 + 2] = s.z; ca[i * 3] = 0.78 * glow; ca[i * 3 + 1] = 1.0 * glow; ca[i * 3 + 2] = 0.23 * glow;
      });
      fl.p.geometry.attributes.position.needsUpdate = true; fl.p.geometry.attributes.color.needsUpdate = true;
    }
  }
  function updateUmbrellas(lv) {
    if (!CITY || lv !== CITY) return;
    var on = WX.rain > 0.3;
    lv.peds.forEach(function (pd, i) {
      if (!pd.kit) return;
      if (!pd.umb || pd.umb.parent !== pd.g) {
        if (!on) return;
        var u = new THREE.Group();
        withLevel(CITY, function () { asPeople(function () { cone(0.62, 0.3, [0xff4fa6, 0xffe03a, 0x2ee6d3, 0x8a5cf6, 0x4fc3f7][i % 5], 0, 0, 0, u); cyl(0.015, 0.015, 0.95, 4, 0xdddddd, 0, -0.95, 0, u); }); });
        u.position.set(0.18, (pd.g.userData.height || 1.7) + 0.1, 0); pd.g.add(u); pd.umb = u;
      }
      pd.umb.visible = on;
    });
  }
  var clockEl = null, lastClock = '';
  function updateEnv(t, dt) {
    var lv = level, tod = curTod(dt), w = curWeather(dt), outside = outdoor(lv), wxOK = outside || (!!GY && lv === GY);
    humanCalendar.observe(tod * 24, ENV.sky === 'auto');
    popRefresh(tod * 24, humanCalendar.day());
    var tg = { rain: w === 'rain' ? 1 : w === 'storm' ? 1.6 : 0, snow: w === 'snow' ? 1 : 0, fog: w === 'fog' ? 1 : w === 'storm' ? 0.35 : 0, storm: w === 'storm' ? 1 : 0 };
    var k = Math.min(1, dt * 0.35);
    Object.keys(WX).forEach(function (n) { WX[n] += ((wxOK ? tg[n] : 0) - WX[n]) * (wxOK ? k : 1); });
    if(r006Host?.dinerWeather){
      var bad=w==='rain'||w==='storm'||w==='snow'||w==='fog';
      if(dinerService){dinerService.visitorsFrame(dt,w==='rain'||w==='storm',dinerSeat,lv===lot?me:null);dinerService.catFrame(dt,bad,lot.life?.cats[0],r006Host.dinerWeather.entryOpportunity());}
      r006Host.dinerWeather.frame(dt,bad,lv===lot?me.x:Infinity,lv===lot?me.z:Infinity,dinerService?dinerService.doorGuests():[],dinerService?dinerService.doorDirective():{});
    }
    updateDetail(lv, t, dt);
    updateJob(t, dt);
    if (outside) updateSky(lv, tod, dt, t); else dayLight = 0;
    if (!lv.life && (outside || (!!GY && lv === GY))) buildLife(lv);
    updateLife(lv, t, dt,w==='rain'||w==='storm');
    updateUmbrellas(lv);
    updatePrecip(false, wxOK ? WX.rain : 0, dt, t);
    updatePrecip(true, wxOK ? WX.snow : 0, dt, t);
    if (!clockEl) clockEl = document.getElementById('clock');
    if (clockEl) {
      var hrs = tod * 24, hh = Math.floor(hrs), mm = Math.floor((hrs - hh) * 60), s = '';
      if (outside) s = (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm + (w !== 'clear' ? ' · ' + w.toUpperCase() : '');
      else if (wxOK && w !== 'clear') s = w.toUpperCase();
      if (s !== lastClock) { clockEl.textContent = s; lastClock = s; }
    }
  }
  function envSound(o) {
    var outside = outdoor(level), wxOK = outside || (!!GY && level === GY);
    o.rain = wxOK ? WX.rain * 0.2 : 0;
    if(dinerSheltered()){
      var opening=r006Host.dinerWeather.openness();
      var nearDoor=Math.max(0,1-Math.hypot(me.x-16,me.z-3.2)/5);
      o.rain*=opening*.12*nearDoor;
      o.wind=(o.wind||0)*opening*.12*nearDoor;
      o.river=(o.river||0)*(.035+.12*opening*nearDoor);
      o.traffic=(o.traffic||0)*.05;
    }
    if(level===lot&&edselNeighborhood?.contains(me.x,me.z)){o.rain*=.12;o.wind=(o.wind||0)*.12;o.traffic=(o.traffic||0)*.18;}
    if (vehicleOn()) { var rpm = Math.abs(vehicleCore.speed()); o.engine = Math.max(o.engine || 0, 0.10 + rpm * 0.018); o.engineSpeed = 1.5 + rpm * 0.9; }
    o.chirps = outside && !dinerSheltered() && dayLight > 0.5 ? 0.004 * (1 - Math.min(1, WX.rain + WX.storm)) : 0;
  }
  function setSky(m) { if (!SKYM[m]) return; ENV.sky = m; saveEnv(); }
  function setWeather(m) { if (!WXM[m]) return; ENV.weather = m; if (m === 'auto') { ENV.wAuto = 'clear'; ENV.wTimer = 90; } saveEnv(); }
  // ======================= HIGH DETAIL: the club, the riverfront and the city, drawn as batched vector lines =======================
  var recB = null, recW = null;
  function Batch() { this.c = {}; }
  Batch.prototype.p = function (col) { return this.c[col] || (this.c[col] = []); };
  Batch.prototype.flush = function () { var c = this.c, drawn=new Map(); Object.keys(c).forEach(function (k) { if (c[k].length) drawn.set(+k,lines(c[k], +k)); }); if(streetModelBinding)streetModelBinding.finish(this,drawn); this.c = {}; };
  function cylL(p, x, y, z, r, h, n, v) {
    n = n || 10; v = v || 4; circ(p, x, y, z, r, n, 'xz'); circ(p, x, y + h, z, r, n, 'xz');
    for (var i = 0; i < v; i++) { var a = i / v * TAU; p.push(x + Math.cos(a) * r, y, z + Math.sin(a) * r, x + Math.cos(a) * r, y + h, z + Math.sin(a) * r); }
  }
  function circYZ(p, x, y, z, r, n) {
    for (var i = 0; i < n; i++) { var a = i / n * TAU, b = (i + 1) / n * TAU; p.push(x, y + Math.sin(a) * r, z + Math.cos(a) * r, x, y + Math.sin(b) * r, z + Math.cos(b) * r); }
  }
  function sag(p, x0, y0, z0, x1, y1, z1, s, n) {
    n = n || 8;
    for (var i = 0; i < n; i++) {
      var a = i / n, b = (i + 1) / n;
      p.push(x0 + (x1 - x0) * a, y0 + (y1 - y0) * a - Math.sin(a * PI) * s, z0 + (z1 - z0) * a, x0 + (x1 - x0) * b, y0 + (y1 - y0) * b - Math.sin(b * PI) * s, z0 + (z1 - z0) * b);
    }
  }
  function dynLines(n, color, opacity) {
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3));
    var l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: color, transparent: opacity !== undefined, opacity: opacity === undefined ? 1 : opacity }));
    l.frustumCulled = false; scene.add(l); return l;
  }
  function dynPoints(n, size) {
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    var p = new THREE.Points(g, new THREE.PointsMaterial({ size: size, vertexColors: true, transparent: true }));
    p.frustumCulled = false; scene.add(p); return p;
  }
  function tree(B,x,z,s,dead){block(x-.10,x+.10,z-.10,z+.10);return globalThis.ConveyorDetailModels.create("city1-street-tree",{rectXZ,cone},[B,x,z,s,dead]);}
  // V27.3: physical city furniture — actual style-aware solid meshes, not just vector strokes.
  // bx/cyl/cone use styleMesh(), so NEON retains wireframes; LOW/TOON/8-BIT get filled bodies.
  // Keep line work only for seams, lettering, spokes and other genuinely thin details.
  var streetModelBinding;
  function streetModelHost(){
    return streetModelBinding || (streetModelBinding=window.ConveyorStreetInstanceHost.bind({THREE,bx,cyl,cone,circ,rect,PI,TAU,mk,lineMat,scene:function(){return scene;},sceneName:function(){return scene===lot.scene?'riverfront':(CITY && scene===CITY.scene)?'city':'world';}},window.ConveyorStreetModels));
  }
  function hydrant(B, x, z) { block(x-.29,x+.29,z-.22,z+.22);return streetModelHost().place("city1-detail-hydrant", B, x, z); }
  function trashCan(B, x, z) { block(x-.31,x+.31,z-.31,z+.31);return streetModelHost().place("city1-detail-trash-can", B, x, z); }
  function bench(B, x, z, ax) { if(ax)block(x-.925,x+.925,z-.35,z+.26);else block(x-.35,x+.26,z-.925,z+.925);return streetModelHost().place((ax ? "city1-detail-bench-horizontal" : "city1-detail-bench-vertical"), B, x, z, ax); }
  function mailbox(B, x, z) { block(x-.235,x+.235,z-.25,z+.31);return streetModelHost().place("city1-detail-mailbox", B, x, z); }
  function newsBox(B, x, z, col) { block(x-.265,x+.265,z-.24,z+.26);return streetModelHost().place("city1-detail-newsbox", B, x, z, col); }
  function meter(B, x, z) { block(x-.11,x+.11,z-.08,z+.10);return streetModelHost().place("city1-detail-parking-meter", B, x, z); }
  function bikeRack(B, x, z, n) { for(var i=0;i<n;i++)block(x+i*.7-.06,x+i*.7+.06,z-.4,z+.4);return streetModelHost().place("city1-detail-three-bike-rack", B, x, z, n); }
  function bike(B,x,z,col){block(x-.22,x+.22,z-.88,z+.88);return globalThis.ConveyorDetailModels.create("city1-bicycle",{circYZ,THREE,HIDE,PI,lineMat,styleMesh,scene,bx},[B,x,z,col]);}
  function cone3(B, x, z) { block(x-.275,x+.275,z-.275,z+.275);return streetModelHost().place("city1-detail-traffic-cone", B, x, z); }
  function phoneBooth(B, x, z) { block(x-.525,x+.525,z-.525,z+.525);return streetModelHost().place("city1-detail-phone-booth", B, x, z); }

  // ---------------- the club inside ----------------

  // ---------- club atmosphere: haze that catches the laser beams, and coloured pools of light where the moving heads hit the floor ----------
  function atmosphere() {
    var D2 = club.det, HN = 170, hp = new Float32Array(HN * 3), hb = [], i;
    for (i = 0; i < HN; i++) {
      hp[i * 3] = 0.6 + Math.random() * 32.8; hp[i * 3 + 1] = 0.2 + Math.random() * 3.3; hp[i * 3 + 2] = 7.2 + Math.random() * 13.6;
      hb.push(Math.random() * TAU);
    }
    var hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.BufferAttribute(hp, 3));
    hg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(HN * 3), 3));
    D2.haze = { p: new THREE.Points(hg, new THREE.PointsMaterial({ size: 0.34, vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })),
      base: hp.slice(), ph: hb, n: HN };
    D2.haze.p.frustumCulled = false; scene.add(D2.haze.p);
    D2.pools = [];
    [[0xff4fa6], [0x2ee6d3], [0xffe03a], [0x8a5cf6]].forEach(function (c) {
      var ln = dynLines(24, c[0], 0.5); D2.pools.push(ln);
    });
  }
  function updAtmos(t, D2) {
    if (!D2.haze) return;
    var H = D2.haze, hp = H.p.geometry.attributes.position.array, hc = H.p.geometry.attributes.color.array, n = H.n;
    // the laser segments: each is 6 numbers (start x,y,z, end x,y,z)
    var segs = [];
    [[D2.laserG, [0.35, 1.0, 0.45]], [D2.laserR, [1.0, 0.25, 0.25]]].forEach(function (pair) {
      var a = pair[0].geometry.attributes.position.array;
      for (var k = 0; k < a.length / 6; k++) segs.push([a[k * 6], a[k * 6 + 1], a[k * 6 + 2], a[k * 6 + 3], a[k * 6 + 4], a[k * 6 + 5], pair[1]]);
    });
    for (var i = 0; i < n; i++) {
      // the haze drifts slowly in place
      var bx0 = H.base[i * 3], by0 = H.base[i * 3 + 1], bz0 = H.base[i * 3 + 2], ph = H.ph[i];
      var px = bx0 + Math.sin(t * 0.35 + ph) * 0.4, py = by0 + Math.sin(t * 0.5 + ph * 2) * 0.12, pz = bz0 + Math.cos(t * 0.3 + ph) * 0.4;
      hp[i * 3] = px; hp[i * 3 + 1] = py; hp[i * 3 + 2] = pz;
      // brightness: how close the particle sits to each beam
      var r = 0.08, g = 0.09, b = 0.14;
      for (var j = 0; j < segs.length; j++) {
        var sg = segs[j], abx = sg[3] - sg[0], aby = sg[4] - sg[1], abz = sg[5] - sg[2], L2 = abx * abx + aby * aby + abz * abz || 1;
        var tt = ((px - sg[0]) * abx + (py - sg[1]) * aby + (pz - sg[2]) * abz) / L2; tt = tt < 0 ? 0 : tt > 1 ? 1 : tt;
        var dx = px - (sg[0] + abx * tt), dy = py - (sg[1] + aby * tt), dz = pz - (sg[2] + abz * tt);
        var w = Math.exp(-(dx * dx + dy * dy + dz * dz) / 0.12) * 0.9;
        if (w > 0.01) { r += sg[6][0] * w; g += sg[6][1] * w; b += sg[6][2] * w; }
      }
      hc[i * 3] = Math.min(1, r); hc[i * 3 + 1] = Math.min(1, g); hc[i * 3 + 2] = Math.min(1, b);
    }
    H.p.geometry.attributes.position.needsUpdate = true; H.p.geometry.attributes.color.needsUpdate = true;
    // light pools: each moving head's beam, followed down to the floor
    D2.heads.forEach(function (h, k) {
      var ln = D2.pools[k], pa = ln.geometry.attributes.position.array, pv = h.g, dir = new THREE.Vector3(0, -1, 0).applyQuaternion(pv.quaternion);
      var hx = pv.position.x, hy = pv.position.y, hz = pv.position.z;
      var tt = dir.y < -0.05 ? hy / -dir.y : 0;
      var cx4 = Math.max(1, Math.min(33, hx + dir.x * tt)), cz4 = Math.max(8, Math.min(20, hz + dir.z * tt)), R = 1.1 + 0.25 * Math.sin(t * 3 + k);
      for (var q = 0; q < 24; q++) {
        var a0 = q / 24 * TAU, a1 = (q + 1) / 24 * TAU;
        pa[q * 6] = cx4 + Math.cos(a0) * R; pa[q * 6 + 1] = 0.03; pa[q * 6 + 2] = cz4 + Math.sin(a0) * R;
        pa[q * 6 + 3] = cx4 + Math.cos(a1) * R; pa[q * 6 + 4] = 0.03; pa[q * 6 + 5] = cz4 + Math.sin(a1) * R;
      }
      ln.geometry.attributes.position.needsUpdate = true;
      ln.material.opacity = 0.35 + 0.35 * Math.sin(t * 6 + k * 1.3) * Math.sin(t * 6 + k * 1.3);
    });
  }
  function detailClub() {
    withLevel(club, function () {
      var B = new Batch(), p, i, k, x, z;
      var D2 = club.det = {};
      // truss over the dance floor
      interiorModelHost().place("club-detail-dance-truss",[25.5,3.5,12.5],[B],interiorModelContext("club"));
      // ceiling ducts
      p = B.p(0x6b6b80);
      [7.2, 19.6].forEach(function (zz) { interiorModelHost().place("club-detail-ceiling-duct",[0.4,3.72,zz],[p,zz],interiorModelContext("club")); });
      // disco ball with its chain
      var ball = new THREE.Group(); ball.position.set(25.5, 3.15, 12.5); scene.add(ball);
      var bp = [], r = 0.42;
      [-0.75, -0.4, 0, 0.4, 0.75].forEach(function (s) { circ(bp, 0, s * r, 0, r * Math.sqrt(1 - s * s), 16, 'xz'); });
      for (k = 0; k < 8; k++) { var az = k / 8 * PI; for (i = 0; i < 12; i++) { var a = i / 12 * TAU, b = (i + 1) / 12 * TAU; bp.push(Math.cos(a) * r * Math.cos(az), Math.sin(a) * r, Math.cos(a) * r * Math.sin(az), Math.cos(b) * r * Math.cos(az), Math.sin(b) * r, Math.cos(b) * r * Math.sin(az)); } }
      ball.add(new THREE.LineSegments(mk(bp), new THREE.LineBasicMaterial({ color: 0xe8f0ff })));
      B.p(0xb0b0d0).push(25.5, 3.57, 12.5, 25.5, 4.0, 12.5);
      var SN = 110, dirs = [];
      for (i = 0; i < SN; i++) { var u = Math.random() * 2 - 1, ph = Math.random() * TAU, sq = Math.sqrt(1 - u * u); dirs.push([sq * Math.cos(ph), u * 0.8 - 0.25, sq * Math.sin(ph)]); }
      D2.ball = ball; D2.specks = dynPoints(SN, 0.09); D2.dirs = dirs;
      // lasers from the stage truss and moving-head lights on the dance truss
      D2.laserG = dynLines(4, 0x39ff7a, 0.85); D2.laserR = dynLines(4, 0xff2b2b, 0.85);
      D2.heads = [];
      [[20.2, 9.0, 0xff4fa6], [30.8, 9.0, 0x2ee6d3], [20.2, 16.0, 0xffe03a], [30.8, 16.0, 0x8a5cf6]].forEach(function (h, idx) {
        var pv = new THREE.Group(); pv.position.set(h[0], 3.45, h[1]); scene.add(pv);
        var cn = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.ConeGeometry(0.9, 3.3, 8, 1, true)), new THREE.LineBasicMaterial({ color: h[2], transparent: true, opacity: 0.32 }));
        cn.position.y = -1.65; pv.add(cn); boxLines(B.p(0xb0b0d0), h[0], 3.35, h[1], 0.3, 0.2, 0.3); D2.heads.push({ g: pv, ph: idx * 1.7 });
      });
      // equalizer wall behind the stage
      D2.eq = dynLines(16 * 4, 0x39ff7a); D2.eqTop = dynLines(16, 0xff4fa6);
      // DJ desk, turntables and mixer, mic stands
      interiorModelHost().place("club-detail-dj-desk",[27.1,0.6,4.55],[B],interiorModelContext("club"));
      interiorModelHost().place("club-detail-turntables-mixer",[27.1,1.52,4.55],[B],interiorModelContext("club"));
      [25.0, 29.2].forEach(function (mx) { interiorModelHost().place("club-detail-microphone-stand",[mx,0.6,5.6],[B,mx],interiorModelContext("club")); });
      // bar: beer taps, glasses, register, menu sign
      p = B.p(0xffe03a);
      for (x = 5.0; x <= 12.2; x += 1.2) { interiorModelHost().place("club-detail-bar-tap",[x,1.18,5.25],[p,x],interiorModelContext("club")); }
      p = B.p(0xb9f6ff); for (i = 0; i < 9; i++) { var gx = 4.0 + i * 1.25 + Math.random() * 0.3; cylL(p, gx, 1.18, 5.6 + (i % 2) * 0.12, 0.05, 0.14, 6, 3); }
      interiorModelHost().place("club-detail-register",[14.4,1.18,5.4],[B],interiorModelContext("club"));
      label('COCKTAILS · FIZZ · VOLTS', '#2ee6d3', 5.2, 0.4, 9.1, 3.0, 0.62, false, false);
      // booths along the left wall, each under a neon picture
      [9.6, 13.4, 17.6].forEach(function (zc, bi) {
        interiorModelHost().place(["club-detail-booth-01", "club-detail-booth-02", "club-detail-booth-03"][bi],[1.25,0,zc],[B,zc,bi],interiorModelContext("club"));
      });
      // pendant lamps over the tables
      [[5.5, 9.6], [11.5, 9.6], [5.5, 13.6], [11.5, 13.6]].forEach(function (t2) {
        interiorModelHost().place("club-detail-pendant-lamp",[t2[0],2.6,t2[1]],[B,t2],interiorModelContext("club"));
      });
      // front wall: restrooms, coat check, a neon DANCE sign
      p = B.p(0xb9f6ff); [3.2, 5.6].forEach(function (dx) { rect(p, dx - 0.5, 0, dx + 0.5, 2.1, 20.93); circ(p, dx + 0.35, 1.05, 20.92, 0.04, 6); });
      label('RESTROOMS', '#b9f6ff', 2.6, 0.38, 4.4, 2.45, 20.9, false, false).rotation.y = PI;
      p = B.p(0xffe03a); rect(p, 11.0, 0.95, 14.0, 2.1, 20.93); p.push(10.9, 0.95, 20.7, 14.1, 0.95, 20.7, 10.9, 0.95, 20.93, 10.9, 0.95, 20.7, 14.1, 0.95, 20.93, 14.1, 0.95, 20.7);
      for (x = 11.3; x < 14; x += 0.35) p.push(x, 1.85, 20.92, x, 1.6, 20.92);
      label('COAT CHECK', '#ffe03a', 2.6, 0.36, 12.5, 2.4, 20.9, false, false).rotation.y = PI;
      label('DANCE', '#ff4fa6', 4.6, 1.1, 25.5, 2.85, 20.9, false, true).rotation.y = PI;
      label('NO VECTOR LEFT BEHIND', '#2ee6d3', 5.0, 0.4, 25.5, 2.15, 20.9, false, false).rotation.y = PI;
      // right wall: three gig posters
      [10.5, 13.5, 16.5].forEach(function (pz, pi) {
        interiorModelHost().place("club-detail-gig-poster",[33.95,1.3,pz],[B,pz,pi],interiorModelContext("club"));
      });
      // plants in pots, a fire extinguisher by the exit
      [[0.9, 20.1], [33.1, 7.6], [16.4, 6.9]].forEach(function (pl) {
        interiorModelHost().place("club-detail-potted-plant",[pl[0],0,pl[1]],[B,pl],interiorModelContext("club"));
      });
      interiorModelHost().place("club-detail-fire-extinguisher",[30.5,0.35,20.8],[B],interiorModelContext("club"));
      // a rug under the hub and wall sconces
      interiorModelHost().place("club-detail-hub-rug",[8.5,0.012,17.6],[B],interiorModelContext("club"));
      interiorModelHost().place("club-detail-wall-sconces",[17,3.35,9.5],[B],interiorModelContext("club"));
      B.flush();
      atmosphere();
    });
  }
  // ---------------- the riverfront outside the club ----------------
  function detailLot() {
    withLevel(lot, function () {
      var B = new Batch(), p, i, k, x, z;
      var D2 = lot.det = {};
      // marquee bulbs around the club sign
      var bulbs = [];
      for (x = 26.6; x <= 33.4; x += 0.25) { bulbs.push([x, 2.95]); }
      for (var yy = 3.2; yy <= 4.55; yy += 0.25) bulbs.push([33.4, yy]);
      for (x = 33.4; x >= 26.6; x -= 0.25) bulbs.push([x, 4.55]);
      for (yy = 4.3; yy >= 3.2; yy -= 0.25) bulbs.push([26.6, yy]);
      D2.bulbs = dynPoints(bulbs.length, 0.11);
      var bpos = D2.bulbs.geometry.attributes.position.array; bulbs.forEach(function (b, j) { bpos[j * 3] = b[0]; bpos[j * 3 + 1] = b[1]; bpos[j * 3 + 2] = 3.44; });
      D2.bulbs.geometry.attributes.position.needsUpdate = true;
      // entrance canopy and posts
      // V27.2: full-depth, opaque entrance: visible from the parking lot in every render style.
      // Decorative meshes only. Preserve the x28.8..31.2 / z-1..3.4 walk-through trigger.
      globalThis.ConveyorDetailModels.create("city1-club-entrance-canopy",{THREE,scene,bx,rect,lines,label,circ},[B]);
      // velvet rope queue and a bouncer
      globalThis.ConveyorDetailModels.create("city1-club-queue-ropes",{circ,sag},[B]);
      var bouncer = makeRobot(0x3a3a46); bouncer.position.set(32.6, 0, 5.6); robots.push({ g: bouncer, base: 0, ph: 1 });
      popTrack(bouncer, 'club-lot');
      label('VIP LINE', '#ffe03a', 1.4, 0.32, 24.7, 1.35, 5.46, false, false);
      // posters between the windows, graffiti low on the wall
      globalThis.ConveyorDetailModels.create("city1-club-exterior-posters",{rect,circ},[B]);
      globalThis.ConveyorDetailModels.create("city1-club-exterior-graffiti",{},[B]);
      // downspouts and a rooftop billboard over the club
      globalThis.ConveyorDetailModels.create("city1-club-downspouts",{},[B]);
      globalThis.ConveyorDetailModels.create("city1-club-rooftop-billboard",{rect,label},[B]);
      globalThis.ConveyorDetailModels.create("city1-club-rooftop-equipment",{boxLines,circ},[B]);
      // dumpster, trash bags, a payphone, bikes and a rack, oil stains, a traffic cone
      globalThis.ConveyorDetailModels.create("city1-club-dumpster",{boxLines,circ,block},[B]);
      globalThis.ConveyorDetailModels.create("city1-club-trash-bags",{circ},[B]);
      phoneBooth(B, 6.2, 5.6); block(5.7, 6.7, 5.1, 6.1);
      bikeRack(B, 13.4, 5.6, 3); bike(B, 13.4, 5.6, 0xff4fa6); bike(B, 14.1, 5.6, 0xffe03a); block(13.2, 15, 5.1, 6.2);
      p = B.p(0x2a2a3a); for (k = 0; k < 9; k++) { var ox = 8 + Math.random() * 28, oz = 8 + Math.random() * 10; circ(p, ox, 0.015, oz, 0.3 + Math.random() * 0.4, 10, 'xz'); }
      cone3(B, 23.4, 18.9); cone3(B, 24.4, 19.0);
      // riverfront benches, life rings on the railing, a ferry pier
      for (const bx of [58,69,77]) { bench(B, bx, 20.6, true); }
      const riverStarts=new Map(),riverB={p(c){const a=B.p(c);if(!riverStarts.has(a))riverStarts.set(a,a.length);return a;}};
      globalThis.ConveyorDetailModels.create("city1-riverfront-life-rings",{circ},[riverB]);
      globalThis.ConveyorDetailModels.create("city1-ferry-pier",{rectXZ,label:(t,c,w,h,x,y,z,...rest)=>label(t,c,w,h,x,y,z+4,...rest)},[riverB]);
      for(const [a,start] of riverStarts)for(let i=start+2;i<a.length;i+=3)a[i]+=4;
      B.flush();
    });
  }
  // ---------------- the city: every recorded building gets ledges, a cornice, a busy roof and lived-in windows ----------------
  var BILL = ['FIZZ COLA', 'EDSEL 1958', 'DRINK MILK', 'ROUTE 9 BUS', 'GLOW PASTE', 'NEON NIGHTS', 'VECTOR FM', 'CONVEYOR CLUB'];
  var roofModelBinding;
  function roofModelHost(){return roofModelBinding||(roofModelBinding=window.ConveyorRoofModels.bind({rectXZ,rectZ,rect,boxLines,circ,cylL,TAU}));}
  function roofInstancePlace(B,id,origin,args){return streetModelHost().captureRoof(B,id,origin,function(){return roofModelHost().place(id,origin,args);});}
  function detailCity(lv) {
    withLevel(lv, function () {
      var gnd = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshBasicMaterial({ color: 0x000000, fog: false }));
      gnd.rotation.x = -PI / 2; gnd.position.set(lv.W / 2, -0.04, lv.D / 2); scene.add(gnd);
      var B = new Batch(), bl = lv.bldgs || [], wins = lv.wins || [], i, k, y, p;
      var D2 = lv.det = { beacons: [], flick: [] };
      var tops = bl.map(function (b) { return !bl.some(function (o) { return o !== b && Math.abs(o.x - b.x) < 0.6 && Math.abs(o.z - b.z) < 0.6 && o.y0 >= b.y0 + b.h - 0.2; }); });
      var bills = 0, beaconPts = [];
      bl.forEach(function (b, bi) {
        if (b.h < 2.5 || b.house) return;
        var x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, z0 = b.z - b.d / 2, z1 = b.z + b.d / 2, top = b.y0 + b.h, col = b.color, e = 0.06;
        p = B.p(col);
        roofInstancePlace(B,"city1-story-ledge-lines",[b.x,b.y0,b.z],[p,b,x0,x1,z0,z1,top,e]);
        if (!tops[bi]) return;
        // cornice and parapet
        roofInstancePlace(B,"city1-roof-cornice-parapet",[b.x,top,b.z],[p,b,x0,x1,z0,z1,top]);
        // fire escape down one side of the small buildings
        if (b.y0 === 0 && b.h >= 7 && b.w <= 9 && Math.random() < 0.55) {
          roofInstancePlace(B,"city1-roof-fire-escape",[x1,b.y0,b.z],[B,b,x1]);
        }
        // the roof: AC units, vents, skylights, a stair hut, a water tank, a dish, an antenna with a beacon, the odd billboard
        var rp = B.p(0xb0b0d0), n = Math.max(1, Math.min(5, Math.floor(b.w * b.d / 35))), ix = function () { return x0 + 1.3 + Math.random() * Math.max(0.1, b.w - 2.6); }, iz = function () { return z0 + 1.3 + Math.random() * Math.max(0.1, b.d - 2.6); };
        for (k = 0; k < n; k++) {
          var kind = Math.random(), ax = ix(), az = iz();
          if (kind < 0.4) { roofInstancePlace(B,"city1-roof-ac-unit",[ax,top,az],[rp,ax,top,az]); }
          else if (kind < 0.65) { roofInstancePlace(B,"city1-roof-vent",[ax,top,az],[rp,ax,top,az]); }
          else if (kind < 0.85) { roofInstancePlace(B,"city1-roof-skylight",[ax,top,az],[B,ax,top,az]); }
          else if (b.w >= 6 && b.d >= 6) { roofInstancePlace(B,"city1-roof-stair-hut",[ax,top,az],[rp,ax,top,az]); }
        }
        if (b.w >= 6 && b.d >= 6 && b.y0 === 0 && b.h >= 7 && Math.random() < 0.4) {
          var tx = ix(), tz = iz(), tp = B.p(0xb07a4a);
          roofInstancePlace(B,"city1-roof-water-tank",[tx,top,tz],[tp,tx,top,tz]);
        }
        if (Math.random() < 0.3) {
          var dx = ix(), dz = iz(), dp = B.p(0xe8f0ff);
          roofInstancePlace(B,"city1-roof-satellite-dish",[dx,top,dz],[dp,dx,top,dz]);
        }
        if (top >= 16 && Math.random() < 0.65) {
          var mx = ix(), mz = iz(), mh = 3 + Math.random() * 4; roofInstancePlace(B,"city1-roof-antenna-mast",[mx,top,mz],[rp,mx,top,mz,mh]);
          beaconPts.push(mx, top + mh + 0.15, mz);
        }
        if (bills < BILL.length && b.y0 === 0 && b.w >= 7 && b.h >= 6 && b.h <= 22 && Math.random() < 0.3) {
          var bz = b.z, bxp = b.x, face = Math.random() < 0.5 ? 1 : -1, bp = B.p(0xb0b0d0), w2 = Math.min(6, b.w - 1);
          roofInstancePlace(B,"city1-roof-billboard-frame",[bxp,top,bz],[bp,bxp,top,bz,face,w2]);
          var cols = ['#ff4fa6', '#ffe03a', '#2ee6d3', '#4fc3f7', '#39ff7a'], lb = label(BILL[bills], cols[bills % cols.length], w2 - 0.3, 1.7, bxp, top + 2.4, bz + face * 0.24, false, true);
          if (face < 0) lb.rotation.y = PI; bills++;
        }
      });
      if (beaconPts.length) {
        var bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(beaconPts, 3));
        var bm = new THREE.PointsMaterial({ color: 0xff2b2b, size: 5, sizeAttenuation: false, transparent: true, fog: false }); var bpts = new THREE.Points(bg, bm); bpts.frustumCulled = false; scene.add(bpts);
        D2.beaconMat = bm;
      }
      // windows: blinds, curtains, plants, silhouettes and flickering TVs
      var tvA = [], flA = [[], [], []], taken = 0, cap = 1600;
      wins.forEach(function (wv) {
        if (taken > cap || Math.random() > 0.3) return;
        taken++;
        var cx = wv[0], cy = wv[1], cz = wv[2], fx = wv[3], fz = wv[4], lit = wv[5], o = 0.015;
        function P(arr, a, b, c, d) { if (fx) arr.push(cx + fx * o, cy + b, cz + a, cx + fx * o, cy + d, cz + c); else arr.push(cx + a, cy + b, cz + fz * o, cx + c, cy + d, cz + fz * o); }
        var r = Math.random();
        if (r < 0.25) { siteInstancePlace("city1-window-blinds",[cx,cy,cz],[B,P],siteModelContext()); }
        else if (r < 0.45) { siteInstancePlace("city1-window-curtains",[cx,cy,cz],[B,P,lit],siteModelContext()); }
        else if (r < 0.6) { siteInstancePlace("city1-window-potted-plant",[cx,cy,cz],[B,P],siteModelContext()); }
        else if (r < 0.8 && lit) { var sp = B.p(0x3a2a78), hx = (Math.random() - 0.5) * 0.4; for (k = 0; k < 8; k++) { var a = k / 8 * TAU, b2 = (k + 1) / 8 * TAU; P(sp, hx + Math.cos(a) * 0.12, 0.12 + Math.sin(a) * 0.14, hx + Math.cos(b2) * 0.12, 0.12 + Math.sin(b2) * 0.14); } P(sp, hx - 0.32, -0.65, hx - 0.25, -0.15); P(sp, hx - 0.25, -0.15, hx + 0.25, -0.15); P(sp, hx + 0.25, -0.15, hx + 0.32, -0.65); }
        else if (r < 0.92) { siteInstancePlace("city1-window-television-outline",[cx,cy,cz],[P,tvA],siteModelContext()); }
        else { var fa = flA[(Math.random() * 3) | 0]; P(fa, -0.45, 0.6, 0.45, 0.6); P(fa, 0.45, 0.6, 0.45, -0.6); P(fa, 0.45, -0.6, -0.45, -0.6); P(fa, -0.45, -0.6, -0.45, 0.6); }
      });
      if (tvA.length) { D2.tv = new THREE.LineSegments(mk(tvA), new THREE.LineBasicMaterial({ color: 0x7fb3ff })); scene.add(D2.tv); }
      flA.forEach(function (fa, j) { if (!fa.length) return; var fl = new THREE.LineSegments(mk(fa), new THREE.LineBasicMaterial({ color: 0xffe03a })); scene.add(fl); D2.flick.push({ l: fl, ph: j * 2.1, on: true, next: Math.random() * 3 }); });
      // V27.4: shared occupancy registry. Every placed street object reserves a
      // physical footprint; neighbours must clear it, existing buildings and street poles.
      var spots = [], furnitureCount = 0, furnitureSkipped = 0, placedProps = [];
      // Reserve walking aisles on BOTH sides of every entrance. Decor must not
      // use the doorway or the sidewalk immediately in front of it. Covers all
      // 68 delivery doors, the four bars, pizza shop and post office.
      var entranceZones = [];
      function protectDoor(x,z,axis,id) {
        if(!Number.isFinite(x)||!Number.isFinite(z)) return;
        entranceZones.push({x:x,z:z,axis:axis,id:id||'door',along:3.1,across:1.4});
      }
      (lv.addr || []).forEach(function(a){
        var b=a.b, axis=Math.abs(a.door[0]-b.x)>Math.abs(a.door[1]-b.z)?'x':'z';
        protectDoor(a.door[0],a.door[1],axis,'address:'+a.label);
      });
      barHost.bars().forEach(function(b){ protectDoor(b.position[0],b.position[1],'x','bar:'+b.name); });
      if(lv.pizza) protectDoor(lv.pizza.fx+lv.pizza.side*1.3,lv.pizza.z+1.5,'x','pizza');
      var postDoor=postOfficeDoor();protectDoor(postDoor.x,postDoor.z,'z','post');
      function blocksDoor(x,z,radius) {
        for(var dd=0;dd<entranceZones.length;dd++) {
          var d=entranceZones[dd],a=Math.abs((d.axis==='x'?x-d.x:z-d.z)),
              across=Math.abs((d.axis==='x'?z-d.z:x-d.x));
          if(a<d.along+radius+0.15 && across<d.across+radius+0.15) return true;
        }
        return false;
      }
      function reserve(x, z, radius) { spots.push([x, z, radius]); }
      function canPlace(x, z, radius) {
        if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
        if (blocksDoor(x,z,radius)) return false;
        for (var ii = 0; ii < spots.length; ii++) {
          var v = spots[ii], dx = x - v[0], dz = z - v[1], dist = radius + v[2] + 0.18;
          if (dx * dx + dz * dz < dist * dist) return false;
        }
        for (ii = 0; ii < lv.solids.length; ii++) {
          var q = lv.solids[ii], nx = Math.max(q[0], Math.min(x, q[1])),
            nz = Math.max(q[2], Math.min(z, q[3]));
          var ax = x - nx, az = z - nz, clear = Math.min(radius, 0.65) + 0.20;
          if (ax * ax + az * az < clear * clear) return false;
        }
        return true;
      }
      function place(ed, preferred, radius, render) {
        var shifts = [0, -2.5, 2.5, -5, 5, -7.5, 7.5, -10, 10];
        for (var j = 0; j < shifts.length; j++) {
          var s = preferred + shifts[j];
          if (s < ed.a + radius + 0.35 || s > ed.b - radius - 0.35) continue;
          var x = ed.ax ? s : ed.f, z = ed.ax ? ed.f : s;
          if (!canPlace(x, z, radius)) continue;
          reserve(x, z, radius); placedProps.push({x:x,z:z,radius:radius}); furnitureCount++; render(x, z); return true;
        }
        furnitureSkipped++; return false;
      }
      // First reserve the fixed lamps and overhead-line poles so they cannot share space with props.
      for (var r2 = 0; r2 < 6; r2++) for (var c = 0; c < 4; c++) {
        var b0x = CA[c] + 6, b1x = CA[c + 1] - 6, b0z = CS[r2] + 6, b1z = CS[r2 + 1] - 6;
        var mx = (b0x + b1x) / 2, mz = (b0z + b1z) / 2;
        [[mx,b0z+0.45],[b0x+0.45,mz],[b1x-0.45,mz]].forEach(function(p){reserve(p[0],p[1],1.25);});
        if (!(r2 === 5 && c === 2)) reserve(mx,b1z-0.45,1.25);
        if (r2 <= 1) {
          var poleZ=b0z+0.30, first=b0x+5, last=b1x-5;
          [first,last].forEach(function(x){reserve(x,poleZ,1.15);});
        }
      }
      // Build at real footprint distances, not by blindly drawing every candidate.
      for (r2 = 0; r2 < 6; r2++) for (c = 0; c < 4; c++) {
        b0x = CA[c] + 6; b1x = CA[c + 1] - 6; b0z = CS[r2] + 6; b1z = CS[r2 + 1] - 6;
        var house = r2 <= 1, shabby = r2 === 5, shop = r2 === 4 || r2 === 3;
        var edges = [{ ax: true, f: b0z + 0.55, a: b0x + 5, b: b1x - 5 }, { ax: true, f: b1z - 0.55, a: b0x + 5, b: b1x - 5 }, { ax: false, f: b0x + 0.55, a: b0z + 5, b: b1z - 5 }, { ax: false, f: b1x - 0.55, a: b0z + 5, b: b1z - 5 }];
        edges.forEach(function (ed, ei) {
          var s, q, mid = (ed.a + ed.b) / 2;
          if (ei === (r2+c)%4) place(ed,ed.a+0.4,0.5,function(x,z){hydrant(B,x,z);});
          if (ei === (r2+c+1)%4) {
            place(ed,mid+3.7,0.5,function(x,z){trashCan(B,x,z);});
            place(ed,mid-0.2,1.1,function(x,z){bench(B,x,z,ed.ax);});
          }
          if (ei === (r2+c+2)%4) {
            place(ed,mid+1.2,0.55,function(x,z){mailbox(B,x,z);});
            place(ed,mid+2.2,0.6,function(x,z){newsBox(B,x,z,[0xff2b2b,0xffe03a,0x4fc3f7][(r2+c)%3]);});
          }
          if (shop && ei < 2) for (s=ed.a+4.5;s<ed.b-1;s+=3) {
            if (Math.abs(s-mid)<4.5)continue;
            place(ed,s,0.40,function(x,z){meter(B,x,z);});
          }
          if (shop && ei===3) {
            place(ed,mid-4,1.4,function(x,z){bikeRack(B,x,z,3);});
            place(ed,mid+3.5,0.8,function(x,z){bike(B,x,z,0x39ff7a);});
          }
          if (r2===2 && ei===2 && c%2===0) place(ed,mid+5,0.8,function(x,z){phoneBooth(B,x,z);});
          if (!(r2 === 0 && c === 2)) for (s = ed.a + 1.5; s < ed.b; s += shabby ? 11 : 7.5)
            place(ed, s, 1.25, function(x,z){tree(B,x,z,0.9+Math.random()*0.3,shabby);});
          if (house && ei===0) {
            var poles=[],pp2=B.p(0xb07a4a),wire=B.p(0x6b6b80);
            for(s=ed.a;s<=ed.b+0.1;s+=(ed.b-ed.a)){
              q=[s,ed.f];poles.push(q);
              pp2.push(q[0],0,q[1]-0.25,q[0],7.2,q[1]-0.25,q[0]-0.8,6.6,q[1]-0.25,q[0]+0.8,6.6,q[1]-0.25);
            }
            for(var k=0;k+1<poles.length;k++)[-0.7,0,0.7].forEach(function(o){
              sag(wire,poles[k][0]+o,6.62,poles[k][1]-0.25,poles[k+1][0]+o,6.62,poles[k+1][1]-0.25,0.45,10);
            });
          }
        });
      }
      D2.furnitureLayout = { footprints: spots, props: placedProps, entrances: entranceZones, placed: furnitureCount, skipped: furnitureSkipped };
      B.flush();
    });
  }
  // ---------------- animation for the detail pass ----------------
  var specV = new THREE.Vector3();
  function updateDetail(lv, t, dt) {
    var D2 = lv.det; if (!D2) return;
    if (lv === club) {
      var beat = Math.pow(1 - ((t * 2) % 1), 2);
      D2.ball.rotation.y = t * 0.6;
      var sp = D2.specks.geometry.attributes.position.array, sc = D2.specks.geometry.attributes.color.array, cy = Math.cos(t * 0.6), sy = Math.sin(t * 0.6), bx0 = 25.5, by0 = 3.15, bz0 = 12.5;
      D2.dirs.forEach(function (d, i) {
        var dx = d[0] * cy - d[2] * sy, dz = d[0] * sy + d[2] * cy, dy = d[1], tt = 1e9;
        if (dx > 0) tt = Math.min(tt, (33.95 - bx0) / dx); else if (dx < 0) tt = Math.min(tt, (0.05 - bx0) / dx);
        if (dz > 0) tt = Math.min(tt, (20.95 - bz0) / dz); else if (dz < 0) tt = Math.min(tt, (0.05 - bz0) / dz);
        if (dy > 0) tt = Math.min(tt, (3.98 - by0) / dy); else if (dy < 0) tt = Math.min(tt, (0.02 - by0) / dy);
        sp[i * 3] = bx0 + dx * tt; sp[i * 3 + 1] = by0 + dy * tt; sp[i * 3 + 2] = bz0 + dz * tt;
        var tw = 0.55 + 0.45 * Math.sin(t * 7 + i * 1.7); sc[i * 3] = 0.85 * tw; sc[i * 3 + 1] = 0.92 * tw; sc[i * 3 + 2] = 1.0 * tw;
      });
      D2.specks.geometry.attributes.position.needsUpdate = true; D2.specks.geometry.attributes.color.needsUpdate = true;
      [D2.laserG, D2.laserR].forEach(function (L, j) {
        var a = L.geometry.attributes.position.array;
        for (var i = 0; i < 4; i++) {
          var sx = 24.0 + i * 2.0 + j * 0.6, ex = 25.5 + Math.sin(t * (0.7 + i * 0.13) + i + j * 2) * 6.2, ez = 12.5 + Math.cos(t * (0.9 + j * 0.2) + i * 1.3) * 4.2;
          a[i * 6] = sx; a[i * 6 + 1] = 3.35; a[i * 6 + 2] = 1.2; a[i * 6 + 3] = ex; a[i * 6 + 4] = 0.03; a[i * 6 + 5] = ez;
        }
        L.geometry.attributes.position.needsUpdate = true; L.material.opacity = 0.35 + 0.55 * beat;
      });
      D2.heads.forEach(function (h) { h.g.rotation.x = Math.sin(t * 0.8 + h.ph) * 0.45; h.g.rotation.z = Math.cos(t * 0.6 + h.ph * 1.3) * 0.45; });
      var ea = D2.eq.geometry.attributes.position.array, et = D2.eqTop.geometry.attributes.position.array;
      for (var i2 = 0; i2 < 16; i2++) {
        var x0 = 23.6 + i2 * 0.42, x1 = x0 + 0.3, h = 0.25 + (0.5 + 0.5 * Math.sin(t * (3 + i2 * 0.37) + i2)) * 1.6 * (0.45 + 0.55 * beat) * (1 - Math.abs(i2 - 7.5) / 12), y0 = 1.15, z = 0.68, o = i2 * 24;
        [[x0, y0, x1, y0], [x1, y0, x1, y0 + h], [x1, y0 + h, x0, y0 + h], [x0, y0 + h, x0, y0]].forEach(function (s, q) { ea[o + q * 6] = s[0]; ea[o + q * 6 + 1] = s[1]; ea[o + q * 6 + 2] = z; ea[o + q * 6 + 3] = s[2]; ea[o + q * 6 + 4] = s[3]; ea[o + q * 6 + 5] = z; });
        et[i2 * 6] = x0; et[i2 * 6 + 1] = y0 + h + 0.12; et[i2 * 6 + 2] = z; et[i2 * 6 + 3] = x1; et[i2 * 6 + 4] = y0 + h + 0.12; et[i2 * 6 + 5] = z;
      }
      D2.eq.geometry.attributes.position.needsUpdate = true; D2.eqTop.geometry.attributes.position.needsUpdate = true;
      updAtmos(t, D2);
    } else if (lv === lot) {
      var bc = D2.bulbs.geometry.attributes.color.array, n = bc.length / 3, step = Math.floor(t * 9);
      for (var j = 0; j < n; j++) { var on = (j + step) % 4 === 0, v = on ? 1 : 0.28; bc[j * 3] = v; bc[j * 3 + 1] = v * 0.88; bc[j * 3 + 2] = v * 0.35; }
      D2.bulbs.geometry.attributes.color.needsUpdate = true;
    } else if (CITY && lv === CITY) {
      if (D2.beaconMat) D2.beaconMat.opacity = Math.sin(t * 3.2) > 0.4 ? 1 : 0.12;
      if (D2.tv) { var f = 0.55 + 0.45 * Math.abs(Math.sin(t * 13) * Math.sin(t * 4.7)); D2.tv.material.color.setRGB(0.35 * f + 0.2, 0.55 * f + 0.2, 1.0 * f); }
      D2.flick.forEach(function (fk) { fk.next -= dt; if (fk.next <= 0) { fk.on = !fk.on; fk.l.visible = fk.on; fk.next = fk.on ? 1 + Math.random() * 5 : 0.05 + Math.random() * 0.25; } });
    }
  }
  // ======================= JOBS: Little Napoleon's pizza delivery, street addresses and a moped =======================
  // Only the room pointer remains in game-core for shared rendering/style traversal.
  var PIZZA = null;
  var cashEl = document.getElementById('cash');
  function updateCash() { if (cashEl) cashEl.textContent = 'CASH: $' + finance.wallet.balance(); }
  var pizzaHost = window.ConveyorPizzaHost.create({
    finance:finance, worldSites:function(){return worldSites;}, THREE:THREE, CharKit:CharKit,
    PI:PI, TAU:TAU, palette:palette, robots:robots, Batch:Batch,
    dynPoints:dynPoints, mk:mk, withLevel:withLevel, newLevel:newLevel,
    box:bx, cylinder:cyl, cylinderLines:cylL, cone:cone,
    rectZ:rectZ, rectXZ:rectXZ, rect:rect, label:label, block:block,
    lines:lines, circ:circ, circYZ:circYZ, boxLines:boxLines,
    lineMat:lineMat, applyStyle:applyStyle, unlit:unlit,
    asPeople:asPeople, inSolid:inSolid, robot:makeRobot, rowAtZ:rowAtZ,
    player:me, document:document, toast:toast, sound:snd, enter:enter,
    city:function(){return CITY;}, level:function(){return level;},
    scene:function(){return scene;}, view:function(){return view;},
    setView:function(v){view=v;}, setRoom:function(r){PIZZA=r;},
    getCity:getCity, arrows:function(){return ARROWS;}, clock:function(){return clock;},
    postalActive:function(){return !!(POST&&POST.active());},
    mopedParts:mopedParts, mountMoped:mountMoped, dismountMoped:dismountMoped,
    mopedHeadlightOff:function(){vehicleCore.lightsOff();},
    resetMotion:resetMopedMotion, updateInventory:updInv, updateCash:updateCash,
    showBeacon:showBeacon, hideBeacon:hideBeacon
  });
  var JOB=pizzaHost.job;
  pizzaHost.registerWorld();
  window.ConveyorModules.provide('pizza.host',pizzaHost);
  updateCash();
  // S04: postal-specific work lives in postal-host.js, not in the game engine.
  // Only named host services/callbacks are exported across the boundary.
  var postalHost = window.ConveyorPostalHost.create({
    postal: window.ConveyorPostal, finance: finance, worldSites: worldSites, THREE: THREE,
    PI: PI, TAU: TAU, arrows: function () { return ARROWS; }, document: document, player: me, pizzaJob: JOB,
    city: function () { return CITY; }, level: function () { return level; },
    view: function () { return view; }, setView: function (v) { view = v; },
    scene: function () { return scene; }, getCity: getCity,
    toast: toast, sound: snd, updateInventory: updInv, resetMotion: resetMopedMotion,
    hideBeacon: hideBeacon, updateCash: updateCash, enter: enter,
    withLevel: withLevel, label: label, box: bx, cylinder: cyl,
    newLevel: newLevel, rect: rect, rectXZ: rectXZ, lines: lines, block: block, robot: makeRobot,
    parkingCheck:function(kind,x,z,yaw){getCity();return parking.classify(kind,x,z,yaw,'city');},
    parkingRecoverySpot:function(kind,x,z,stage){
      getCity();return parking.nearestLegal(kind,x,z,{stage:stage});
    }
  });
  postalHost.registerWorld();
  window.ConveyorModules.provide('postal.host', postalHost);
  var POST = postalHost.engine;
  function postalDriving() { return postalHost.driving(); }
  function vehicleOn() { return mopedOn() || postalDriving(); }
  function postOpenSheet() { return postalHost.openSheet(); }
  function postOfficeDoor() { return postalHost.officeDoor(); }
  function postEnterOffice() { return postalHost.enterOffice(); }
  function postStartShift() { return postalHost.signUp(); }
  function postDeliver(a) { return postalHost.deliver(a); }
  function postMount() { return postalHost.mount(); }
  function postDismount() { return postalHost.park(); }
  function postInteractVan() { return postalHost.interactVan(); }
  function updatePostalFrame(t,dt) { return postalHost.frame(t,dt); }
  function mopedParts(g){return vehicleCore.parts(g);}
  // ---------- small life: pigeon feeding, petting, photo spots ----------
  var PFX = [], snapReq = false, snapCap = '', photoEl = null, photoT = 0;
  var snapImg = document.createElement('canvas'); snapImg.width = 600; snapImg.height = 450;
  function floatLabel(scene, text, color, x, y, z) {
    var sp = label(text, color, 1.2, 0.4, x, y, z, true, true); PFX.push({ o: sp, t: 0, life: 1.4, y0: y, scene: scene }); return sp;
  }
  function feedPigeons(flock){
    var fed=0;
    flock.ps.forEach(function(p){
      if(p.st==='gone'||p.st==='fly'||Math.hypot(me.x-p.x,me.z-p.z)>=6)return;
      p.st='feed';p.fx=me.x-Math.sin(me.yaw)*2+(Math.random()-.5)*1.6;p.fz=me.z-Math.cos(me.yaw)*2+(Math.random()-.5)*1.6;p.feedT=8+Math.random()*4;fed++;
    });
    if(fed){snd('click');toast('YOU THROW SOME CRUMBS. THE PIGEONS COME RUNNING.',2.5);}
  }
  function aimTargets(eye){
    var targets=[];
    function consider(key,x,y,z,range,text,act){
      if(Math.hypot(x-me.x,z-me.z)>range)return;
      targets.push({key:key,aim:[[x,y,z]],text:text,act:act});
    }
    var L=level.life;
    if(L){
      L.cats.forEach(function(c){if(c.g.visible)consider(c,c.g.position.x,c.g.position.y+.45,c.g.position.z,3.2,'F · PET THE CAT',function(){petAnimal({k:'cat',a:c});});});
      L.dogs.forEach(function(dg){if(dg.g.visible)consider(dg,dg.g.position.x,dg.g.position.y+.65,dg.g.position.z,3.2,'F · PET THE DOG',function(){petAnimal({k:'dog',a:dg});});});
      L.pigeons.forEach(function(f){f.ps.forEach(function(p){if(p.g.visible&&p.st!=='gone'&&p.st!=='fly')consider(f,p.x,p.y+.2,p.z,6,'F · FEED THE PIGEONS',function(){feedPigeons(f);});});});
    }
    if(CITY&&level===CITY&&postalHost.parkedVan()&&postalHost.parkedVan().visible&&!postalHost.mounted()){
      var v=postalHost.parkedVan();consider(v,v.position.x,1.1,v.position.z,3.2,POST.active()?'F · DRIVE THE POSTAL VAN':'F · POSTAL EMPLOYEES ONLY',postInteractVan);
    }
    if(CITY&&level===CITY&&CITY.parkedMoped&&CITY.parkedMoped.visible&&!JOB.mounted){
      var m=CITY.parkedMoped;consider(m,m.position.x,.85,m.position.z,3.2,JOB.fired?'F · MOPED ACCESS REVOKED':JOB.on?'F · RIDE THE MOPED':'F · THE MOPED · ON SHIFT ONLY',mountMoped);
    }
    return targets;
  }
  function petAnimal(best) {
    if (best.k === 'cat') { best.a.wait = 3.5; floatLabel(level.scene, 'PURRR', '#ffe03a', best.a.g.position.x, 1.5, best.a.g.position.z); toast('YOU PET THE CAT. IT PURRS AND LEANS INTO YOUR HAND.', 2.5); }
    else { best.a.petT = 2.5; floatLabel(level.scene, 'WOOF!', '#ff7ac0', best.a.g.position.x, 1.2, best.a.g.position.z); toast('YOU PET THE DOG. IT WAGS ITS WHOLE BACK END.', 2.5); }
    snd('pickup');
  }
  function updatePFX(t, dt) {
    for (var i = PFX.length - 1; i >= 0; i--) {
      var f = PFX[i]; f.t += dt; f.o.position.y = f.y0 + f.t * 0.6; f.o.material.opacity = Math.max(0, 1 - f.t / f.life);
      if (f.t >= f.life) { f.scene.remove(f.o); PFX.splice(i, 1); }
    }
  }
  function requestPhoto(caption) { snapReq = true; snapCap = caption; }
  function showPhoto() {
    if (!photoEl) photoEl = document.getElementById('photo');
    if (!photoEl) return;
    var cv = photoEl.querySelector('canvas'), cx3 = cv.getContext('2d');
    cv.width = 300; cv.height = 225; cx3.drawImage(snapImg, 0, 0, cv.width, cv.height);
    photoEl.querySelector('.cap').textContent = snapCap;
    photoEl.hidden = false; photoT = 4.5;
    var fl = document.getElementById('flash'); if (fl) { fl.className = 'on'; requestAnimationFrame(function () { requestAnimationFrame(function () { fl.className = ''; }); }); }
  }
  function mopedOn(){return vehicleCore.isRiding();}
  // --- addresses: every street-front building gets a number on the street its door faces ---
  function plaque(num,street){return globalThis.ConveyorDetailModels.create("city1-address-plaque",{document,THREE},[num,street]);}
  function buildAddresses(lv) {
    var list = [], used = {};
    function near(arr, v) { var bi = 0; arr.forEach(function (a, i) { if (Math.abs(a - v) < Math.abs(arr[bi] - v)) bi = i; }); return bi; }
    (lv.bldgs || []).forEach(function (b) {
      if (b.y0 !== 0 || b.x < 6 || b.x > 142 || b.z < 6 || b.z > 210) return;
      if (b.w === 17 && b.d === 14) return;                     // the mall has its own sign
      var street, num, door, rotY, px, py, pz, onAve, side, r, c, frac;
      if (b.house) {
        r = Math.max(0, Math.min(5, Math.floor((b.z - 6) / 34))); var si = b.faceZ < 0 ? r : r + 1; street = STN[si];
        c = Math.max(0, Math.min(3, Math.floor((b.x - 6) / 34))); frac = Math.max(0, Math.min(1, (b.x - (CA[c] + 6)) / 22));
        num = (c + 1) * 100 + 2 * Math.floor(frac * 24) + (b.faceZ < 0 ? 0 : 1);
        door = [b.x, b.z + b.faceZ * 2.95]; px = b.x; py = 2.31; pz = b.z + b.faceZ * 2.34; rotY = b.faceZ > 0 ? 0 : PI;
      } else {
        var ai = near(CA, b.x), sj = near(CS, b.z), dA = Math.abs(CA[ai] - b.x), dS = Math.abs(CS[sj] - b.z);
        onAve = dA < dS;
        if (onAve) {
          side = CA[ai] > b.x ? 1 : -1; street = AVN[ai];
          r = Math.max(0, Math.min(5, Math.floor((b.z - 6) / 34))); frac = Math.max(0, Math.min(1, (b.z - (CS[r] + 6)) / 22));
          num = (r + 1) * 100 + 2 * Math.floor(frac * 24) + (side > 0 ? 1 : 0);
          door = [b.x + side * (b.w / 2 + 1.2), b.z]; px = b.x + side * (b.w / 2 + 0.06); py = 3.14; pz = b.z; rotY = side > 0 ? PI / 2 : -PI / 2;
        } else {
          side = CS[sj] > b.z ? 1 : -1; street = STN[sj];
          c = Math.max(0, Math.min(3, Math.floor((b.x - 6) / 34))); frac = Math.max(0, Math.min(1, (b.x - (CA[c] + 6)) / 22));
          num = (c + 1) * 100 + 2 * Math.floor(frac * 24) + (side > 0 ? 1 : 0);
          door = [b.x, b.z + side * (b.d / 2 + 1.2)]; px = b.x; py = 3.14; pz = b.z + side * (b.d / 2 + 0.06); rotY = side > 0 ? 0 : PI;
        }
      }
      while (used[street + num]) num += 2;
      used[street + num] = 1;
      var pl = plaque(num, street); pl.position.set(px, py, pz); pl.rotation.y = rotY; lv.scene.add(pl);
      list.push({ num: num, street: street, door: door, b: b, label: num + ' ' + street });
    });
    lv.addr = list;
  }
  // S07: vehicle visual/model, headlights and steering render live in vehicle-core.js.
  // S06: pizza job, shop rendering, tips/deadline/firing live in pizza-host.js.
  // Shared vehicle steering/physics/rendering remains here until S07.
  function pizzaDoor() { return pizzaHost.door(); }
  function getPizza() { return pizzaHost.getRoom(); }
  function enterPizza() { return pizzaHost.enter(); }
  function napoleon() { return pizzaHost.talk(); }
  function deliveryTip(a, remaining, limit) { return pizzaHost.tip(a, remaining, limit); }
  function newOrder(first) { return pizzaHost.nextOrder(first); }
  function fireDriver() { return pizzaHost.fire(); }
  function deliver() { return pizzaHost.deliver(); }
  function endShift() { return pizzaHost.endShift(); }
  function mountMoped(){return vehicleCore.mount();}
  function dismountMoped(){return vehicleCore.dismount();}
  var BEACON = null;
  function showBeacon(x, z, col) {
    if (!BEACON) {
      withLevel(CITY, function () {
        var g = new THREE.Group(), p = [];
        for (var i = 0; i < 6; i++) { var a = i / 6 * TAU; p.push(Math.cos(a) * 0.35, 0, Math.sin(a) * 0.35, Math.cos(a) * 0.12, 40, Math.sin(a) * 0.12); }
        circ(p, 0, 0.05, 0, 1.4, 20, 'xz'); circ(p, 0, 0.05, 0, 0.9, 16, 'xz');
        var l = new THREE.LineSegments(mk(p), new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.8, fog: false })); g.add(l); g.userData.l = l;
        scene.add(g); BEACON = g;
      });
    }
    BEACON.position.set(x, 0, z); BEACON.userData.l.material.color.setHex(col); BEACON.visible = true;
  }
  function hideBeacon() { if (BEACON) BEACON.visible = false; }
  var ARROWS = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];
  function updateJob(t, dt) {
    if (!CITY) return;
    if (BEACON && BEACON.visible) { BEACON.userData.l.material.opacity = 0.45 + 0.35 * Math.sin(t * 4); BEACON.rotation.y = t * 0.5; }
    pizzaHost.update(t,dt);
    vehicleCore.frame(t,dt);
    updatePostalFrame(t,dt);
    if (pizzaHost.panel() && POST.active() && !JOB.on) pizzaHost.panel().hidden=true;
  }
  function jobMap(g, ox, oz, ms) {
    if (!CITY || level !== CITY) return;
    pizzaHost.drawMap(g, ox, oz, ms);
    var a = POST.active();
    g.fillStyle = '#48caff'; var po=postOfficeDoor(); g.fillRect(ox+po.x*ms-2.8,oz+po.z*ms-2.8,5.6,5.6);
    if (a) {
      g.strokeStyle='#48caff'; g.lineWidth=1.5; g.strokeRect(ox+a.stage[0]*ms-4,oz+a.stage[1]*ms-4,8,8);
      a.drops.forEach(function(d){if(!d.delivered){g.fillStyle='#a8eaff';g.fillRect(ox+d.door[0]*ms-1.4,oz+d.door[1]*ms-1.4,2.8,2.8);}});
    }
  }
  function seatAvatar() {
    var ud = avatar.userData; avatar.position.y = 0.42;
    ud.legs.forEach(function (l) { l.rotation.x = -1.25; });
    ud.arms.forEach(function (a) { a.rotation.x = -1.0; });
  }
  function allScenes() { var a = [club.scene, lot.scene]; Object.keys(floors).forEach(function (k) { a.push(floors[k].scene); }); if (GY) a.push(GY.scene); if (CITY) a.push(CITY.scene); if (PIZZA) a.push(PIZZA.scene); if (postalHost.office()) a.push(postalHost.office().scene); return a; }
  function rebuildKit(g) { var sp = g.userData && g.userData.spec; if (!sp) return; var f = CharKit.build(sp); while (g.children.length) g.remove(g.children[0]); while (f.children.length) g.add(f.children[0]); g.userData = f.userData; }
  // S09.2: style changes used to restyle EVERY loaded scene synchronously.
  // In a populated city this may make thousands of material changes in one
  // browser event, trigger shader compilation, and stall the real WebGL frame.
  // Apply in small requestAnimationFrame batches, prioritizing the active scene.
  var stylePending = { world: null, people: null }, styleRAF = 0, styleLastError = null;
  function stylePendingCount() {
    var n = 0;
    ['world', 'people'].forEach(function (c) {
      var t = stylePending[c];
      if (t) n += (t.targets ? t.targets.length - t.index : 1) + Math.max(0, t.peds.length - t.pedIndex);
    });
    return n;
  }
  function styleTargets(cat) {
    // Snapshot, don't mutate the graph in the traverse callback. Switching to
    // toon can create silhouette children of people; world toon uses existing
    // edges, avoiding thousands of duplicate city meshes.
    var scenes = [level && level.scene].concat(allScenes()), seen = new Set(), targets = [];
    scenes.forEach(function (sc) {
      if (!sc || seen.has(sc)) return;
      seen.add(sc);
      sc.traverse(function (o) { if (o.userData && o.userData.cat === cat) targets.push(o); });
    });
    return targets;
  }
  function styleTick() {
    styleRAF = 0;
    var deadline = performance.now() + 3.5, total = 0;
    for (var j = 0; j < 2; j++) {
      var cat = j === 0 ? 'world' : 'people', task = stylePending[cat];
      if (!task) continue;
      try {
        if (!task.prepared) {
          task.prepared = true;
          if (cat === 'people') { CharKit.setStyle(KMAP[ST.people]); buildAvatar(); }
        }
        // Crowd avatar rebuilds can be expensive; stagger across frames too.
        while (task.pedIndex < task.peds.length && total < 18 && performance.now() < deadline) {
          var pd = task.peds[task.pedIndex++];
          if (pd.kit) rebuildKit(pd.g);
          total += 5;
        }
        if (task.pedIndex === task.peds.length && !task.targets) task.targets = styleTargets(cat);
        while (task.targets && task.index < task.targets.length && total < 18 && performance.now() < deadline) {
          var mesh = task.targets[task.index++];
          // The mesh may have been unloaded while the style change was pending.
          if (mesh.userData && mesh.userData.cat === cat) applyStyle(mesh);
          total++;
        }
        if (task.targets && task.index === task.targets.length) stylePending[cat] = null;
      } catch (err) {
        styleLastError = String(err);
        console.error('Conveyor style update failed (' + cat + '):', err);
        stylePending[cat] = null; // never leave an unhandled exception in the game loop
        try { toast('STYLE CHANGE FAILED. CONTINUING THE GAME.', 4); } catch (ignored) {}
      }
    }
    if (stylePending.world || stylePending.people) styleRAF = requestAnimationFrame(styleTick);
  }
  function setStyle(cat, st) {
    if (!KM[st] || !(cat === 'world' || cat === 'people')) return;
    var old = ST[cat], changed = old !== st;
    ST[cat] = st;
    if (changed && !(cat === 'people' && KMAP[old] === KMAP[st])) {
      // Pixel and toon use the same PEOPLE model, so switching between them
      // must not rebuild every pedestrian or allocate more scene objects.
      // Replacing an in-progress task cancels its remaining outdated work.
      stylePending[cat] = { targets: null, index: 0, peds: cat === 'people' && CITY ? CITY.peds.slice() : [], pedIndex: 0, prepared: false };
      if (!styleRAF) styleRAF = requestAnimationFrame(styleTick);
    }
    glow.style.display = ST.world === 'neon' ? '' : 'none';
    if (!hashStyle()) { try { localStorage.setItem('ccv-style-v2', JSON.stringify(ST)); } catch (e) { /* storage blocked */ } }
    document.body.dispatchEvent(new CustomEvent('ccv-style', { detail: { world: ST.world, people: ST.people } }));
  }
  detailClub(); detailLot();
  // Riverfront street plan: one-way loop around the intact hotel/club block.
  function buildRiverfrontLoop(THREE,scene,block,label,lines,lot,lamp){
    const path=[],R=6.5,roadX=-4.5,eastX=45.5,northZ=-39.5,inZ=23.15,outZ=25.65;
    function sample(x,z,dx,dz){path.push({x,z,dx,dz});}
    function straight(x,z,xx,zz){const n=Math.max(1,Math.ceil(Math.hypot(xx-x,zz-z)/.20)),d=Math.hypot(xx-x,zz-z);for(let i=path.length?1:0;i<=n;i++)sample(x+(xx-x)*i/n,z+(zz-z)*i/n,(xx-x)/d,(zz-z)/d);}
    function arc(cx,cz,a,b){const n=Math.ceil(Math.abs(b-a)*R/.14),sign=Math.sign(b-a);for(let i=1;i<=n;i++){const t=a+(b-a)*i/n;sample(cx+R*Math.cos(t),cz+R*Math.sin(t),-Math.sin(t)*sign,Math.cos(t)*sign);}}
    straight(76,inZ,2,inZ);arc(2,inZ-R,Math.PI/2,Math.PI);
    straight(roadX,inZ-R,roadX,northZ+R);arc(2,northZ+R,Math.PI,Math.PI*1.5);
    straight(2,northZ,39,northZ);arc(39,northZ+R,-Math.PI/2,0);
    straight(eastX,northZ+R,eastX,outZ-R);arc(52,outZ-R,Math.PI,Math.PI/2);
    straight(52,outZ,76,outZ);
    const root=new THREE.Group();root.name='RIVERFRONT · CLUB STREET LOOP';scene.add(root);
    function flatRect(x0,x1,z0,z1,y,color,name){const m=new THREE.Mesh(new THREE.PlaneGeometry(x1-x0,z1-z0),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide}));m.rotation.x=-Math.PI/2;m.position.set((x0+x1)/2,y,(z0+z1)/2);m.name=name||'';root.add(m);return m;}
    // Extend the embankment, not the hotel. New pavement covers retired grids/lines.
    flatRect(-12,4,-46,28.4,.001,0x15141d,'west embankment');
    flatRect(4,49,-46,-32.1,.001,0x15141d,'north embankment');
    flatRect(40,49,-32.1,21.9,.001,0x15141d,'east street reserve');
    flatRect(-12,98,21.9,26.9,.028,0x242631,'River Road two lanes');
    flatRect(88,98,-30,21.9,.028,0x242631,'Edsel Avenue connection');
    flatRect(-12,100,26.9,28.4,.026,0x302b38,'river promenade');
    flatRect(98,100,21.9,26.9,.026,0x302b38,'avenue east curb');
    // All River Road paint and curb geometry follows the actual road footprint.
    const asphalt=0x242631,sidewalk=0x35313e,white=0xe5ddd0,yellow=0xcdb46e;
    function meshStrip(verts,color,name){if(!verts.length)return;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide}));m.name=name;root.add(m);}
    function quad(v,a,b,c,d){v.push(...a,...b,...c,...a,...c,...d);}
    const width=q=>1.25+Math.max(0,Math.min(1,(21.9-q.z)/4))*.95;
    const offset=(q,w,y)=>[q.x-q.dz*w,y,q.z+q.dx*w];
    const roadV=[],walkV=[],edgeV=[],dividerV=[],arrowV=[];
    const nearCross=q=>Math.abs(q.x-45.5)<2.8&&q.z>7.15&&q.z<9.85;
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],wa=width(a),wb=width(b);
      quad(roadV,offset(a,-wa,.043),offset(a,wa,.043),offset(b,wb,.043),offset(b,-wb,.043));
      // Stop the loop-side paint at the main-road mouths; crosswalk paint takes precedence.
      if(Math.max(a.z,b.z)<20.65){for(const side of [-1,1]){
        quad(walkV,offset(a,side*wa,.016),offset(a,side*(wa+1.35),.016),offset(b,side*(wb+1.35),.016),offset(b,side*wb,.016));
        if(!nearCross(a)&&!nearCross(b))quad(edgeV,offset(a,side*(wa-.18),.061),offset(a,side*(wa-.28),.061),offset(b,side*(wb-.28),.061),offset(b,side*(wb-.18),.061));
      }}
    }
    meshStrip(walkV,sidewalk,'continuous curved loop sidewalks');meshStrip(roadV,asphalt,'continuous bus street');
    // Same physical paint widths on the main carriageway and the one-way loop.
    function paint(a,b,w,out,y=.061){const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l<1e-6)return;const nx=-dz/l*w/2,nz=dx/l*w/2;quad(out,[a[0]+nx,y,a[1]+nz],[a[0]-nx,y,a[1]-nz],[b[0]-nx,y,b[1]-nz],[b[0]+nx,y,b[1]+nz]);}
    // Main River Road: yellow centre dashes; white outside edge with openings at the junctions.
    for(const [lo,hi] of [[5,40],[56,87.7]])for(let x=lo;x+1.6<=hi;x+=3)paint([x,24.4],[x+1.6,24.4],.10,dividerV);
    for(const [lo,hi] of [[-11.45,-8.1],[4.8,40.5],[55.2,87.75]])paint([lo,22.08],[hi,22.08],.10,edgeV);
    paint([-11.45,26.72],[97.82,26.72],.10,edgeV);paint([97.82,26.72],[97.82,-29.85],.10,edgeV);paint([88.18,19.5],[88.18,-29.85],.10,edgeV);
    // Smooth centreline through the Edsel Avenue turn instead of a disconnected pair of stripes.
    const turn=[];for(let i=0;i<=32;i++){const t=i*Math.PI/64;turn.push([88+5*Math.sin(t),19.4+5*Math.cos(t)]);}
    for(let i=1;i<turn.length;i++)if(Math.floor((i-1)*Math.PI*5/64/1.5)%2===0)paint(turn[i-1],turn[i],.10,dividerV);
    for(let z=18;z-1.6>=-29.8;z-=3)paint([93,z],[93,z-1.6],.10,dividerV);
    // Single-lane loop: direction arrows, not a misleading yellow centre divider.
    function arrow(x,z,dx,dz){const n=[-dz,dx],p=(a,b)=>[x+dx*a+n[0]*b,.064,z+dz*a+n[1]*b];quad(arrowV,p(-.82,-.10),p(-.82,.10),p(.18,.10),p(.18,-.10));arrowV.push(...p(.18,-.43),...p(.18,.43),...p(.95,0));}
    for(const z of [8,-8,-24])arrow(-4.5,z,0,-1);for(const x of [12,29])arrow(x,-39.5,1,0);for(const z of [-24,-8,15])arrow(45.5,z,0,1);
    meshStrip(edgeV,white,'matching white roadway edges');meshStrip(dividerV,yellow,'two-way centreline paint');meshStrip(arrowV,white,'one-way direction arrows');
    // Existing period street lamps, positioned on the outer sidewalk away from bus turns.
    for(const [x,z] of [[-7.6,-22],[-7.6,-7],[-7.6,8],[9,-42.6],[23,-42.6],[34,-42.6],[48.5,-21],[48.5,-6],[42.2,13]])lamp(x,z);
    // A real pedestrian crossing from the club lot to Edsel, with a matching fence gap.
    flatRect(39.2,49.8,7.3,9.7,.015,0x38333e,'club to plant pedestrian path');
    for(let x=43.32;x+.29<=47.68;x+=.59)flatRect(x,x+.29,7.42,9.62,.065,white,'crosswalk stripe');
    // Pocket gardens on the interior strip, between hotel walls and loop sidewalk.
    // Their footprints remain outside the road and leave a continuous walking corridor.
    flatRect(.0,3.8,-31.0,2.4,.009,0x302b38,'west hotel garden promenade');
    flatRect(4.2,39.8,-35.65,-32.12,.009,0x302b38,'rear hotel garden promenade');
    function planter(x,z,w,d,tree){
      bx(w,.36,d,0x9f907c,x,0,z,root);bx(w-.18,.055,d-.18,0x455c42,x,.36,z,root);
      if(tree){cyl(.105,.15,1.55,9,0x997356,x,.40,z,root);cone(.73,1.45,0x58996f,x,1.42,z,root);cone(.53,1.0,0x74b38b,x,2.18,z,root);}
      else for(let j=0;j<3;j++){const xx=x+(j-1)*w*.24;cone(.20,.35,0x6da979,xx,.40,z,root);cyl(.075,.075,.08,7,j===1?0xf0c574:0xd986a2,xx,.68,z,root);}
      block(x-w/2,x+w/2,z-d/2,z+d/2);
    }
    const furniture=new Batch();
    for(const z of [-27,-15,-3])planter(2.85,z,1.15,1.15,true);
    for(const z of [-21,-9]){bench(furniture,2.8,z,false);trashCan(furniture,2.8,z+1.6);}
    for(const x of [8,20,34])planter(x,-33.15,1.35,1.15,true);
    for(const x of [14,27]){bench(furniture,x,-33.15,true);trashCan(furniture,x+1.6,-33.15);}
    for(const x of [11,23,37])planter(x,-33.15,1.2,.72,false);
    furniture.flush();
    label('RIVERFRONT GARDENS','#e5ddd0',2.55,.32,22,1.8,-32.11,false,false).rotation.y=Math.PI;
    // Road end beyond the western junction, not across the actual loop.
    const end=new THREE.Group();end.name='RIVER ROAD DEAD END';root.add(end);
    function box(w,h,d,x,y,z,c){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:c}));m.position.set(x,y,z);end.add(m);return m;}
    box(.12,2.4,.12,-11.15,1.2,24.4,0x888c95);box(.10,.62,1.7,-11.15,2.07,24.4,0xf5c740);label('DEAD END','#292119',1.64,.52,-11.08,2.07,24.4,false,false).rotation.y=Math.PI/2;
    for(const z of [22.25,26.55])box(.13,1.0,.13,-11.0,.5,z,0x888c95);
    box(.14,.28,4.4,-11.0,.78,24.4,0xee8d2b);for(let i=0;i<10;i++)box(.155,.22,.21,-11.0,.78,22.4+i*.44,0xfff2d6);block(-11.1,-10.9,22.18,26.62);
    for(const z of [22.7,24.4,26.1]){box(.42,.055,.42,-10.25,.0275,z,0x39343a);const c=new THREE.Mesh(new THREE.ConeGeometry(.16,.48,12),new THREE.MeshBasicMaterial({color:0xff7c28}));c.position.set(-10.25,.265,z);end.add(c);block(-10.46,-10.04,z-.21,z+.21);}
    // Physical embankment barriers, not across the route or the crossing.
    const rail=[];for(let z=-46;z<=28.4;z+=1.2)rail.push(-12,0,z,-12,.9,z);rail.push(-12,.9,-46,-12,.9,28.4,-12,.5,-46,-12,.5,28.4);for(const [a,b] of [[-12,8.4],[11.6,50.4],[53.6,76]]){for(let x=a;x<=b;x+=1.2)rail.push(x,0,-46,x,.9,-46);rail.push(a,.9,-46,b,.9,-46,a,.5,-46,b,.5,-46);block(a,b,-46.25,-45.9);}lines(rail,0x8a8aa6);
    block(-13,-12,-46,30);block(-12,4,28.2,30);
    // A small sign is on the sidewalk, not in the vehicle envelope.
    label('CLUB LOOP · EDSEL CROSSING','#a9fff1',3.3,.40,48.7,2.2,10.4,false,false).rotation.y=-Math.PI/2;
    lot.transitLoop={path,designBus:{length:5.5,width:1.7},scheduled:false,crossing:{x0:40,x1:49,z0:7.3,z1:9.7},stops:[{name:'CLUB',x:35,z:19},{name:'EDSEL',x:70,z:19}]};
    lot.atlasLabels=(lot.atlasLabels||[]).concat([{text:'CLUB LOOP',x:22,z:-42},{text:'EDSEL CROSSING',x:45.5,z:8.5}]);
  }
  withLevel(lot,function(){buildRiverfrontLoop(THREE,scene,block,label,lines,lot,lamp);});
  withLevel(lot,function(){expandedCemetery=geography.installOld({T:THREE,lv:lot,label,ghost:makeGhost});});
  lot.W=146;lot.D=142;lot.mx0=-26;lot.mz0=-112;
  lot.atlasLabels.push({text:'FOUNDERS CEMETERY',x:52,z:-84},{text:'MOON TOWER',x:-22,z:-83},{text:'CITY ALLEY',x:-18,z:-107});
  lot.interacts.push({x0:63.8,x1:68.2,z0:-63,z1:-59,aim:[[66,2.1,-60.6]],text:'F · ENTER OLD HEDGE MAZE',act:function(){var g=getGraveyard();enter(g,g.spawnUp[0],g.spawnUp[1],0,'OLD HEDGE MAZE · RING THE THREE BELLS TO OPEN THE NORTH GATE.');}});
  // R238: on-demand physical Riverfront bus. No change to public travel menus or schedules.
  var riverBus=(function createRiverBus(lv){
    const path=lv.transitLoop.path, distances=[0];
    for(let i=1;i<path.length;i++)distances.push(distances[i-1]+Math.hypot(path[i].x-path[i-1].x,path[i].z-path[i-1].z));
    const total=distances[distances.length-1], stops={};
    for(const stop of lv.transitLoop.stops){let best=Infinity;for(let i=0;i<path.length;i++){const p=path[i],d=Math.hypot(p.x-stop.x,p.z-stop.z);if(d<best){best=d;stops[stop.name]=distances[i];}}}
    const g=new THREE.Group();g.name='CITY TRANSIT · ON DEMAND BUS';lv.scene.add(g);g.visible=false;
    function box(w,h,d,x,y,z,color){const geo=new THREE.BoxGeometry(w,h,d),m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color}));m.position.set(x,y,z);g.add(m);const e=new THREE.LineSegments(new THREE.EdgesGeometry(geo),new THREE.LineBasicMaterial({color:0x9ea5ae}));m.add(e);return m;}
    box(1.7,.76,5.5,0,.79,0,0xc79942);box(1.7,1.05,5.5,0,1.69,0,0x354857);box(1.74,.22,5.54,0,2.32,0,0xe6c777);
    for(const side of [-1,1]){for(const z of [-1.85,-.65,.55,1.75])box(.035,.65,.92,side*.864,1.81,z,0x182b39);box(.035,.95,.64,side*.868,1.09,2.16,0x28616a);for(const z of [-1.7,1.65]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.41,.41,.22,16),new THREE.MeshBasicMaterial({color:0x181821}));wheel.rotation.z=Math.PI/2;wheel.position.set(side*.75,.42,z);g.add(wheel);}}
    box(1.48,.65,.03,0,1.81,2.765,0x182b39);box(1.46,.60,.03,0,1.8,-2.765,0x182b39);
    for(const x of [-.57,.57]){box(.24,.18,.04,x,.79,2.785,0xffe6a1);box(.24,.18,.04,x,.79,-2.785,0xf34c47);}
    withLevel(lv,()=>{const sign=label('CITY TRANSIT · R09','#ffe6a1',1.45,.22,0,2.20,2.79,false,false);g.add(sign);});
    let phase='idle', target='', distance=0, hold=0, collider=null;
    function pose(d){let lo=0,hi=distances.length-1;while(hi-lo>1){let m=(lo+hi)>>1;if(distances[m]<=d)lo=m;else hi=m;}const a=path[lo],b=path[hi],u=(d-distances[lo])/(distances[hi]-distances[lo]);return {x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u,yaw:Math.atan2(a.dx+(b.dx-a.dx)*u,a.dz+(b.dz-a.dz)*u)};}
    function bounds(p){const sx=Math.abs(Math.sin(p.yaw)),cz=Math.abs(Math.cos(p.yaw)),ex=sx*2.75+cz*.85,ez=cz*2.75+sx*.85;return [p.x-ex,p.x+ex,p.z-ez,p.z+ez];}
    function clear(b){const people=navigationBodies(lv);if(level===lv&&me&&vehicleOn())people.push([me.x,me.z,.7]);return !people.some(([x,z,r])=>x>b[0]-r-.12&&x<b[1]+r+.12&&z>b[2]-r-.12&&z<b[3]+r+.12);}
    function place(p,b){g.position.set(p.x,.07,p.z);g.rotation.y=p.yaw;if(!collider){collider=b.slice();lv.solids.push(collider);}else for(let i=0;i<4;i++)collider[i]=b[i];g.visible=true;}
    function hide(){g.visible=false;if(collider){const i=lv.solids.indexOf(collider);if(i>=0)lv.solids.splice(i,1);collider=null;}}
    function status(){return phase==='idle'?'BUS AVAILABLE':phase==='waiting'?'BUS AT '+target+' · '+Math.ceil(hold)+' SECONDS':phase==='departing'?'BUS COMPLETING LOOP':'BUS DISPATCHED TO '+target;}
    function summon(stop){if(!(stop in stops))return {ok:false,message:'STOP NOT REGISTERED'};if(phase==='waiting'&&target===stop){hold=30;return {ok:true,message:'BUS HOLD EXTENDED AT '+stop};}if(phase!=='idle')return {ok:false,message:status()};target=stop;distance=0;hold=0;phase='approaching';return {ok:true,message:'BUS DISPATCHED TO '+stop};}
    function frame(dt){if(phase==='idle')return;if(phase==='waiting'){hold-=dt;if(hold<=0){phase='departing';}return;}
      if(!g.visible){const p=pose(0),b=bounds(p);if(!clear(b))return;place(p,b);}
      const limit=phase==='approaching'?stops[target]:total,next=Math.min(limit,distance+6*dt),p=pose(next),b=bounds(p);if(!clear(b))return;distance=next;place(p,b);
      if(distance>=limit-1e-7){if(phase==='approaching'){phase='waiting';hold=30;if(level===lv&&Math.hypot(me.x-p.x,me.z-p.z)<15)toast('CITY TRANSIT · BUS ARRIVED AT '+target,5);}else{hide();phase='idle';target='';}}
    }
    return {summon,frame,status};
  })(lot);
  // R006 model registry: retain the genuine original city/jobs/Edsel.
  var r006Host=window.ConveyorRecovery.install({THREE:THREE,lot:lot,club:club,newLevel:newLevel,enter:enter,vehicleOn:vehicleOn,clearInput:()=>{sharedCore.input.clear();endDrag();},focusGame:()=>canvas.focus({preventScroll:true})});
  // A2.007 signed-field-candidate: same original Riverfront scene, independent
  // reversible model adapters, NO second launcher or alternate game level.
  window.ConveyorA2DinerPreview.install({THREE:THREE,lot:lot,club:club,enter:enter,vehicleOn:vehicleOn});
  window.ConveyorA2ElevatorAlcove=window.ConveyorModels.artDecoElevatorAlcove.mount(THREE,lot.scene,{position:{x:17,y:0,z:-3.2},yaw:0,solids:lot.solids});
  window.ConveyorA2DinerFurnitureInstance=window.ConveyorA2FurnishedDiner.install({THREE:THREE,lot:lot});
  window.ConveyorA2FinalToneInstance=window.ConveyorA2FinalDinerTone.install({lot:lot});
  dinerSeating=window.ConveyorModels.automatonDinerFurnishings.createSeating();
  dinerService=window.ConveyorDinerService.install({THREE:THREE,lot:lot,hotel:r006Host.hotel,furniture:window.ConveyorA2DinerFurnitureInstance.model,seating:dinerSeating,playerStepClear:(x,z,nx,nz)=>clearOfPlayer(lot,x,z,nx,nz,.39),actorStep:(g,x,z,nx,nz)=>actorStepClear(lot,x,z,nx,nz,.39,g)&&clearOfPlayer(lot,x,z,nx,nz,.39),navigationBodies:g=>navigationBodies(lot,g),doorOpen:()=>r006Host.dinerWeather.openness(),guestCandidates:()=>lot.wanderers.filter(w=>popSlots['club-lot'].includes(w.g)),hour:()=>curTod(0)*24,recentClub:id=>{if(!population.get(id))return false;const h=curTod(0)*24;for(let dt=.5;dt<=4;dt+=.5)if(population.location(id,h-dt)==='club')return true;return false;},breakNotice:(msg,x,z)=>{if(level===lot&&Math.hypot(me.x-x,me.z-z)<9){toast('WAITRESS · '+msg,3);dinerSpeak(msg);}},gossip:(msg,x,z,speaker='WAITRESS')=>{if(level===lot&&!dinerSheltered()&&Math.hypot(me.x-x,me.z-z)<4){toast(speaker.toUpperCase()+' · '+msg,5);dinerSpeak(msg);}},notify:function(msg){if(dinerAudible()){toast(msg,5);if(msg.startsWith('WAITRESS · '))dinerSpeak(msg.slice(11));}},conversation:openDinerMenu,elevatorNotice:msg=>{if(level===lot)toast(msg,5);},conversationOpen:dinerMenuOpen,kitchenNotice:msg=>{if(level===lot){toast(msg,5);dinerSpeak(msg.replace(/^CHEF · /,""));}},playerExitClear:(x,z,nx,nz)=>!inSolid(nx,nz,.32,true)&&actorStepClear(lot,x,z,nx,nz,.32),social:openDinerSocial,socialNotice:msg=>{if(dinerAudible())toast(msg,5);},ding:function(){if(dinerAudible())snd('dinerDing');},ring:function(duration){if(dinerAudible())return window.SND?.dinerPhone?.(duration);},carryoutModel:kind=>CharKit.build(CharKit.randomSpec(kind))});
  dinerService.collisionActors().forEach(g=>registerActor(lot.scene,g,.39));
  // R162: the compact entry is now owned by the recovery host; do not mount the legacy staff-room overlay.

  humanCalendar.setHour(curTod(0)*24);
  setStyle('world', ST.world); setStyle('people', ST.people);
  document.body.dispatchEvent(new CustomEvent('ccv-env', { detail: { sky: ENV.sky, weather: ENV.weather } }));
  addEventListener('hashchange', function () { var h = hashStyle(); if (h) { setStyle('world', h[0]); setStyle('people', h[1]); } });
  // start at the bus stop in the parking lot, next to the bus shelter: F lists every destination
  enter(lot, 32.9, 21.6, 0.16, 'LOOK AT THE CITY TRANSIT TERMINAL AND PRESS F FOR FULL VIEW.');
  streetModelHost().finishDirect();
  updInv(); loop();

  // R161H world-awareness publisher. Context only; no actions or provider calls.
  (function startCompanionWorldAwareness(){
    var bridge = window.clinkCompanion;
    if (!bridge || bridge.version !== 1 || typeof bridge.setContext !== 'function') return;
    var previous = null, stopped = false;
    window.addEventListener('pagehide', function(){ stopped = true; }, {once:true});
    function snapshot(){
      var zone = level.zoneName ? level.zoneName(me.x, me.z) : level.name;
      var terminal = level.interacts.some(function(it){return it.busTerminal === true && me.x > it.x0 && me.x < it.x1 && me.z > it.z0 && me.z < it.z1;});
      var now = performance.now(), motion = 'unknown';
      if(previous && previous.level===level && now>previous.t && now-previous.t<7000) motion = Math.hypot(me.x-previous.x, me.z-previous.z)>0.12 ? 'moving' : 'stationary';
      previous = {level:level,x:me.x,z:me.z,t:now};
      var minute = Math.floor(curTod(0)*1440)%1440;
      var weather = ENV.weather==='auto' ? ENV.wAuto : ENV.weather;
      return {schema:'clink.cartridge.world-awareness.v1',location:zone,level:level.name,
        position:{x:+me.x.toFixed(2),z:+me.z.toFixed(2)},motion:motion,camera:view,
        worldTime:String(Math.floor(minute/60)).padStart(2,'0')+':'+String(minute%60).padStart(2,'0'),
        weather:['clear','rain','storm','fog','snow'].indexOf(weather)>=0?weather:'unknown',atTransitTerminal:terminal};
    }
    async function publish(){
      if(stopped)return;
      try {
        var result=await bridge.setContext(snapshot());
        if(!result || result.ok!==true){stopped=true;return;} // denial/failure: no retry or repeated consent
      } catch(_){stopped=true;return;}
      if(!stopped)setTimeout(publish,2500);
    }
    setTimeout(publish,1000);
  })();

  window.CLUB = {
    testNeighborhoodLayout:()=>r006Host.testWing.snapshot(),
    worldGeography:function(){return {layout:geography.G,route:geography.route,oldSolids:lot.solids.map(s=>s.slice()),citySolids:getCity().solids.map(s=>s.slice()),worldPosition:geography.world(level===CITY?'city':'old',me.x,me.z)};},
    neighborhoodDestinations:function(){return edselNeighborhood.destinations.map(d=>JSON.parse(JSON.stringify(d)));},
    massModelPlacements:function(){getCity();return streetModelHost().snapshot().concat(roofModelHost().snapshot()).concat(buildingModelHost().snapshot()).concat(siteModelHost().snapshot()).concat(interiorModelHost().snapshot()).concat(amusementHost.modelPlacements());},
    streetModelPlacements: function(){ getCity(); return streetModelHost().snapshot(); },
    streetInstanceEvidence: function(){getCity();return streetModelHost().inspect();},
    roofInstanceEvidence: function(){getCity();return streetModelHost().inspectRoof();},
    buildingInstanceEvidence: function(){getCity();return streetModelHost().inspectDirect().filter(r=>!siteInstanceIds.has(r.modelId));},
    siteInstanceEvidence: function(){getCity();return streetModelHost().inspectDirect().filter(r=>siteInstanceIds.has(r.modelId));},
    style: function (v) { setStyle('world', v ? 'low' : 'neon'); setStyle('people', v ? 'low' : 'neon'); },
    setStyle: setStyle, styles: function () { return { world: ST.world, people: ST.people }; },
    styleStatus: function () { return { busy: !!(stylePending.world || stylePending.people), remaining: stylePendingCount(), error: styleLastError }; },
    setSky: setSky, setWeather: setWeather, setTime: function (h) {
      ENV.sky = 'auto'; var now=new Date(); ENV.offset=(((h%24+24)%24)*3600-(now.getHours()*3600+now.getMinutes()*60+now.getSeconds()+now.getMilliseconds()/1000))*1000;curTod(0);
      humanCalendar.setHour(((h % 24) + 24) % 24);
      saveEnv();
    },
    job: function () { return { on: JOB.on, fired: JOB.fired, mounted: JOB.mounted, box: !!(avatar && avatar.userData.box && avatar.userData.box.visible), view: view, money: finance.wallet.balance(), cash: finance.wallet.balance(), count: JOB.count, best: JOB.best, order: JOB.order ? { item: JOB.order.item, who: JOB.order.who, addr: JOB.order.a.label, door: JOB.order.a.door, left: JOB.order.deadlineAt === null ? JOB.order.limit : Math.max(0, Math.ceil((JOB.order.deadlineAt - performance.now()) / 1000)), ready: JOB.order.deadlineAt === null, limit: JOB.order.limit, area: deliveryTip(JOB.order.a, JOB.order.left, JOB.order.limit).area } : null, addrs: CITY && CITY.addr ? CITY.addr.length : 0, pizza: CITY && CITY.pizza ? pizzaDoor() : null, moped: mopedOn(), mopedAt: CITY && CITY.parkedMoped ? [CITY.parkedMoped.position.x, CITY.parkedMoped.position.z] : null }; },
    postal: function () { var s=POST.snapshot();return { active:s.active,remaining:POST.remaining(),completed:s.shiftsCompleted,expired:s.shiftsExpired,totalEarned:s.totalEarned,lastResult:s.lastResult,driving:postalDriving(),vanAt:postalHost.parkedVan()?[postalHost.parkedVan().position.x,postalHost.parkedVan().position.z]:null }; },
    bars: function () { return barHost.bars(); },
    barDaily: function () { return barHost.daily(); },
    barStats: function () { return barHost.stats(); },
    barVisit: function (i) { return barHost.visit(i); },
    barEnter: function (i) { return barHost.enter(i); },
    barApply: function (i) { return barHost.apply(i); },
    barActive: function () { return barHost.active(); },
    postalVisit: function(){ toPostByBus(); }, postalEnter: function(){getCity();postEnterOffice();},
    postalSignUp: function(){postStartShift();},postalDrive: function(){postMount();},postalPark: function(){postDismount();},
    postalRecoverVan:function(){getCity();return postalHost.recoverVan();},
    parkingStatus:function(){getCity();return parking.summary();},
    parkingSpaces:function(area){getCity();return parking.all(area||'city');},
    parkingAt:function(kind,x,z,yaw,area){getCity();return parking.classify(kind,x,z,yaw,area||'city');},
    parkingNearest:function(kind,x,z,stage){getCity();return parking.nearestLegal(kind,x,z,{stage:stage});},
    amusementPark:function(){return amusementHost.summary();},
    amusementParkLayout:function(){return amusementPark.layout();},
    amusementVisit:function(){getCity();return amusementHost.enter();},
    spaceExplorer:function(){return spaceExplorerHost.summary();},
    spaceExplorerEnter:function(){return spaceExplorerHost.enter();},
    spaceExplorerMission:function(){return spaceExplorerHost.mission();},
    spaceExplorerRestart:function(){return spaceExplorerHost.restart();},
    postalDeliver: function(label){ if (!CITY || level !== CITY || postalHost.mounted()) return; var a=CITY.addr.find(function(d){return d.label===label;}); if(a && Math.hypot(a.door[0]-me.x,a.door[1]-me.z)<2.2) postDeliver(a); },
    jobEnd: function () { if (JOB.on) endShift(); }, enterPizza: function () { getCity(); enterPizza(); }, jobTalk: function () { napoleon(); }, busPizza: function () { toPizzaByBus(); }, jobDeliver: function () { deliver(); },
    detail: function () { var d = level.det; if (!d) return null; return { keys: Object.keys(d), bldgs: level.bldgs ? level.bldgs.length : 0, wins: level.wins ? level.wins.length : 0, objects: level.scene.children.length }; },
    population: function () { var h = curTod(0) * 24; var groups = {};
      Object.keys(popSlots).forEach(function (k) { groups[k] = popSlots[k].filter(function (g) { return g.visible && g.userData && g.userData.residentId; }).map(function (g) { return g.userData.residentId; }); });
      return { stats: population.stats(h), visibleByGroup: groups, hour: +h.toFixed(2) }; },
    // Resident housing: build City's numbered home catalog lazily if needed.
    homes: function () { getCity(); return population.housing(); },
    businessStats: function () { getCity(); return businesses.summary(); },
    businesses: function () { getCity(); return businesses.list(); },
    businessAt: function (address) { getCity(); return businesses.at(address); },
    npcLifeSummary: function () { getCity(); return humanLife.summary(); },
    npcVisualSlots: function () { getCity(); return residentPresence.inspect(); },
    npcJobs: function () { getCity(); return humanLife.list(); },
    npcJob: function (id) { getCity(); return humanLife.get(id); },
    npcBusinessStaff: function (address) { getCity(); return humanLife.staffAt(address); },
    npcDay: function () { return humanCalendar.day(); },
    npcActivity: function (id, hour, day) {
      getCity();return humanLife.at(id,hour===undefined?curTod(0)*24:hour,
        day===undefined?humanCalendar.day():day);
    },
    npcSchedule: function (id, day) {
      getCity();return humanLife.dayPlan(id,day===undefined?humanCalendar.day():day);
    },
    npcStreet: function (hour, day, cap) {
      getCity();return humanLife.street(hour===undefined?curTod(0)*24:hour,
        day===undefined?humanCalendar.day():day,cap===undefined?26:cap);
    },
    home: function (id) { getCity(); return population.homeFor(id); },
    housemates: function (address) { getCity(); return population.homeResidents(address); },
    resident: function (id) { var person = population.get(id);
      if (person && person.kind === 'human') { getCity(); person = population.get(id); }
      return { identity: person, memory: population.memory(id),
        zone: population.location(id, curTod(0) * 24),
        home: person && person.kind === 'human' ? population.homeFor(id) : null,
        occupation: person && person.kind === 'human' ? humanLife.get(id) : null,
        currentActivity: person && person.kind === 'human' ?
          humanLife.at(id,curTod(0)*24,humanCalendar.day()) : null }; },
    env: function () { return { sky: ENV.sky, weather: ENV.weather, tod: +(ENV.tod * 24).toFixed(2), wx: { rain: +WX.rain.toFixed(2), snow: +WX.snow.toFixed(2), fog: +WX.fog.toFixed(2), storm: +WX.storm.toFixed(2) }, day: +dayLight.toFixed(2) }; },
    life: function () { var L = level.life; return L ? { pig0: L.pigeons[0] ? [L.pigeons[0].ps[0].x, L.pigeons[0].ps[0].z] : null, cat0: L.cats[0] ? [L.cats[0].g.position.x, L.cats[0].g.position.z] : null, dog0p: L.dogs[0] ? [L.dogs[0].g.position.x, L.dogs[0].g.position.z] : null, flocks: L.flocks.length, pigeons: L.pigeons.reduce(function (n, f) { return n + f.ps.length; }, 0), cats: L.cats.length, dogs: L.dogs.length, dog0: L.dogs[0] ? [+L.dogs[0].g.position.x.toFixed(1), +L.dogs[0].g.position.z.toFixed(1)] : null, steam: L.steam.length, ferry: !!L.ferry, ferryX: L.ferry ? +L.ferry.x.toFixed(1) : null, plane: !!L.plane, flies: !!L.flies } : null; },
    setPos: function (x, z, yaw, pitch) { clearDinerSeat(); me.x = x; me.z = z; me.yaw = yaw || 0; me.pitch = pitch || 0; },
    key: function (k, v) { keys[k] = v; },
    pos: function () { return { x: me.x, z: me.z, yaw: me.yaw, view: view, level: level.name, light: lightOn ? light : 'off' }; },
    impact: function () { return impactCore.inspect(); },
    doorClearance: function () { var c=getCity(),f=c.det&&c.det.furnitureLayout;return f?{entrances:f.entrances,props:f.props,placed:f.placed,skipped:f.skipped}:null; },
    addressSigns: function () { var c=getCity();return(c.addr||[]).map(function(a){var m=c.scene.children.find(function(o){return o.userData&&o.userData.addressPlaque&&o.userData.addressPlaque.number===a.num&&o.userData.addressPlaque.street===a.street;});return {num:a.num,street:a.street,w:m?m.geometry.parameters.width:0,h:m?m.geometry.parameters.height:0};}); },
    go: function (name, n) {
      var lv = name === 'club' ? club : name === 'lot' ? lot : name === 'yard' ? lot : name === 'graveyard' ? getGraveyard() : name === 'city' ? getCity() : getFloor(n || 1);
      var sp = name === 'yard' ? [YX + 18, 12] : lv.spawnUp || [lv.W / 2, lv.D / 2];
      enter(lv, sp[0], sp[1], 0);
    },
    ring: function (k) { if (level.bells) ringBell(level, level.bells[k]); },
    gy: function () { var l = level; return l.bells ? { bells: l.bells.map(function (b) { return [+b.x.toFixed(1), +b.z.toFixed(1), b.rung]; }), gates: l.gates.length, exitOpen: !!l.exitOpen, ghosts: l.ghosts.filter(function (g) { return g.g.visible; }).map(function (g) { return [+g.g.position.x.toFixed(1), +g.g.position.z.toFixed(1), +g.g.userData.mat.opacity.toFixed(2)]; }), check: l.check, solids: l.solids.length } : null; },
    view: function (v) { if(!dinerSeat)view = v; },
    setAvatar: function (spec) { avatarSpec = CharKit.sanitize(spec); buildAvatar(); },
    legal: function (x, z) { var P = sigPhase(clock.elapsedTime), c = crosswalkAt(x, z); return { cyc: +P.cyc.toFixed(1), ns: P.ns, ew: P.ew, crosswalk: c, legal: !!(c && walkOK(c.axis, c.S, P)) }; },
    city: function () { var l = level; if (!l.cars) return null; return { tickets: tickets, crossing: l.peds.filter(function (p) { return p.mode === 'cross'; }).length, waiting: l.peds.filter(function (p) { return p.mode === 'wait'; }).length, stopQ: Object.keys(l.inter).length, rtor: l.cars.filter(function (c) { return c.rtorT; }).length, braking: l.cars.filter(function (c) { return c.L.tail.color.getHex() === 0xff2b2b; }).length, cars: l.cars.length, moving: l.cars.filter(function (c) { return c.v > 0.5; }).length, peds: l.peds.length, solids: l.solids.length, sample: l.cars.slice(0, 3).map(function (c) { return [+c.g.position.x.toFixed(1), +c.g.position.z.toFixed(1), +c.v.toFixed(1)]; }) }; },
    menu: function () { return { open: menuOpen, booth: !!(window.BOOTH && BOOTH.active) }; },
    lightOff: function () { lightOn = false; updInv(); },
    give: function (k) { inv[k] = true; light = k; lightOn = true; updInv(); },
    info: function () { return { level: level.name, zombies: level.zombies.length, conveyors: level.conveyors.length, lamps: level.lamps.length,
      items: level.items.map(function (i) { return i.kind + (i.got ? ':got' : '') + '@' + i.x.toFixed(1) + ',' + i.z.toFixed(1); }),
      end: level.endCell, spawnDown: level.spawnDown, lampPos: level.lamps.map(function (l) { return [l.x, l.z]; }), zpos: level.zombies.map(function (zb) { return [zb.g.position.x, zb.g.position.z]; }), conv: level.conveyors.map(function (c) { return [c.x0, c.x1, c.z0, c.z1, c.dx, c.dz, +c.speed.toFixed(2)]; }) }; }
  };
})();
