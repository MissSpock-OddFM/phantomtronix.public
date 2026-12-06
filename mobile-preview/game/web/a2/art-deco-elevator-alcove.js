/* R163F — 23 floors and three basements; boardable Art Deco lifts. Access is checked only at cabin buttons.
 * No keys issued or upper-floor destinations constructed.
 * Shared original Riverfront world.
 */
(function(scope){
'use strict';
const ID='art-deco-elevator-alcove',VERSION='0.4.1';
const DEFAULT_POSITION=Object.freeze({x:17,y:0,z:-3.2});
const ENVELOPE=Object.freeze({width:4.13,depth:5.16,height:4.22});
const FLOORS=Object.freeze([-3,-2,-1,...Array.from({length:23},(_,i)=>i+1)]);
const LOBBY=FLOORS.indexOf(1);
const floorLabel=n=>n<0?'B'+(-n):String(n);
const FONT={
 '0':['111','101','101','101','111'],'1':['010','110','010','010','111'],'2':['111','001','111','100','111'],'3':['111','001','111','001','111'],'4':['101','101','111','001','001'],'5':['111','100','111','001','111'],'6':['111','100','111','101','111'],'7':['111','001','010','010','010'],'8':['111','101','111','101','111'],'9':['111','101','111','001','111'],
 B:['110','101','110','101','110'],K:['101','101','110','101','101'],E:['111','100','110','100','111'],Y:['101','101','010','010','010'],R:['110','101','110','101','101'],Q:['111','101','101','111','001'],U:['101','101','101','101','111'],I:['111','010','010','010','111'],D:['110','101','101','101','110'],' ':['000','000','000','000','000']};
const BAY_CENTRES=Object.freeze([1.30,3.78]);
const MATERIALS=Object.freeze({
 bronze:0x9b713d,brass:0xefc776,walnut:0x412923,
 steel:0x4e514e,stone:0xbaa891,marble:0x24282c,
 cream:0xe6d2a8,light:0xffe7a8,burgundy:0x561b31
});
function fail(t){throw Error(ID+' '+t);}
function checkPoint(p){if(!p||!['x','y','z'].every(k=>Number.isFinite(p[k])))fail('invalid position');}
function create(THREE){
 if(!THREE?.Group||!THREE?.Mesh||!THREE?.BoxGeometry||!THREE?.MeshLambertMaterial)
  fail('missing THREE geometry contract');
 const root=new THREE.Group();root.name='THE AUTOMATON DINER — COMPACT ART DECO ELEVATOR ALCOVE';
 const mats={};
 for(const [name,color] of Object.entries(MATERIALS)){
  mats[name]=new THREE.MeshLambertMaterial({
   color,emissive:name==='light'?0x6b4a20:0x000000,
   emissiveIntensity:name==='light'?.7:0
  });
 }
 const boxes=[], controls=[], colliders=[];
 const FRONT=2.02, BACK=4.05;
 function collider(x0,x1,z0,z1){const r=[x0,x1,z0,z1];colliders.push(r);return r;}
 function box(role,x,z,w,d,bottom,height,mat,rot=0){
  if(![x,z,w,d,bottom,height,rot].every(Number.isFinite)||w<=0||d<=0||height<=0)
   fail('invalid box '+role);
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,height,d),mats[mat]);
  m.position.set(x,bottom+height/2,z);
  m.rotation.y=rot;
  m.name=role;
  m.userData={prefab:ID,role};
  root.add(m);
  boxes.push(Object.freeze({
   role,material:mat,x,z,w,d,y0:bottom,y1:bottom+height,rotationY:rot
  }));
  return m;
 }
 // Footprint is a shallow architectural furnishing at the EAST party wall,
 // X world 17..21.13. Existing hotel public entrance stays X16 and fully open.
 box('border-left',.20,2.58,.12,4.79,0,.022,'brass');
 box('border-right',3.29,2.58,.12,4.79,0,.022,'brass');
 box('floor-front-rail',1.75,.18,3.23,.12,0,.022,'brass');
 box('floor-back-rail',1.75,4.98,3.23,.12,0,.022,'brass');
 box('floor-center-marble',1.75,2.58,2.98,4.52,0,.018,'marble');
 // Geometric stepped medallion: thin inlays don't create walk barriers.
 for(let i=0;i<5;i++){
  const a=2.58+(i-2)*.46;
  box('floor-chevron',.9,a,.91,.045,.018,.022,'brass',Math.PI/7);
  box('floor-chevron',2.6,a,.91,.045,.018,.022,'brass',-Math.PI/7);
 }
 // Framed ceiling coffer: all geometry remains BELOW existing diner ceiling.
 box('soffit-cream',1.96,2.59,3.91,5.07,4.065,.13,'cream');
 for(const z of [.21,4.95])box('ceiling-cross-crown',1.96,z,3.89,.12,4.02,.17,'bronze');
 for(const x of [.14,3.95])box('ceiling-side-crown',x,2.59,.12,5.02,4.02,.17,'brass');
 box('ceiling-inset',2,2.59,3.54,4.66,4.015,.022,'walnut');
 box('ceiling-chevron-a',2,2.59,2.68,.072,3.988,.03,'brass',Math.PI/7);
 box('ceiling-chevron-b',2,2.59,2.68,.072,3.988,.03,'brass',-Math.PI/7);
 // The original 4.13-deep alcove contains two full walk-in cars. Move the
 // decorative door fronts forward within that envelope; the east party wall
 // and adjacent nightclub remain untouched. Cabins are 2.03 units deep.
 for(const [a,b] of [[.08,.48],[2.12,2.96],[4.60,5.08]]){
  box('lift-front-wall',FRONT-.09,(a+b)/2,.24,b-a,0,4.0,'walnut');
  collider(FRONT-.21,FRONT+.03,a,b);
 }
 for(const [bay,centre] of BAY_CENTRES.entries()){
  const x=FRONT;
  const leaves=[];
  // The door leaves and ribs slide together into the side pockets.
  for(const side of [-1,1]){
   const offset=side*.365,parts=[];
   parts.push(box('elevator-sliding-leaf',x-.042,centre+offset,.055,.73,.11,2.72,'steel'));
   for(const rib of [-.24,.24])parts.push(box('vertical-bronze-rib',x-.078,centre+offset+rib,.028,.022,.20,2.43,'bronze'));
   const base=parts.map(m=>m.position.z);
   const rect=collider(x-.085,x+.025,centre+offset-.365,centre+offset+.365);
   leaves.push({side,parts,base,rect,offset});
  }
  for(const side of [-1,1]){
   const z=centre+side*.82;
   box('recessed-jamb',x-.065,z,.095,.09,0,3.21,'burgundy');
   box('stepped-brass-jamb',x-.105,z,.07,.049,.025,3.17,'brass');
   // Solid cabin sides align with the interior of the jambs.
   box('cabin-side-wall',(x+BACK)/2,centre+side*.91,BACK-x,.12,0,2.91,'walnut');
   box('cabin-side-brass-rail',(x+BACK)/2,centre+side*.835,BACK-x-.15,.035,.92,.055,'brass');
   collider(x-.12,BACK+.07,centre+side*.91-.06,centre+side*.91+.06);
  }
  box('cabin-rear-wall',BACK,centre,.12,1.94,0,2.91,'walnut');
  collider(BACK-.06,BACK+.06,centre-.97,centre+.97);
  box('cabin-floor',(x+BACK)/2,centre,BACK-x,1.72,.018,.022,'marble');
  box('cabin-ceiling',(x+BACK)/2,centre,BACK-x,1.84,2.91,.10,'cream');
  box('cabin-ceiling-light',(x+BACK)/2,centre,.75,.70,2.86,.035,'light');
  const cabinLight=new THREE.PointLight(0xffdfae,1.1,3.5);
  cabinLight.position.set(3.2,2.64,centre);root.add(cabinLight);
  box('cabin-rear-brass-rail',BACK-.09,centre,.04,1.63,.93,.055,'brass');
  box('bevelled-crown',x-.095,centre,.14,1.90,2.89,.17,'bronze');
  box('gold-crown',x-.124,centre,.11,1.72,3.04,.075,'brass');
  box('architrave-keystone',x-.17,centre,.10,.15,3.08,.32,'cream');
  box('lift-header-infill',x+.10,centre,.24,1.64,3.22,.78,'walnut');
  function lamp(role,z,y,w,h,off,on,px=x-.255){
   const mat=new THREE.MeshBasicMaterial({color:off});
   const mesh=new THREE.Mesh(new THREE.BoxGeometry(.035,h,w),mat);
   mesh.position.set(px,y,z);mesh.name=role;root.add(mesh);
   return {mesh,set(active){mat.color.setHex(active?on:off);}};
  }
  box('indicator-brass-frame',x-.17,centre,.10,1.08,3.21,.36,'brass');
  box('indicator-black-face',x-.235,centre,.035,1.00,3.245,.29,'walnut');
  // World-space glyphs: no canvas, external textures, or HUD elements.
  function lettering(role,text,z,y,pixel,px,color,dynamic=false){
   if(!dynamic){
    const shapes=[];
    for(let c=0;c<text.length;c++)for(let row=0;row<5;row++)for(let col=0;col<3;col++){
     if(FONT[text[c]][row][col]!=='1')continue;
     const u=(4*c+col-(4*text.length-2)/2)*pixel,v=(2-row)*pixel,r=pixel*.43;
     const shape=new THREE.Shape();shape.moveTo(u-r,v-r);shape.lineTo(u+r,v-r);shape.lineTo(u+r,v+r);shape.lineTo(u-r,v+r);shape.closePath();shapes.push(shape);
    }
    const mesh=new THREE.Mesh(new THREE.ShapeGeometry(shapes),new THREE.MeshBasicMaterial({color}));
    mesh.name=role+'-engraved';mesh.position.set(px-.018,y,z);mesh.rotation.y=-Math.PI/2;root.add(mesh);return;
   }
   const chars=[];
   for(let c=0;c<text.length;c++){
    const grid=[];
    for(let row=0;row<5;row++)for(let col=0;col<3;col++){
     const on=FONT[text[c]][row][col]==='1';
     if(!dynamic&&!on)continue;
     const dot=lamp(role+'-'+c+'-'+row+'-'+col,z+(4*c+col-(4*text.length-2)/2)*pixel,y+(2-row)*pixel,pixel*.86,pixel*.86,0x302a20,color,px);
     dot.set(on);grid.push({row,col,dot});
    }
    chars.push(grid);
   }
   return {set(value){value=value.padStart(chars.length,' ');chars.forEach((g,c)=>g.forEach(({row,col,dot})=>dot.set(FONT[value[c]][row][col]==='1')));}};
  }
  const positions=lettering('car-position-digit','  ',centre,3.38,.038,x-.275,0xffd66f,true);
  function arrow(z,up){
   const pixels=[[0,1],[-1,0],[0,0],[1,0],[0,-1],[0,-2]];
   return pixels.map(([dx,dy])=>lamp(up?'direction-up':'direction-down',z+dx*.04,3.39+(up?dy:-dy)*.04,.034,.034,0x302a20,0xffd66f));
  }
  const up=arrow(centre-.39,true),down=arrow(centre+.39,false);
  const panelZ=centre+(bay===0?-1.03:1.03);
  box('call-station-brass-plate',x-.16,panelZ,.10,.27,1.14,.36,'brass');
  box('call-station-dark-inset',x-.225,panelZ,.035,.21,1.18,.28,'walnut');
  const button=lamp('call-button',panelZ,1.32,.115,.115,0x8e7440,0xffdf88);
  // A numbered, physical car panel. No key restriction on the lobby call.
  const panelX=3.88;
  box('cabin-panel-brass-frame',panelX+.05,centre,.10,.95,.77,1.66,'brass');
  box('cabin-panel-dark-face',panelX,centre,.04,.89,.81,1.58,'walnut');
  const buttons=[];
  // Four columns, seven rows (top pair centered), basement levels at the bottom. Every floor has
  // its own physical button and hit region; there is no 13th-floor omission.
  for(const [i,n] of FLOORS.entries()){
   const row=Math.floor(i/4), rowCount=Math.min(4,FLOORS.length-row*4);
   const z=centre+((i%4)-(rowCount-1)/2)*.205,y=1.25+row*.166;
   const light=lamp('cabin-floor-button-'+floorLabel(n),z,y,.182,.144,0x665238,0xd4a15b,panelX-.04);
   lettering('floor-digit-'+floorLabel(n),floorLabel(n),z,y,.021,panelX-.067,0xffedc4);
   buttons.push({n,z,y,light});
  }
  box('cabin-key-slot-rim',panelX-.035,centre-.125,.065,.13,.86,.15,'brass');
  lamp('cabin-key-slot',centre-.125,.935,.028,.092,0x171719,0x171719,panelX-.078);
  const denied=lamp('cabin-key-required-lamp',centre+.13,.935,.15,.085,0x381c1c,0xff2929,panelX-.075);
  lettering('cabin-key-required-label','KEY REQUIRED',centre,1.105,.0175,panelX-.067,0xffedc4);
  controls.push({bay,centre,panelZ,positions,up,down,button,denied,buttons,leaves,panelX,
   state:'idle',floor:bay?10:5.8,dir:bay?-1:1,open:0,wait:0,deniedUntil:-1,deniedAt:-1,pressed:0});
 }
 // Wall pilasters and sconces create an intimate, NOT grand reception setting.
 for(const z of [.12,2.55,5.03]){
  box('east-wall-pilaster',1.945,z,.15,.14,.12,3.43,'bronze');
  box('east-wall-pilaster-inlay',1.830,z,.042,.059,.25,3.10,'brass');
 }
 for(const z of [.19,2.55,4.97]){
  box('deco-wall-sconce',1.715,z,.11,.15,2.42,.39,'cream');
  box('sconce-gold-tip',1.651,z,.085,.19,2.77,.075,'brass');
  box('sconce-illuminated-facet',1.622,z,.048,.12,2.57,.19,'light');
 }
 if(THREE.PointLight){
  const light=new THREE.PointLight(0xffd6a2,.85,8);
  light.position.set(1.1,3.2,2.6);light.name='warm-art-deco-alcove-light';root.add(light);
 }
 // Independent idle traffic, on-demand arrival, real sliding doors. No
 // elevator trip can leave the lobby until an actual key system exists.
 let now=0,last=null;
 function inside(x,z){const c=controls.find(c=>x>FRONT+.20&&x<BACK&&Math.abs(z-c.centre)<.81);return c?c.bay:null;}
 function doorwayOccupied(c,x,z){return x>FRONT-.48&&x<BACK+.12&&Math.abs(z-c.centre)<1.02;}
 function setDoor(c,amount){
  c.open=Math.max(0,Math.min(1,amount));
  for(const leaf of c.leaves){const dz=leaf.side*.75*c.open;
   leaf.parts.forEach((m,i)=>{m.position.z=leaf.base[i]+dz;});
   leaf.rect[2]=c.centre+leaf.offset-.365+dz;leaf.rect[3]=c.centre+leaf.offset+.365+dz;
  }
 }
 function frame(t,x=Infinity,z=Infinity,onArrival){
  if(!Number.isFinite(t))return;
  const dt=last===null?0:Math.max(0,Math.min(.10,t-last));last=t;now=t;
  for(const c of controls){
   const occupied=doorwayOccupied(c,x,z);let direction=0;
   if(c.state==='idle'){
    c.floor+=c.dir*dt*1.35;
    if(c.floor>=FLOORS.length-1){c.floor=FLOORS.length-1;c.dir=-1;}else if(c.floor<=0){c.floor=0;c.dir=1;}
    direction=c.dir;
   }else if(c.state==='called'){
    if(c.floor>LOBBY){c.floor=Math.max(LOBBY,c.floor-dt*2.7);direction=-1;}else if(c.floor<LOBBY){c.floor=Math.min(LOBBY,c.floor+dt*2.7);direction=1;}
    c.wait-=dt;
    if(c.floor===LOBBY&&c.wait<=0){c.state='opening';if(onArrival)onArrival(c.bay);}
   }else if(c.state==='opening'){
    setDoor(c,c.open+dt/1.1);if(c.open===1){c.state='open';c.wait=5;}
   }else if(c.state==='open'){
    if(occupied)c.wait=5;else c.wait-=dt;
    if(c.wait<=0)c.state='closing';
   }else if(c.state==='closing'){
    if(occupied)c.state='opening';else{setDoor(c,c.open-dt/1.1);if(c.open===0){c.state='idle';c.dir=1;}}
   }
   const shown=floorLabel(FLOORS[Math.round(c.floor)]);if(c.shown!==shown){c.positions.set(shown);c.shown=shown;}
   c.up.forEach(p=>p.set(direction>0));c.down.forEach(p=>p.set(direction<0));
   c.button.set(c.state==='called'||c.state==='opening');
   const denied=now<c.deniedUntil;
   c.denied.set(denied&&Math.floor((now-c.deniedAt)*5)%2===0);
   c.buttons.forEach(b=>b.light.set(denied&&b.n===c.pressed));
  }
 }
 function target(x,z){
  if(x<.55||x>FRONT-.15)return null;
  const c=controls.find(c=>Math.abs(z-c.centre)<1.04||Math.abs(z-c.panelZ)<.30);
  return c?c.bay:null;
 }
 function call(bay){
  const c=controls[bay];if(!c)return false;
  if(c.state==='idle'){c.state='called';c.wait=.9;c.button.set(true);}
  else if(c.state==='closing')c.state='opening';else if(c.state==='open')c.wait=5;
  return true;
 }
 function press(x,z,n){
  const bay=inside(x,z),c=controls[bay];
  if(bay===null||!c||!c.buttons.some(b=>b.n===n))return false;
  c.pressed=n;c.deniedAt=now;c.deniedUntil=now+3;c.denied.set(true);
  c.buttons.forEach(b=>b.light.set(b.n===n));return true;
 }
 function rayButton(x,z,origin,direction){
  const bay=inside(x,z),c=controls[bay];if(bay===null||!c||direction.x<=.001)return null;
  const d=(c.panelX-.065-origin.x)/direction.x;if(d<0||d>3)return null;
  const y=origin.y+d*direction.y,hitZ=origin.z+d*direction.z;
  const hit=c.buttons.find(b=>Math.abs(b.y-y)<.072&&Math.abs(b.z-hitZ)<.091);
  return hit?hit.n:null;
 }
 const report=Object.freeze({id:ID,version:VERSION,restrictedElevators:2,callStations:2,animatedIndicators:true,
  boardableCabins:2,interiorFloorButtons:2*FLOORS.length,floorsPerCar:FLOORS.length,floorLabels:Object.freeze(FLOORS.map(floorLabel)),accessRequiresKey:true,keysIssued:0,upperDestinationsImplemented:false,
  hostCollisionRegistrations:colliders.length,hostTriggerRegistrations:0,oldReceptionLobbyUsed:false,windowCountOwned:0,
  pieces:boxes.length,worldSceneOnly:true});
 frame(0);
 return {group:root,boxes:Object.freeze(boxes),colliders,report,frame,target,call,inside,press,rayButton,
  state:()=>controls.map(c=>({state:c.state,floor:c.floor,open:c.open,deniedUntil:c.deniedUntil}))};
}
const MODEL=Object.freeze({
 id:ID,version:VERSION,format:'procedural-threejs',
 defaultPosition:DEFAULT_POSITION,envelope:ENVELOPE,
 elevatorBayCentres:BAY_CENTRES,floors:FLOORS,
 collisionLocal:Object.freeze([]),triggersLocal:Object.freeze([]),
 create,
 mount(THREE,scene,opts={}){
  if(!scene||typeof scene.add!=='function'||typeof scene.remove!=='function')
   fail('missing shared host scene');
  const pos=opts.position||DEFAULT_POSITION,yaw=opts.yaw===undefined?0:opts.yaw;
  checkPoint(pos);if(!Number.isFinite(yaw))fail('invalid yaw');
  const made=create(THREE);
  made.group.position.set(pos.x,pos.y,pos.z);made.group.rotation.y=yaw;
  scene.add(made.group);
  // The live host uses yaw=0. Colliders are registered by reference and
  // updated as the leaves slide; the surrounding room remains unchanged.
  const solids=opts.solids;
  if(solids&&(!Array.isArray(solids)||yaw!==0))fail('collision host requires zero yaw');
  const owned=made.colliders.map(r=>[r[0]+pos.x,r[1]+pos.x,r[2]+pos.z,r[3]+pos.z]);
  if(solids)solids.push(...owned);
  const local=(x,z)=>{const dx=x-pos.x,dz=z-pos.z;return [Math.cos(yaw)*dx-Math.sin(yaw)*dz,Math.sin(yaw)*dx+Math.cos(yaw)*dz];};
  function sync(){made.colliders.forEach((r,i)=>{owned[i][0]=r[0]+pos.x;owned[i][1]=r[1]+pos.x;owned[i][2]=r[2]+pos.z;owned[i][3]=r[3]+pos.z;});}
  let connected=true;
  return Object.freeze({
   id:ID,version:VERSION,group:made.group,boxes:made.boxes,report:made.report,
   frame(t,x,z,onArrival){if(connected){const p=local(x,z);made.frame(t,...p,onArrival);sync();}},
   target(x,z){return connected?made.target(...local(x,z)):null;},
   inside(x,z){return connected?made.inside(...local(x,z)):null;},
   call(bay){return connected&&made.call(bay);},
   press(x,z,n){return connected&&made.press(...local(x,z),n);},
   rayButton(x,z,origin,direction){if(!connected)return null;const p=local(origin.x,origin.z);const d=local(direction.x+pos.x,direction.z+pos.z);return made.rayButton(...local(x,z),{x:p[0],y:origin.y-pos.y,z:p[1]},{x:d[0],y:direction.y,z:d[1]});},
   state(){return made.state();},
   inspect(){
    return Object.freeze({
     ...made.report,attached:connected&&made.group.parent===scene,
     parentSceneRetained:made.group.parent===scene,
     sceneAddedGroups:connected?1:0
    });
   },
   unmount(){
    if(!connected)return false;
    if(solids)for(const r of owned){const i=solids.indexOf(r);if(i>=0)solids.splice(i,1);}
    scene.remove(made.group);connected=false;return true;
   }
  });
 }
});
if(typeof module==='object'&&module.exports)module.exports=MODEL;
if(scope){scope.ConveyorModels=scope.ConveyorModels||{};scope.ConveyorModels.artDecoElevatorAlcove=MODEL;}
})(typeof globalThis==='object'?globalThis:this);
