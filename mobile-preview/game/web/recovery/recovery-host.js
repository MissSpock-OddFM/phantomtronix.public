/* Conveyor Club Recovery 006 — ORIGINAL 1.0 world host adapter.
   Imports reusable visual assets by stable ID; the host alone owns
   level creation, colliders, door triggers and scene transitions.
   NO City2/City3 replacement, no save logic, no installed-game changes.
   This adapter is staged, not published. */
(function(scope){
'use strict';
let active=null;
function fail(reason){throw Error('RECOVERY006_HOST '+reason);}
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
 // R500 foyer shell and adjacent staff/coat-check facilities remain
 // host-owned interiors; R502/R503 stair geometry is a separate model.
 function box(lv,x0,z0,x1,z1,y,h,col,solid){
  const m=new T.Mesh(new T.BoxGeometry(x1-x0,h,z1-z0),new T.MeshLambertMaterial({color:col}));
  m.position.set((x0+x1)/2,y+h/2,(z0+z1)/2);lv.scene.add(m);
  if(solid)lv.solids.push([x0,x1,z0,z1]);return m;
 }
 function wall(lv,x0,z0,x1,z1){return box(lv,x0,z0,x1,z1,0,3.4,0x75634e,true);}
 wall(foyer,0,0,.22,18);wall(foyer,13.78,0,14,18);
 wall(foyer,0,0,14,.22);
 wall(foyer,0,17.78,5.8,18);
 wall(foyer,8.2,17.78,14,18);
 box(foyer,.22,.22,9,18,-.16,.16,0x101013,false);
 box(foyer,9,12,13.78,18,-.16,.16,0x101013,false);
 // Copy R500 original foyer's lightweight geometry, without importing
 // its monolithic game, R496/R497 street replacement, or old stair art.
 const partitions=[
  [5,.22,5.2,2.2],[5,4.2,5.2,5.6],[.22,5.4,5.2,5.6],
  [5,5.6,5.2,7],[5,9.2,5.2,10.8],[.22,10.6,5.2,10.8]
 ];
 for(const r of partitions)wall(foyer,...r);
 box(foyer,.7,1,3.1,1.8,0,.86,0x7a5135,true);
 box(foyer,.7,3.8,2.7,4.8,0,.9,0x513544,true);
 box(foyer,.7,6.3,3.5,7.2,0,1.05,0x8f6443,true);
 for(let j=0;j<7;j++)
  box(foyer,.8+j*.48,9.65,1.02+j*.48,10.1,1.1,1.05,0x292e40,false);
 for(const r of [
  [9,9.22,.22,12],[13.48,13.78,.22,12],
  [9.22,13.48,.22,.45]
 ])foyer.solids.push(r);
 // The source R500 signs are decorative. Host scene transitions must not
 // depend on them, and do not write to the original game save data.
 function sign(scene,str,x,y,z,w){
  const c=scope.document.createElement('canvas');c.width=1024;c.height=128;
  const cx=c.getContext('2d');if(!cx)fail('missing 2D canvas');
  cx.clearRect(0,0,1024,128);cx.font='bold 54px sans-serif';
  cx.textAlign='center';cx.textBaseline='middle';cx.fillStyle='#ffe2a4';
  cx.fillText(str,512,64);
  const tx=new T.CanvasTexture(c);tx.needsUpdate=true;
  const m=new T.Mesh(new T.PlaneGeometry(w,.48),
   new T.MeshBasicMaterial({map:tx,side:T.DoubleSide,transparent:true}));
  m.position.set(x,y,z);scene.add(m);return m;
 }
 for(const a of [
  ['STAFF ROOM',3,2.6,3.1,3],
  ['COAT CHECK',3,2.7,8.2,3.2],
  ['STAIRS DOWN TO CLUB',11.3,2.9,12.8,4],
  ['BASEMENT CLUB',11.3,-1.8,1.3,3],
  ['EXIT TO RIVERFRONT',7,2.7,17,4]
 ])sign(foyer.scene,...a);
 // Preserve the hotel's own R500 street-facing doorway, independent of the club.
 box(lot,14.25,3.23,17.75,3.39,0,3.3,0xd2b88e,false);
 box(lot,14.65,3.40,17.35,3.52,0,2.85,0x28353b,false);
 sign(lot.scene,'HOTEL ENTRANCE',16,3.7,3.6,4);
 const hotelAsset=hotel.mount(T,lot.scene,{position:{x:0,y:0,z:0},yaw:0});
 for(const b of hotelAsset.collisionLocal)
  lot.solids.push([b.minX,b.maxX,b.minZ,b.maxZ]);
 // Rewire exactly two ORIGINAL doors and add three host-owned level doors.
 // Existing jobs, old Big City, Edsel plant, arcade and saves stay as-is.
 clubDoor.go=function(){if(!api.vehicleOn())api.enter(foyer,7,16,0);};
 clubExit.go=function(){api.enter(foyer,11.3,1.85,Math.PI);};
 lot.triggers.push({x0:14.65,x1:17.35,z0:3.54,z1:4.45,
  go:function(){if(!api.vehicleOn())api.enter(lot,16,2.55,0);}});
 foyer.triggers.push({x0:5.8,x1:8.2,z0:17,z1:18.2,
  go:function(){api.enter(lot,30,5.4,Math.PI);}});
 foyer.triggers.push({x0:9.62,x1:13.08,z0:.65,z1:1.55,
  go:function(){api.enter(club,32.1,18.4,0);}});
 foyer.r500Height=nav.groundHeight;
 active=Object.freeze({
  version:'R006-1.0-candidate',lobby:null,foyer,lot,club,
  hotel:hotelAsset,stair:stairAsset,reception:null,
  heightAt:function(level,x,z){return level===foyer?nav.groundHeight(x,z):0;},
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
