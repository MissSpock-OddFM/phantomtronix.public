/* MISS SPOCK A2.006 FINAL DINER PASS
 * Visually grade ONLY the already independent A2 diner shell, elevators and
 * furnishing meshes/lamps. Do NOT alter original Riverfront lights, weather,
 * street, club, saved game, window apertures or collision/door machinery.
 * Self-contained, reversible. User approved ONE last diner pass.
 */
(function(scope){
'use strict';
const ID='A2.006-MUTED-CITY-COMPATIBLE-DINER-TONE';
let active=null;
const COLORS=Object.freeze({
 // A2.001 window shell: old hotel-bright beige -> smoky City Club stone.
 0xd8c6ac:0x514941,0xc6a15d:0x6e5a3d,0x442724:0x3f2a29,0xb8ac9e:0x38363a,
 // A2.004 elevator: preserve attractive lift silhouettes; age bright metals.
 0x9b713d:0x785533,0xefc776:0x806741,0x412923:0x342528,
 0x4e514e:0x393d40,0xbaa891:0x776960,0xe6d2a8:0x6d6258,
 0xffe7a8:0x927953,0x561b31:0x4b1b2b,
 // A2.005 furnishings: weathered marble, muted leather, antique brass.
 0x3b201b:0x352120,0x6b3927:0x503227,0x681e31:0x5b2133,
 0x922e43:0x582235,0xe4d5be:0x73675e,0x414246:0x3e3b3c,
 0xe6b752:0x71593a,0xa1763f:0x76583b,0xf0e2bd:0x716255,
 0x424954:0x343a3c
});
function stop(s){throw Error(ID+' SAFE_STOP '+s);}
function visit(o,fn){fn(o);for(const c of o.children||[])visit(c,fn);}
function install(api){
 if(active)stop('already installed');
 const lot=api?.lot,el=scope.ConveyorA2ElevatorAlcove,
  furnish=scope.ConveyorA2DinerFurnitureInstance,stage=scope.ConveyorA2DinerPreview?.inspect?.();
 if(!lot?.scene||!Array.isArray(lot.scene.children)||!stage?.sharedOriginalRiverfrontScene||
  !el?.inspect?.()?.attached||!furnish?.inspect?.()?.attached)
  stop('missing installed A2.001–005 diner contracts');
 const shell=lot.scene.children.filter(g=>g.name==='AUTOMATON DINER — A2 WINDOW SHELL PROTOTYPE');
 if(shell.length!==1||el.group.parent!==lot.scene||furnish.model.group.parent!==lot.scene)
  stop('expected precisely three adjacent original scene prefab groups');
 const owned=[shell[0],el.group,furnish.model.group],materials=new Set(),lights=new Set();
 for(const group of owned)visit(group,o=>{
  for(const m of (Array.isArray(o.material)?o.material:[o.material])){
   if(m&&m.color&&typeof m.color.getHex==='function'&&typeof m.color.setHex==='function')materials.add(m);
  }
  if(o.isLight&&o.type==='PointLight'||o.constructor?.name==='PointLight')lights.add(o);
 });
 if(materials.size<10||lights.size<3)stop('unexpected prefab material/light topology');
 const originals=[...materials].map(mat=>({
  mat,color:mat.color.getHex(),
  emissive:mat.emissive&&typeof mat.emissive.getHex==='function'?mat.emissive.getHex():null,
  emissiveIntensity:Number.isFinite(mat.emissiveIntensity)?mat.emissiveIntensity:null
 }));
 const oldLights=[...lights].map(light=>({light,intensity:light.intensity}));
 if(oldLights.some(e=>!Number.isFinite(e.intensity)))stop('unexpected lamp power');
 const changed=originals.filter(e=>Object.hasOwn(COLORS,e.color));
 if(changed.length<12)stop('material source colors drifted; refuse partial mood');
 let enabled=false,removed=false;
 function setEnabled(on){
  if(removed)stop('grading disposed');
  if(typeof on!=='boolean')stop('boolean expected');
  for(const e of originals){
   e.mat.color.setHex(on&&Object.hasOwn(COLORS,e.color)?COLORS[e.color]:e.color);
   if(e.emissive!==null)e.mat.emissive.setHex(e.emissive);
   if(e.emissiveIntensity!==null)e.mat.emissiveIntensity=on?Math.min(e.emissiveIntensity,.09):e.emissiveIntensity;
   e.mat.needsUpdate=true;
  }
  for(const e of oldLights)e.light.intensity=on?e.intensity*.34:e.intensity;
  enabled=on;return enabled;
 }
 setEnabled(true);
 function inspect(){return Object.freeze({
  id:ID,enabled,active:!removed,sharedScene:owned.every(g=>g.parent===lot.scene),
  originalSceneGlobalLightingTouched:false,materialsOwned:materials.size,
  materialsRecolored:changed.length,lampsDimmed:oldLights.length,
  pointLightScale:.34,emissiveCap:.09,
  threeIndependentPrefabs:true,windowGeometryUnchanged:true,
  collisionsUnchanged:true,stairwayUnchanged:true,productionModified:false
 });}
 active=Object.freeze({
  inspect,setEnabled,
  rollback(){if(removed)return false;setEnabled(false);removed=true;active=null;return true;}
 });
 return active;
}
scope.ConveyorA2FinalDinerTone=Object.freeze({
 version:ID,install,inspect:()=>active?active.inspect():{active:false}
});
})(typeof window!=='undefined'?window:globalThis);
