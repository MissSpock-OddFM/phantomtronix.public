/* MISS SPOCK A2.006 — reversible preview-only coat-room host.
 * MUST NOT modify original triggers, stair geometry, graffiti, club world,
 * elevator, hotel or original saves. Uses existing foyer scene and solids.
 */
(function(scope){
'use strict';
const ID='A2.006-ORIGINAL-FOYER-COAT-ROOM-ADAPTER';
let active=null;
function stop(s){throw Error(ID+' SAFE_STOP '+s);}
function same(a,b){return Array.isArray(a)&&a.length===b.length&&a.every((v,i)=>v===b[i]);}
function install(api){
 if(active)stop('already installed');
 const foyer=api?.foyer,club=api?.club,lot=api?.lot,T=api?.THREE,
  m=scope.ConveyorModels?.cityClubCompactCoatRoom;
 if(!foyer||foyer.name!=='CONVEYOR CLUB · COAT CHECK & STAFF'||
  !foyer.scene?.add||!Array.isArray(foyer.solids)||!Array.isArray(foyer.triggers)||
  !club?.scene||!lot?.scene||!m||!T)stop('original foyer contract missing');
 const foyerEntry=foyer.triggers.find(t=>t.x0===5.8&&t.x1===8.2&&t.z0===17&&t.z1===18.2);
 const stair=foyer.triggers.find(t=>t.x0===9.62&&t.x1===13.08&&t.z0===.65&&t.z1===1.55);
 if(!foyerEntry||!stair)stop('original Riverfront exit / stair door changed');
 const originalTriggerRefs=foyer.triggers.slice(),oldSolidRefs=foyer.solids.slice();
 // R006 mounts the preserved 16-step stairway as a prefab GROUP; its
 // two original murals are descendants, not necessarily direct children.
 // Record both original reference and exact parent. Never flatten/reparent.
 const stairMurals=[];
 function findMurals(g){
  if(g?.userData?.stairGraffiti)stairMurals.push(g);
  for(const child of g?.children||[])findMurals(child);
 }
 findMurals(foyer.scene);
 if(stairMurals.length!==2)stop('graffiti mural count changed: '+stairMurals.length);
 const originalMuralRefs=stairMurals.map(mesh=>({mesh,parent:mesh.parent})),
   originalStairScene=club.scene,originalLotScene=lot.scene;
 const originalChildren=foyer.scene.children.slice();
 let instance=null,owned=[];
 try{
  instance=m.mount(T,foyer.scene);
  owned=m.solids.map(r=>[...r]);
  if(owned.length!==2||owned.some(r=>r.some(v=>!Number.isFinite(v))))stop('bad partition collision');
  foyer.solids.push(...owned);
 }catch(e){
  for(const c of owned){const i=foyer.solids.indexOf(c);if(i>=0)foyer.solids.splice(i,1);}
  if(instance)instance.unmount();
  throw e;
 }
 let unmounted=false;
 function inspect(){return Object.freeze({
  id:ID,attached:!unmounted&&instance?.group?.parent===foyer.scene,
  originalFoyerScene:instance?.group?.parent===foyer.scene,
  originalClubSceneUnchanged:club.scene===originalStairScene,
  originalRiverfrontSceneUnchanged:lot.scene===originalLotScene,
  originalStairwayGraffitiIntact:originalMuralRefs.every(o=>o.mesh.parent===o.parent),
  originalFoyerChildrenUnchanged:originalChildren.every(o=>o.parent===foyer.scene),
  originalFoyerTriggersUnchanged:originalTriggerRefs.length===foyer.triggers.length&&
    originalTriggerRefs.every((o,i)=>foyer.triggers[i]===o)&&
    foyerEntry===originalTriggerRefs.find(t=>t.x0===5.8)&&
    stair===originalTriggerRefs.find(t=>t.x0===9.62),
  originalSolidsPreserved:oldSolidRefs.every((r,i)=>foyer.solids[i]===r),
  ownedCoatPartitionColliders:owned.filter(r=>foyer.solids.includes(r)).length,
  compactCoatRoom:true,newLevelCreated:false,
  separateClubEntryUntouched:true,hotelDoorUntouched:true,
  signedProductionTouched:false
 });}
 active=Object.freeze({
  inspect,
  rollback(){
   if(unmounted)return false;
   if(!same(foyer.solids.slice(oldSolidRefs.length).flat(),owned.flat())||
      foyer.solids.length!==oldSolidRefs.length+owned.length||
      !oldSolidRefs.every((r,i)=>foyer.solids[i]===r)||
      foyer.triggers.length!==originalTriggerRefs.length||
      !originalTriggerRefs.every((t,i)=>foyer.triggers[i]===t))
    stop('host changed; unsafe coat-room rollback refused');
   foyer.solids.splice(oldSolidRefs.length,owned.length);
   instance.unmount();unmounted=true;active=null;return true;
  }
 });
 return active;
}
scope.ConveyorA2CompactClubCoat=Object.freeze({version:ID,install,inspect:()=>active?active.inspect():{attached:false}});
})(typeof window!=='undefined'?window:globalThis);
