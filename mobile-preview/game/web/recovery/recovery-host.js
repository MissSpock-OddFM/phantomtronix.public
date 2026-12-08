/* Conveyor Club Recovery 006 — ORIGINAL 1.0 world host adapter.
   Imports reusable visual assets by stable ID; the host alone owns
   level creation, colliders, door triggers and scene transitions.
   NO City2/City3 replacement, no save logic, no installed-game changes.
   This adapter is staged, not published. */
(function(scope){
'use strict';
let active=null;
function fail(reason){throw Error('RECOVERY006_HOST '+reason);}
// Flat cutout actor layers use true world depth and face the viewer around Y.
// This is an anonymous style sample, not Miss Flower's physical robot.
function makeCartoonStudio(api,foyer,box,sign){
 const T=api.THREE;
 const lv=api.newLevel({name:'CARTOON STYLE · TEST ROOM',W:12,D:10,bounds:{x0:.25,x1:11.75,z0:.25,z1:9.75},fogNear:40,fogFar:75});
 lv.scene.background=new T.Color(0x30293e);
 const ink=0x292536;
 function block(x0,z0,x1,z1,y,h,c,solid=false,outline=true){
  const m=box(lv,x0,z0,x1,z1,y,h,c,solid,true);
  if(outline){const edge=new T.LineSegments(new T.EdgesGeometry(m.geometry),new T.LineBasicMaterial({color:ink}));m.add(edge);}
  return m;
 }
 block(0,0,12,10,-.18,.18,0xc0a086,false,false);
 block(0,0,.20,10,0,3.6,0x548d89,true);block(11.8,0,12,10,0,3.6,0x548d89,true);
 block(0,0,12,.20,0,3.6,0x678e95,true);block(0,9.8,12,10,0,3.6,0x698e95,true);
 block(0,0,12,10,3.6,.15,0xe6c6a0,false,false);
 for(const z of [.24,9.72])block(.2,z,11.8,z+.06,.03,.19,0x473d4d,false);
 for(const x of [.21,11.73])block(x,.24,x+.06,9.72,.03,.19,0x473d4d,false);
 // Flat broad colors, deliberately no wireframe or realistic textures.
 block(3.0,2.4,9.0,7.8,.008,.026,0xd78b70,false);
 block(3.2,2.6,8.8,7.6,.036,.012,0xf0c39a,false);
 block(4.0,3.4,8.0,6.8,.05,.012,0xd78b70,false);
 block(.75,1.15,3.4,2.5,0,.55,0xad5969,true);
 block(.75,1.15,3.4,1.5,.55,.73,0xad5969,false);
 block(.75,1.15,1.0,2.5,.55,.4,0xe79c89,false);block(3.15,1.15,3.4,2.5,.55,.4,0xe79c89,false);
 block(1.65,3.0,2.75,3.8,0,.48,0x95654e,true);
 block(1.48,2.85,2.92,3.95,.48,.14,0xf3cb8b,false);
 block(8.7,1.1,11.1,2.2,0,1.05,0x9b6674,true);
 block(8.56,.96,11.24,2.34,1.05,.14,0xe4b879,false);
 block(9.75,1.37,10.65,1.96,1.19,.25,0x45495b,false);
 block(10.0,1.39,10.4,1.94,1.44,.50,0x45495b,false);
 // Framed wall art: vector sun, mountains and clean color fields.
 block(3.4,.21,8.6,.30,1.42,1.72,0x3b3445,false);
 const art=scope.document.createElement('canvas');art.width=640;art.height=220;
 const a=art.getContext('2d');a.fillStyle='#edbd84';a.fillRect(0,0,640,220);
 a.fillStyle='#d87567';a.beginPath();a.arc(455,70,44,0,Math.PI*2);a.fill();
 a.fillStyle='#6b9b95';a.beginPath();a.moveTo(0,220);a.lineTo(140,46);a.lineTo(280,185);a.lineTo(385,90);a.lineTo(640,220);a.closePath();a.fill();
 a.fillStyle='#465f70';a.beginPath();a.moveTo(0,220);a.lineTo(240,118);a.lineTo(410,210);a.lineTo(550,110);a.lineTo(640,220);a.closePath();a.fill();
 const painting=new T.Mesh(new T.PlaneGeometry(4.95,1.47),new T.MeshBasicMaterial({map:new T.CanvasTexture(art)}));painting.position.set(6,2.28,.312);lv.scene.add(painting);
 // Door back to exact entry position. F, never teleport just by passing.
 block(5.08,9.70,6.92,9.77,0,2.36,0x7d555e,false);
 block(5.02,9.65,5.10,9.77,0,2.44,0x3b3445,false);
 block(6.90,9.65,6.98,9.77,0,2.44,0x3b3445,false);
 sign(lv.scene,'BACK TO TEST HALL',6,2.62,9.61,1.72,Math.PI,'#f1d9a8');
 lv.interacts.push({x0:5.0,x1:7.0,z0:8.5,z1:9.5,aim:[[6,1.4,9.7]],text:'F · RETURN TO ENTRANCE',once:true,act:()=>api.enter(foyer,9.12,16.25,Math.PI/2)});
 const actor=new T.Group();actor.position.set(6,0,4.0);lv.scene.add(actor);
 function layer(w,h,draw){
  const c=scope.document.createElement('canvas');c.width=256;c.height=256;
  const g=c.getContext('2d');g.lineWidth=7;g.strokeStyle='#292536';g.lineJoin='round';g.lineCap='round';
  draw(g);const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,alphaTest:.08,side:T.DoubleSide});
  return new T.Mesh(new T.PlaneGeometry(w,h),mat);
 }
 function shape(g,fill,pts){g.fillStyle=fill;g.beginPath();pts.forEach((v,i)=>i?g.lineTo(...v):g.moveTo(...v));g.closePath();g.fill();g.stroke();}
 function oval(g,fill,x,y,rx,ry){g.fillStyle=fill;g.beginPath();g.ellipse(x,y,rx,ry,0,0,2*Math.PI);g.fill();g.stroke();}
 function add(parent,m,x,y,z){parent.add(m);m.position.set(x,y,z);return m;}
 const body=add(actor,layer(.95,1.12,g=>{shape(g,'#d77b68',[[43,20],[213,20],[231,180],[181,224],[75,224],[25,180]]);shape(g,'#f4cf90',[[82,28],[128,83],[174,28],[153,120],[104,120]]);oval(g,'#493e53',128,166,21,21);}),0,.93,.02);
 for(const x of [-.22,.22])add(actor,layer(.40,.85,g=>{shape(g,'#566878',[[80,12],[178,12],[173,172],[208,195],[208,232],[49,232],[49,202],[77,172]]);}),x,.38,0);
 const armPivots=[];
 for(const side of [-1,1]){
  const pivot=add(actor,new T.Group(),side*.43,1.35,.025);armPivots.push(pivot);
  add(pivot,layer(.40,.83,g=>{shape(g,'#d77b68',[[77,15],[179,15],[180,164],[157,186],[99,186],[76,164]]);oval(g,'#eed0a0',128,211,49,32);}),0,-.34,0);
 }
 const head=add(actor,new T.Group(),0,1.89,.04);
 add(head,layer(1.12,1.10,g=>{oval(g,'#6ba5a0',128,122,103,91);oval(g,'#d9b680',22,123,17,37);oval(g,'#d9b680',234,123,17,37);shape(g,'#e7c89a',[[66,66],[190,66],[211,151],[175,194],[81,194],[45,151]]);shape(g,'#4e556a',[[52,65],[68,34],[176,26],[207,52],[208,75],[132,65],[52,92]]);g.beginPath();g.moveTo(110,166);g.quadraticCurveTo(128,179,148,166);g.stroke();}),0,0,.01);
 const eyesOpen=add(head,layer(.63,.35,g=>{oval(g,'#fff1c8',65,125,44,64);oval(g,'#fff1c8',191,125,44,64);oval(g,'#364357',76,127,18,35);oval(g,'#364357',180,127,18,35);}),0,-.02,.04);
 const eyesClosed=add(head,layer(.63,.35,g=>{g.beginPath();g.moveTo(27,128);g.quadraticCurveTo(65,148,103,128);g.moveTo(153,128);g.quadraticCurveTo(191,148,229,128);g.stroke();}),0,-.02,.05);eyesClosed.visible=false;
 // Collision body and a small greeting interaction; never controls the human.
 lv.solids.push([5.56,6.44,3.68,4.32]);let waveUntil=0,lastT=0;
 lv.interacts.push({x0:4.65,x1:7.35,z0:4.32,z1:5.65,aim:[[6,1.65,4]],text:'F · GREET CARTOON HOST',act:()=>{waveUntil=lastT+2.6;}});
 lv.animate=(t,x,z)=>{lastT=t;actor.rotation.y=Math.atan2(x-6,z-4);head.rotation.z=Math.sin(t*1.5)*.045;body.position.y=.93+Math.sin(t*2)*.018;const blink=(t%4.7)>4.55;eyesOpen.visible=!blink;eyesClosed.visible=blink;armPivots[0].rotation.z=.15+Math.sin(t*1.8)*.04;armPivots[1].rotation.z=t<waveUntil?1.95+Math.sin(t*12)*.35:-.15+Math.sin(t*1.8)*.04;};
 lv.atlasLabels=[{x:6,z:9.2,text:'EXIT'},{x:6,z:4,text:'HOST'},{x:2,z:1.9,text:'SOFA'},{x:9.9,z:1.6,text:'DESK'}];
 return lv;
}
function install(api){
 if(active)fail('already installed');
 if(!api||!api.THREE||!api.lot||!api.club||typeof api.newLevel!=='function'||
   typeof api.enter!=='function'||typeof api.vehicleOn!=='function')fail('host contract');
 const T=api.THREE,reg=scope.ConveyorModels||{};
 const hotel=reg.hotelExterior,stair=reg.cityClubStairway,nav=reg.cityClubStairwayNavigation;
 for(const [id,model] of [['hotel-exterior',hotel],['city-club-stairway',stair]])
  if(!model||typeof model.mount!=='function')fail('missing model '+id);
 if(!nav||typeof nav.groundHeight!=='function')fail('missing independent stairway navigation');
 const lot=api.lot,club=api.club;
 const clubDoor=lot.triggers.find(t=>t.x0===28.8&&t.x1===31.2&&t.z0===-1&&t.z1===3.4);
 const clubExit=club.triggers.find(t=>t.x0===31&&t.x1===33.2&&t.z0===19.2&&t.z1===22);
 if(!clubDoor||!clubExit)fail('original 1.0 club entry/exit source anchors');
 // Do not alter the original blocked VIP stair or the main-floor geometry.
 const foyer=api.newLevel({name:'CONVEYOR CLUB · COAT CHECK & STAFF',W:14,D:18,
   bounds:{x0:0,x1:14,z0:0,z1:18},fogNear:30,fogFar:65});
 const stairAsset=stair.mount(T,foyer.scene,{document:scope.document});
 // R162: compact entrance, not a public staff-room lobby. Keep the stair
 // prefab, navigation, original external doors, and street geometry intact.
 function box(lv,x0,z0,x1,z1,y,h,col,solid,flat=false){
  const mat=flat?new T.MeshBasicMaterial({color:col}):new T.MeshLambertMaterial({color:col});
  const m=new T.Mesh(new T.BoxGeometry(x1-x0,h,z1-z0),mat);
  m.position.set((x0+x1)/2,y+h/2,(z0+z1)/2);lv.scene.add(m);
  if(solid)lv.solids.push([x0,x1,z0,z1]);return m;
 }
 function wall(lv,x0,z0,x1,z1,y=0,h=3.0,col=0x17141b,solid=true){return box(lv,x0,z0,x1,z1,y,h,col,solid,true);}
 function sign(scene,str,x,y,z,w,rotation=0,color='#ffe2a4'){
  const c=scope.document.createElement('canvas');c.width=1024;c.height=128;
  const cx=c.getContext('2d');if(!cx)fail('missing 2D canvas');
  cx.clearRect(0,0,1024,128);cx.font='bold 54px sans-serif';
  cx.textAlign='center';cx.textBaseline='middle';cx.fillStyle=color;cx.fillText(str,512,64);
  const m=new T.Mesh(new T.PlaneGeometry(w,.33),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),side:T.DoubleSide,transparent:true,depthWrite:false}));
  m.position.set(x,y,z);m.rotation.y=rotation;scene.add(m);return m;
 }
 // R162E: dedicated high-contrast venue signage. Unlike the small
 // generic labels, the artwork fills a correctly proportioned texture.
 function venueSign(scene,str,x,y,z,w,h,rotation,theme){
  const c=scope.document.createElement('canvas');c.width=1280;c.height=Math.round(1280*h/w);
  const cx=c.getContext('2d');if(!cx)fail('missing venue sign canvas');
  const W=c.width,H=c.height;
  cx.fillStyle=theme.face;cx.fillRect(0,0,W,H);
  cx.strokeStyle=theme.border;cx.lineWidth=H*.055;cx.strokeRect(H*.055,H*.055,W-H*.11,H*.11);
  cx.strokeStyle=theme.inner;cx.lineWidth=H*.018;cx.strokeRect(H*.125,H*.125,W-H*.25,H*.25);
  if(theme.marquee){
   cx.fillStyle=theme.border;
   for(const px of [H*.20,W-H*.20])for(const py of [H*.20,H*.80]){
    cx.beginPath();cx.arc(px,py,H*.040,0,Math.PI*2);cx.fill();
   }
  }
  cx.font=`900 ${Math.floor(H*.78)}px sans-serif`;
  cx.textAlign='center';cx.textBaseline='middle';cx.fillStyle=theme.text;
  cx.fillText(str,W/2,H*.52,W-H*.42);
  const tex=new T.CanvasTexture(c);tex.minFilter=T.LinearFilter;tex.magFilter=T.LinearFilter;
  const mat=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide});
  const m=new T.Mesh(new T.PlaneGeometry(w,h),mat);m.position.set(x,y,z);m.rotation.y=rotation;scene.add(m);return m;
 }
 // Original foyer perimeter and stair collision envelope, kept at the
 // original coordinates. The new walkable entrance occupies only its south end.
 wall(foyer,0,0,.22,18);
 // The stair approach deliberately disappears into the black stairwell.
 const stairBlack=0x08080a;
 wall(foyer,13.78,0,14,18).visible=false; // retain the original collider
 wall(foyer,13.78,0,14,15.25,0,3,stairBlack,false);
 wall(foyer,13.78,15.25,14,18,0,3,0x17141b,false);
 wall(foyer,0,0,14,.22);wall(foyer,0,17.78,5.8,18);wall(foyer,8.2,17.78,14,18);
 box(foyer,.22,.22,9,18,-.16,.16,0x15121a,false,true);
 box(foyer,9,12,13.78,15.25,-.16,.16,stairBlack,false,true);
 box(foyer,9,15.25,13.78,18,-.16,.16,0x17151c,false,true);
 for(const r of [[9,9.22,.22,12],[13.48,13.78,.22,12],[9.22,13.48,.22,.45]])foyer.solids.push(r);
 // R162B: give the visitor room to turn. A forward-left coat-check
 // is visible at arrival without requiring a 90-degree camera rotation.
 wall(foyer,3.38,13.22,3.60,17.78,0,3,0x211c23);
 wall(foyer,.22,13,4.0,13.22,0,3,0x211d25);
 wall(foyer,6.85,13,9.0,13.22,0,3,stairBlack);
 wall(foyer,4.0,13,6.85,13.22,0,.98,0x49352c);
 wall(foyer,4.0,13,6.85,13.22,2.13,.87,0x282128,false);
 wall(foyer,10.15,15.02,10.38,17.78,0,3,0x24212a);
 wall(foyer,10.15,15.02,13.78,15.25,0,3,stairBlack);
 // The old fixed stairway envelope begins at z=12. The passage approaches
 // it through the 9.22..13.48 opening, without moving the stair model.
 wall(foyer,3.38,13.22,10.38,17.78,2.78,.13,0x16141a,false);
 wall(foyer,9.22,12,13.78,15.25,2.78,.13,stairBlack,false);
 // Recessed window and warm counter: the opening is toward +Z, the player.
 wall(foyer,3.9,11.50,6.95,11.70,0,2.8,0x544035,false);
 wall(foyer,3.9,11.70,4.10,13,0,2.8,0x31272a,false);
 wall(foyer,6.75,11.70,6.95,13,0,2.8,0x31272a,false);
 wall(foyer,3.86,12.76,6.99,13.47,.94,.13,0x92704d,true);
 wall(foyer,4.15,11.86,6.70,12.02,.85,.98,0x51404a,false);
 for(let j=0;j<7;j++)wall(foyer,4.25+j*.34,12.02,4.43+j*.34,12.20,.83,.94,j%2?0x62444b:0x35323b,false);
 wall(foyer,4.22,12.55,6.63,12.72,2.11,.10,0xc49b64,false);
 // Full-width, vintage gold-framed coat-check marquee, kept inside the lit alcove.
 wall(foyer,4.015,13.22,6.835,13.29,2.18,.59,0x765034,false);
 const coatSign=venueSign(foyer.scene,'COAT CHECK',5.425,2.475,13.30,2.76,.54,0,
  {face:'#291b1b',border:'#dbac63',inner:'#9e6938',text:'#fff0c8',marquee:true});
 coatSign.name='coat-check-marquee';
 // Low, bounded warm illumination on the floor, no global light change.
 // Subtle steps in value make the walls and turns legible at night.
 for(const [w,d,z,c,alpha] of [[4.05,2.8,14.55,0x2c2321,.45],[3.25,1.9,14.15,0x413029,.50],[2.65,1.1,13.83,0x67472e,.48]]){
  const spill=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({color:c,transparent:true,opacity:alpha,depthWrite:false}));
  spill.rotation.x=-Math.PI/2;spill.position.set(5.42,.012+(2.8-d)*.003,z);foyer.scene.add(spill);
 }
 wall(foyer,3.60,13.25,3.66,17.73,.025,.13,0x42343a,false);
 wall(foyer,10.09,15.26,10.15,17.72,.025,.13,0x423940,false);
 // No illuminated guide lamps or signs at the dark bend: disorientation
 // is intentional here. The map labels and physical routes stay intact.
 // Magic door on the right, with a readable frame and no new room geometry.
 wall(foyer,10.115,15.49,10.145,17.01,.04,2.13,0x3c3037,false);
 wall(foyer,10.07,15.42,10.13,15.50,0,2.24,0x806c54,false);
 wall(foyer,10.07,17.01,10.13,17.09,0,2.24,0x806c54,false);
 wall(foyer,10.07,15.42,10.13,17.09,2.15,.09,0x806c54,false);
 wall(foyer,10.03,16.72,10.11,16.86,1.04,.07,0xb19a71,false);
 // R162F: local, deterministic wear and club ephemera. All artwork is
 // geometry-free surface dressing (no colliders, triggers or added lights).
 let wearSeed=16206;
 function rand(){wearSeed=(Math.imul(wearSeed,1664525)+1013904223)>>>0;return wearSeed/4294967296;}
 function surface(name,x,y,z,w,h,ry,draw,floor=false,opaque=false){
  const c=scope.document.createElement('canvas');c.width=768;c.height=Math.round(768*h/w);
  const g=c.getContext('2d');draw(g,c.width,c.height);
  const tex=new T.CanvasTexture(c);tex.minFilter=T.LinearFilter;tex.magFilter=T.LinearFilter;
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent:!opaque,alphaTest:opaque?0:.02,depthWrite:opaque,depthTest:true,side:T.DoubleSide}));
  m.name=name;m.position.set(x,y,z);m.rotation.y=ry;if(floor)m.rotation.x=-Math.PI/2;foyer.scene.add(m);return m;
 }
 function scratches(g,W,H,n){
  for(let i=0;i<n;i++){g.fillStyle=i%3?'rgba(152,118,104,.16)':'rgba(9,8,11,.40)';const x=rand()*W,y=rand()*H;g.fillRect(x,y,1+rand()*2,3+rand()*H*.07);}
 }
 function words(g,text,x,y,size,color,max){g.font=`900 ${Math.floor(size)}px sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillStyle=color;g.fillText(text,x,y,max);}
 surface('keep-out-weathered-door',10.112,1.105,16.25,1.48,2.09,-Math.PI/2,(g,W,H)=>{
  g.fillStyle='#382d32';g.fillRect(0,0,W,H);
  for(let i=0;i<180;i++){g.fillStyle=i%2?'rgba(10,9,12,.18)':'rgba(120,98,86,.12)';g.fillRect(rand()*W,rand()*H,4+rand()*W*.14,2+rand()*4);}
  g.strokeStyle='#57433e';g.lineWidth=7;g.strokeRect(16,16,W-32,H-32);
  scratches(g,W,H,200);
  // Torn notices and club stickers below the large warning plaque.
  for(const [x,y,w,h,c,t] of [[.13,.63,.24,.085,'#65544b','ODD FM'],[.60,.55,.26,.075,'#554148','NO ENTRY'],[.14,.77,.20,.065,'#504e48','AFTER DARK'],[.65,.80,.19,.075,'#68564b','28']]){
   g.fillStyle=c;g.fillRect(W*x,H*y,W*w,H*h);words(g,t,W*(x+w/2),H*(y+h/2),H*.026,'#b6a48c',W*w*.89);
  }
  g.strokeStyle='#6e4c4a';g.lineWidth=8;g.beginPath();g.moveTo(W*.24,H*.49);g.lineTo(W*.36,H*.44);g.lineTo(W*.30,H*.52);g.lineTo(W*.44,H*.47);g.lineTo(W*.49,H*.51);g.stroke();
  g.fillStyle='rgba(12,10,12,.35)';g.fillRect(0,H*.93,W,H*.07);
 },false,true);
 surface('keep-out-warning-plaque',10.058,1.75,16.25,1.38,.66,-Math.PI/2,(g,W,H)=>{
  g.fillStyle='#21191d';g.fillRect(0,0,W,H);g.strokeStyle='#8c4942';g.lineWidth=12;g.strokeRect(9,9,W-18,H-18);
  g.fillStyle='#763b35';g.fillRect(24,22,W-48,H*.14);g.fillRect(24,H*.84,W-48,H*.095);
  words(g,'KEEP OUT',W/2,H*.49,H*.54,'#d7a29a',W*.90);
  words(g,'AUTHORIZED PERSONNEL ONLY',W/2,H*.76,H*.085,'#c1a08b',W*.88);
  scratches(g,W,H,100);
 },false,true);
 function flyer(name,x,y,z,w,h,ry,title,subtitle,face){
  surface(name,x,y,z,w,h,ry,(g,W,H)=>{g.fillStyle=face;g.fillRect(0,0,W,H);g.strokeStyle='#8a7561';g.lineWidth=10;g.strokeRect(12,12,W-24,H-24);
   words(g,title,W/2,H*.29,H*.21,'#c5aa86',W*.85);words(g,subtitle,W/2,H*.57,H*.095,'#a89989',W*.84);
   g.fillStyle='#645041';g.fillRect(W*.14,H*.75,W*.72,H*.025);g.fillRect(W*.24,H*.80,W*.52,H*.02);scratches(g,W,H,70);});
 }
 flyer('foyer-flyer-odd-fm',3.665,1.64,15.12,.60,.82,Math.PI/2,'ODD FM','AFTER DARK','#3b3038');
 flyer('foyer-flyer-club',3.667,1.39,15.85,.44,.60,Math.PI/2,'CLUB','TONIGHT','#4b3935');
 flyer('foyer-flyer-dance',9.20,1.54,17.765,.56,.76,Math.PI,'DANCE','ALL NIGHT','#37333c');
 surface('coat-check-ticket-stub',5.9,1.073,13.13,.25,.13,0,(g,W,H)=>{g.fillStyle='#957b59';g.fillRect(0,0,W,H);words(g,'COAT  028',W/2,H*.5,H*.55,'#392c2a',W*.9);},true);
 surface('foyer-floor-wear',7.05,.006,15.80,2.3,1.9,0,(g,W,H)=>{
  for(let i=0;i<120;i++){g.fillStyle=i%2?'rgba(101,83,78,.10)':'rgba(7,7,9,.16)';g.fillRect(rand()*W,rand()*H,8+rand()*48,1+rand()*4);}
 },true);

 // The existing street exit is a visual pair of panic-bar doors. Its
 // original walk-through transition remains the sole egress mechanism.
 wall(foyer,5.78,17.74,5.90,17.89,0,2.52,0x423e43,false);
 wall(foyer,8.10,17.74,8.22,17.89,0,2.52,0x423e43,false);
 wall(foyer,5.78,17.74,8.22,17.89,2.40,.12,0x423e43,false);
 for(const [x0,x1] of [[5.91,6.98],[7.02,8.09]]){
  wall(foyer,x0,17.79,x1,17.89,.015,2.36,0x25282b,false);
  wall(foyer,x0+.10,17.72,x1-.10,17.79,.94,.085,0x99938c,false);
  for(const x of [x0+.10,x1-.18])wall(foyer,x,17.70,x+.08,17.79,.90,.17,0x514b49,false);
 }
 // Wide illuminated exit panel below the low ceiling, with large white lettering.
 wall(foyer,5.84,17.60,8.16,17.74,2.39,.38,0x401319,false);
 const exitSign=venueSign(foyer.scene,'EXIT',7,2.58,17.59,2.24,.34,Math.PI,
  {face:'#b91b28',border:'#ff9a91',inner:'#d9484d',text:'#ffffff',marquee:false});
 exitSign.name='street-exit-illuminated-sign';
 // Local red accent stays at the exit; no change to the dark approach.
 const halo=new T.Mesh(new T.PlaneGeometry(2.40,.43),new T.MeshBasicMaterial({color:0xb91b28,transparent:true,opacity:.18,depthWrite:false,side:T.DoubleSide}));
 halo.position.set(7,2.58,17.75);halo.rotation.y=Math.PI;foyer.scene.add(halo);
 foyer.name='CONVEYOR CLUB · ENTRANCE & COAT CHECK';
 foyer.atlasLabels=[{x:5.4,z:13.9,text:'COAT'},{x:9.6,z:16.5,text:'KEEP OUT'},{x:7,z:17.3,text:'EXIT'},{x:11.35,z:11.7,text:'STAIRS'}];
 const studio=makeCartoonStudio(api,foyer,box,sign);
 const testWing=scope.ConveyorTestWing.install(api,foyer,studio,box,sign);
 foyer.interacts.push({x0:7.85,x1:10.15,z0:14.95,z1:17.40,aim:[[10.055,1.5,15.50],[10.055,1.5,15.75],[10.055,1.5,16],[10.055,1.5,16.25],[10.055,1.5,16.50],[10.055,1.5,16.75],[10.055,1.5,17],[10.055,1.75,16.25],[10.055,.95,16.25]],immediateUse:true,text:'F · ENTER TEST WING',once:true,act:()=>api.enter(testWing.hall,3,1.4,Math.PI)});
 // R023: a discreet security office door in the existing black partition.
 // This is a closed, solid door; the same look-and-use transition as the
 // Keep Out room avoids disturbing the stair prefab or its collision envelope.
 const security=api.newLevel({name:'CONVEYOR CLUB · BOUNCER ROOM',W:4.2,D:4.6,
   bounds:{x0:.25,x1:3.95,z0:.25,z1:4.35},fogNear:18,fogFar:40});
 security.scene.background=new T.Color(0x101014);
 function securityBox(name,x0,z0,x1,z1,y,h,col,solid=false){
  const m=box(security,x0,z0,x1,z1,y,h,col,solid,true);m.name=name;return m;
 }
 // An unglamorous staff room, not another public lounge.
 securityBox('security floor',0,0,4.2,4.6,-.14,.14,0x29272b);
 securityBox('security ceiling',0,0,4.2,4.6,2.65,.14,0x16161a);
 securityBox('security west wall',0,0,.18,4.6,0,2.65,0x252329,true);
 securityBox('security east wall',4.02,0,4.2,4.6,0,2.65,0x252329,true);
 securityBox('security north wall',.18,0,4.02,.18,0,2.65,0x29272d,true);
 securityBox('security south wall',.18,4.42,4.02,4.6,0,2.65,0x242228,true);
 securityBox('security desk',.38,.36,2.47,1.08,0,.86,0x3c302b,true);
 securityBox('security desk top',.34,.32,2.51,1.12,.86,.07,0x665045);
 securityBox('security desk screen',.60,.45,1.24,.75,.93,.49,0x17181c);
 securityBox('security screen glass',.65,.754,1.19,.766,1.00,.34,0x29403c);
 securityBox('security radio',1.72,.45,2.12,.77,.93,.20,0x24262a);
 securityBox('security radio face',1.77,.77,2.07,.782,.96,.12,0x555152);
 securityBox('security chair seat',1.08,1.55,1.64,2.11,.43,.12,0x40353a,true);
 securityBox('security chair pedestal',1.30,1.77,1.42,1.89,0,.43,0x242529);
 securityBox('security chair back',1.08,2.02,1.64,2.13,.53,.52,0x40353a);
 for(let j=0;j<2;j++){
  const z=.4+j*.65;
  securityBox('staff locker',3.32,z,3.88,z+.59,0,2.13,0x373a3d,true);
  securityBox('locker door',3.30,z+.025,3.33,z+.565,.08,1.98,0x45474a);
  securityBox('locker latch',3.275,z+.43,3.30,z+.48,1.02,.13,0x6a6865);
 }
 securityBox('security bench',.30,2.62,.85,3.85,0,.45,0x443a35,true);
 securityBox('security bench cushion',.28,2.60,.87,3.87,.45,.11,0x4b3b40);
 securityBox('security wall lamp',2.30,.20,2.94,.28,2.21,.16,0x91806b);
 securityBox('security inner door',1.55,4.36,2.65,4.415,.025,2.13,0x111115);
 securityBox('security inner handle',2.43,4.32,2.57,4.36,1.01,.035,0x555358);
 security.atlasLabels=[{x:2.1,z:4.12,text:'EXIT'},{x:1.4,z:.8,text:'DESK'}];
 security.interacts.push({x0:1.43,x1:2.77,z0:3.30,z1:4.11,
  aim:[[2.1,1.37,4.355]],text:'F · OPEN DOOR',once:true,
  act:()=>api.enter(foyer,7.99,13.89,Math.PI)});
 // The door is flush on the foyer side of [6.85..9] x [13..13.22].
 // Nothing projects more than 5 cm into the walkway. No light, sign or
 // atlas marker; only the ordinary contextual prompt when aimed at it.
 const stealthDoor=wall(foyer,7.43,13.221,8.55,13.242,.025,2.13,0x0c0c0e,false);
 stealthDoor.name='bouncer room black door';
 for(const x of [7.417,8.55]){
  const seam=wall(foyer,x,13.242,x+.013,13.249,.025,2.142,0x202023,false);seam.name='bouncer door seam';
 }
 wall(foyer,7.417,13.242,8.563,13.249,2.155,.012,0x202023,false).name='bouncer door top seam';
 wall(foyer,8.34,13.244,8.383,13.263,.985,.12,0x1e1e21,false).name='bouncer door handle plate';
 wall(foyer,8.245,13.258,8.383,13.275,1.035,.025,0x39383c,false).name='bouncer door handle';
 foyer.interacts.push({x0:7.34,x1:8.64,z0:13.57,z1:14.52,
  aim:[[7.99,1.38,13.245],[8.31,1.05,13.27]],text:'F · OPEN DOOR',once:true,
  act:()=>api.enter(security,2.1,3.83,0)});
 // R163: Automaton Diner, two-sided Art Deco entrance. Preserve the
 // exact old leaf anchor for the A2 adapter; hide the opaque surround.
 const legacyDinerSurround=box(lot,14.25,3.23,17.75,3.39,0,3.3,0xd2b88e,false);
 legacyDinerSurround.visible=false;
 box(lot,14.65,3.40,17.35,3.52,0,2.85,0x28353b,false);
 const dinerPortal=new T.Group();dinerPortal.name='R163-AUTOMATON-DINER-PORTAL';lot.scene.add(dinerPortal);
 function dinerPart(parent,name,x,y,z,w,h,d,color,glass=false){
  const mat=new T.MeshBasicMaterial(glass?{color,transparent:true,opacity:.23,depthWrite:false,side:T.DoubleSide}:{color});
  const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);m.name=name;m.position.set(x,y,z);parent.add(m);return m;
 }
 // Frame only, not a solid rectangle. Both faces are finished. No colliders.
 for(const x of [14.55,17.45]){
  dinerPart(dinerPortal,'jamb',x,1.52,3.26,.20,3.04,.46,0x392c2b);
  dinerPart(dinerPortal,'jamb-brass-inlay',x,1.52,3.50,.075,3.04,.025,0xd1a45e);
  dinerPart(dinerPortal,'jamb-brass-inlay-interior',x,1.52,3.015,.075,3.04,.025,0xd1a45e);
 }
 dinerPart(dinerPortal,'door-lintel',16,3.02,3.26,3.12,.18,.46,0x392c2b);
 dinerPart(dinerPortal,'lintel-brass',16,3.02,3.505,3.12,.065,.025,0xd1a45e);
 dinerPart(dinerPortal,'lintel-brass-interior',16,3.02,3.015,3.12,.065,.025,0xd1a45e);
 dinerPart(dinerPortal,'flush-threshold',16,.012,3.24,2.68,.024,.48,0xb18a50);
 // Held-open glass double doors: preserve the existing unobstructed central
 // walk-through trigger and its arrival/exit poses; no new gameplay gate.
 const dinerLeaves=[];
 for(const side of [-1,1]){
  const leaf=new T.Group();leaf.name=side<0?'diner-open-left-door':'diner-open-right-door';
  leaf.position.set(16+side*1.23,0,3.36);leaf.rotation.y=side*Math.PI*0.49;dinerPortal.add(leaf);
  dinerLeaves.push({leaf,side});
  const dir=-side,w=1.23,c=dir*w/2;
  dinerPart(leaf,'solid-kick-panel',c,.34,0,w,.64,.085,0x253d40);
  dinerPart(leaf,'glass-pane',c,1.70,0,w-.12,1.98,.026,0x8ac0ba,true);
  for(const u of [0,dir*w])dinerPart(leaf,'door-stile',u,1.43,0,.085,2.78,.11,0x9f793f);
  for(const y of [.70,1.40,2.80])dinerPart(leaf,'door-rail',c,y,0,w,.075,.105,0xcba365);
  for(const z of [-.09,.09])dinerPart(leaf,'door-pull',dir*.94,1.17,z,.075,.34,.075,0xf2cc83);
 }
 // R163G: continuous, weather-operated doors, not a scene transition.
 const weatherBarrier=[14.65,17.35,3.30,3.42];
 let doorOpen=1, barrierActive=false, latchedOpen=true, entryNear=false;
 const dinerWeather=Object.freeze({
  contains(x,z){return (x>=4&&x<=21.4&&z>=-10.8&&z<=3.2)||(x>=9&&x<=18&&z>=-15.8&&z<=-10.8);},
  sheltered(x,z){return x>=4.22&&x<=21.18&&z>=-10.58&&z<3.2;},
  frame(dt,bad,x,z,guests=[],staff={}){
   const nearDoor=(a,b)=>Math.abs(a-16)<2.05&&Math.abs(b-3.36)<2.9;
   const near=nearDoor(x,z)||guests.some(g=>nearDoor(g.x,g.z));
   entryNear=near;
    if(staff.action==='close')latchedOpen=false;
    else if(staff.action==='open')latchedOpen=true;
    else if(!bad&&near)latchedOpen=true;
    // Cat can keep an already-open passage safe, but cannot open it.
    const target=latchedOpen||near||staff.escort||(staff.crossing&&doorOpen>=.82)?1:0;
   doorOpen=Math.max(0,Math.min(1,doorOpen+Math.sign(target-doorOpen)*Math.min(Math.abs(target-doorOpen),dt*2.5)));
   for(const {leaf,side} of dinerLeaves)leaf.rotation.y=side*Math.PI*.49*doorOpen;
   const block=doorOpen<.82;
   if(block&&!barrierActive){lot.solids.push(weatherBarrier);barrierActive=true;}
   if(!block&&barrierActive){const i=lot.solids.indexOf(weatherBarrier);if(i>=0)lot.solids.splice(i,1);barrierActive=false;}
  },
  openness(){return doorOpen;},entryOpportunity(){return entryNear;}
 });
 const dinerTheme={face:'#263d40',border:'#e4bb74',inner:'#9e7947',text:'#fff1d0',marquee:true};
 venueSign(lot.scene,'THE AUTOMATON DINER',16,3.77,3.56,5.55,.76,0,dinerTheme).name='diner-exterior-marquee';
 venueSign(lot.scene,'HOTEL ENTRANCE',16,3.25,3.56,2.95,.28,0,dinerTheme).name='diner-exterior-subtitle';
 venueSign(lot.scene,'EXIT',16,3.77,2.96,3.6,.76,Math.PI,{face:'#842f32',border:'#ffca95',inner:'#c4755a',text:'#fff6dc',marquee:true}).name='diner-interior-exit';
 venueSign(lot.scene,'HOTEL PARKING LOT',16,3.25,2.96,3.15,.28,Math.PI,dinerTheme).name='diner-interior-subtitle';
 const hotelAsset=hotel.mount(T,lot.scene,{position:{x:0,y:0,z:0},yaw:0});
 for(const b of hotelAsset.collisionLocal)
  lot.solids.push([b.minX,b.maxX,b.minZ,b.maxZ]);
 // Rewire exactly two ORIGINAL doors and add three host-owned level doors.
 // Existing jobs, old Big City, Edsel plant, arcade and saves stay as-is.
 clubDoor.go=function(){if(!api.vehicleOn())api.enter(foyer,7,16.40,.24);};
 clubExit.go=function(){api.enter(foyer,11.3,1.85,Math.PI);};
 lot.triggers.push({x0:14.65,x1:17.35,z0:3.54,z1:4.45,
  go:function(){if(!api.vehicleOn())api.enter(lot,16,2.55,0);}});
 foyer.triggers.push({x0:5.8,x1:8.2,z0:17,z1:18.2,
  go:function(){api.enter(lot,30,5.4,Math.PI);}});
 foyer.triggers.push({x0:9.62,x1:13.08,z0:.65,z1:1.55,
  go:function(){api.enter(club,32.1,18.4,0);}});
 foyer.r500Height=nav.groundHeight;
 active=Object.freeze({
  version:'R162D-doors-and-map',lobby:null,foyer,studio,testWing,security,lot,club,
  hotel:hotelAsset,stair:stairAsset,reception:null,dinerWeather,
  heightAt:function(level,x,z){return level===foyer?nav.groundHeight(x,z):0;},
  animate:function(level,t,x,z){if(level===studio)studio.animate(t,x,z);},
  inspect:function(){
   return {
    revision:'RECOVERY006',baseline:'v28.3.35',originalCityPreserved:true,
    modelIds:[hotel.id,stair.id],
    hotelFloors:hotelAsset.floors,hotelWindows:hotelAsset.windows,
    stairSteps:stairAsset.report.steps,stairNosings:stairAsset.report.nosings,
    stairMurals:stairAsset.report.graffitiWalls,
    receptionDetails:0,unusedReceptionRemoved:true,hotelGroundFloor:'THE AUTOMATON DINER',
    collisionRegistrations:{hotel:hotelAsset.collisionLocal.length,
      reception:0},
    legacyClubEntryRewired:clubDoor.go!=null,
    legacyClubExitRewired:clubExit.go!=null,
    originalClubVIPStillClosed:club.interacts.some(a=>a.text==='UPSTAIRS · VIP LOUNGE · CLOSED FOR NOW'),
    originalClubScene:club.name,
    noNativeUpdateTouched:true
   };
  }
 });
 return active;
}
scope.ConveyorRecovery=Object.freeze({
 install,version:'RECOVERY006',inspect:function(){return active?active.inspect():{installed:false}},
 groundHeight:function(level,x,z){return active?active.heightAt(level,x,z):0;}
});
})(typeof window!=='undefined'?window:globalThis);
