/* MISS SPOCK A2.006 — original 1.0 club, compact coat room FIRST PASS.
 * Reuses original FOYER scene. Original graffiti, stair geometry, club door,
 * exits, jobs, hotel and signed update system remain unchanged.
 */
(function(scope){
'use strict';
const ID='city-club-compact-coat-room',VERSION='0.1.0';
const FINISHES=Object.freeze({
 black:0x181719,iron:0x343339,wood:0x3b2528,
 walnut:0x4f352a,burgundy:0x532b3c,velvet:0x693343,
 brass:0x8b704e,stone:0x454044,red:0x774444,
 cream:0x948575
});
const SOLIDS=Object.freeze([
 Object.freeze([3.67,3.85,5.92,6.65]),
 Object.freeze([3.67,3.85,9.34,10.18])
]);
function stop(s){throw Error(ID+' SAFE_STOP '+s);}
function create(T){
 if(!T?.Group||!T?.Mesh||!T?.BoxGeometry||!T?.MeshLambertMaterial)
  stop('THREE geometry contract unavailable');
 const g=new T.Group();g.name='CITY CLUB — COMPACT COAT CHECK · A2.006';
 const mats=Object.fromEntries(Object.entries(FINISHES).map(([k,c])=>[k,new T.MeshLambertMaterial({color:c})]));
 const pieces=[];
 function box(role,x,z,w,d,y,h,mat){
  if(![x,z,w,d,y,h].every(Number.isFinite)||w<=0||d<=0||h<=0)stop('bad mesh '+role);
  const m=new T.Mesh(new T.BoxGeometry(w,h,d),mats[mat]);
  m.position.set(x,y+h/2,z);m.name=role;
  m.userData={modelId:ID,role};g.add(m);
  pieces.push(Object.freeze({role,x,z,w,d,y0:y,y1:y+h,mat}));
  return m;
 }
 // Enclose the original 5-wide coat room visually using TWO short flanking
 // partitions, while leaving the original 7.0–9.2 door entirely open.
 // Central foyer x7,z16 and stairwell x9.22–13.48 are never approached.
 for(const z of [6.285,9.76]){
  box('short-dark-partition',3.76,z,.18,z<7?.73:.84,0,2.9,'wood');
  box('partition-brass-spline',3.655,z,.04,z<7?.73:.84,.55,2.12,'brass');
  box('partition-pilaster',3.65,z,.14,.15,0,3.15,'iron');
 }
 // Already-present ugly x.7..3.5,z6.3..7.2 counter becomes a smaller,
 // low walnut ticket counter by overlaying its FACE and edge, no new wall.
 box('coat-check-tiny-desk-fascia',2.10,7.205,2.6,.06,.15,.82,'walnut');
 box('desk-brass-ticket-rail',2.10,7.24,2.72,.075,.96,.06,'brass');
 box('desk-shadow-footrail',2.10,7.24,2.65,.06,.08,.045,'iron');
 for(const x of [1.10,1.63,2.16,2.69,3.22])
  box('desk-brass-inlay',x,7.256,.035,.025,.23,.61,'brass');
 // Low wardrobe rack and numbered coat tokens. No new standing collision.
 box('deep-wood-hanging-rack',2.32,9.78,2.83,.25,.43,1.74,'wood');
 box('brass-coat-rail',2.32,9.47,2.86,.07,2.02,.065,'brass');
 for(let i=0;i<7;i++){
  const x=1.07+i*.40;
  box('coat-hook',x,9.42,.06,.16,1.88,.19,'brass');
  box('hanging-coat',x,9.36,.29,.18,.75,1.07,i%2?'burgundy':'black');
  box('coat-ticket',x,7.30,.22,.06,1.17,.12,'cream');
 }
 // Low canopied ceiling reads as a SMALL ANTECHAMBER, not grand foyer.
 box('canopy-soffit',2.45,8.05,4.33,4.53,2.95,.17,'black');
 box('canopy-brass-border-n',2.45,5.90,4.32,.08,2.91,.10,'brass');
 box('canopy-brass-border-s',2.45,10.20,4.32,.08,2.91,.10,'brass');
 for(const x of [.35,4.54])box('canopy-brass-border-long',x,8.06,.08,4.34,2.91,.095,'brass');
 box('canopy-burgundy-panel',2.46,8.04,3.99,3.82,2.91,.029,'burgundy');
 // A small period lamp above desk, less bright than original outdoor world.
 box('low-amber-ticket-sconce',2.12,7.32,.58,.08,2.35,.14,'cream');
 box('ticket-sconce-shade',2.12,7.36,.76,.15,2.45,.11,'brass');
 if(T.PointLight){
  const lamp=new T.PointLight(0xb98a72,.18,3.7);
  lamp.position.set(2.2,2.44,8);lamp.name='muted-coat-check-sconce';g.add(lamp);
 }
 const report=Object.freeze({
  id:ID,version:VERSION,name:'CITY CLUB compact coat check',
  originalFoyerUsed:true,newLevelCreated:false,
  partitions:2,coats:7,coatTokens:7,coatCounter:1,
  stairPiecesChanged:0,originalMuralPiecesChanged:0,
  newTriggers:0,newInteracts:0,ownCollisionCount:SOLIDS.length,
  fineDetailsDeferred:true,geometryPieces:pieces.length
 });
 return {group:g,pieces:Object.freeze(pieces),report};
}
const model=Object.freeze({
 id:ID,version:VERSION,create,solids:SOLIDS,
 mount(T,scene){
  if(!scene?.add||!scene?.remove)stop('original foyer scene required');
  const built=create(T);
  scene.add(built.group);let mounted=true;
  return Object.freeze({
   ...built,inspect(){return Object.freeze({...built.report,mounted:mounted&&built.group.parent===scene});},
   unmount(){if(!mounted)return false;scene.remove(built.group);mounted=false;return true;}
  });
 }
});
if(typeof module==='object'&&module.exports)module.exports=model;
if(scope){scope.ConveyorModels=scope.ConveyorModels||{};scope.ConveyorModels.cityClubCompactCoatRoom=model;}
})(typeof window!=='undefined'?window:globalThis);
