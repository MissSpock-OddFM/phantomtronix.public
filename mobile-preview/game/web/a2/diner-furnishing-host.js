/* A2.005 — own ONLY diner furniture colliders; original scene, doorway,
 * club, hotel, jobs and updates remain the historical game host's property.
 * Preview-only, reversible, fail-closed. No original source mutation.
 */
(function(scope){
'use strict';
let active=null;
const ID='A2.005-ORIGINAL-1.0-DINER-FURNISHING-HOST';
function stop(s){throw Error(ID+' SAFE_STOP '+s);}
function install(api){
 if(active)stop('already installed');
 const lot=api?.lot,THREE=api?.THREE,reg=scope.ConveyorModels;
 const model=reg?.automatonDinerFurnishings;
 if(!lot?.scene?.add||!lot?.scene?.remove||!Array.isArray(lot.solids)||
  !Array.isArray(lot.triggers)||!THREE||!model)stop('original lot/model contract missing');
 const facade=scope.ConveyorA2DinerPreview?.inspect?.();
 const elevator=scope.ConveyorA2ElevatorAlcove?.inspect?.();
 if(!facade?.sharedOriginalRiverfrontScene||!facade?.eastClubCollisionPreserved||
   !facade?.originalClubDoorPreserved||!elevator?.attached)
  stop('earlier hotel integration and elevator not verified');
 if(lot.triggers.filter(t=>t.x0===28.8&&t.x1===31.2&&t.z0===-1&&t.z1===3.4).length!==1)
  stop('club door changed');
 // R163B: the same-scene hotel opening must have no teleport triggers.
 if(!facade.continuousDinerPassage||lot.triggers.some(t=>t.x0===14.65&&t.x1===17.35&&((t.z0===3.54&&t.z1===4.45)||(t.z0===2.85&&t.z1===3.10))))
  stop('hotel entrance must be continuous');
 const originalDoorCount=lot.triggers.length;
 const originalSolidCount=lot.solids.length;
 const oldSolids=lot.solids.slice();
 let mounted=null,owned=[];
 try{
  mounted=model.mount(THREE,lot.scene,{position:{x:4,y:0,z:-10.8},yaw:0});
  owned=model.collisionLocal.map(c=>Object.freeze([c[0]+4,c[1]+4,c[2]-10.8,c[3]-10.8]));
  if(owned.some(c=>c.some(n=>!Number.isFinite(n))))stop('bad diner collision shape');
  // Keep original collider references in their original order/identity.
  lot.solids.push(...owned);
 }catch(e){
  for(const c of owned){const i=lot.solids.indexOf(c);if(i>=0)lot.solids.splice(i,1);}
  if(mounted)mounted.unmount();
  throw e;
 }
 let removed=false;
 function inspect(){
  return Object.freeze({
   id:ID,attached:!removed&&mounted?.group?.parent===lot.scene,
   sameOriginalRiverfrontScene:mounted?.group?.parent===lot.scene,
   prefab:mounted.report.id,guestSeats:mounted.report.guestSeats,
   booths:mounted.report.booths,stools:mounted.report.barStools,
   trueHorseshoe:mounted.report.shape==='horseshoe-U',
   hatch:mounted.report.serviceHatch,
   registeredColliders:owned.filter(c=>lot.solids.includes(c)).length,
   allExistingColliderRefsPreserved:oldSolids.every((c,i)=>lot.solids[i]===c),
   originalHotelClubTriggersUnchanged:lot.triggers.length===originalDoorCount,
   oldReceptionNotRecreated:true,staffAdded:false,
   signedProductionTouched:false
  });
 }
 active=Object.freeze({
  inspect,model:mounted,
  rollback(){
   if(removed)return false;
   if(lot.triggers.length!==originalDoorCount||
     owned.some((c,j)=>lot.solids[originalSolidCount+j]!==c)||
     !oldSolids.every((c,i)=>lot.solids[i]===c)||
     lot.solids.length!==originalSolidCount+owned.length)
    stop('host changed during active diner; unsafe rollback refused');
   lot.solids.splice(originalSolidCount,owned.length);
   mounted.unmount();removed=true;active=null;return true;
  }
 });
 return active;
}
scope.ConveyorA2FurnishedDiner=Object.freeze({
 version:ID,install,inspect:()=>active?active.inspect():{attached:false}
});
})(typeof window!=='undefined'?window:globalThis);
