/* MISS SPOCK A2.001 — prototype geometry, NOT a production integration.
 * Live outside view must use the original lot.scene. No fake scenery.
 * Never change the host's collisions, existing facade, triggers or saves here.
 */
(function(scope) {
'use strict';
const id='hotel-diner-window-shell',version='0.1.0';
const W=17.4,D=14,H=4.45;
const front=[
 {id:'river-front-one',a:2.1,b:3.9,lo:1.05,hi:3.05},
 {id:'river-front-two',a:8.1,b:9.9,lo:1.05,hi:3.05},
 {id:'hotel-door',a:10.65,b:13.35,lo:0,hi:2.95}
];
const west=[2.8,6.3,9.8].map((z,i)=>({id:'river-west-'+(i+1),a:z-.88,b:z+.88,lo:1.0,hi:3.04}));
const collisionLocal=[
 [0,.22,0,D],[W-.22,W,0,D],[0,W,0,.22],
 [0,10.65,D-.22,D+.03],[13.35,W,D-.22,D+.03]
];
function checkPosition(p) {
 if(!p||!['x','y','z'].every(k=>Number.isFinite(p[k])))throw Error(id+' invalid position');
}
function panels(length, openings, side) {
 const sorted=[...new Set([0,length,...openings.flatMap(x=>[x.a,x.b])])].sort((a,b)=>a-b);
 const result=[];
 for(let i=0;i<sorted.length-1;i++){
  const a=sorted[i],b=sorted[i+1],middle=(a+b)/2;
  const near=openings.filter(o=>middle>o.a&&middle<o.b);
  const ys=[...new Set([0,H,...near.flatMap(o=>[o.lo,o.hi])])].sort((a,b)=>a-b);
  for(let j=0;j<ys.length-1;j++){
   const lo=ys[j],hi=ys[j+1],m=(lo+hi)/2;
   if(near.some(o=>m>o.lo&&m<o.hi))continue;
   if(b-a>1e-7&&hi-lo>1e-7)result.push({side,a,b,lo,hi});
  }
 }
 return result;
}
const frontPanels=panels(W,front,'front'),westPanels=panels(D,west,'west');
const freezeArray=a=>Object.freeze(a.map(x=>Object.freeze(x)));
const apFront=freezeArray(front),apWest=freezeArray(west),apColliders=freezeArray(collisionLocal);
function create(THREE){
 if(!THREE||!THREE.Group||!THREE.Mesh||!THREE.BoxGeometry||!THREE.MeshLambertMaterial)
  throw Error(id+' needs Three.js');
 const group=new THREE.Group();group.name='AUTOMATON DINER — A2 WINDOW SHELL PROTOTYPE';
 const material={
  wall:new THREE.MeshLambertMaterial({color:0xd8c6ac}),
  brass:new THREE.MeshLambertMaterial({color:0xc6a15d}),
  walnut:new THREE.MeshLambertMaterial({color:0x442724}),
  terrazzo:new THREE.MeshLambertMaterial({color:0xb8ac9e})
 };
 const records=[];
 function box(role,x,z,w,d,lo,h,mat){
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material[mat]);
  mesh.position.set(x,lo+h/2,z);mesh.userData={role};
  group.add(mesh);records.push({role,x,z,w,d,lo,hi:lo+h});
 }
 // Panels are segmented around holes. NO opaque window panes.
 for(const p of frontPanels)box('front-wall',(p.a+p.b)/2,D-.11,p.b-p.a,.22,p.lo,p.hi-p.lo,'wall');
 for(const p of westPanels)box('west-wall',.11,(p.a+p.b)/2,.22,p.b-p.a,p.lo,p.hi-p.lo,'wall');
 box('rear-wall',W/2,.11,W,.22,0,H,'wall');
 box('east-wall',W-.11,D/2,.22,D,0,H,'walnut');
 box('floor-terrazzo',W/2,D/2,W-.44,D-.44,-.12,.12,'terrazzo');
 box('ceiling',W/2,D/2,W-.44,D-.44,4.35,.1,'wall');
 function frame(p,side){
  const t=.06,a=p.a,b=p.b;
  if(side==='front'){
   box('brass-frame',a,D-.11,t,.07,p.lo,p.hi-p.lo,'brass');
   box('brass-frame',b,D-.11,t,.07,p.lo,p.hi-p.lo,'brass');
   box('brass-frame',(a+b)/2,D-.11,b-a,.07,p.hi,t,'brass');
   if(p.lo)box('brass-sill',(a+b)/2,D-.11,b-a,.12,p.lo-t,t,'brass');
  }else{
   box('brass-frame',.11,a,.07,t,p.lo,p.hi-p.lo,'brass');
   box('brass-frame',.11,b,.07,t,p.lo,p.hi-p.lo,'brass');
   box('brass-frame',.11,(a+b)/2,.07,b-a,p.hi,t,'brass');
   box('brass-sill',.11,(a+b)/2,.12,b-a,p.lo-t,t,'brass');
  }
 }
 front.forEach(o=>frame(o,'front'));west.forEach(o=>frame(o,'west'));
 // R163G: weather-sealed transparent glazing in the five existing apertures.
 const glass=new THREE.MeshBasicMaterial({color:0xb8d5d9,transparent:true,opacity:.08,depthWrite:false,side:THREE.DoubleSide});
 for(const [side,openings] of [['front',front.filter(o=>o.id!=='hotel-door')],['west',west]])for(const o of openings){
  const m=new THREE.Mesh(new THREE.BoxGeometry(side==='front'?o.b-o.a:.018,o.hi-o.lo,side==='front'?.018:o.b-o.a),glass);
  m.name='diner-weather-window-'+o.id;m.position.set(side==='front'?(o.a+o.b)/2:.11,(o.lo+o.hi)/2,side==='front'?D-.11:(o.a+o.b)/2);group.add(m);
 }
 if(THREE.PointLight){
  for(const x of [5,12]){const lamp=new THREE.PointLight(0xffd7b2,.65,10);lamp.position.set(x,3.7,7);group.add(lamp);}
 }
 return {group,records,windows:5,doorOpenings:1};
}
function aperturesWorld(position,yaw=0){
 checkPosition(position);
 if(!Number.isFinite(yaw))throw Error(id+' invalid yaw');
 const c=Math.cos(yaw),s=Math.sin(yaw);
 function point(x,z){return {x:position.x+x*c+z*s,z:position.z-x*s+z*c};}
 return Object.freeze([
 ...front.filter(o=>o.id!=='hotel-door').map(o=>Object.freeze({id:o.id,side:'front',...point((o.a+o.b)/2,D),sill:o.lo,top:o.hi})),
 ...west.map(o=>Object.freeze({id:o.id,side:'west',...point(0,(o.a+o.b)/2),sill:o.lo,top:o.hi}))
 ]);
}
function inspectHost(lot){
 if(!lot||!lot.scene||!Array.isArray(lot.solids)||!Array.isArray(lot.triggers))
  throw Error(id+' original Riverfront lot required');
 const legacy=lot.solids.some(r=>Array.isArray(r)&&r.length===4&&r.every((v,i)=>Math.abs(v-[3.9,28.8,-1,3.2][i])<1e-6));
 const clubDoor=lot.triggers.some(t=>t.x0===28.8&&t.x1===31.2&&t.z0===-1&&t.z1===3.4);
 return Object.freeze({
  outdoorScene:lot.scene,originalClubDoor:clubDoor,legacyFacadeCollision:legacy,
  originalFacadeVisualRequiresReconciliation:true,
  playerWalkthroughReady:false,hostWrites:0
 });
}
const model=Object.freeze({
 id,version,format:'procedural-threejs',
 recommendedOrigin:Object.freeze({x:4,y:0,z:-10.8}),
 dimensions:Object.freeze({width:W,depth:D,height:H}),
 frontOpenings:apFront,westOpenings:apWest,
 collisionLocal:apColliders,frontPanels:freezeArray(frontPanels),westPanels:freezeArray(westPanels),
 create,aperturesWorld,inspectHost,
 mount(THREE,scene,opts={}){
  if(!scene||typeof scene.add!=='function'||typeof scene.remove!=='function')
   throw Error(id+' needs host scene');
  const position=opts.position||{x:4,y:0,z:-10.8},yaw=opts.yaw===undefined?0:opts.yaw;
  checkPosition(position);if(!Number.isFinite(yaw))throw Error(id+' invalid yaw');
  const made=create(THREE);
  made.group.position.set(position.x,position.y,position.z);made.group.rotation.y=yaw;
  scene.add(made.group);
  let attached=true;
  return Object.freeze({
   modelId:id,group:made.group,records:made.records,
   windowsWorld:aperturesWorld(position,yaw),collisionLocal:apColliders,
   unmount(){if(!attached)return false;scene.remove(made.group);attached=false;return true;}
  });
 }
});
if(typeof module==='object'&&module.exports)module.exports=model;
if(scope){scope.ConveyorModels=scope.ConveyorModels||{};scope.ConveyorModels.hotelDinerWindowShell=model;}
})(typeof globalThis==='object'?globalThis:this);
