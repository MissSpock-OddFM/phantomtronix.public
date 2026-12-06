/* Miss Spock A2.005 — COMPLETE FIRST-PASS DINER FURNISHINGS.
 * Independent visual model; NO staff, ordering, gameplay, native updater,
 * level ownership, saving or direct edits to the original Riverfront world.
 * Hotel ground floor, existing diner window shell at world (4,0,-10.8).
 */
(function(scope){
'use strict';
const ID='automaton-diner-furnishings',VERSION='0.1.0';
const ORIGIN=Object.freeze({x:4,y:0,z:-10.8});
const DIMENSIONS=Object.freeze({width:17.4,depth:14,height:4.45});
const R=2.82,CX=8.70,CZ=5.60,ARC_SEGMENTS=16;
const BOOTHS=Object.freeze([1.65,4.47,7.29,10.11]);
const STANDING_SEATS=10;
function fail(s){throw Error(ID+' SAFE_STOP '+s);}
const finite=x=>typeof x==='number'&&Number.isFinite(x);
function rect(x0,x1,z0,z1){
 if(![x0,x1,z0,z1].every(finite)||x0>=x1||z0>=z1)fail('invalid physical collider');
 return Object.freeze([x0,x1,z0,z1]);
}
const COLLISIONS=[];
const SEAT_POSITIONS=[];
function buildPlan(){
 // Counter is a TRUE U/horseshoe: 16 tangent sections form its curved bow.
 // The straight arms face the rear service hatch and leave a central work area.
 function segment(role,cx,cz,w,d,yaw){
  const a=Math.abs(Math.cos(yaw))*w/2+Math.abs(Math.sin(yaw))*d/2;
  const b=Math.abs(Math.sin(yaw))*w/2+Math.abs(Math.cos(yaw))*d/2;
  COLLISIONS.push(rect(cx-a,cx+a,cz-b,cz+b));
 }
 for(let i=0;i<ARC_SEGMENTS;i++){
  const theta=(i+.5)*Math.PI/ARC_SEGMENTS,angle=-(theta+Math.PI/2);
  segment('curved-bar',CX+R*Math.cos(theta),CZ+R*Math.sin(theta),
    R*Math.PI/ARC_SEGMENTS+.111,.79,angle);
 }
 COLLISIONS.push(rect(5.44,6.24,2.63,5.73));
 COLLISIONS.push(rect(11.16,11.96,2.63,5.73));
 // Four window-side 4-person booths, TWO 2-person upholstered benches each.
 for(const z of BOOTHS){
  COLLISIONS.push(rect(.84,4.00,z-1.13,z-.51));
  COLLISIONS.push(rect(.84,4.00,z+.51,z+1.13));
  COLLISIONS.push(rect(1.19,3.65,z-.47,z+.47));
 }
 // R163H: all ten stools face the long south window. Leave a western
 // corner passage and a clear aisle behind the seats, not between them.
 COLLISIONS.push(rect(1.65,10.10,13.07,13.78));
 for(let i=0;i<STANDING_SEATS;i++){
  const x=2.10+i*.82,z=12.47;
  SEAT_POSITIONS.push(Object.freeze({type:'window-stool',x,z}));
  // Includes the seat and the rear-facing upholstered back.
  COLLISIONS.push(rect(x-.275,x+.275,z-.295,z+.265));
 }
}
buildPlan();
const COLLIDERS=Object.freeze(COLLISIONS),SEATS=Object.freeze(SEAT_POSITIONS);
// R164: logical seats share the original furniture plan; no new geometry or colliders.
const GROUPS=Object.freeze([
 Object.freeze({id:'window-counter',label:'WINDOW COUNTER',seats:Object.freeze(SEATS.map((p,i)=>Object.freeze({id:'window-'+(i+1),x:p.x,z:p.z,yaw:Math.PI,eye:1.43})))}),
 ...BOOTHS.map((z,i)=>Object.freeze({id:'booth-'+(i+1),label:'BOOTH',centreZ:z,seats:Object.freeze([-1,1].flatMap(side=>[1.65,3.15].map((x,j)=>Object.freeze({id:'booth-'+(i+1)+'-'+side+'-'+j,x,z:z+side*.81,yaw:side<0?Math.PI:0,eye:1.22}))))}))
]);
function createSeating(){
 const occupants=new Map();
 const world=s=>Object.freeze({...s,x:s.x+ORIGIN.x,z:s.z+ORIGIN.z});
 const groups=GROUPS.map(g=>Object.freeze({...g,seats:Object.freeze(g.seats.map(world))}));
 function target(x,z,yaw,scoreAim,canSeat){
  const lx=x-ORIGIN.x,lz=z-ORIGIN.z;
  if(lx<=.54||lx>=DIMENSIONS.width-.54||lz<=.54||lz>=DIMENSIONS.depth-.54)return null;
  let best=null,score=Infinity;
  for(const g of groups){
   // Only the open aisle side of furniture is an approach. Never reach through a wall/table.
   if(g.id==='window-counter'?(lx<1.6||lx>10.1||lz<10.55||lz>11.85):(lx<4.32||lx>5.85||Math.abs(lz-g.centreZ)>1.30))continue;
   const ranked=g.seats.filter(s=>!occupants.has(s.id)&&(!canSeat||canSeat(s))).map(s=>({s,d:Math.hypot(s.x-x,s.z-z)})).sort((a,b)=>a.d-b.d);
   if(!ranked.length)continue;
   const nearest=ranked[0],dx=nearest.s.x-x,dz=nearest.s.z-z;
   if(nearest.d<.01||nearest.d>3.1)continue;
   if(scoreAim){
    const points=ranked.filter(r=>r.d<=3.1).map(r=>[r.s.x,r.s.eye-.25,r.s.z]);
    if(g.id==='window-counter'){
     // Treat the continuous marble counter as part of this ONE seat group.
     // Looking between stools or just over a low back still selects the counter.
     points.push([Math.max(ORIGIN.x+1.70,Math.min(x,ORIGIN.x+10.05)),1.135,ORIGIN.z+13.425]);
    }else points.push([ORIGIN.x+2.4,1.1,ORIGIN.z+g.centreZ]);
    const aimScore=scoreAim(points);if(!aimScore)continue;
    if(!best||aimScore.dot>best.aimScore.dot+1e-7||(Math.abs(aimScore.dot-best.aimScore.dot)<=1e-7&&aimScore.distance<best.aimScore.distance))best={group:g,seat:nearest.s,aimScore};
   }else{
    if((-Math.sin(yaw)*dx-Math.cos(yaw)*dz)/nearest.d<.35)continue;
    if(nearest.d<score){score=nearest.d;best={group:g,seat:nearest.s};}
   }
  }
  return best;
 }
 function reserve(id,actor){if(!actor||occupants.has(id)||!groups.some(g=>g.seats.some(s=>s.id===id)))return false;occupants.set(id,actor);return true;}
 function release(id,actor){if(!occupants.has(id)||occupants.get(id)!==actor)return false;occupants.delete(id);return true;}
 return Object.freeze({groups:Object.freeze(groups),target,reserve,release});
}
function create(THREE){
 if(!THREE?.Group||!THREE?.Mesh||!THREE?.BoxGeometry||!THREE?.MeshLambertMaterial)
  fail('THREE mesh primitives missing');
 const root=new THREE.Group();root.name='THE AUTOMATON DINER — HORSESHOE COUNTER, BOOTHS & HATCH';
 const mats={
  walnut:new THREE.MeshLambertMaterial({color:0x3b201b}),
  walnut2:new THREE.MeshLambertMaterial({color:0x6b3927}),
  burgundy:new THREE.MeshLambertMaterial({color:0x681e31}),
  leather:new THREE.MeshLambertMaterial({color:0x922e43}),
  marble:new THREE.MeshLambertMaterial({color:0xe4d5be}),
  darkmarble:new THREE.MeshLambertMaterial({color:0x414246}),
  brass:new THREE.MeshLambertMaterial({color:0xe6b752}),
  bronze:new THREE.MeshLambertMaterial({color:0xa1763f}),
  cream:new THREE.MeshLambertMaterial({color:0xf0e2bd}),
  steel:new THREE.MeshLambertMaterial({color:0x424954})
 };
 const boxes=[];
 function box(role,x,z,w,d,y0,h,mat,yaw=0){
  if(![x,z,w,d,y0,h,yaw].every(finite)||w<=0||d<=0||h<=0)fail('invalid geometry '+role);
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mats[mat]);
  m.position.set(x,y0+h/2,z);m.rotation.y=yaw;m.name=role;
  m.userData={modelId:ID,role};root.add(m);
  boxes.push(Object.freeze({role,x,z,w,d,y0,y1:y0+h,material:mat,yaw}));
  return m;
 }
 // Art Deco horseshoe bow: continuous visually joined curved counter with a
 // marble top, dark walnut plinth, brass piping and deep burgundy facing.
 for(let i=0;i<ARC_SEGMENTS;i++){
  const a=(i+.5)*Math.PI/ARC_SEGMENTS,theta=-(a+Math.PI/2),w=R*Math.PI/ARC_SEGMENTS+.066;
  const x=CX+R*Math.cos(a),z=CZ+R*Math.sin(a);
  box('horseshoe-walnut-base',x,z,w,.60,.13,.81,'walnut',theta);
  box('horseshoe-burgundy-panel',x,z,w,.66,.36,.54,'burgundy',theta);
  box('horseshoe-brass-kickrail',x,z,w,.72,.11,.055,'brass',theta);
  box('horseshoe-brass-top-edge',x,z,w+.025,.765,.975,.072,'brass',theta);
  box('horseshoe-marble-top',x,z,w+.045,.79,1.04,.095,'marble',theta);
 }
 for(const x of [5.84,11.56]){
  box('horseshoe-straight-walnut-arm',x,4.18,.61,3.0,.13,.83,'walnut');
  box('horseshoe-straight-burgundy-arm',x,4.18,.66,3.0,.40,.5,'burgundy');
  box('horseshoe-straight-brass-kickrail',x,4.18,.74,3.0,.1,.055,'brass');
  box('horseshoe-straight-brass-edge',x,4.18,.77,3.08,.98,.075,'brass');
  box('horseshoe-straight-marble-top',x,4.18,.80,3.10,1.045,.095,'marble');
 }
 // Art Deco workstation shelves, below sightline and safely inside U.
 box('interior-service-rail',CX,2.05,3.38,.20,.89,.045,'brass');
 box('service-shelf',CX,1.97,3.5,.42,.84,.07,'walnut2');
 // Window bar: matching walnut, burgundy, brass and marble.
 box('window-counter-walnut',5.875,13.43,8.35,.54,.12,.87,'walnut');
 box('window-counter-burgundy',5.875,13.43,8.40,.58,.35,.60,'burgundy');
 box('window-counter-kickrail',5.875,13.43,8.43,.64,.11,.055,'brass');
 box('window-counter-brass-edge',5.875,13.425,8.45,.71,.975,.07,'brass');
 box('window-counter-marble-top',5.875,13.425,8.45,.71,1.04,.095,'marble');
 // The existing ten stools retain their design but face the glass.
 for(const [n,pos] of SEATS.entries()){
  box('stool-brass-foot',pos.x,pos.z,.42,.42,.055,.075,'brass');
  box('stool-wood-pedestal',pos.x,pos.z,.14,.14,.13,.59,'walnut2');
  box('stool-brass-footring',pos.x,pos.z,.43,.43,.36,.045,'brass');
  box('stool-burgundy-seat',pos.x,pos.z,.53,.53,.71,.17,'leather');
  box('stool-low-back',pos.x,pos.z-.24,.55,.11,.77,.50,'burgundy');
 }
 // Four booths, four seats each. Window backs intentionally LOW so the
 // authentic west Riverfront window apertures are never blocked above sill.
 for(const [i,z] of BOOTHS.entries()){
  box('booth-floor-base',2.42,z,3.45,2.72,.015,.06,'darkmarble');
  for(const side of [-1,1]){
   box('booth-banquette-walnut',2.42,z+side*.83,3.16,.60,.12,.34,'walnut');
   box('booth-leather-cushion',2.42,z+side*.81,3.05,.60,.46,.16,'leather');
   box('booth-low-back',2.42,z+side*1.045,3.05,.17,.14,.86,'burgundy');
   box('booth-brass-back-rail',2.42,z+side*1.058,3.07,.055,.99,.045,'brass');
  }
  box('booth-table-leg',2.42,z,.19,.19,.10,.69,'walnut2');
  box('booth-table-marble',2.42,z,2.37,.87,.79,.085,'marble');
  box('booth-table-edge',2.42,z,2.46,.94,.755,.035,'brass');
  // Familiar 1930s menu stands: no interactive ordering at this stage.
  box('booth-menu-stand',2.42,z,.18,.11,.88,.28,'brass');
 }
 // Concealed service hatch on EXISTING rear wall. A shuttered architectural
 // service hatch, no new kitchen scene/door/gameplay, stays closed for now.
 box('concealed-hatch-walnut-surround',CX,.268,3.45,.16,1.08,1.85,'walnut');
 box('concealed-hatch-recess',CX,.37,3.05,.06,1.28,1.43,'darkmarble');
 for(let k=0;k<7;k++)
  box('concealed-hatch-bronze-shutter',CX,.411,2.84,.027,1.39+k*.18,.14,'bronze');
 box('concealed-hatch-marble-sill',CX,.46,3.25,.42,1.10,.12,'marble');
 for(const side of [-1,1]){
  box('concealed-hatch-brass-jamb',CX+side*1.65,.43,.075,.15,1.16,1.65,'brass');
 }
 box('concealed-hatch-header',CX,.43,3.38,.11,2.77,.10,'brass');
 box('service-hatch-small-plaque',CX,.53,1.6,.055,2.92,.21,'cream');
 // The existing diner + elevator models own the primary interior lighting.
 if(THREE.PointLight){
  const lamp=new THREE.PointLight(0xffd5a0,.40,8);
  lamp.position.set(9.7,3.2,7.5);lamp.name='warm-counter-glow';root.add(lamp);
 }
 const report=Object.freeze({
  id:ID,version:VERSION,shape:'horseshoe-U',
  curvedCounterSegments:ARC_SEGMENTS,counterArms:2,booths:4,
  fourSeatBooths:4,barStools:10,guestSeats:4*4+10,
  serviceHatch:'decorative-shutter-closed',
  hasRestaurantGameplay:false,hasStaff:false,hasKitchenLevel:false,
  modelGeometryParts:boxes.length,hostWrites:0,
  colliderCount:COLLIDERS.length,
  originalWindowsUnmodified:false,windowStools:10,
  oldReceptionNotRecreated:true
 });
 return {group:root,boxes:Object.freeze(boxes),report};
}
const MODEL=Object.freeze({
 id:ID,version:VERSION,format:'procedural-threejs',
 origin:ORIGIN,dimensions:DIMENSIONS,boothCentres:BOOTHS,
 counter:Object.freeze({centerX:CX,centerZ:CZ,radius:R,segments:ARC_SEGMENTS,guestStools:0,windowStools:10}),
 seats:SEATS,collisionLocal:COLLIDERS,create,createSeating,
 mount(THREE,scene,opts={}){
  if(!scene||typeof scene.add!=='function'||typeof scene.remove!=='function')
   fail('original Riverfront host scene required');
  const p=opts.position||ORIGIN,yaw=opts.yaw??0;
  if(![p?.x,p?.y,p?.z,yaw].every(finite))fail('bad model origin');
  const made=create(THREE);
  made.group.position.set(p.x,p.y,p.z);made.group.rotation.y=yaw;
  scene.add(made.group);let mounted=true;
  return Object.freeze({
   id:ID,group:made.group,report:made.report,
   boxes:made.boxes,collisionLocal:COLLIDERS,
   inspect:()=>Object.freeze({...made.report,mounted:mounted&&made.group.parent===scene}),
   unmount(){if(!mounted)return false;scene.remove(made.group);mounted=false;return true;}
  });
 }
});
if(typeof module==='object'&&module.exports)module.exports=MODEL;
if(scope){scope.ConveyorModels=scope.ConveyorModels||{};scope.ConveyorModels.automatonDinerFurnishings=MODEL;}
})(typeof globalThis==='object'?globalThis:this);
