/* Conveyor Club asset city-club-stairway v1.0.0.
   EXACT R502 artwork/rail code and R503 doorway/landing detail, separated
   from world-specific app.js patch scripts, with R500 original step dimensions.
   Geometry only: creates a Three.js Group; does NOT register movement, triggers,
   collisions, saves, DJ music or scene transitions.
   Original sources: big-city-2/r500, r502 and r503. */
(function(scope){
'use strict';
const MODEL_ID='city-club-stairway';
const MODEL_VERSION='1.0.0';
function createModel(THREE,options){
  options=options||{};
  const doc=options.document||(typeof document!=='undefined'?document:null);
  if(!doc||typeof doc.createElement!=='function')throw Error('city-club-stairway requires a canvas document');
  const document=doc;
  const r500Foyer={scene:new THREE.Group()};
  r500Foyer.scene.name='City Club Stairway / R502-R503';
  function r500Box(level,x0,z0,x1,z1,y,height,color,solid){
    const m=new THREE.Mesh(new THREE.BoxGeometry(x1-x0,height,z1-z0),
      new THREE.MeshLambertMaterial({color:color}));
    m.position.set((x0+x1)/2,y+height/2,(z0+z1)/2);
    level.scene.add(m);return m;
  }
  // Faithfully retain the stair and landing physical *appearance* from R500.
  // Host registers wall collision and stair height from the separate metadata.
  r500Box(r500Foyer,9,.22,13.78,2,-4.76,.16,0x101013,false);
  r500Box(r500Foyer,9,.22,9.22,12,-4.6,8,0x101014,false);
  r500Box(r500Foyer,13.48,.22,13.78,12,-4.6,8,0x101014,false);
  r500Box(r500Foyer,9.22,.22,13.48,.45,-4.6,8,0x101014,false);
  const r500Steps=[];
  for(let i=0;i<16;i++){
    const zz=2+i*.625,top=-4.6+(i+1)*4.6/16;
    const tread=r500Box(r500Foyer,9.22,zz,13.48,zz+.625,-4.6,
      top+4.6,0x111115,false);
    tread.name='City Club step '+String(i+1);
    r500Steps.push(tread);
  }

  // R502: original non-typographic stencil murals and distressed matte-black paint.
  var r500Graffiti=[],r500GraffitiDraws=0,r502RailCount=0,r502NosingCount=0;
  function r500StairArt(side){
    var cv=document.createElement('canvas');cv.width=2048;cv.height=1408;
    var c=cv.getContext('2d'),seed=side?18301:8213;
    function rnd(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
    function pick(a){return a[Math.floor(rnd()*a.length)];}
    function poly(points,fill){c.beginPath();points.forEach(function(p,i){i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]);});c.closePath();c.fillStyle=fill;c.fill();}
    function ellipse(x,y,rx,ry,col){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=col;c.fill();}
    var black='#141317',chalk='#bbb9ae',red='#792739',violet='#62536d';
    c.fillStyle=black;c.fillRect(0,0,2048,1408);
    // Old brick beneath multiple coats of black paint, chipped mortar and scuffs.
    for(var row=0;row<22;row++)for(var col=-1;col<15;col++){
      var x=col*150+(row%2)*75,y=row*65;
      var v=15+Math.floor(rnd()*11);
      c.fillStyle='rgb('+v+','+(v-1)+','+(v+3)+')';c.fillRect(x+1,y+1,148,63);
      c.fillStyle='rgba(100,93,97,.14)';c.fillRect(x+3,y+2,137,1);
    }
    for(var j=0;j<18000;j++){c.globalAlpha=.025+rnd()*.12;c.fillStyle=pick(['#827777','#010103','#b5a8a0']);c.fillRect(rnd()*2048,rnd()*1408,1+rnd()*7,1+rnd()*4);}
    c.globalAlpha=1;
    // Torn gig-flyer fragments: deliberately graphic, not placeholder text.
    for(var j=0;j<23;j++){
      var x=rnd()*2048,y=rnd()*1408,w=65+rnd()*180,h=80+rnd()*260;
      c.save();c.translate(x,y);c.rotate((rnd()-.5)*.65);c.globalAlpha=.24+rnd()*.4;
      poly([[0,3],[w*.8,0],[w,12],[w-8,h*.7],[w*.7,h],[w*.53,h-15],[w*.36,h],[3,h*.88]],pick(['#747170','#6b555c','#aaa398','#514961']));
      for(var k=0;k<8;k++){c.fillStyle=black;c.fillRect(12+rnd()*w*.5,16+k*h/10,w*.25+rnd()*w*.3,3+rnd()*9);}
      c.restore();
    }
    // Soft overspray, irregular edge, paint drips. All mural marks are original artwork.
    function mist(x,y,r,color,n){c.save();c.globalAlpha=.05;for(var k=0;k<n;k++){var a=rnd()*Math.PI*2,rr=Math.sqrt(rnd())*r;c.fillStyle=color;ellipse(x+Math.cos(a)*rr,y+Math.sin(a)*rr,.5+rnd()*5,.5+rnd()*5,color);}c.restore();}
    function skull(x,y,s,angle){
      c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s);
      mist(0,0,165,chalk,800);
      c.beginPath();c.moveTo(-101,12);c.bezierCurveTo(-144,-76,-95,-140,0,-140);c.bezierCurveTo(104,-140,141,-62,101,16);c.lineTo(72,53);c.lineTo(64,101);c.lineTo(32,121);c.lineTo(-38,121);c.lineTo(-72,101);c.lineTo(-80,52);c.closePath();c.fillStyle=chalk;c.fill();
      ellipse(-51,-12,31,25,black);ellipse(48,-12,33,26,black);
      poly([[0,11],[-14,40],[15,40]],black);
      c.fillStyle=black;c.fillRect(-48,80,97,9);for(var k=-45;k<50;k+=16)c.fillRect(k,69,4,44);
      // Stencil bridges and asymmetrical paint chips.
      c.fillRect(-6,-141,9,37);c.fillRect(-105,31,33,7);c.fillRect(75,29,28,8);
      c.strokeStyle=red;c.lineWidth=11;c.beginPath();c.moveTo(-110,-68);c.lineTo(109,23);c.stroke();
      c.restore();
    }
    function raven(x,y,s,angle){
      c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s);mist(0,0,175,violet,850);
      poly([[0,-58],[-23,-90],[-56,-102],[-97,-85],[-76,-60],[-35,-51],[-51,-20],[-151,-93],[-200,-66],[-169,-31],[-190,-14],[-117,13],[-149,36],[-62,41],[-45,80],[-80,116],[-36,107],[-18,77],[12,102],[43,129],[39,87],[64,54],[90,30],[168,40],[143,9],[204,-15],[177,-34],[201,-79],[163,-90],[52,-25],[27,-56],[13,-71]],chalk);
      ellipse(-60,-78,6,5,red);c.strokeStyle=black;c.lineWidth=6;
      for(var j=0;j<6;j++){c.beginPath();c.moveTo(-36,8);c.lineTo(-90-j*16,-35+j*9);c.stroke();c.beginPath();c.moveTo(52,9);c.lineTo(98+j*16,-40+j*10);c.stroke();}
      c.restore();
    }
    function brokenHeart(x,y,s){
      c.save();c.translate(x,y);c.rotate(-.19);c.scale(s,s);
      mist(0,0,145,red,500);c.beginPath();c.moveTo(0,105);c.bezierCurveTo(-165,-7,-108,-116,0,-52);c.bezierCurveTo(117,-124,155,5,0,105);c.fillStyle=red;c.fill();poly([[17,-70],[-24,-5],[15,9],[-19,75],[38,7],[0,-15],[31,-70]],black);
      c.restore();
    }
    function eye(x,y,s){
      c.save();c.translate(x,y);c.rotate(.12);c.scale(s,s);
      c.beginPath();c.moveTo(-120,0);c.quadraticCurveTo(0,-120,120,0);c.quadraticCurveTo(0,103,-120,0);c.fillStyle=chalk;c.fill();ellipse(0,0,40,51,violet);ellipse(0,0,16,48,black);
      c.strokeStyle=chalk;c.lineWidth=5;for(var j=-3;j<=3;j++){c.beginPath();c.moveTo(j*25,-42);c.lineTo(j*31,-73-Math.abs(j)*4);c.stroke();}c.restore();
    }
    // Large recognizable murals at staggered heights, rather than neat rows of labels.
    if(!side){skull(400,435,2.1,-.13);raven(1090,450,1.65,.12);brokenHeart(1690,930,1.75);eye(755,1040,1.2);}
    else{raven(465,745,2.05,-.11);eye(1180,375,1.85);skull(1750,910,1.7,.16);brokenHeart(620,270,.85);}
    // Handstyle abstract tags: overlapping calligraphic paint strokes, no typed letters.
    for(var i=0;i<11;i++){
      var x=rnd()*2048,y=160+rnd()*1120,ink=pick([chalk,red,violet,'#827a71']);
      c.save();c.translate(x,y);c.rotate((rnd()-.5)*.45);c.lineCap='round';c.lineJoin='round';
      c.globalAlpha=.7;c.strokeStyle='#08080b';c.lineWidth=19;
      var pts=[];for(var k=0;k<8;k++)pts.push([k*39+(rnd()-.5)*32,(rnd()-.5)*145]);
      for(var pass=0;pass<2;pass++){c.beginPath();pts.forEach(function(p,i){i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]);});c.stroke();c.strokeStyle=ink;c.lineWidth=7+rnd()*7;}
      c.strokeStyle=ink;c.lineWidth=3;c.beginPath();c.moveTo(-20,44);c.quadraticCurveTo(130,64,305,-8);c.stroke();
      for(var k=0;k<9;k++){var xx=rnd()*280,yy=(rnd()-.5)*45;c.globalAlpha=.36;c.beginPath();c.moveTo(xx,yy);c.lineTo(xx+1,yy+12+rnd()*85);c.stroke();}
      c.restore();
    }
    // Uneven wear over the murals, not clean digital stickers.
    for(var i=0;i<10000;i++){c.globalAlpha=.12+rnd()*.45;c.fillStyle=black;c.fillRect(rnd()*2048,rnd()*1408,1+rnd()*8,1+rnd()*4);}
    c.globalAlpha=1;
    var tex=new THREE.CanvasTexture(cv);tex.needsUpdate=true;
    var mat=new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide,color:0xc9c4c4});
    var mesh=new THREE.Mesh(new THREE.PlaneGeometry(11.55,7.9),mat);
    mesh.rotation.y=side===0?Math.PI/2:-Math.PI/2;
    mesh.position.set(side===0?9.233:13.467,-.6,6.225);
    mesh.name='R502 black stair stencil mural '+side;
    mesh.userData={stairGraffiti:true,art:'skull-raven-eye-broken-heart-stencil',typedSlogans:false};
    mesh.onBeforeRender=function(){r500GraffitiDraws++;};r500Foyer.scene.add(mesh);r500Graffiti.push(mesh);
  }
  r500StairArt(0);r500StairArt(1);
  // Visible worn dark-metal nosings make each actual tread legible.
  for(var i=0;i<16;i++){
    var zz=2+i*.625,top=-4.6+(i+1)*4.6/16;
    r500Box(r500Foyer,9.24,zz+.035,13.46,zz+.12,top+.005,.026,0x4d484c,false);
    r502NosingCount++;
  }
  function r502Rail(a,b,radius,material){
    var av=new THREE.Vector3(a[0],a[1],a[2]),bv=new THREE.Vector3(b[0],b[1],b[2]),d=bv.clone().sub(av);
    var mesh=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,d.length(),8),material);
    mesh.position.copy(av.clone().add(bv).multiplyScalar(.5));mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());r500Foyer.scene.add(mesh);r502RailCount++;
  }
  var r502Metal=new THREE.MeshLambertMaterial({color:0x4c484e});
  [9.39,13.31].forEach(function(x){
    r502Rail([x,-3.65,2],[x,.95,12],.042,r502Metal);
    for(var k=0;k<5;k++){var z=2+k*2.5,y=(z-12)*.46;r502Rail([x,y+.95,z],[x<11?9.24:13.46,y+.95,z],.035,r502Metal);}
  });
  // Dim red industrial wall lamps, with small pools of light on the treads.
  [3.7,7.3,10.9].forEach(function(z){
    var y=(z-12)*.46+1.9;
    var lamp=r500Box(r500Foyer,13.28,z-.13,13.46,z+.13,y,.22,0x252127,false);
    var glow=new THREE.Mesh(new THREE.BoxGeometry(.045,.08,.19),new THREE.MeshBasicMaterial({color:0x9b3a42}));
    glow.position.set(13.27,y+.10,z);r500Foyer.scene.add(glow);
    var light=new THREE.PointLight(0xb84949,.48,4.4);light.position.set(12.9,y,z);r500Foyer.scene.add(light);
  });


  // R503: built surfaces and believable basement entrance, not additional wall text.
  // Decorative surfaces remain behind the movement envelope or above head clearance.
  var r503Architecture=[];
  function r503Part(name,x0,z0,x1,z1,y,h,col){
    var m=r500Box(r500Foyer,x0,z0,x1,z1,y,h,col,false);m.name=name;r503Architecture.push(m);return m;
  }
  // Reuse the existing landing and B1 trigger. The false wall behind the trigger
  // now reads as an industrial doorway instead of a featureless dead end.
  var dY=-4.6;
  r503Part('B1 recessed black steel surround',10.05,.455,12.65,.56,dY,2.65,0x39363c);
  var leaf=r503Part('B1 steel door leaf',10.23,.571,12.47,.635,dY+.05,2.38,0x1b1a20);
  r503Part('B1 left jamb',10.05,.56,10.23,.69,dY,2.65,0x514b50);
  r503Part('B1 right jamb',12.47,.56,12.65,.69,dY,2.65,0x514b50);
  r503Part('B1 lintel',10.05,.56,12.65,.69,dY+2.43,.22,0x514b50);
  r503Part('B1 lower kick plate',10.27,.64,12.43,.665,dY+.07,.34,0x4b4549);
  r503Part('B1 push-bar',10.43,.675,12.27,.74,dY+1.03,.08,0x766b70);
  r503Part('B1 handle mount left',10.43,.64,10.53,.75,dY+.99,.16,0x383339);
  r503Part('B1 handle mount right',12.17,.64,12.27,.75,dY+.99,.16,0x383339);
  // Real steel lintel and boxed lamp, soft red glow without a giant screen overlay.
  r503Part('B1 overdoor lamp housing',10.83,.535,11.87,.82,dY+2.77,.17,0x28252c);
  var gl=new THREE.Mesh(new THREE.BoxGeometry(.83,.085,.025),new THREE.MeshBasicMaterial({color:0xb34b4d}));
  gl.position.set(11.35,dY+2.855,.835);r500Foyer.scene.add(gl);r503Architecture.push(gl);
  var lamp=new THREE.PointLight(0xcf6b60,.7,5);lamp.position.set(11.35,dY+2.55,1.05);r500Foyer.scene.add(lamp);
  // Segmented ceiling following the stair pitch with 2.7 units minimum
  // headroom. The actual stair heights, triggers and collision solids stay intact.
  for(var i=0;i<8;i++){
    var z0=2+i*1.25,z1=z0+1.25,top=-4.6+(i+1)*.575;
    r503Part('black stair soffit '+i,9.22,z0,13.48,z1,top+2.7,.18,0x19181b);
    r503Part('soffit rib '+i,9.22,z0,13.48,z0+.065,top+2.59,.10,0x333038);
  }
  r503Part('lower landing soffit',9.22,.45,13.48,2,-1.9,.18,0x19181b);
  // Weathered black anti-slip tread texture, one shared texture/material map.
  // Existing black base tint stays identical for the R500 regression.
  var cv503=document.createElement('canvas');cv503.width=512;cv503.height=128;
  var c503=cv503.getContext('2d'),seed503=879;
  function rand503(){seed503=(seed503*1664525+1013904223)>>>0;return seed503/4294967296;}
  c503.fillStyle='#b2acb0';c503.fillRect(0,0,512,128);
  for(var i=0;i<8500;i++){var v=35+Math.floor(rand503()*180);c503.fillStyle='rgb('+v+','+v+','+v+')';c503.globalAlpha=.15+rand503()*.45;c503.fillRect(rand503()*512,rand503()*128,1+rand503()*4,1+rand503()*2);}
  c503.globalAlpha=1;c503.fillStyle='#dad0d3';c503.fillRect(0,0,512,3);c503.fillRect(0,125,512,3);
  var treadTex503=new THREE.CanvasTexture(cv503);treadTex503.needsUpdate=true;
  r500Steps.forEach(function(t){t.material.map=treadTex503;t.material.needsUpdate=true;});
  // Slim indirect ceiling light at the upper threshold to establish depth.
  var topLamp503=new THREE.Mesh(new THREE.BoxGeometry(1.35,.045,.11),new THREE.MeshBasicMaterial({color:0x8c7b80}));
  topLamp503.position.set(11.35,2.58,11.80);r500Foyer.scene.add(topLamp503);r503Architecture.push(topLamp503);
  var fill503=new THREE.PointLight(0xaba0ad,.45,5);fill503.position.set(11.35,2.35,11.5);r500Foyer.scene.add(fill503);

  const report=Object.freeze({
    id:MODEL_ID,version:MODEL_VERSION,
    steps:r500Steps.length,graffitiWalls:r500Graffiti.length,
    stencilMurals:r500Graffiti.every(m=>m.userData.typedSlogans===false),
    nosings:r502NosingCount,railSegments:r502RailCount,
    landingDetails:r503Architecture.length,
    treadTextures:r500Steps.every(t=>!!t.material.map),
    basementDoor:r503Architecture.some(m=>m.name==='B1 steel door leaf')
  });
  return {group:r500Foyer.scene,report};
}
const MODEL=Object.freeze({
 id:MODEL_ID,version:MODEL_VERSION,format:'procedural-threejs',
 create:createModel,
 mount:function(THREE,scene,options){
  if(!scene||typeof scene.add!=='function'||typeof scene.remove!=='function')
    throw Error('city-club-stairway: missing host scene');
  options=options||{};
  const placement=options.position||{x:0,y:0,z:0};
  if(!['x','y','z'].every(k=>Number.isFinite(placement[k])))
    throw Error('city-club-stairway: invalid position');
  const yaw=options.yaw===undefined?0:options.yaw;
  if(!Number.isFinite(yaw))throw Error('city-club-stairway: invalid rotation');
  const built=createModel(THREE,options);
  built.group.position.set(placement.x,placement.y,placement.z);
  built.group.rotation.y=yaw;
  scene.add(built.group);
  let attached=true;
  return Object.freeze({
    group:built.group,report:built.report,modelId:MODEL_ID,
    unmount:function(){if(!attached)return false;scene.remove(built.group);attached=false;return true;}
  });
 }
});
if(typeof module==='object'&&module.exports)module.exports=MODEL;
if(scope){scope.ConveyorModels=scope.ConveyorModels||{};scope.ConveyorModels.cityClubStairway=MODEL;}
})(typeof globalThis==='object'?globalThis:this);
