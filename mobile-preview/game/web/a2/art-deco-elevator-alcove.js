/* MISS SPOCK A2.004 — The Automaton Diner, two decorative elevator bays.
 * Independent late-1920s/1930s-inspired Art Deco prefab. No actual elevators,
 * lifts, controls, new scene, triggers, collision ownership or game logic.
 * Shared original Riverfront world. Never install unsigned preview.
 */
(function(scope){
'use strict';
const ID='art-deco-elevator-alcove',VERSION='0.1.0';
const DEFAULT_POSITION=Object.freeze({x:17,y:0,z:-3.2});
const ENVELOPE=Object.freeze({width:4.13,depth:5.16,height:4.22});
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
 const boxes=[];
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
 // Two nonfunctional lifts, mounted on existing east partition at X~21.08.
 // Closed doors must never acquire .go, Interact, registration or elevator logic.
 for(const [bay,centre] of BAY_CENTRES.entries()){
  const x=4.015;
  box('elevator-door-back',x,centre,.048,1.63,.11,2.78,'steel');
  for(const offset of [-.365,.365]){
   box('elevator-closed-leaf',x-.042,centre+offset,.035,.714,.11,2.72,'steel');
   for(const rib of [-.24,.24])
    box('vertical-bronze-rib',x-.068,centre+offset+rib,.028,.022,.20,2.43,'bronze');
  }
  box('elevator-centre-seam',x-.075,centre,.029,.024,.12,2.72,'walnut');
  for(const side of [-1,1]){
   const z=centre+side*.82;
   box('recessed-jamb',x-.065,z,.095,.09,0,3.21,'burgundy');
   box('stepped-brass-jamb',x-.105,z,.07,.049,.025,3.17,'brass');
  }
  box('bevelled-crown',x-.095,centre,.14,1.90,2.89,.17,'bronze');
  box('gold-crown',x-.124,centre,.11,1.72,3.04,.075,'brass');
  box('architrave-keystone',x-.17,centre,.10,.15,3.08,.32,'cream');
  // Mechanical-era brass floor indicator: purely ornamental fan motif.
  box('indicator-plaque',x-.144,centre,.09,.67,3.30,.36,'walnut');
  for(let k=0;k<5;k++){
   const t=(k-2)*.26;
   box('indicator-fan-spoke',x-.2,centre+t*.5,.06,.035,3.47+Math.cos(t*2)*.09,.1,'brass');
  }
  box('indicator-light',x-.21,centre,.052,.12,3.36,.11,'light');
  // Distinct names only: no script handles, buttons, or motion.
  root.userData['ornamentalElevator'+(bay+1)]=true;
 }
 // Wall pilasters and sconces create an intimate, NOT grand reception setting.
 for(const z of [.12,2.55,5.03]){
  box('east-wall-pilaster',3.94,z,.15,.14,.12,3.43,'bronze');
  box('east-wall-pilaster-inlay',3.825,z,.042,.059,.25,3.10,'brass');
 }
 for(const z of [.19,2.55,4.97]){
  box('deco-wall-sconce',3.71,z,.11,.15,2.42,.39,'cream');
  box('sconce-gold-tip',3.646,z,.085,.19,2.77,.075,'brass');
  box('sconce-illuminated-facet',3.617,z,.048,.12,2.57,.19,'light');
 }
 if(THREE.PointLight){
  const light=new THREE.PointLight(0xffd6a2,.85,8);
  light.position.set(2.7,3.2,2.6);light.name='warm-art-deco-alcove-light';root.add(light);
 }
 const report=Object.freeze({
  id:ID,version:VERSION,decorativeElevators:2,nonFunctional:true,
  wallDecorOnly:true,hostCollisionRegistrations:0,hostTriggerRegistrations:0,
  oldReceptionLobbyUsed:false,windowCountOwned:0,
  pieces:boxes.length,worldSceneOnly:true
 });
 return {group:root,boxes:Object.freeze(boxes),report};
}
const MODEL=Object.freeze({
 id:ID,version:VERSION,format:'procedural-threejs',
 defaultPosition:DEFAULT_POSITION,envelope:ENVELOPE,
 elevatorBayCentres:BAY_CENTRES,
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
  let connected=true;
  return Object.freeze({
   id:ID,version:VERSION,group:made.group,
   boxes:made.boxes,report:made.report,
   inspect(){
    return Object.freeze({
     ...made.report,attached:connected&&made.group.parent===scene,
     parentSceneRetained:made.group.parent===scene,
     sceneAddedGroups:connected?1:0
    });
   },
   unmount(){
    if(!connected)return false;
    scene.remove(made.group);connected=false;return true;
   }
  });
 }
});
if(typeof module==='object'&&module.exports)module.exports=MODEL;
if(scope){scope.ConveyorModels=scope.ConveyorModels||{};scope.ConveyorModels.artDecoElevatorAlcove=MODEL;}
})(typeof globalThis==='object'?globalThis:this);
