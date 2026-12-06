/* MISS SPOCK A2.002 — reversible original Riverfront same-scene adapter.
 * PREVIEW ONLY. Never load this in a signed cartridge without new acceptance.
 * Reconciles exactly one source-pinned F01 legacy opaque box and one collider.
 * Protects original club entrance, other buildings and saves.
 */
(function(scope){
'use strict';
const ID='A2.002-SAME-SCENE-RIVERFRONT';
let active=null;
function stop(message){throw Error(ID+' SAFE_STOP '+message);}
const approx=(a,b)=>Number.isFinite(a)&&Math.abs(a-b)<.00001;
const rectEqual=(a,b)=>Array.isArray(a)&&a.length===4&&a.every((v,i)=>approx(v,b[i]));
function matchesBox(m,w,h,d,x,y,z,lotScene,T){
 const pos=m&&m.position&&(m.parent===lotScene?m.position:lotScene.worldToLocal(m.getWorldPosition(new T.Vector3())));
 const p=m&&m.geometry&&m.geometry.parameters;
 return !!(m.isMesh!==false&&p&&approx(p.width,w)&&approx(p.height,h)&&
  approx(p.depth,d)&&pos&&approx(pos.x,x)&&
  approx(pos.y,y)&&approx(pos.z,z));
}
function install(api){
 if(active)stop('already active');
 if(!api||!api.THREE||!api.lot||!api.club||!api.enter||
  typeof api.enter!=='function'||typeof api.vehicleOn!=='function')
  stop('missing original host contract');
 const T=api.THREE,lot=api.lot,club=api.club;
 const prefab=scope.ConveyorModels&&scope.ConveyorModels.hotelDinerWindowShell;
 if(!prefab||prefab.id!=='hotel-diner-window-shell'||prefab.version!=='0.1.0')
  stop('wrong model version');
 if(!lot.scene||!Array.isArray(lot.scene.children)||!Array.isArray(lot.solids)||
    !Array.isArray(lot.triggers))stop('missing live Riverfront geometry');
 if(!T.BoxGeometry||!T.EdgesGeometry)stop('THREE geometry unavailable');
 const clubDoor=lot.triggers.filter(t=>t.x0===28.8&&t.x1===31.2&&t.z0===-1&&t.z1===3.4);
 const hotelDoor=lot.triggers.filter(t=>t.x0===14.65&&t.x1===17.35&&t.z0===3.54&&t.z1===4.45);
 if(clubDoor.length!==1||hotelDoor.length!==1)stop('door identity changed');
 const oldStrip=[3.9,28.8,-1,3.2];
 const oldColliders=lot.solids.filter(r=>rectEqual(r,oldStrip));
 if(oldColliders.length!==1)stop('original F01 collision changed');
 // This is the precise THREE solidBox from the genuine 1.0 Riverfront.
 // Keep its material/style registration and original object: shrink ONLY
 // its western opaque portion, leaving east x21.4..40 for the nightclub.
 const originalChildren=lot.scene.children.flatMap(m=>m.isGroup&&m.userData.modelId==='city1-club-exterior-facade'?m.children:[m]);
 const facades=originalChildren.filter(m=>matchesBox(m,36,4.6,14,22,2.3,-3.8,lot.scene,T));
 if(facades.length!==1)stop('original F01 visual geometry changed');
 const facade=facades[0],decorative=lot.scene.children.filter(m=>
  matchesBox(m,2.7,2.85,.12,16,1.425,3.46,lot.scene,T));
 if(decorative.length!==1)stop('original hotel decorative door changed');
 const doorLeaf=decorative[0];
 if(!facade.userData||!facade.userData.ed)stop('legacy facade visual style edge changed');
 if(!Array.isArray(prefab.collisionLocal)||prefab.collisionLocal.length!==5)
  stop('unexpected prefab collider topology');
 const front=lot.solids.findIndex(r=>r===oldColliders[0]);
 // The facade is now allowed to be a child of its canonical model group.
 // Keep protection and rollback expressed in the original lot coordinate system.
 function facadePosition(){return facade.parent===lot.scene?facade.position.clone():lot.scene.worldToLocal(facade.getWorldPosition(new T.Vector3()));}
 function setFacadeX(x){if(facade.parent===lot.scene){facade.position.x=x;return;}
  const pos=facadePosition();pos.x=x;facade.position.copy(facade.parent.worldToLocal(lot.scene.localToWorld(pos)));}
 const oldFacadeGeo=facade.geometry,oldFacadeX=facadePosition().x;
 const edge=facade.userData.ed,oldEdgeGeo=edge.geometry;
 const oldLeafVisible=doorLeaf.visible;
 const oldHotelDoorGo=hotelDoor[0].go;
 if(typeof oldHotelDoorGo!=='function')stop('hotel trigger no longer functional');
 const oldHotelDoorIndex=lot.triggers.indexOf(hotelDoor[0]);
 // Allocate everything and mount the isolated asset BEFORE altering host.
 const newFacadeGeo=new T.BoxGeometry(18.6,4.6,14);
 const newEdgeGeo=new T.EdgesGeometry(newFacadeGeo);
 const shell=prefab.mount(T,lot.scene,{position:{x:4,y:0,z:-10.8},yaw:0});
 const addedColliders=[
  [21.4,28.8,-1,3.2], // untouched club-side fraction of original collision strip
  ...prefab.collisionLocal.map(r=>[r[0]+4,r[1]+4,r[2]-10.8,r[3]-10.8])
 ];
 // R163B: the diner shares lot.scene. The physical opening is sufficient;
 // no enter(), fade, teleport, facing reset or synthetic exit trigger.
 let committed=false;
 try{
  // No backing geometry changes and no alternate scene. Actual original lot.scene.
  facade.geometry=newFacadeGeo;
  setFacadeX(30.7);
  edge.geometry=newEdgeGeo;
  doorLeaf.visible=false; // decorative door leaf must not obscure arrival
  lot.solids.splice(front,1,...addedColliders);
  lot.triggers.splice(oldHotelDoorIndex,1);
  committed=true;
 }catch(e){
  // Restore host on any error; the isolate never ships by default.
  facade.geometry=oldFacadeGeo;setFacadeX(oldFacadeX);
  edge.geometry=oldEdgeGeo;doorLeaf.visible=oldLeafVisible;
  const at=lot.solids.indexOf(addedColliders[0]);
  if(at>=0)lot.solids.splice(at,addedColliders.length,oldColliders[0]);
  if(!lot.triggers.includes(hotelDoor[0]))lot.triggers.splice(oldHotelDoorIndex,0,hotelDoor[0]);
  shell.unmount();newEdgeGeo.dispose();newFacadeGeo.dispose();
  throw e;
 }
 if(!committed)stop('transaction not committed');
 const installedClubGo=clubDoor[0].go,installedClubLevel=club.scene;
 function inspect(){
  return Object.freeze({
   id:ID,sourceModel:prefab.id,previewOnly:true,sharedOriginalRiverfrontScene:shell.group.parent===lot.scene,
   windowOpenings:prefab.aperturesWorld({x:4,y:0,z:-10.8}).length,
   sourceOpaqueFacadeReplaced:facade.geometry===newFacadeGeo&&approx(facadePosition().x,30.7),
   clubFacadeSurvives:facade.visible!==false&&approx(facadePosition().x,30.7),
   originalWestFacadeCollisionRemoved:!lot.solids.some(r=>rectEqual(r,oldStrip)),
   eastClubCollisionPreserved:lot.solids.some(r=>rectEqual(r,[21.4,28.8,-1,3.2])),
   originalClubDoorPreserved:clubDoor[0].go===installedClubGo,
   originalClubScenePreserved:club.scene===installedClubLevel,
   oldHotelReceptionNotRouted:!lot.triggers.includes(hotelDoor[0]),
   exitTriggerRegistered:false,
   continuousDinerPassage:!lot.triggers.some(t=>t.x0===14.65&&t.x1===17.35&&((t.z0===3.54&&t.z1===4.45)||(t.z0===2.85&&t.z1===3.10))),
   projectUsesOriginalScene:true,
   noFakeBackdrop:true,
   playerWalkthroughTested:false,
   nativeSignedUpdate:false,
   humanAccepted:false
  });
 }
 let restored=false;
 active=Object.freeze({
  id:ID,model:shell,inspect,
  placeInsideForTest(x,z,yaw){
   if(restored)stop('not active');
   if(!Number.isFinite(x)||!Number.isFinite(z)||x<=4.5||x>=21.1||
      z<=-10.4||z>=2.75||!Number.isFinite(yaw))
    stop('test pose not inside approved diner zone');
   api.enter(lot,x,z,yaw);
  },
  placeOutsideForTest(){if(restored)stop('not active');api.enter(lot,16,7,0);},
  undo(){
   if(restored)return false;
   // Exact owned references; do not revert unrelated mutations to lot.
   const start=lot.solids.indexOf(addedColliders[0]);
   if(start<0||addedColliders.some((r,i)=>lot.solids[start+i]!==r))
    stop('collider ownership lost; refuse unsafe rollback');
   if(lot.triggers.includes(hotelDoor[0])||!inspect().continuousDinerPassage)stop('door ownership lost');
   lot.solids.splice(start,addedColliders.length,oldColliders[0]);
   lot.triggers.splice(oldHotelDoorIndex,0,hotelDoor[0]);
   facade.geometry=oldFacadeGeo;setFacadeX(oldFacadeX);
   edge.geometry=oldEdgeGeo;doorLeaf.visible=oldLeafVisible;
   shell.unmount();newEdgeGeo.dispose();newFacadeGeo.dispose();
   restored=true;active=null;return true;
  }
 });
 return active;
}
scope.ConveyorA2DinerPreview=Object.freeze({version:ID,install,inspect:()=>active?active.inspect():{installed:false},enterInside:(x,z,yaw)=>{if(!active)stop('not active');return active.placeInsideForTest(x,z,yaw);},enterOutside:()=>{if(!active)stop('not active');return active.placeOutsideForTest();}});
})(typeof window!=='undefined'?window:globalThis);
