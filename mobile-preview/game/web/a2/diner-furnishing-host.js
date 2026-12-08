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
/* R173: same-scene staff-only diner service demonstration. */
(function(scope){
'use strict';
function install({THREE:T,lot,hotel,furniture,notify,conversation=()=>{},ding=()=>{},ring=()=>{},carryoutModel=null,seating=null,doorOpen=()=>1,guestCandidates:localGuests=()=>[],conversationOpen=()=>false,social=()=>{},socialNotice=()=>{},elevatorNotice=()=>{},kitchenNotice=notify,playerExitClear=()=>true,playerStepClear=()=>true,actorStep=(g,x,z,nx,nz)=>playerStepClear(x,z,nx,nz),navigationBodies=()=>[],gossip=()=>{},breakNotice=(msg,x,z)=>gossip(msg,x,z),hour=()=>21,recentClub=()=>false}){
 const root=new T.Group();root.name='AUTOMATON DINER — KITCHEN AND COUNTER SERVICE';lot.scene.add(root);
 const shell=lot.scene.children.find(g=>g.name==='AUTOMATON DINER — A2 WINDOW SHELL PROTOTYPE');
 const floor=hotel.group.children.find(g=>g.userData.floor===1);
 const block=floor.children.find(m=>m.geometry?.parameters?.width===36&&m.geometry?.parameters?.depth===21.2);
 const rear=shell.children.find(m=>m.userData.role==='rear-wall');
 if(!block||!rear||!furniture.group)throw Error('R173 kitchen baseline geometry mismatch');
 const oldBarrier=lot.solids.find(c=>c[0]===4&&c[1]===40&&c[2]===-32&&c[3]===-10.8);
 if(!oldBarrier)throw Error('R173 staff barrier missing');
 // The facade adapter registers its own full-width rear wall independently
 // of the hotel backing. Keep both colliders for all other movement.
 const rearBarriers=new Set(lot.solids.filter(c=>Math.abs(c[0]-4)<1e-6&&Math.abs(c[1]-21.4)<1e-6&&Math.abs(c[2]+10.8)<1e-6&&Math.abs(c[3]+10.58)<1e-6));
 const mats={};for(const [k,v] of Object.entries({wall:0x9a9280,tile:0xa8a497,steel:0x7d8c8e,dark:0x252d31,brass:0xb99655,burgundy:0x713245,wood:0x4a2d28,cream:0xffe6c1,teal:0x4d9b99,white:0xe9e9df,black:0x14191c,red:0xbf4330,bun:0xc78c43,lettuce:0x559d43,patty:0x69412d,fries:0xf0c262,soup:0x9a4525}))mats[k]=new T.MeshLambertMaterial({color:v});
 const eyeMat=new T.MeshBasicMaterial({color:0xffdc80});
 function box(parent,name,x,y,z,w,h,d,mat){const m=new T.Mesh(new T.BoxGeometry(w,h,d),typeof mat==='string'?mats[mat]:mat);m.name=name;m.position.set(x,y,z);parent.add(m);return m;}
 function rect(parent,name,x0,x1,y0,y1,z0,z1,mat){return box(parent,name,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,x1-x0,y1-y0,z1-z0,mat);}
 function sign(parent,name,lines,x,y,z,w,h,ry=0){const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d');g.fillStyle='#322622';g.fillRect(0,0,512,256);g.strokeStyle='#c7a36a';g.lineWidth=7;g.strokeRect(7,7,498,242);g.fillStyle='#fff0ce';g.textAlign='center';g.textBaseline='middle';lines.forEach((s,i)=>{g.font='bold '+(lines.length===1?52:42)+'px monospace';g.fillText(s,256,256*(i+1)/(lines.length+1),475);});const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),side:T.DoubleSide}));m.position.set(x,y,z);m.rotation.y=ry;m.name=name;parent.add(m);return m;}
 // Split only the hidden ground-floor backing volume. Keep the original
 // hotel collider intact for non-player movement; player doorway access is handled below.
 block.visible=false;
 rect(floor,'hotel-backing-west',4,9,0,4.6,-32,-10.8,block.material);
 rect(floor,'hotel-backing-east',18,40,0,4.6,-32,-10.8,block.material);
 rect(floor,'hotel-backing-rear-west',9,14.6,0,4.6,-32,-15.8,block.material);
 rect(floor,'hotel-backing-rear-east',17.8,18,0,4.6,-32,-15.8,block.material);
 rect(floor,'hotel-backing-restroom-rear',14.6,17.8,0,4.6,-32,-19.2,block.material);
 rect(floor,'hotel-backing-restroom-overhead',14.6,17.8,3.9,4.6,-19.2,-15.8,block.material);
 rear.visible=false;
 // Existing hatch occupies x 11.18–14.22. Staff door to its right.
 const h0=11.18,h1=14.22,d0=15.45,d1=16.95,z0=-10.8,z1=-10.58;
 for(const [a,b] of [[4,h0],[h1,d0],[d1,21.4]])rect(root,'rear-wall-infill',a,b,0,4.45,z0,z1,rear.material);
 rect(root,'hatch-below',h0,h1,0,1.22,z0,z1,rear.material);
 rect(root,'hatch-above',h0,h1,2.77,4.45,z0,z1,rear.material);
 rect(root,'staff-door-header',d0,d1,2.65,4.45,z0,z1,rear.material);
 for(const m of furniture.group.children){if(['concealed-hatch-walnut-surround','concealed-hatch-recess','concealed-hatch-bronze-shutter','service-hatch-small-plaque'].includes(m.name))m.visible=false;
 }
 const hatchSill=box(root,'kitchen-pass-shelf',12.7,1.17,-10.85,3.04,.12,.8,'steel');
 for(const x of [h0,h1])box(root,'pass-brass-jamb',x,1.99,-10.54,.085,1.57,.14,'brass');
 box(root,'open-hatch-rolled-shutter',12.7,2.72,-10.48,3.15,.22,.22,'brass');
 sign(root,'kitchen-pass-sign',['KITCHEN · SERVICE PASS'],12.7,3.05,-10.46,3.6,.47);
 for(const x of [d0,d1])box(root,'staff-door-jamb',x,1.32,-10.53,.1,2.64,.15,'brass');
 const door=new T.Group();door.name='STAFF ONLY · SWING DOOR';door.position.set(d1,0,-10.7);root.add(door);
 box(door,'staff-door-solid',-.75,1.32,0,1.47,2.60,.09,'wood');
 box(door,'door-kickplate',-.75,.31,.06,1.40,.53,.025,'steel');
 box(door,'door-pushplate',-1.30,1.23,.07,.17,.4,.03,'brass');
 sign(door,'staff-only',['KITCHEN','STAFF ONLY'],-.75,1.94,.07,1.25,.62);
 // Finished, lit room behind the real pass. No guest triggers, no separate level.
 rect(root,'kitchen-floor',9,18,-.12,.01,-15.8,-10.8,'tile');
 rect(root,'kitchen-ceiling',9,18,3.75,3.9,-15.8,-10.8,'wall');
 rect(root,'kitchen-west-wall',9,9.12,0,3.75,-15.8,-10.8,'wall');
 rect(root,'kitchen-east-wall',17.88,18,0,3.75,-15.8,-10.8,'wall');
 rect(root,'kitchen-tile-back-left',9,15.0,0,3.75,-15.8,-15.68,'tile');
 rect(root,'kitchen-tile-back-right',16.35,18,0,3.75,-15.8,-15.68,'tile');
 rect(root,'restroom-door-header',15,16.35,2.55,3.75,-15.8,-15.68,'tile');
 rect(root,'restroom-floor',14.6,17.8,-.12,.01,-19.2,-15.8,'tile');
 rect(root,'restroom-ceiling',14.6,17.8,3.75,3.9,-19.2,-15.8,'wall');
 rect(root,'restroom-west',14.6,14.72,0,3.75,-19.2,-15.8,'tile');
 rect(root,'restroom-east',17.68,17.8,0,3.75,-19.2,-15.8,'tile');
 rect(root,'restroom-back',14.6,17.8,0,3.75,-19.2,-19.08,'tile');
 const restroomDoor=new T.Group();restroomDoor.name='STAFF RESTROOM PRIVACY DOOR';restroomDoor.position.set(16.35,0,-15.72);root.add(restroomDoor);
 box(restroomDoor,'restroom door panel',-.675,1.26,0,1.34,2.52,.09,'teal');box(restroomDoor,'restroom handle',-1.17,1.12,.07,.15,.07,.10,'brass');
 sign(restroomDoor,'restroom door sign',['RESTROOM','STAFF'], -.675,1.85,.06,1.08,.55);
 box(root,'restroom sink pedestal',17.29,.43,-17.28,.34,.86,.36,'white');box(root,'restroom sink basin',17.24,.90,-17.28,.68,.20,.58,'white');box(root,'restroom faucet',17.42,1.08,-17.28,.08,.23,.09,'steel');
 box(root,'restroom mirror',17.59,1.67,-17.28,.055,.70,.65,'steel');box(root,'restroom cistern',16.9,.94,-18.80,.55,.72,.24,'white');
 const wc=new T.Mesh(new T.CylinderGeometry(.31,.20,.44,16),mats.white);wc.position.set(16.9,.31,-18.43);root.add(wc);box(root,'restroom seat',16.9,.57,-18.43,.57,.07,.63,'cream');
 const restroomLight=new T.PointLight(0xffe6c1,.42,4.2);restroomLight.position.set(16.1,3.35,-17.5);root.add(restroomLight);
 for(let x=9.4;x<18;x+=.6)if(x<15||x>16.35)box(root,'tile-grout-v',x,1.5,-15.61,.016,2.9,.015,'steel');
 for(let y=.6;y<3.1;y+=.6){box(root,'tile-grout-h',12,y,-15.60,6,.015,.015,'steel');box(root,'tile-grout-h',17.175,y,-15.60,1.65,.015,.015,'steel');}
 function worktop(x,z,w,d){box(root,'kitchen-cabinet',x,.48,z,w,.96,d,'steel');box(root,'kitchen-worktop',x,1.02,z,w+.08,.12,d+.08,'dark');}
 worktop(12.1,-15.05,4.8,1.05);worktop(9.7,-13.1,.85,3.4);
 for(let x=10.4;x<13.9;x+=1.05){box(root,'stove-burner',x,1.10,-14.99,.65,.065,.61,'black');box(root,'stove-dial',x,.78,-14.48,.16,.16,.055,'brass');}
 box(root,'exhaust-hood',12.1,2.75,-15.0,4.85,.56,1.2,'steel');
 box(root,'exhaust-duct',12.1,3.38,-15.04,1.15,.75,.9,'steel');
 const fridge=new T.Group();fridge.name='CHEF INGREDIENT FRIDGE';fridge.position.set(17.1,0,-14.9);root.add(fridge);
 box(fridge,'fridge back',0,1.35,-.53,1.15,2.55,.12,'steel');for(const x of [-.52,.52])box(fridge,'fridge side',x,1.35,0,.11,2.55,1.06,'steel');for(const y of [.12,.78,1.45,2.02,2.58])box(fridge,'fridge shelf',0,y,0,1.03,.09,1.06,'steel');
 const fridgeDoor=new T.Group();fridgeDoor.position.set(.575,0,.59);fridge.add(fridgeDoor);box(fridgeDoor,'fridge door',-.575,1.35,0,1.15,2.55,.13,'steel');box(fridgeDoor,'fridge handle',-.99,1.5,.1,.09,.62,.08,'black');
 const rawStock=box(fridge,'chilled patty container',-.23,1.55,.16,.38,.12,.40,'patty');box(fridge,'potato container',.22,.91,.08,.37,.22,.38,'cream');box(fridge,'lettuce container',.18,2.14,.08,.33,.15,.35,'lettuce');
 const breadBox=new T.Group();breadBox.name='CHEF BREAD BOX';breadBox.position.set(9.72,1.09,-12.7);root.add(breadBox);box(breadBox,'bread box back',-.25,.22,0,.07,.45,.72,'wood');for(const z of [-.33,.33])box(breadBox,'bread box side',0,.22,z,.50,.45,.065,'wood');box(breadBox,'bread box top',0,.44,0,.50,.07,.72,'wood');box(breadBox,'bread box bottom',0,.04,0,.50,.08,.72,'wood');const breadDoor=new T.Group();breadDoor.position.set(.27,.44,0);breadBox.add(breadDoor);box(breadDoor,'bread lid',0,-.20,0,.06,.40,.65,'brass');box(breadDoor,'bread handle',.065,-.33,0,.08,.04,.22,'wood');for(const z of [-.17,.17]){const m=new T.Mesh(new T.CylinderGeometry(.13,.13,.09,12),mats.bun);m.position.set(0,.14,z);breadBox.add(m);}
 box(root,'magnetic utensil strip',14.56,1.73,-15.0,1.08,.12,.09,'steel');box(root,'utensil rack mounting',14.56,1.73,-15.32,1.08,.08,.56,'steel');
 function rackUtensil(name,x,ladle){const g=new T.Group();g.name=name;g.position.set(x,1.66,-14.92);root.add(g);box(g,'handle',0,-.12,0,.035,.28,.035,'dark');if(ladle){const m=new T.Mesh(new T.SphereGeometry(.08,10,6),mats.steel);m.scale.set(1,1,.45);m.position.y=-.29;g.add(m);}else box(g,'blade',0,-.30,0,.15,.13,.025,'steel');return g;}
 const rackSpatula=rackUtensil('MAGNETIC SPATULA',14.35,false),rackLadle=rackUtensil('MAGNETIC LADLE',14.78,true);
 const fryer=new T.Group();fryer.name='CHEF FRYER';fryer.position.set(14.03,1.10,-14.91);root.add(fryer);box(fryer,'fryer cabinet',0,.06,0,.59,.19,.66,'steel');box(fryer,'oil well',0,.17,0,.46,.025,.49,'dark');const basket=new T.Group();basket.name='FRY BASKET';basket.position.y=.19;fryer.add(basket);box(basket,'basket base',0,0,0,.36,.025,.38,'steel');for(const x of [-.18,.18])box(basket,'basket side',x,.065,0,.025,.13,.38,'steel');for(const z of [-.19,.19])box(basket,'basket side',0,.065,z,.36,.13,.025,'steel');box(basket,'basket handle',0,.06,.36,.06,.05,.36,'dark');const fryerFries=new T.Group();basket.add(fryerFries);for(let i=0;i<6;i++)box(fryerFries,'frying potato',-.13+i*.05,.06,0,.035,.035,.23,'fries');fryerFries.visible=false;
 const toaster=new T.Group();toaster.name='CHEF TOASTER';toaster.position.set(10.02,1.11,-15.06);root.add(toaster);box(toaster,'toaster body',0,.15,0,.45,.30,.34,'steel');box(toaster,'toast slot',0,.306,0,.33,.018,.10,'dark');const toastSlice=box(toaster,'toasting bread',0,.30,0,.24,.16,.06,'bun');toastSlice.visible=false;
 worktop(17.25,-12.15,1.05,.95);const soda=new T.Group();soda.name='CHEF SODA DISPENSER';soda.position.set(17.30,1.08,-12.15);soda.rotation.y=-Math.PI/2;root.add(soda);box(soda,'dispenser body',0,.42,-.13,.63,.84,.30,'steel');box(soda,'drip tray',0,.035,.15,.63,.07,.50,'dark');box(soda,'soda label',0,.65,.035,.54,.22,.025,'red');box(soda,'nozzle',0,.43,.20,.08,.14,.12,'black');box(soda,'cup stack',.23,.20,.12,.10,.27,.11,'white');const sodaStream=box(soda,'soda stream',0,.29,.21,.023,.20,.023,'soup');sodaStream.visible=false;

 for(const x of [10.8,14.4,16.3]){const light=new T.PointLight(0xffe4c2,.24,5.5);light.name='kitchen-task-light';light.position.set(x,3.35,-13.1);root.add(light);box(root,'kitchen-light',x,3.68,-13.1,1.7,.08,.28,new T.MeshBasicMaterial({color:0xb8aa91}));}
 // Existing-style low-poly robots, with moving limbs and explicit uniforms.
 function robot(name,color,chef){const g=new T.Group();g.name=name;root.add(g);let legs=[],arms=[];
  for(const s of [-1,1]){const leg=new T.Group();leg.position.set(s*.13,.5,0);g.add(leg);box(leg,'leg',0,-.24,0,.15,.48,.15,'steel');box(leg,'foot',0,-.46,.06,.20,.10,.26,'dark');legs.push(leg);
   const arm=new T.Group();arm.position.set(s*.32,1.02,0);g.add(arm);box(arm,'arm',0,-.22,0,.12,.44,.13,'white');box(arm,'hand',0,-.45,.025,.15,.13,.16,'steel');arms.push(arm);}
  box(g,'chassis',0,.78,0,.50,.55,.32,color);box(g,'apron',0,.72,.177,.34,.52,.035,'cream');box(g,'head',0,1.25,0,.42,.31,.32,'white');
  for(const x of [-.10,.10])box(g,'eyes',x,1.28,.169,.065,.06,.02,eyeMat);
  box(g,'mouth grille',0,1.17,.169,.19,.035,.02,'dark');
  if(chef){box(g,'chef hat band',0,1.46,0,.43,.13,.34,'white');box(g,'chef toque',0,1.63,0,.48,.24,.39,'cream');}
  else{box(g,'waitress cap',0,1.47,0,.43,.14,.33,'burgundy');box(g,'cap trim',0,1.43,.17,.43,.045,.02,'cream');box(g,'name badge',.14,.91,.20,.17,.08,.02,'brass');}
  const head=new T.Group();head.name='articulated head';head.position.set(0,1.10,0);g.add(head);
  for(const m of [...g.children])if(['head','eyes','mouth grille','chef hat band','chef toque','waitress cap','cap trim'].includes(m.name)){m.position.y-=1.10;head.add(m);}
  return {g,legs,arms,head};}
 // R008: tall retro diner hostess, with articulated service arms and a single drive wheel.
 function dinerWaitress(){
  const g=new T.Group();g.name='DINER WAITRESS BOT';root.add(g);
  const arms=[],legs=[];
  const enamel=new T.MeshLambertMaterial({color:0xa42c43});
  const ivory=new T.MeshLambertMaterial({color:0xfff0d7});
  const chrome=new T.MeshLambertMaterial({color:0xaebfc1});
  const rubber=mats.dark;
  function mesh(p,n,geo,mat,x,y,z){const m=new T.Mesh(geo,mat);m.name=n;m.position.set(x,y,z);p.add(m);return m;}
  function shellPart(p,n,points,mat,x,y,z,depth=1){const m=mesh(p,n,new T.LatheGeometry(points.map(a=>new T.Vector2(...a)),16),mat,x,y,z);m.scale.z=depth;return m;}
  function oval(p,n,x,y,z,sx,sy,sz,mat){const m=mesh(p,n,new T.SphereGeometry(1,16,10),mat,x,y,z);m.scale.set(sx,sy,sz);return m;}
  function panel(p,n,points,z,mat){const shape=new T.Shape();points.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();return mesh(p,n,new T.ShapeGeometry(shape),mat,0,0,z);}
  const wheel=new T.Group();wheel.name='single rolling drive wheel';wheel.position.y=.215;g.add(wheel);
  const tire=mesh(wheel,'rubber tire',new T.CylinderGeometry(.215,.215,.185,24),rubber,0,0,0);tire.rotation.z=Math.PI/2;
  for(const s of [-1,1]){
   const rim=mesh(wheel,'chrome hubcap',new T.CylinderGeometry(.146,.146,.018,20),chrome,s*.100,0,0);rim.rotation.z=Math.PI/2;
   const hub=mesh(wheel,'red hub',new T.CylinderGeometry(.059,.059,.022,16),enamel,s*.115,0,0);hub.rotation.z=Math.PI/2;
   for(let j=0;j<4;j++){const a=j*Math.PI/2;box(wheel,'hub slot',s*.111,.101*Math.cos(a),.101*Math.sin(a),.008,.034,.034,'dark');}
  }
  for(let i=0;i<16;i++){const a=i*Math.PI/8;const tread=box(wheel,'tire tread',0,.210*Math.cos(a),.210*Math.sin(a),.16,.009,.038,'black');tread.rotation.x=a;}
  const lipstick=new T.MeshLambertMaterial({color:0xb5193e});
  const hair=new T.MeshLambertMaterial({color:0x38212b});
  const piping=new T.MeshLambertMaterial({color:0xe9c9ad});
  // Tall wheel column leaves the entire tire visible beneath the swing skirt.
  shellPart(g,'chrome wheel column',[[.10,.39],[.11,.48],[.075,.57],[.11,.66]],chrome,0,0,0,.92);
  shellPart(g,'flared enamel uniform skirt',[[.17,.54],[.302,.59],[.303,.64],[.25,.78],[.17,.99],[.155,1.04]],enamel,0,0,0,.73);
  shellPart(g,'cream skirt hem',[[.299,.59],[.306,.60],[.306,.625],[.302,.635]],ivory,0,0,0,.73);
  shellPart(g,'fitted diner uniform',[[.155,1.02],[.153,1.08],[.19,1.17],[.253,1.30],[.237,1.41],[.155,1.47],[.083,1.50]],enamel,0,0,0,.73);
  shellPart(g,'ivory apron waistband',[[.158,1.025],[.161,1.04],[.158,1.075]],ivory,0,0,0,.76);
  // Curved front apron follows skirt, with a lightly scalloped hem.
  const apron=new T.BufferGeometry(),verts=[];const rows=[[.99,.115,.126],[.86,.159,.174],[.72,.199,.213],[.64,.204,.23]];
  function apronPoint(r,i){const [y,w,z]=rows[r],u=(i-4)/4;return [w*u,y+(r===3?.015*Math.cos(u*Math.PI*4):0),z-.045*u*u];}
  for(let r=0;r<3;r++)for(let i=0;i<8;i++){const a=apronPoint(r,i),b=apronPoint(r,i+1),c=apronPoint(r+1,i+1),d=apronPoint(r+1,i);verts.push(...a,...d,...c,...a,...c,...b);}
  apron.setAttribute('position',new T.Float32BufferAttribute(verts,3));apron.computeVertexNormals();
  const am=ivory.clone();am.side=T.DoubleSide;mesh(g,'cream half apron',apron,am,0,0,0);
  box(g,'apron pocket',.072,.79,.208,.088,.08,.012,piping).rotation.x=.20;
  oval(g,'apron bow left',-.073,1.05,-.135,.083,.045,.03,ivory);oval(g,'apron bow right',.073,1.05,-.135,.083,.045,.03,ivory);oval(g,'apron bow knot',0,1.05,-.155,.035,.035,.025,ivory);
  panel(g,'left pointed collar',[[-.12,1.464],[-.008,1.442],[-.07,1.315],[-.15,1.40]],.157,am);
  panel(g,'right pointed collar',[[.12,1.464],[.008,1.442],[.07,1.315],[.15,1.40]],.157,am);
  for(const [y,z] of [[1.13,.14],[1.22,.178],[1.29,.19]])oval(g,'pearl uniform button',0,y,z,.017,.017,.009,ivory);
  box(g,'gold name badge',.143,1.36,.174,.115,.04,.018,'brass');
  shellPart(g,'chrome neck',[[.075,1.46],[.075,1.56],[.092,1.59]],chrome,0,0,0,.9);
  for(const side of [-1,1]){
   const arm=new T.Group();arm.name='articulated service arm';arm.position.set(side*.292,1.43,0);g.add(arm);arms.push(arm);
   oval(arm,'short puff sleeve',0,-.071,0,.087,.11,.08,enamel);
   box(arm,'cream sleeve cuff',0,-.157,0,.136,.045,.138,ivory);
   oval(arm,'upper arm enamel',0,-.235,0,.053,.085,.054,ivory);
   oval(arm,'chrome elbow',0,-.328,0,.052,.045,.052,chrome);
   oval(arm,'forearm',0,-.451,0,.044,.126,.046,ivory);
   oval(arm,'chrome wrist',0,-.571,0,.043,.037,.045,chrome);
   oval(arm,'chrome mitten',0,-.62,0,.064,.059,.059,chrome);
  }
  const head=new T.Group();head.name='articulated head';head.position.set(0,1.54,0);g.add(head);
  // Faceted sculpted bob, swept fringe, cat-eye styling and polished robot accents.
  oval(head,'sculpted bob rear',0,.185,-.059,.208,.198,.145,hair);
  oval(head,'rounded cream face',0,.155,.020,.183,.171,.153,ivory);
  for(const side of [-1,1]){
   oval(head,'side rolled bob',side*.17,.157,-.025,.057,.151,.078,hair);
   oval(head,'chrome ear housing',side*.188,.145,.005,.033,.059,.047,chrome);
   oval(head,'ear stud',side*.195,.093,.044,.018,.022,.018,chrome);
   const liner=oval(head,'cat eye liner',side*.075,.187,.153,.064,.028,.021,rubber);liner.rotation.z=side*.16;
   const eye=oval(head,'amber eye',side*.075,.187,.170,.043,.019,.012,eyeMat);eye.rotation.z=side*.16;
   oval(head,'dark pupil',side*.073,.188,.181,.014,.017,.006,rubber);
   const brow=oval(head,'arched brow',side*.079,.229,.145,.048,.009,.009,hair);brow.rotation.z=side*.14;
   for(let j=0;j<2;j++){const lash=box(head,'outer eyelash',side*(.129+j*.009),.202+j*.009,.161,.008,.024,.009,rubber);lash.rotation.z=-side*.55;}
   oval(head,'rouge cheek',side*.121,.126,.134,.028,.015,.008,lipstick);
  }
  const fringe=oval(head,'swept fringe',-.068,.289,.099,.125,.061,.061,hair);fringe.rotation.z=-.29;
  oval(head,'rolled fringe',.071,.306,.078,.096,.058,.071,hair).rotation.z=.28;
  oval(head,'small nose',0,.148,.172,.022,.028,.021,ivory);
  const smile=new T.Group();smile.name='friendly segmented smile';head.add(smile);
  oval(smile,'lipstick lower lip',0,.079,.153,.048,.014,.012,lipstick);
  for(const side of [-1,1])oval(smile,'lipstick upper lip',side*.020,.093,.157,.028,.012,.010,lipstick).rotation.z=side*-.12;
  oval(smile,'smile opening',0,.086,.165,.029,.005,.005,rubber);
  const cap=new T.Group();cap.name='burgundy waitress cap';head.add(cap);cap.position.set(.04,.331,-.012);cap.rotation.z=-.17;
  shellPart(cap,'pillbox cap',[[.123,0],[.125,.018],[.105,.075],[.04,.086],[0,.086]],enamel,0,0,0,.7);
  shellPart(cap,'cream cap band',[[.124,.01],[.127,.018],[.122,.034]],ivory,0,0,0,.71);
  box(cap,'cap service emblem',0,.035,.089,.044,.028,.012,'brass');
  return {g,legs,arms,head,wheel,wheelRadius:.215,wheelLast:null};
 }
 function rollWaitress(bot){const p=bot.g.position,prev=bot.wheelLast;bot.wheelLast=[p.x,p.z];if(!prev)return;const d=Math.hypot(p.x-prev[0],p.z-prev[1]);if(d<=2)bot.wheel.rotation.x=(bot.wheel.rotation.x+d/bot.wheelRadius)%(Math.PI*2);}
 const waitress=dinerWaitress(),chef=robot('DINER CHEF BOT','teal',true);
 // R020: common anger rendering for service bots and standard robot residents.
 const angryEyes=new WeakMap();
 // R021: slow red warning pulse. Never alternate with white or black; each
 // robot owns its cloned eye materials and its own pulse start time.
 function angerPulse(t){const u=.5+.5*Math.cos(Math.PI*2*Math.max(0,t)/1.10);return (Math.round(125+130*u)<<16)|(Math.round(8+24*u)<<8)|Math.round(8+24*u);}
 function setAngryEyes(g,on,t=clock){if(!g?.traverse)return false;const prior=angryEyes.get(g);if(!on){if(prior){for(const [m,base,red] of prior){m.material=base;red.dispose();}angryEyes.delete(g);}return false;}if(prior){const color=angerPulse(t-prior.started);for(const [,base,red] of prior){red.color.setHex(color);if(red.emissive)red.emissive.setHex(color);}return true;}
  const eyes=[],head=g.userData?.spec?.type==='robot'?g.userData.head:null,eyeColor=head?new T.Color(g.userData.spec.colors.eyes):null;
  g.traverse(m=>{const a=m.geometry?.parameters,named=m.isMesh&&/^(eyes?|amber eye)$/i.test(m.name),legacy=m.isMesh&&a?.width===.07&&a?.height===.07&&a?.depth===.03&&Math.abs(m.position.y-1.2)<.01&&Math.abs(m.position.z-.17)<.01;
   let kit=false;if(head&&m.parent?.parent===head&&m.isLineSegments&&m.material?.color?.equals(eyeColor)){const a=m.parent.geometry?.parameters;if(a?.depth<=.022&&Math.abs(m.parent.position.y-.04)<.006&&m.parent.position.z>.15)kit=true;}
   if(head&&m.parent===head&&m.material?.color?.equals(eyeColor)){if(m.isMesh&&a?.depth<=.022&&Math.abs(m.position.y-.04)<.006&&m.position.z>.15)kit=true;else if(m.isLineSegments){const q=m.geometry.attributes.position;if(q?.count){kit=true;for(let i=0;i<q.count;i++)if(q.getY(i)<-.038||q.getY(i)>.118||q.getZ(i)<.15){kit=false;break;}}}}
   if(m.material?.color&&(named||legacy||kit))eyes.push(m);});
  const states=eyes.map(m=>{const base=m.material,red=base.clone();red.color.setHex(0xff2020);if(red.emissive)red.emissive.setHex(0xff1010);m.material=red;return [m,base,red];});if(states.length){states.started=t;angryEyes.set(g,states);}return states.length>0;}

 // R203: observable kitchen work, using the actual order queue.
 const rail=new T.Group();rail.name='CHEF ORDER TICKET RAIL';rail.position.set(12.65,1.80,-14.63);root.add(rail);
 box(rail,'stainless ticket rail',0,0,0,3.65,.075,.09,'steel');for(const x of [-1.76,1.76])box(rail,'rail wall bracket',x,0,-.52,.075,.075,1.04,'steel');
 const tickets=new Map(),unposted=[],deferredTickets=new Map(),missingPassTickets=new Map(),pocketedTickets=new Set();let ticketPosting=0,chefTask='idle',idleAt=0,idleMode='rest',idleUntil=0;
 // A separate physical inbox on the left side of the pass, away from the food tray.
 let refusedCount=0,argumentCount=0,peakDeferred=0,collectingDeferred=false,collectTime=0;
 const missingDisputes=new Map();
 function deferTicket(r){if(r.submitted||r.deferred||deferredTickets.has(r.id))return;const used=new Set([...deferredTickets.values()].map(m=>m.userData.inboxSlot));let i=0;while(used.has(i))i++;const m=makeTicket(r);m.userData.inboxSlot=i;m.name='DEFERRED ORDER '+r.id;m.rotation.x=-Math.PI/2;m.rotation.z=(i%3-1)*.12;m.position.set(11.48+(i%2)*.24,1.237+Math.floor(i/2)*.009,-10.85+(i%2)*.04);root.add(m);deferredTickets.set(r.id,m);r.deferred=true;peakDeferred=Math.max(peakDeferred,deferredTickets.size);}
 function collectTicket(r){const m=deferredTickets.get(r.id);if(!m)return;root.remove(m);m.material.map.dispose();m.material.dispose();m.geometry.dispose();deferredTickets.delete(r.id);r.deferred=false;unposted.push(r);}
 function freshTicket(r){return !r.submitted&&!r.deferred;}
 // The paper is a physical object, not the authoritative order record. A stolen
 // ticket delays service until staff discover the missing copy and replace it.
 function stealPassTicket(id,expected){const m=deferredTickets.get(id),r=pending.find(q=>q.id===id);if(!m||m!==expected||!r||!r.deferred||!m.visible)return false;
  root.remove(m);m.material.map.dispose();m.material.dispose();m.geometry.dispose();deferredTickets.delete(id);missingPassTickets.set(id,clock+15);pocketedTickets.add(id);notify('POCKETED ORDER TICKET #'+id);return true;}
 function recoverPassTickets(){for(const [id,due] of missingPassTickets){const r=pending.find(q=>q.id===id);if(!r||!r.deferred){missingPassTickets.delete(id);continue;}if(clock<due)continue;missingPassTickets.delete(id);r.deferred=false;deferTicket(r);if(!missingDisputes.has(id))missingDisputes.set(id,clock);notify('CHEF · Where did that ticket go? I need another copy of #'+id+'.');}}

 function makeTicket(r){const c=document.createElement('canvas');c.width=128;c.height=192;const ctx=c.getContext('2d');ctx.fillStyle='#fff0ce';ctx.fillRect(0,0,128,192);ctx.fillStyle='#342b26';ctx.textAlign='center';ctx.font='bold 22px monospace';ctx.fillText((r.carryout?'TO GO #':'#')+r.id,64,30);ctx.font='bold 15px monospace';for(const [i,t] of (r.kind==='burger'?['BURGER','FRIES','SODA']:['SOUP','TOAST','SODA']).entries())ctx.fillText(t,64,66+i*29);ctx.fillRect(12,44,104,2);const m=new T.Mesh(new T.PlaneGeometry(.31,.43),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),side:T.DoubleSide}));m.name='KITCHEN TICKET '+r.id;return m;}
 function ticketSlot(){const used=new Set([...tickets.values()].map(m=>m.userData.slot));for(let i=0;i<8;i++)if(!used.has(i))return i;return -1;}
 function ticketX(slot){return 12.65-1.47+slot*.42;}
 function postTicket(r){const slot=ticketSlot();if(slot<0)return false;const m=makeTicket(r);m.userData.slot=slot;m.position.set(ticketX(slot)-12.65,-.205,.065);rail.add(m);tickets.set(r.id,m);r.submitted=true;return true;}
 function removeTicket(id){const m=tickets.get(id);if(m){rail.remove(m);m.material.map.dispose();m.material.dispose();m.geometry.dispose();tickets.delete(id);}}
 // Radio is deliberately a silent prop: the district Mixcloud remains the only music source.
 const radio=new T.Group();radio.name='CHEF FM RADIO';radio.position.set(10.48,1.48,-14.57);root.add(radio);
 box(root,'radio shelf',10.48,1.30,-14.57,1.28,.09,.48,'steel');for(const x of [10.08,10.88])box(root,'radio shelf support',x,1.185,-14.69,.06,.22,.20,'steel');
 box(radio,'radio cabinet',0,0,0,1.10,.32,.32,'dark');for(const x of [-.36,.36]){const m=new T.Mesh(new T.CylinderGeometry(.123,.123,.035,16),mats.black);m.rotation.x=Math.PI/2;m.position.set(x,0,.177);radio.add(m);box(radio,'speaker grille',x,0,.20,.17,.025,.012,'steel');}
 box(radio,'FM dial',0,.055,.18,.35,.105,.025,'cream');const needle=box(radio,'tuning needle',0,.055,.199,.018,.075,.012,'red');box(radio,'tune knob',.08,-.095,.185,.075,.06,.045,'brass');box(radio,'radio handle',0,.22,0,.54,.055,.06,'steel');for(const x of [-.24,.24])box(radio,'handle mount',x,.175,0,.055,.12,.06,'steel');const antenna=box(radio,'antenna',-.47,.40,-.08,.025,.65,.025,'steel');antenna.rotation.z=.20;
 const grillFood=new T.Group();grillFood.name='CHEF GRILL BURGER';grillFood.position.set(12.67,1.17,-14.91);root.add(grillFood);
 const patty=new T.Mesh(new T.CylinderGeometry(.17,.17,.065,12),mats.patty);patty.position.y=.045;grillFood.add(patty);const bun=new T.Mesh(new T.CylinderGeometry(.19,.19,.085,12),mats.bun);bun.position.set(-.42,.045,.02);grillFood.add(bun);const bunTop=bun.clone();bunTop.position.set(-.42,.045,-.36);grillFood.add(bunTop);patty.material=patty.material.clone();grillFood.visible=false;
 const pot=new T.Group();pot.name='CHEF SOUP POT';pot.position.set(13.23,1.20,-14.74);root.add(pot);const potBody=new T.Mesh(new T.CylinderGeometry(.28,.23,.27,12),mats.steel);pot.add(potBody);const liquid=new T.Mesh(new T.CylinderGeometry(.254,.254,.025,12),mats.soup);liquid.position.y=.14;pot.add(liquid);for(const x of [-.31,.31])box(pot,'pot handle',x,.04,0,.13,.06,.14,'dark');
 const soupBowl=new T.Mesh(new T.CylinderGeometry(.16,.12,.105,12),mats.cream);soupBowl.name='SOUP PREPARATION BOWL';soupBowl.position.set(12.74,1.18,-14.59);root.add(soupBowl);soupBowl.visible=false;const bowlLiquid=new T.Mesh(new T.CylinderGeometry(.145,.145,.02,12),mats.soup);bowlLiquid.position.y=.055;soupBowl.add(bowlLiquid);bowlLiquid.scale.setScalar(.01);
 const pour=box(root,'visible soup stream',12.74,1.40,-14.59,.035,.28,.035,'soup');pour.visible=false;
 const tool=new T.Group();tool.name='CHEF COOKING UTENSIL';chef.arms[1].add(tool);tool.position.set(0,-.45,.07);box(tool,'utensil handle',0,-.10,0,.035,.23,.035,'steel');const spatula=box(tool,'spatula blade',0,-.24,0,.15,.13,.025,'steel');const ladle=new T.Mesh(new T.SphereGeometry(.08,10,6),mats.steel);ladle.scale.set(1,.4,1);ladle.position.y=-.24;tool.add(ladle);tool.visible=false;
 // R204: ingredients visibly travel with the chef; each action has a real station.
 const heldIngredient=new T.Group();heldIngredient.name='CHEF HELD INGREDIENT';chef.arms[0].add(heldIngredient);heldIngredient.position.set(0,-.48,.10);
 const ingredientModels={};for(const [key,r,h,mat] of [['bread',.15,.095,'bun'],['meat',.16,.06,'patty'],['bowl',.14,.11,'cream'],['cup',.065,.18,'white'],['lettuce',.14,.035,'lettuce']]){const m=new T.Mesh(new T.CylinderGeometry(r,r,h,12),mats[mat]);m.name='held '+key;heldIngredient.add(m);ingredientModels[key]=m;m.visible=false;}
 const potatoes=box(heldIngredient,'held potatoes',0,0,0,.22,.13,.18,'cream');ingredientModels.potatoes=potatoes;potatoes.visible=false;
 const soupStock=box(heldIngredient,'held soup stock',0,0,0,.19,.19,.19,'soup');ingredientModels.stock=soupStock;soupStock.visible=false;
 const prepStock=new T.Group();prepStock.name='CHEF PREP INGREDIENTS';root.add(prepStock);prepStock.position.set(12.12,1.13,-14.60);const stagedBread=new T.Mesh(new T.CylinderGeometry(.15,.15,.095,12),mats.bun);stagedBread.position.set(-.18,.05,0);prepStock.add(stagedBread);const stagedMeat=new T.Mesh(new T.CylinderGeometry(.16,.16,.06,12),mats.patty);stagedMeat.position.set(.18,.04,0);prepStock.add(stagedMeat);const stagedPotatoes=box(prepStock,'staged potatoes',.47,.05,0,.19,.08,.15,'cream');const stagedStock=box(prepStock,'staged soup stock',.18,.08,0,.17,.16,.17,'soup');const stagedLettuce=box(prepStock,'staged lettuce',-.18,.055,.23,.22,.035,.15,'lettuce');const stagedBowl=new T.Mesh(new T.CylinderGeometry(.14,.11,.10,12),mats.cream);stagedBowl.position.set(-.43,.05,0);prepStock.add(stagedBowl);
 const platedDrink=new T.Mesh(new T.CylinderGeometry(.065,.065,.18,12),mats.white);platedDrink.name='CHEF FILLED SODA';platedDrink.position.set(12.17,1.23,-14.48);root.add(platedDrink);platedDrink.visible=false;
 const cupAtSoda=new T.Mesh(new T.CylinderGeometry(.065,.065,.18,12),mats.white);cupAtSoda.position.set(0,.15,.21);soda.add(cupAtSoda);cupAtSoda.visible=false;
 const soupShelf=box(root,'clean bowls shelf',9.70,1.63,-11.65,.56,.08,.68,'steel');for(let i=0;i<3;i++){const m=new T.Mesh(new T.CylinderGeometry(.14,.10,.085,12),mats.cream);m.position.set(9.70,1.72+i*.06,-11.65);root.add(m);}box(root,'soup stock carton',17.16,1.53,-14.73,.19,.22,.20,'soup');
 const K={bread:[10.48,-12.7],fridge:[16.28,-13.68],prep:[12.16,-14.00],rack:[14.55,-14.08],grill:[12.7,-14.08],fryer:[14.03,-14.08],soup:[12.7,-14.08],bowls:[10.44,-11.65],toast:[10.02,-14.08],soda:[16.42,-12.15]};
 const action=(task,station,duration,more={})=>({task,station,duration,...more});
 const gather=(name,station)=>[action('fetch '+name,station,1.3,{fetch:name}),action('set '+name,'prep',.8,{drop:name})];
 const recipes={burger:[...gather('bread','bread'),...gather('meat','fridge'),...gather('potatoes','fridge'),...gather('lettuce','fridge'),action('collect spatula','rack',1.2,{takeTool:true}),action('load grill','grill',2),action('grilling','grill',80,{cook:true}),action('frying','fryer',20,{cook:true}),action('grilling','grill',20,{cook:true}),action('return spatula','rack',1.1,{returnTool:true})],soup:[...gather('bread','bread'),...gather('stock','fridge'),...gather('bowl','bowls'),action('collect ladle','rack',1.2,{takeTool:true}),action('load soup','soup',2),action('soup','soup',50,{cook:true}),action('toasting','toast',10,{cook:true}),action('return ladle','rack',1.1,{returnTool:true})]};
 for(const a of Object.values(recipes))a.push(action('get soda cup','soda',1.1,{fetch:'cup'}),action('fill soda','soda',3.2),action('set soda','prep',.8,{drop:'cup'}));
 const handPaper=new T.Group();handPaper.name='ORDER HANDOFF PAPER';waitress.arms[0].add(handPaper);handPaper.position.set(0,-.65,.08);box(handPaper,'receipt',0,0,0,.13,.21,.012,'cream');handPaper.visible=false;
 const orderPad=new T.Group();orderPad.name='WAITRESS ORDER PAD';waitress.g.add(orderPad);orderPad.position.set(-.12,1.27,.39);orderPad.rotation.x=.25;
 box(orderPad,'order pad backing',0,0,0,.24,.028,.29,'wood');box(orderPad,'receipt paper',0,.018,0,.218,.012,.265,'cream');box(orderPad,'pad clip',0,.034,-.112,.13,.025,.035,'steel');
 const ink=[];for(let i=0;i<5;i++){const m=box(orderPad,'receipt writing',-.025,.026,-.074+i*.037,.13-i%2*.035,.004,.009,'dark');ink.push(m);}orderPad.visible=false;
 const orderPen=new T.Group();orderPen.name='WAITRESS ORDER PENCIL';waitress.g.add(orderPen);box(orderPen,'pencil',0,.065,0,.018,.13,.018,'brass');box(orderPen,'pencil tip',0,.006,0,.012,.018,.012,'dark');orderPen.visible=false;
 const chefKnife=new T.Group();chefKnife.name='CHEF CARTOON KITCHEN KNIFE';chef.arms[1].add(chefKnife);chefKnife.position.set(0,-.45,.09);box(chefKnife,'knife handle',0,-.045,0,.07,.17,.07,'wood');box(chefKnife,'wide kitchen blade',0,-.25,.025,.15,.29,.035,'steel');chefKnife.visible=false;
 const chefPaper=new T.Group();chefPaper.name='CHEF HELD TICKET';chef.arms[0].add(chefPaper);chefPaper.position.set(0,-.49,.08);box(chefPaper,'receipt',0,0,0,.13,.21,.012,'cream');chefPaper.visible=false;
 const broom=new T.Group();broom.name='WAITRESS BROOM';waitress.arms[1].add(broom);broom.position.set(0,-.60,.10);box(broom,'broom handle',0,-.20,0,.035,1.10,.035,'wood');box(broom,'broom bristles',0,-.80,0,.29,.16,.09,'brass');broom.visible=false;
 // R200: personal breaks use the actual staff model and the public doorway.
 const cigarette=new T.Group();cigarette.name='WAITRESS CIGARETTE';waitress.arms[1].add(cigarette);cigarette.position.set(0,-.62,.11);
 box(cigarette,'paper',0,-.055,0,.026,.13,.026,'white');box(cigarette,'filter',0,.025,0,.027,.035,.027,'brass');box(cigarette,'ember',0,-.125,0,.028,.018,.028,new T.MeshBasicMaterial({color:0xe37c47}));cigarette.visible=false;
 const smoke=[];for(let i=0;i<6;i++){const m=new T.Mesh(new T.SphereGeometry(.055,8,6),new T.MeshBasicMaterial({color:0xb8b8b8,transparent:true,opacity:0,depthWrite:false}));m.name='CIGARETTE SMOKE';m.visible=false;root.add(m);smoke.push(m);}
 let nextBreak=120+Math.random()*120,urgentBreak=900+Math.random()*420,breakRetry=0,breakInfo=null,breakCount=0;
 const catLanding=[19.55,-6.25],catRoof=[20.64,2.15,-6.25],broomPoint=[18.5,-9.6];
 const broomRack=new T.Group();broomRack.name='BROOM STORAGE';root.add(broomRack);box(broomRack,'handle',18.65,.85,-10.55,.035,1.35,.035,'wood');box(broomRack,'bristles',18.65,.18,-10.55,.29,.16,.09,'brass');
 // R025: independent cat visits, reserved perches, and rare wet-weather animal rush.
 const catSillGround=[9.5,4.35],catSill=[9.5,1.05,3.54],catOutsideDoor=[16,4.35],catInsideDoor=[16,1.65],catSafe=[10,6.35];
 box(root,'EXTERIOR CAT WINDOWSILL',9.5,.99,3.50,1.85,.12,.55,'brass');
 function catClear(x,z){return x>=4.2&&x<=73&&z>=-10.65&&z<=21.5&&!lot.solids.some(r=>x>r[0]-.12&&x<r[1]+.12&&z>r[2]-.12&&z<r[3]+.12);}
 let catVisit=null,catRain=false,catTryAt=0,nextArcadeCheck=180+Math.random()*180,doorJob=null,weatherKnown=false,weatherBad=false,doorRetry=0,catWaveUntil=0,catWaveAt=null;
 const catVisits=new Map(), extraCats=[], rainDogs=[];
 const animalStats={rushes:0,entered:0,cleared:0,barks:0,peakInside:0};
 let creatorRush=false,creatorRushOpenUntil=0;
 let animalWet=false,rushPending=false,rushUntil=0,extraTryAt=0,animalListener=null,barkAudio=null,nextBark=0,rushUsed=false,rushReactAt=0;
 const catSpots=[
  {id:'robot-rally',landing:catLanding,roof:catRoof},
  {id:'neon-orbit',landing:[19.55,-7.35],roof:[20.64,2.15,-7.35]},
  {id:'ghost-maze',landing:[19.55,-5.15],roof:[20.64,2.15,-5.15]},
  {id:'window-aisle',landing:[8.6,.6],roof:null},
  {id:'booth-aisle',landing:[8.65,-5.7],roof:null},
  {id:'arcade-floor',landing:[18.5,-4.5],roof:null}
 ];
 function catLandingFor(v){return v.spot?.landing||catLanding;}
 function catChooseSpot(v){const p=v.cat.g.position,from=[p.x,p.z],used=new Set([...catVisits.values()].filter(q=>q!==v).map(q=>q.spot?.id));
  const options=catSpots.filter(q=>!used.has(q.id));if(options.length){const start=Math.floor(Math.random()*options.length);for(let i=0;i<options.length;i++){const spot=options[(start+i)%options.length];if(catRoute(v,spot.landing,'arcade')){v.spot=spot;return true;}}}return false;}
 function catAdd(c,to,phase,wet){const v={cat:c,route:[],scale:c.g.scale.clone(),noticed:false,wet,phase};if(!catRoute(v,to,phase))return false;catVisits.set(c,v);c.dinerManaged=true;c.g.visible=true;return true;}
 function animalModel(kind,color){const factory=scope.ConveyorLifeModels;if(!factory)return null;const mat=new T.MeshLambertMaterial({color});const mesh=(geo,c,x,y,z,parent)=>{const m=new T.Mesh(geo,c===color?mat:new T.MeshLambertMaterial({color:c}));m.position.set(x,y+geo.parameters.height/2,z);parent.add(m);return m;};return factory.create('city1-'+kind,{THREE:T,asPeople:fn=>fn(),unlit:fn=>fn(),scene:root,bx:(w,h,d,c,x,y,z,p)=>mesh(new T.BoxGeometry(w,h,d),c,x,y,z,p),cone:(r,h,c,x,y,z,p)=>mesh(new T.ConeGeometry(r,h,8),c,x,y,z,p)},[color]);}
 function extraCat(i){if(!extraCats[i]){const g=animalModel('cat',[0x3a3a46,0xf2f2ef,0x92745c][i]);if(!g)return null;g.name='RIVERFRONT VISITING CAT '+(i+1);g.visible=false;extraCats[i]={g,extra:true,dinerAvoidUntil:0};}return extraCats[i];}
 function sendExtra(i,wet,rush=false){const c=extraCat(i);if(!c||catVisits.has(c)||clock<(c.dinerAvoidUntil||0))return false;const start=rush?[[15.15,4.35],[16,4.65],[16.85,4.35]][i]:[[12.7,6.65],[19.1,6.4],[16,6.8]][i];if(!guestClear(...start,true))return false;c.g.position.set(start[0],0,start[1]);const target=[15.65+i*.32,4.35+i*.30];const ok=catAdd(c,target,'dash',wet);if(ok){const v=catVisits.get(c);v.entry=[15.55+i*.45,1.65];if(rush)v.rush=true;}return ok;}
 function barkAt(g){const p=animalListener;if(!p||scope.SND?.muted||Math.hypot(p.x-g.position.x,p.z-g.position.z)>22)return;const AC=scope.AudioContext||scope.webkitAudioContext;if(!AC||scope.SND?.state?.()!=='running')return;try{barkAudio||=new AC();if(barkAudio.state!=='running'){barkAudio.resume().catch(()=>{});return;}const t=barkAudio.currentTime,dist=Math.hypot(p.x-g.position.x,p.z-g.position.z),vol=.12*Math.max(.05,1-dist/22)*(doorOpen()<.82&&insideDiner(p)?.5:1);for(const off of [0,.24]){const o=barkAudio.createOscillator(),f=barkAudio.createBiquadFilter(),gain=barkAudio.createGain();o.type='sawtooth';o.frequency.setValueAtTime(190,t+off);o.frequency.exponentialRampToValueAtTime(73,t+off+.15);f.type='lowpass';f.frequency.value=720;o.connect(f);f.connect(gain);gain.connect(barkAudio.destination);gain.gain.setValueAtTime(.0001,t+off);gain.gain.exponentialRampToValueAtTime(vol,t+off+.025);gain.gain.exponentialRampToValueAtTime(.0001,t+off+.19);o.start(t+off);o.stop(t+off+.21);o.onended=()=>{o.disconnect();f.disconnect();gain.disconnect();};}}catch(_){}}
 function dogRush(dt,on){for(let i=0;i<3;i++){let d=rainDogs[i];if(on&&!d){const g=animalModel('dog',[0xb07a4a,0xddd5bb,0x4c494c][i]);if(!g)continue;g.name='RAINING CATS AND DOGS — DOG '+(i+1);g.visible=false;d=rainDogs[i]={g,home:[[11.5,8],[20.6,8],[17.8,9]][i],goal:[[15.65,5.35],[17.7,5.4],[19.1,6.5]][i],route:[],on:false};}
   if(!d)continue;const g=d.g,p=g.position;if(on!==d.on){d.on=on;if(on&&!g.visible){p.set(d.home[0],0,d.home[1]);g.visible=true;}d.route=guestPath([p.x,p.z],on?d.goal:d.home)||[];d.retry=clock+2;}
   if(!g.visible)continue;if(!d.route.length&&Math.hypot(p.x-(on?d.goal:d.home)[0],p.z-(on?d.goal:d.home)[1])>.1&&clock>=d.retry){d.retry=clock+2;d.route=guestPath([p.x,p.z],on?d.goal:d.home)||[];}
   if(d.route.length){const q=d.route[0],dx=q[0]-p.x,dz=q[1]-p.z,dist=Math.hypot(dx,dz),step=Math.min(dist,dt*2.7);if(dist<.01)d.route.shift();else if(p.z+dz/dist*step>4.25&&catClear(p.x+dx/dist*step,p.z+dz/dist*step)){p.x+=dx/dist*step;p.z+=dz/dist*step;g.rotation.y=Math.atan2(dx,dz);if(dist-step<.01)d.route.shift();}else{d.route=[];d.retry=clock+2;}}
   else if(!on){if(Math.hypot(p.x-d.home[0],p.z-d.home[1])<.15)g.visible=false;}else{g.rotation.y=Math.atan2(16-p.x,3.36-p.z);g.userData.head.rotation.x=doorOpen()<.82?-.20+.26*Math.sin(clock*10+i):0;g.userData.tail.rotation.z=.35*Math.sin(clock*6+i);}
  }if(on&&doorOpen()<.82&&clock>=nextBark){nextBark=clock+1.5+Math.random()*2;const dogs=rainDogs.filter(d=>d?.g.visible&&!d.route.length);if(dogs.length){animalStats.barks++;barkAt(dogs[Math.floor(Math.random()*dogs.length)].g);}}
 }
 const publicDoorPoint=[16,2.38];
 function weatherFrame(bad){if(!weatherKnown||bad!==weatherBad){weatherKnown=true;weatherBad=bad;doorJob=bad?'close':(doorOpen()<.82&&Math.random()<.5?'open':null);doorRetry=clock;}}
 function publicDoorSchedule(){if(!doorJob||clock<doorRetry)return false;
  if((doorJob==='close'&&doorOpen()<.05)||(doorJob==='open'&&doorOpen()>.95)){doorJob=null;return false;}
  doorRetry=clock+5;if(!walkTo(...publicDoorPoint,'weather-door-at'))return false;job={type:'weather-door',action:doorJob};staffState('weather-door-walk');return true;
 }
 function doorDirective(){const p=waitress.g.position,at=Math.hypot(p.x-16,p.z-publicDoorPoint[1])<.36;
  const action=at&&staff==='weather-door-at'&&elapsed>=.45&&job?.action===doorJob?doorJob:null;
  return {action:counterIntrusion?.full&&counterIntrusion.stage==='escort'||staff==='intruder-return'?'open':action,escort:!!(counterIntrusion?.full&&counterIntrusion.stage==='escort')||staff==='intruder-return'||at&&staff==='cat-door-hold',crossing:!!(counterIntrusion?.full&&counterIntrusion.stage==='escort')||staff==='intruder-return'||[...catVisits.values()].some(v=>['enter','exit','retreat'].includes(v.phase)&&Math.abs(v.cat.g.position.x-16)<1.1&&Math.abs(v.cat.g.position.z-3.36)<1.15)};
 }
 // Rest on the real roof/sill using the existing world cat rig. No global model swap.
 function catRest(v,place){
  const g=v.cat.g,h=g.userData.head,t=g.userData.tail;
  if(!v.rest){const parts=g.children.filter(o=>o.isMesh&&o.geometry?.parameters?.height);
   const body=parts.find(o=>o.geometry.parameters.depth>.4),legs=parts.filter(o=>o.geometry.parameters.height===.16);
   if(!body||legs.length!==4||!h||!t)return;
   const eyes=h.children.filter(o=>o.isMesh&&o.geometry?.parameters?.width===.03);
   const ears=h.children.filter(o=>o.isMesh&&o.geometry?.type==='ConeGeometry');
   const snap=o=>({o,p:o.position.clone(),q:o.quaternion.clone(),s:o.scale.clone()});
   v.rest={at:clock,body:snap(body),legs:legs.map(snap),head:snap(h),tail:snap(t),eyes:eyes.map(snap),ears:ears.map(snap)};
  }
  const r=v.rest,age=Math.max(0,clock-r.at),u=Math.min(1,age/.8),a=u*u*(3-2*u),sleep=place==='nap';
  const cycle=age%19,peek=sleep?Math.max(0,1-Math.abs(cycle-15)/1.1):1;
  const breath=.006*Math.sin(age*2.35),mix=(x,y)=>x+(y-x)*a;
  const b=r.body;b.o.position.y=mix(b.p.y,.115+breath);b.o.scale.y=mix(b.s.y,.88+breath*3);
  for(const l of r.legs){l.o.position.set(mix(l.p.x,Math.sign(l.p.x)*.052),mix(l.p.y,.039),mix(l.p.z,l.p.z*.83));l.o.scale.y=mix(l.s.y,.48);l.o.scale.z=mix(l.s.z,1.7);}
  const hd=r.head;hd.o.position.set(mix(hd.p.x,.018),mix(hd.p.y,.17+.095*peek+breath*.5),mix(hd.p.z,.235));hd.o.rotation.set(mix(0,.15*(1-peek)),mix(0,peek*.27*Math.sin(age*.65)),mix(0,.13*(1-peek)));
  for(const e of r.eyes)e.o.scale.y=mix(e.s.y,e.s.y*(.10+.90*peek));
  for(const e of r.ears)e.o.rotation.z=mix(0,Math.sign(e.p.x)*(.13+.12*Math.pow(Math.max(0,Math.sin(age*1.7)),12)));
  const tail=r.tail;tail.o.position.set(mix(tail.p.x,.14),mix(tail.p.y,.095),mix(tail.p.z,-.18));tail.o.rotation.set(mix(0,.10),mix(0,Math.PI+.10*Math.sin(age*1.1)),mix(0,.05*Math.sin(age*2)));
 }
 function catStand(v){if(!v.rest)return;const r=v.rest;for(const p of [r.body,...r.legs,r.head,r.tail,...r.eyes,...r.ears]){p.o.position.copy(p.p);p.o.quaternion.copy(p.q);p.o.scale.copy(p.s);}v.rest=null;}
 function catRoute(v,to,phase){const p=v.cat.g.position,path=guestPath([p.x,p.z],to);if(!path)return false;v.route=path;v.goal=to;v.phase=phase;v.retry=clock+2;return true;}
 function catJump(v,from,to,phase,next){catStand(v);v.phase=phase;v.jumpAt=clock;v.jumpFrom=from;v.jumpTo=to;v.jumpNext=next;v.route=[];}
 function catRelease(v){catStand(v);const c=v.cat,g=c.g,p=g.position;c.x=p.x;c.z=p.z;c.tx=p.x;c.tz=p.z;c.wait=2;c.dinerManaged=false;c.dinerSleeping=false;c.dinerAvoidUntil=clock+900+Math.random()*1200;g.scale.copy(v.scale);g.userData.head.rotation.x=0;catVisits.delete(c);if(c.extra)g.visible=false;if(catVisit===v)catVisit=null;animalStats.cleared++;}
 function catNotice(v){const p=v.cat.g.position,w=waitress.g.position,phone=['takeout-call','phone-call','phone-walk'].includes(staff);
  if(!insideDiner(w)||Math.hypot(w.x-p.x,w.z-p.z)>(v.phase==='nap'&&phone?5.0:3.0)||!segmentClear([w.x,w.z],v.phase==='nap'?catLandingFor(v):[p.x,p.z],true))return false;
  const heading=Math.atan2(p.x-w.x,p.z-w.z),angle=Math.atan2(Math.sin(heading-waitress.g.rotation.y),Math.cos(heading-waitress.g.rotation.y));
  return Math.abs(angle)<1.45||['takeout-call','phone-call','arcade-check'].includes(staff);
 }
 function catFrame(dt,bad,cat,entryOpportunity=doorOpen()>=.82){weatherFrame(bad);
  if(bad!==catRain){catRain=bad;catTryAt=clock;}
  if(bad!==animalWet){animalWet=bad;rushPending=bad&&Math.random()<.04; rushUsed=false;if(!bad)rushUntil=0;}
  if(creatorRush&&bad){rushPending=true;rushUsed=false;if(doorOpen()<.82){doorJob='open';if(staff!=='weather-door-walk'&&staff!=='weather-door-at')doorRetry=Math.min(doorRetry,clock);}}
  if(rushPending&&!rushUsed&&doorOpen()>=.82){rushPending=false;rushUsed=true;rushUntil=clock+95;animalStats.rushes++;if(creatorRush){creatorRush=false;creatorRushOpenUntil=clock+9;doorJob=null;for(const c of extraCats)if(c&&!catVisits.has(c)){c.rushUsed=false;c.dinerAvoidUntil=0;}}notify('WAITRESS · Oh no! It’s raining cats and dogs!');}
  if(creatorRushOpenUntil&&(clock>=creatorRushOpenUntil||[...catVisits.values()].filter(v=>v.rush&&v.cat.g.position.z<3.0).length>=3)){creatorRushOpenUntil=0;if(bad){doorJob='close';doorRetry=clock;}}
  const rush=bad&&clock<rushUntil;
  if(rush){for(let i=0;i<3;i++)if(clock>=rushUntil-95+i*.65&&!extraCats[i]?.rushUsed&&sendExtra(i,true,true))extraCats[i].rushUsed=true;}
  else if(clock>=extraTryAt){extraTryAt=clock+65+Math.random()*55;if(bad&&catVisits.size>=1&&catVisits.size<2&&Math.random()<.28)sendExtra(Math.floor(Math.random()*3),true);}
  if(!bad)for(const c of extraCats)if(c)c.rushUsed=false;
  dogRush(dt,rush);
  if(rush&&clock>=rushReactAt&&doorOpen()<.82&&rainDogs.some(d=>d?.g.visible&&!d.route.length)){rushReactAt=clock+12;notify('CHEF · What is all that barking?!');catWaveUntil=clock+2;catWaveAt=[16,3.36];}
  if(cat&&!catVisits.has(cat)&&clock>=catTryAt){catTryAt=clock+(bad?4:90+Math.random()*100);const p=cat.g.position,near=p.z>=3.7&&Math.hypot(p.x-9.5,p.z-4.35)<18;
   if(near&&clock>=(cat.dinerAvoidUntil||0)&&(bad||Math.random()<.08))catAdd(cat,catSillGround,'shelter',bad);}
  for(const v of [...catVisits.values()])catTick(v,dt,bad,entryOpportunity||rush);
  const inside=[...catVisits.values()].filter(v=>v.cat.g.position.z<3.3).length;animalStats.peakInside=Math.max(animalStats.peakInside,inside);
 }
 function catTick(v,dt,bad,entryOpportunity){const g=v.cat.g,p=g.position;
  if(v.jumpNext){const u=Math.min(1,(clock-v.jumpAt)/.65),a=v.jumpFrom,b=v.jumpTo;
   p.set(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u+.45*Math.sin(Math.PI*u),a[2]+(b[2]-a[2])*u);
   if(u>=1){const next=v.jumpNext;v.jumpNext=null;v.phase=next;
    if(next==='sill'){g.rotation.y=Math.PI/2;v.sillAt=clock;g.userData.head.rotation.x=0;}
    else if(next==='nap'){v.until=clock+12;g.rotation.y=-Math.PI/2;v.cat.dinerSleeping=true;catRest(v,'nap');}
    else if(next==='dash'){if(!catRoute(v,catOutsideDoor,'dash'))catRoute(v,catSillGround,'shelter');}
    else if(next==='leave-sill'){catRoute(v,catSafe,'exit');}
    else if(next==='exit'){if(!catRoute(v,[16,6.1],'exit')){v.phase='inside';v.until=clock+2;}}
   }return;}
  if(v.phase==='sill'){
   catRest(v,'sill');
   // Wet cats wait for a genuine person at the doors. A dry visit is rare.
   if(!bad&&v.wet){catJump(v,p.toArray(),[catSillGround[0],0,catSillGround[1]],'sill-down','leave-sill');return;}
   if(clock-v.sillAt>=2&&((entryOpportunity&&doorOpen()>=.82)||(!bad&&!v.wet&&doorOpen()>=.95))){
    catJump(v,p.toArray(),[catSillGround[0],0,catSillGround[1]],'sill-down','dash');}
   return;}
  if(v.phase==='nap'){catRest(v,'nap');if(clock>=v.until&&(catNotice(v)||clock-v.until>150))v.noticed=true;return;}
  if((v.phase==='enter'||v.phase==='arcade')&&!v.noticed&&(!v.rush||clock>rushUntil-82)&&catNotice(v)){
   v.noticed=true;catWaveUntil=clock+2;catWaveAt=[p.x,p.z];notify('WAITRESS · Hey! Shoo!');
   if((p.z>=3.0||doorOpen()>=.82)&&catRoute(v,[16,6.1],'retreat')){}
   else{v.phase='inside';v.route=[];v.until=clock+2;}return;}
  if(v.route.length){const a=v.route[0],dx=a[0]-p.x,dz=a[1]-p.z,d=Math.hypot(dx,dz),step=Math.min(d,dt*(['shelter','dash','enter','exit','retreat'].includes(v.phase)?3.2:1.55));
   if(d<.01)v.route.shift();else {const nx=p.x+dx/d*step,nz=p.z+dz/d*step;
    if(catClear(nx,nz)&&(!(Math.abs(nx-16)<1.4&&Math.abs(nz-3.36)<.55)||doorOpen()>=.82)){p.x=nx;p.z=nz;g.rotation.y=Math.atan2(dx,dz);if(v.cat.extra){g.userData.tail.rotation.x=.45+.23*Math.sin(clock*8);g.userData.head.rotation.x=.045*Math.sin(clock*11);}v.blocked=0;if(d-step<.01)v.route.shift();}
    else if(clock>=v.retry){v.retry=clock+2;const path=guestPath([p.x,p.z],v.goal);if(path)v.route=path;
     if(v.phase==='retreat'&&p.z<3.36&&doorOpen()<.82){v.phase='inside';v.route=[];v.until=clock+1;}
     else if(v.phase==='enter'&&p.z>3.7&&doorOpen()<.82){v.waitAt=clock;if(v.cat.extra)catRoute(v,[16,4.35],'dash');else catRoute(v,catSillGround,'shelter');}
    }
   }return;}
  if(v.phase==='shelter'){catJump(v,p.toArray(),catSill,'sill-up','sill');}
  else if(v.phase==='dash'){
   if(doorOpen()>=.82&&(entryOpportunity||!bad||v.rush)){catRoute(v,v.entry||catInsideDoor,'enter');}
   else if(!bad&&v.wet){catRoute(v,catSafe,'exit');}
   else if(!v.waitAt)v.waitAt=clock;
   else if(clock-v.waitAt>(v.cat.extra?30:8)){v.waitAt=0;if(v.cat.extra)catRoute(v,[16,6.1],'exit');else catRoute(v,catSillGround,'shelter');}
  }
  else if(v.phase==='enter'){animalStats.entered++;if(!catChooseSpot(v)){v.phase='inside';v.until=clock+12;}}
  else if(v.phase==='arcade'){if(v.spot?.roof)catJump(v,p.toArray(),v.spot.roof,'jump','nap');else{v.phase='nap';v.until=clock+12;v.cat.dinerSleeping=true;catRest(v,'nap');}}
  else if(v.phase==='exit'||v.phase==='retreat'){if(p.z<3.7){catRoute(v,[16,6.1],v.phase);return;}catRelease(v);}
 }
 function catStaffApproach(v){const p=v.cat.g.position,spots=v.phase==='nap'&&v.spot?.roof?[catLandingFor(v)]:[[p.x,p.z-.65],[p.x+.65,p.z],[p.x-.65,p.z],[p.x,p.z+.65]];return spots.some(q=>walkTo(...q,'cat-at'));}
 function shooCat(){const v=[...catVisits.values()].find(v=>clock>=(v.staffRetry||0)&&(v.phase==='nap'&&v.noticed||v.phase==='inside'&&clock>=v.until));if(!v||!walkTo(...broomPoint,'cat-broom'))return false;catVisit=v;job={type:'cat'};staffState('cat-fetch');return true;}

 function pose(bot,t,walking,carry){bot.head.rotation.set(0,0,0);bot.g.position.y=0;if(bot.wheel)rollWaitress(bot);bot.legs.forEach((m,i)=>m.rotation.x=walking?Math.sin(t*9+i*Math.PI)*.34:0);bot.arms.forEach((m,i)=>{m.scale.set(1,1,1);m.rotation.set(carry?-1.40:walking&&!bot.wheel?Math.sin(t*9+i*Math.PI+Math.PI)*.22:0,0,0);});if(bot.wheel&&carry)for(let i=0;i<2;i++)waitressReachLocal(bot,i,new T.Vector3((i?1:-1)*.25,1.02,.37));}
 // R021: big, continuous scolding gestures, keeping the broom on its own arm.
 function scoldPose(bot,t,withBroom=false){
  const wave=Math.sin(t*5.2),beat=Math.sin(t*7.1+.5),nod=Math.sin(t*8.4);
  bot.head.rotation.set(.10+.13*nod,.19*wave,.075*beat);
  if(withBroom){
   bot.arms[0].rotation.set(-1.32-.55*wave,0,-.32-.18*beat);
   bot.arms[1].rotation.set(-1.05-.38*beat,0,.19+.14*wave);
  }else{
   bot.arms[0].rotation.set(-1.42-.60*wave,0,-.52-.26*beat);
   bot.arms[1].rotation.set(-1.42+.60*wave,0,.52-.26*beat);
  }
 }
 function waitressReachLocal(bot,i,target){const arm=bot.arms[i],v=target.clone().sub(arm.position),d=v.length();if(d<.001)return;arm.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),v.normalize());arm.scale.y=Math.max(.56,Math.min(1.85,d/.62));}
 // Aim the actual articulated arm at a kitchen object. Limit telescoping on this simple robot rig.
 function reach(bot,i,x,y,z){if(bot.wheel){bot.g.updateMatrixWorld(true);waitressReachLocal(bot,i,bot.g.worldToLocal(new T.Vector3(x,y,z)));return;}const arm=bot.arms[i],v=bot.g.worldToLocal(new T.Vector3(x,y,z)).sub(arm.position),d=v.length();if(d<.001)return;arm.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),v.normalize());arm.scale.y=Math.max(.65,Math.min(1.70,d/.45));}

 // One physical tray per order, with distinguishable food models.
 const tray=new T.Group();tray.name='DINER FOOD TRAY';root.add(tray);tray.visible=false;
 box(tray,'tray-base',0,0,0,.66,.05,.43,'burgundy');for(const s of [-1,1]){box(tray,'tray-rim',s*.318,.035,0,.025,.045,.43,'brass');box(tray,'tray-rim',0,.035,s*.203,.66,.045,.025,'brass');}
 const food=new T.Group();tray.add(food);const burger=new T.Group(),soup=new T.Group(),fries=new T.Group(),toastFood=new T.Group(),drink=new T.Group();food.add(burger,soup,fries,toastFood,drink);burger.name='meal-burger';soup.name='meal-soup';fries.name='meal-fries';toastFood.name='meal-toast';drink.name='meal-drink';
 function cyl(p,name,x,y,z,r,h,mat){const m=new T.Mesh(new T.CylinderGeometry(r,r,h,12),mats[mat]);m.name=name;m.position.set(x,y,z);p.add(m);return m;}
 for(let stage=1;stage<=3;stage++){const g=new T.Group();g.name='burger-stage-'+stage;burger.add(g);g.visible=stage===3;const arc=stage===3?Math.PI*2:stage===2?Math.PI*1.35:Math.PI*.62;for(const [name,y,r,h,mat] of [['bottom bun',.055,.115,.06,'bun'],['patty',.105,.12,.04,'patty'],['lettuce',.14,.12,.025,'lettuce'],['top bun',.18,.115,.06,'bun']]){const m=new T.Mesh(new T.CylinderGeometry(r,r,h,20,1,false,.8,arc),mats[mat]);m.name=name;m.position.set(-.13,y,0);g.add(m);if(stage!==3)for(const a of [.8,.8+arc]){const cut=box(g,'bite edge',-.13+Math.sin(a)*r/2,y,Math.cos(a)*r/2,.006,h,r,mat);cut.rotation.y=a;}}}
 for(let i=0;i<6;i++)box(fries,'fries',.06+i*.022,.11,-.06+(i%2)*.04,.022,.16,.022,'fries');
 cyl(soup,'soup bowl',-.12,.085,0,.14,.12,'cream');cyl(soup,'soup',-.12,.15,0,.123,.02,'soup');box(toastFood,'toast',.09,.075,0,.16,.055,.12,'bun');
 cyl(drink,'drink',.23,.105,.07,.062,.17,'white');box(drink,'straw',.24,.23,.07,.018,.12,.018,'red');for(let i=0;i<3;i++)box(drink,'sip-'+i,.23,.065+i*.042,.134,.065,.021,.009,'teal');
 // Two actual waste/stack stations. Their approach faces point inward.
 const bins=[{x:9.25,z:-10.04,ry:0},{x:17.65,z:-10.30,ry:0}];
 const stacks=[];
 if(lot.solids.some(r=>Math.abs(r[0]-20.1)<.035&&Math.abs(r[1]-20.9)<.035&&Math.abs(r[2]-5.3)<.035&&Math.abs(r[3]-6.1)<.035)){
  const lid=new T.Mesh(new T.CylinderGeometry(.32,.32,.055,12),mats.steel);lid.name='OUTDOOR TRASH CAN LID';lid.position.set(20.5,.91,5.7);root.add(lid);sign(root,'outdoor trash label',['TRASH'],20.5,.61,6.01,.50,.22);}

 bins.forEach((b,i)=>{const g=new T.Group();g.position.set(b.x,0,b.z);g.rotation.y=b.ry;g.name='TRASH AND TRAY RETURN '+(i+1);root.add(g);
  box(g,'waste cabinet lower',0,.32,0,.78,.64,.68,'wood');box(g,'burgundy front',0,.34,.351,.70,.58,.045,'burgundy');for(const side of [-1,1])box(g,'upper cabinet side',side*.325,.84,0,.13,.40,.68,'wood');box(g,'recessed bin back',0,.84,-.25,.53,.40,.06,'black');box(g,'bin opening sill',0,.66,.29,.55,.055,.12,'steel');box(g,'bin opening header',0,.99,.29,.55,.10,.12,'wood');box(g,'return shelf',0,1.08,0,.83,.09,.74,'steel');
  if(i===0)sign(g,'return instructions',['TRASH','TRAYS ON TOP'],0,1.38,.36,.83,.48);else g.scale.z=.60;
  const stack=new T.Group();g.add(stack);stack.position.y=1.13;stacks.push(stack);
  lot.solids.push([b.x-.42,b.x+.42,b.z-(i===0?.42:.252),b.z+(i===0?.42:.252)]);
 });
 // R176: three decorative, non-interactive arcade cabinets beside the east
 // tray-return station. Their physical footprints participate in normal
 // player and carried-tray collision checks. Fronts face the public aisle.
 const arcade=new T.Group();arcade.name='AUTOMATON DINER — ARCADE NOOK';root.add(arcade);
 const games=[{title:'NEON ORBIT',accent:0x45cad9,z:-7.35,style:0},{title:'ROBOT RALLY',accent:0xffbb54,z:-6.25,style:1},{title:'GHOST MAZE',accent:0xd779f2,z:-5.15,style:2}];
 const arcadeFX=[];
 function arcadeArt(g,game){
  const c=document.createElement('canvas');c.width=256;c.height=224;const ctx=c.getContext('2d');
  const accent='#'+game.accent.toString(16).padStart(6,'0');
  const tex=new T.CanvasTexture(c);tex.magFilter=T.NearestFilter;tex.minFilter=T.LinearFilter;tex.generateMipmaps=false;
  const screen=new T.Mesh(new T.PlaneGeometry(.59,.52),new T.MeshBasicMaterial({map:tex}));screen.name='animated attract screen';screen.position.set(0,1.39,.353);g.add(screen);
  function px(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),w,h);}
  function label(text,y,color,size){ctx.fillStyle=color;ctx.font='bold '+size+'px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,128,y);}
  function draw(t){
   px(0,0,256,224,'#071024');label('HIGH SCORE 02300',16,accent,16);
   if(game.style===0){
    const drift=Math.sin(t*1.6)*11;
    for(let i=0;i<32;i++)px(12+(i*47)%232,30+(i*31+t*(9+i%3)*1.7)%155,2+(i%2),2,'#bccdd8');
    for(let row=0;row<3;row++)for(let col=0;col<6;col++){const x=27+col*36+drift,y=48+row*24;px(x,y,18,8,accent);px(x+4,y-4,10,16,accent);px(x+5,y+2,3,3,'#070d1d');px(x+11,y+2,3,3,'#070d1d');}
    const ship=128+Math.sin(t*1.3)*73;px(ship-12,166,24,10,'#fff5b4');px(ship-4,156,8,20,'#fff5b4');px(ship-1,151-(t*86)%65,3,9,'#f3fcff');
   }else if(game.style===1){
    for(let i=0;i<10;i++){let y=39+i*14,w=24+i*20;px(128-w/2,y,w,14,'#323d49');px(128-w/2,y,4,14,accent);px(128+w/2-4,y,4,14,accent);if((i+Math.floor(t*9))%3===0)px(126,y,4,10,'#faf1ba');}
    const car=128+Math.sin(t*1.1)*34;px(car-19,155,38,23,'#e85443');px(car-11,148,22,10,'#d7eff2');for(const x of [car-23,car+17])px(x,164,6,13,'#030507');const o=(t*43)%110;px(146+Math.sin(t*.8)*12,45+o,15+o*.1,12+o*.07,'#57d5cb');
   }else{
    for(let i=0;i<5;i++){let x=22+i*40;px(x,43,27,6,accent);px(x,70,6,30,accent);px(x+18,100,24,6,accent);px(x+12,130,6,36,accent);px(x,177,28,6,accent);}
    const travel=(t*32)%220,ghost=24+(t*22+112)%216;for(let i=0;i<12;i++){if(24+i*18>travel)px(24+i*18,61,3,3,'#ffecb6');px(24+i*18,117,3,3,'#ffecb6');}
    ctx.fillStyle='#ffce57';ctx.beginPath();const bite=.14+.25*(.5+.5*Math.sin(t*14));ctx.moveTo(18+travel,61);ctx.arc(18+travel,61,8,bite,Math.PI*2-bite);ctx.closePath();ctx.fill();px(ghost,145,16,14,'#f47a9d');px(ghost+3,149,4,4,'#fff');px(ghost+10,149,4,4,'#fff');
   }
   label(Math.floor(t/2)%2?'INSERT COIN':'ATTRACT MODE',205,'#f9ebce',14);
   tex.needsUpdate=true;
  }
  draw(0);return {draw,texture:tex};
 }
 for(const game of games){
  const g=new T.Group();g.name='ARCADE — '+game.title;g.position.set(20.64,0,game.z);g.rotation.y=-Math.PI/2;arcade.add(g);
  const trim=new T.MeshLambertMaterial({color:game.accent});const glow=new T.MeshBasicMaterial({color:game.accent});const fx={glow,base:new T.Color(game.accent),phase:game.style*1.7};arcadeFX.push(fx);
  box(g,'cabinet plinth',0,.055,0,.91,.11,.84,'black');
  box(g,'lower cabinet',0,.53,0,.84,.92,.78,'black');
  box(g,'upper CRT housing',0,1.48,-.045,.84,.99,.69,'dark');
  for(const side of [-1,1]){
   box(g,'painted side panel',side*.435,.98,-.015,.035,1.87,.80,trim);
   box(g,'vertical colored trim',side*.395,1.46,.325,.035,.92,.045,glow);
  }
  box(g,'coin door',0,.53,.397,.30,.34,.026,'steel');box(g,'coin slot',0,.61,.416,.105,.025,.015,'black');box(g,'coin return',0,.47,.416,.105,.045,.015,'black');
  box(g,'CRT bezel',0,1.39,.320,.70,.65,.062,'black');Object.assign(fx,arcadeArt(g,game));
  box(g,'marquee case',0,2.02,.025,.88,.25,.78,'black');
  box(g,'marquee lower light',0,1.89,.426,.78,.024,.025,glow);
  sign(g,'game title',[game.title],0,2.02,.421,.78,.19);
  for(const x of [-.35,.35])box(g,'marquee jewel',x,2.13,.425,.045,.035,.025,glow);
  box(g,'control deck',0,1.02,.412,.84,.14,.35,trim);
  box(g,'joystick base',-.23,1.105,.43,.12,.028,.12,'black');box(g,'joystick shaft',-.23,1.16,.43,.035,.10,.035,'steel');
  const stick=new T.Mesh(new T.SphereGeometry(.052,10,8),mats.red);stick.position.set(-.23,1.22,.43);stick.name='joystick ball';g.add(stick);
  for(const [x,mat] of [[.06,'red'],[.19,'cream'],[.30,'teal']])cyl(g,'arcade push button',x,1.105,.44,.042,.035,mat);
  lot.solids.push([20.64-.60,20.64+.42,game.z-.455,game.z+.455]);
 }
 // R195: illuminated retro jukebox, beside the arcade nook, facing the
 // public aisle from the rear wall. Keep both return stations in place.
 // This is a physical sound anchor, not a second media player.
 const jukebox=new T.Group();jukebox.name='AUTOMATON DINER — ODD FM JUKEBOX';
 jukebox.position.set(19.50,0,-10.0);root.add(jukebox);
 const jukeboxAudio=Object.freeze({x:jukebox.position.x,z:jukebox.position.z+.4});
 const warmGlow=new T.MeshBasicMaterial({color:0xffcb76});
 const roseGlow=new T.MeshBasicMaterial({color:0xee7593});
 const cyanGlow=new T.MeshBasicMaterial({color:0x68d9d4});
 function archShape(r,bottom,shoulder){const shape=new T.Shape();shape.moveTo(-r,bottom);shape.lineTo(r,bottom);shape.lineTo(r,shoulder);shape.absarc(0,shoulder,r,0,Math.PI,false);shape.lineTo(-r,bottom);shape.closePath();return shape;}
 const body=new T.Mesh(new T.ExtrudeGeometry(archShape(.49,.12,1.51),{depth:.65,bevelEnabled:false,curveSegments:12}),mats.wood);body.position.z=-.33;body.name='rounded walnut jukebox cabinet';jukebox.add(body);
 function archFace(name,r,bottom,shoulder,z,mat){const m=new T.Mesh(new T.ShapeGeometry(archShape(r,bottom,shoulder),12),mat);m.name=name;m.position.z=z;jukebox.add(m);return m;}
 box(jukebox,'jukebox plinth',0,.06,0,1.02,.12,.76,'black');
 archFace('rose illuminated outer arch',.472,.15,1.51,.326,roseGlow);
 archFace('brass arch surround',.426,.20,1.51,.332,mats.brass);
 archFace('warm illuminated inner arch',.389,.25,1.51,.338,warmGlow);
 archFace('inset walnut front',.348,.29,1.51,.344,mats.wood);
 archFace('upper record display',.305,1.23,1.51,.350,mats.dark);
 // Record and stylized spindle seen behind the upper glass.
 const record=new T.Mesh(new T.CircleGeometry(.21,24),mats.black);record.name='display record';record.position.set(0,1.55,.356);jukebox.add(record);
 const recordLabel=new T.Mesh(new T.CircleGeometry(.067,16),roseGlow);recordLabel.position.set(0,1.55,.358);jukebox.add(recordLabel);
 sign(jukebox,'jukebox identification',['ODD FM','JUKEBOX'],0,1.13,.377,.65,.30);
 box(jukebox,'speaker grille backing',0,.62,.357,.59,.56,.026,'dark');
 for(let i=0;i<9;i++)box(jukebox,'speaker grille brass slat',0,.38+i*.06,.378,.55,.018,.018,'brass');
 for(const side of [-1,1])box(jukebox,'illuminated speaker side',side*.307,.61,.376,.025,.59,.022,cyanGlow);
 box(jukebox,'coin slot plate',0,.925,.365,.13,.08,.026,'steel');
 box(jukebox,'coin slot',0,.925,.383,.082,.018,.012,'black');
 // Independent visual effects only; do not touch the existing spatial audio anchor.
 const recordGrooves=new T.Group();recordGrooves.name='spinning record detail';recordGrooves.position.set(0,1.55,.360);jukebox.add(recordGrooves);
 for(let i=0;i<5;i++){const r=.085+i*.024;const m=new T.Mesh(new T.RingGeometry(r,r+.0025,32),new T.MeshBasicMaterial({color:0x505054}));recordGrooves.add(m);}
 box(recordGrooves,'record highlight',.126,.04,0,.053,.012,.003,'steel').rotation.z=.28;
 box(recordGrooves,'label index',.033,0,.002,.025,.007,.003,'cream');
 const bulbs=[];
 function jewel(x,y){const mat=new T.MeshBasicMaterial({color:0xffcc88});const b=new T.Mesh(new T.SphereGeometry(.027,8,6),mat);b.name='animated Wurlitzer jewel';b.position.set(x,y,.363);jukebox.add(b);bulbs.push(mat);}
 for(let i=0;i<6;i++)jewel(.45,.32+i*.22);
 for(let i=0;i<=12;i++){const a=i*Math.PI/12;jewel(.45*Math.cos(a),1.51+.45*Math.sin(a));}
 for(let i=5;i>=0;i--)jewel(-.45,.32+i*.22);
 const grilleFX=[];for(let i=0;i<7;i++){const mat=new T.MeshBasicMaterial({color:0xfba65b});box(jukebox,'speaker decorative lamp',-.21+i*.07,.30,.39,.027,.035,.014,mat);grilleFX.push(mat);}
 const arcadeLight=new T.PointLight(0x66cce9,.55,3.8,2);arcadeLight.name='arcade local spill';arcadeLight.position.set(20.05,1.45,-6.25);root.add(arcadeLight);
 const jukeLight=new T.PointLight(0xff9d73,.65,3.5,2);jukeLight.name='Wurlitzer local spill';jukeLight.position.set(19.50,1.45,-9.45);root.add(jukeLight);
 let fxLast=-Infinity;
 const fxColor=new T.Color(),warmBase=new T.Color(0xffcb76),roseBase=new T.Color(0xee7593),cyanBase=new T.Color(0x68d9d4);
 function entertainmentFrame(t,visible){
  if(!visible)return;
  const wave=(x)=>.5+.5*Math.sin(x);
  for(const fx of arcadeFX)fx.glow.color.copy(fx.base).multiplyScalar(.72+.28*wave(t*3+fx.phase));
  if(t-fxLast>=1/12||t<fxLast){for(const fx of arcadeFX)fx.draw(t+fx.phase);fxLast=t;}
  recordGrooves.rotation.z=-t*Math.PI*2*.55;
  warmGlow.color.copy(warmBase).multiplyScalar(.78+.22*wave(t*1.6));roseGlow.color.copy(roseBase).multiplyScalar(.72+.28*wave(t*1.6+2));cyanGlow.color.copy(cyanBase).multiplyScalar(.75+.25*wave(t*1.6+4));
  for(let i=0;i<bulbs.length;i++){const hue=(.025+i*.028+t*.075)%1;fxColor.setHSL(hue,.85,.53+.15*wave(t*3-i*.55));bulbs[i].color.copy(fxColor);}
  for(let i=0;i<grilleFX.length;i++)grilleFX[i].color.setHSL(.07+i*.035,.8,.42+.19*wave(t*4-i*.7));
  arcadeLight.intensity=.40+.16*wave(t*1.8);jukeLight.intensity=.45+.21*wave(t*1.6);jukeLight.color.setHSL(.035+.045*wave(t*.5),.72,.68);
 }
 lot.solids.push([19.50-.51,19.50+.51,-10.0-.38,-10.0+.40]);
 // R180: independent staff jobs and player tray state; ready food is never treated as litter.
 let phase='idle',order=null,route=[],after='',clock=0,consumed=0,meal=null,tableSeat=null,returnCount=[0,0],doorAngle=0;
 let staff='boot',job=null,cooking=null,elapsed=0,orderSeq=0,round=false,holdUntil=0,cleanedCounter=0,cleanedTables=0;
 let arrivalSeq=0,playerVisit=null,orderQuestions=0,lastQuestion=-Infinity,observedSeat=null;
 const prepSeconds=kind=>kind==='burger'?120:60;
 const CHEF_GRILL=-14.08, CHEF_PASS=-11.42, HANDOFF_BASE=5, HANDOFF_PER_MEAL=3;
 let handoffCount=0;
 function insideDiner(p){return p&&p.x>4&&p.x<21.4&&p.z>-10.8&&p.z<3.30;}
 function observePlayer(active,p){if(active&&insideDiner(p)){if(!playerVisit)playerVisit={arrival:++arrivalSeq,served:playerOrders().length>0||phase!=='idle',retry:0};}else playerVisit=null;}
 function seatApproach(seat,group){return group.id==='window-counter'?[seat.x,.78]:[8.75,group.centreZ-10.8];}
 function reservedSlot(i){return (job?.type==='order'&&job.slot===i)||cooking?.slot===i;}

 const parked=new Map(),pending=[],slots=[{x:12.7,z:-2.38},{x:11.54,z:-2.63},{x:13.86,z:-2.63},
  ...[9.84,15.56].flatMap(x=>[-7.30,-5.75].map(z=>({x,z,returnOnly:true,ry:Math.PI/2,staffX:x+(x<12.7?.76:-.76)})))],counterTrays=new Map();
 const furnitureRay=new T.Raycaster();furniture.group.updateMatrixWorld(true);
 const furnitureMeshes=furniture.group.children.filter(m=>m.isMesh&&m.visible);
 function counterApproach(p,x,z){return Math.hypot(x-p.x,z-p.z)<=2.1&&(p.returnOnly?(p.x<12.7?x<p.x-.4:x>p.x+.4):z>=-2.65&&z<=.2);}
 function tableApproach(g,x,z){const lx=x-4,lz=z+10.8;return g.id==='window-counter'?lx>=1.6&&lx<=10.1&&lz>=10.55&&lz<=11.85:lx>=4.32&&lx<=5.85&&Math.abs(lz-g.centreZ)<=1.30;}
 function tablePose(s,g){const w=g.id==='window-counter',cz=g.centreZ-10.8;return {x:s.x,y:w?1.160:.900,z:w?2.625:cz+Math.sign(s.z-cz)*.218,ry:s.yaw};}
 function freeTable(s){return !parked.has(s.id)&&!seating?.occupied(s.id);}
 function carried(){return phase==='carried';}
 // Aim at the actual visible furniture surface, not a nearby seat's center.
 // Exact nearest mesh hit prevents reaching through a seat back or selecting a
 // tabletop simply because it is close to an upholstered seat.
 function dinerSurfaceIntent(eye,x,z){if(!carried()||!insideDiner({x,z}))return null;
  furnitureRay.set(new T.Vector3(eye.x,eye.y,eye.z),new T.Vector3(eye.fx,eye.fy,eye.fz));furnitureRay.near=.015;furnitureRay.far=3.1;
  const h=furnitureRay.intersectObjects(furnitureMeshes,false)[0];if(!h)return null;const p=h.point,role=h.object.name;
  if(role==='booth-table-marble'||role==='booth-table-edge'||role==='window-counter-marble-top'||role==='window-counter-brass-edge'){
   const g=seating?.groups.find(g=>role.startsWith('window-')?g.id==='window-counter':g.id!=='window-counter'&&Math.abs(p.z-(g.centreZ-10.8))<=.48);
   if(!g||!tableApproach(g,x,z))return null;
   const choices=g.seats.filter(s=>freeTable(s)&&Math.hypot(s.x-x,tablePose(s,g).z-z)<=3.1).map(s=>({s,p:tablePose(s,g)})).sort((a,b)=>Math.hypot(a.p.x-p.x,a.p.z-p.z)-Math.hypot(b.p.x-p.x,b.p.z-p.z));
   const a=choices[0];return {target:a?{text:'F · SET TRAY ON '+(g.id==='window-counter'?'WINDOW COUNTER':'TABLE'),key:'diner-place-'+a.s.id,aim:[[p.x,p.y,p.z]],act:()=>dropTable(a.s,g)}:null};
  }
  if(/horseshoe-(?:straight-)?(?:marble-top|brass-top-edge|brass-edge)/.test(role)){
   const choices=slots.map((s,i)=>({s,i})).filter(({s,i})=>!counterTrays.has(i)&&!reservedSlot(i)&&counterApproach(s,x,z)&&Math.hypot(s.x-p.x,s.z-p.z)<=1.65).sort((a,b)=>Math.hypot(a.s.x-p.x,a.s.z-p.z)-Math.hypot(b.s.x-p.x,b.s.z-p.z));
   const a=choices[0];return {target:a?{text:'F · LEAVE TRAY ON COUNTER',key:'diner-drop-'+a.i,aim:[[p.x,p.y,p.z]],act:()=>drop(a.i)}:null};
  }return null;
 }
 const looseTrays=new Map();let looseSerial=0;
 // Existing real bench footprints; match collider before enabling a surface.
 function supportRect(x,z,a,b,c,d){return lot.solids.find(r=>Math.abs(r[0]-(x-a))<.035&&Math.abs(r[1]-(x+b))<.035&&Math.abs(r[2]-(z-c))<.035&&Math.abs(r[3]-(z+d))<.035);}
 function outsideSupports(){const out=[];for(const [x,z,y,a,b,c,d] of [...[58,69,77].map(x=>[x,20.6,.59,.925,.925,.35,.26])]){const r=supportRect(x,z,a,b,c,d);if(r)out.push({x,z,y,r,half:a-.34,depth:.03});}return out;}
 function traySight(x,z,tx,tz,skip=null){const d=Math.hypot(tx-x,tz-z),n=Math.max(1,Math.ceil(d/.08));for(let i=1;i<=n;i++){const u=i/n,px=x+(tx-x)*u,pz=z+(tz-z)*u;if(lot.solids.some(r=>r!==skip&&px>r[0]&&px<r[1]&&pz>r[2]&&pz<r[3]))return false;}return true;}
 function trayPlane(eye,y){if(eye.fy>=-.07)return null;const t=(y-eye.y)/eye.fy;if(t<=0||t>3.1)return null;return {x:eye.x+eye.fx*t,z:eye.z+eye.fz*t,y,t};}
 function looseFree(p){return looseTrays.size<80&&![...looseTrays.values()].some(r=>Math.abs(r.model.position.y-p.y)<.22&&Math.hypot(r.model.position.x-p.x,r.model.position.z-p.z)<.75);}
 function looseGround(p,x,z){return p&&p.x>=4.5&&p.x<=89.5&&p.z>=-10.4&&p.z<=23.3&&guestClear(p.x,p.z)&&overlap(p.x,p.z,0)<1e-8&&traySight(x,z,p.x,p.z)&&looseFree(p);}
 function dropLoose(p){if(!carried()||!meal||!looseFree(p))return false;const model=cloneMeal(meal,'LEFT TRAY '+(++looseSerial));place(model,p.x,p.y+.006,p.z,0);looseTrays.set(looseSerial,{model,meal:{...meal},support:p.support||null});tray.visible=false;meal=null;order=null;tableSeat=null;state('idle');notify('TRAY SET DOWN');return true;}
 function reclaimLoose(id){const r=looseTrays.get(id);if(!r||phase!=='idle')return false;adopt(r);looseTrays.delete(id);notify('TRAY COLLECTED');return true;}
 function discardLoose(){if(!carried())return false;tray.visible=false;meal=null;order=null;tableSeat=null;state('idle');notify('TRAY THROWN AWAY');return true;}
 function surfaceIntent(eye,x,z){const existing=dinerSurfaceIntent(eye,x,z);if(existing||!carried())return existing;const options=[];for(const b of outsideSupports()){const p=trayPlane(eye,b.y);if(p&&Math.abs(p.x-b.x)<=b.half&&Math.abs(p.z-b.z)<=.25&&traySight(x,z,p.x,p.z,b.r)){p.z=b.z;p.support=b.r;if(looseFree(p))options.push({p,label:'PARK BENCH'});}}
  const p=trayPlane(eye,0);if(looseGround(p,x,z))options.push({p,label:'GROUND'});options.sort((a,b)=>a.p.t-b.p.t);const a=options[0];if(!a)return null;return {target:{text:'F · SET TRAY ON '+a.label,key:'diner-loose-place',aim:[[a.p.x,a.p.y,a.p.z]],act:()=>dropLoose(a.p)}};}
 const pass=[12.7,-9.86],counter=[12.7,-3.18],kitchen=[16.2,-12.1],doorIn=[16.2,-11.35],doorOut=[16.2,-9.78];
 waitress.g.position.set(kitchen[0],0,kitchen[1]);chef.g.position.set(12.7,0,CHEF_GRILL);
 let staffBlocked=0,staffReplanAt=0,manualKitchenUntil=0,doorHold=0,playerOrderMenu=false,writeUntil=0,writingSince=null,kitchenEncounter=null,kitchenCooldown=0;
 const courtesy=new Map();let courtesyCount=0;
 let chefBreak=null,chefBreakNext=clock+300+Math.random()*180,restroomAngle=0,chefBreakCount=0;
 function chefAbsent(){return chefBreak?.stage==='inside';}
 function canChefBreak(){return !chefBreak&&!chefReturn&&!counterIntrusion&&!kitchenEncounter&&!cooking&&!collectingDeferred&&!unposted.length&&job?.type!=='order'&&job?.type!=='handoff'&&job?.type!=='ticket-dispute'&&!fightActive();}
 function startChefBreak(){if(clock<chefBreakNext||!canChefBreak())return false;chefBreak={stage:'out',route:[[15.65,-13.6],[15.65,-15.05],[15.65,-16.3],[15.65,-17.15]],blocked:0};chefBreakCount++;return true;}
 function chefBreakFrame(dt,walk){const b=chefBreak;if(!b)return false;const p=chef.g.position;const open=b.stage!=='inside'&&Math.abs(p.z+15.72)<1.05;restroomAngle=Math.max(0,Math.min(1,restroomAngle+(open?1:-1)*dt*3));restroomDoor.rotation.y=-restroomAngle*Math.PI/2;
  if(b.stage==='inside'){chefTask='restroom break';if(clock>=b.until){b.stage='back';b.route=[[15.65,-16.3],[15.65,-15.05],[15.65,-13.6],[12.7,CHEF_GRILL]];}return true;}
  chefTask=b.stage==='out'?'walking to restroom':'returning from restroom';const q=b.route[0];if(q){if(Math.abs(p.z+15.72)<.75&&restroomAngle<.90)return true;const px=p.x,pz=p.z;if(walk(q[1],q[0]))b.route.shift();if(Math.hypot(p.x-px,p.z-pz)<.00001&&b.route.length)b.blocked+=dt;else b.blocked=0;
   if(b.blocked>12&&b.stage==='out'){b.stage='back';b.route=p.z< -15.0?[[15.65,-15.05],[15.65,-13.6],[12.7,CHEF_GRILL]]:[[15.65,-13.6],[12.7,CHEF_GRILL]];b.blocked=0;}return true;}
  if(b.stage==='out'){b.stage='inside';b.until=clock+120+Math.random()*60;restroomAngle=0;restroomDoor.rotation.y=0;}else{chefBreak=null;chefBreakNext=clock+360+Math.random()*240;restroomAngle=0;restroomDoor.rotation.y=0;}return true;}

 // R020: staff-only horseshoe, with two rear side exits and a real broom trip.
 let counterIntrusion=null,counterCooldown=0,counterStrikes=0,dinerEvictions=0,dinerBanned=false,deniedEntries=0,chefReturn=false,chefSecurityRoute=[],chefSecurityRetry=0;
 const dinerExit=[16,5.1],chefDoorPost=[17.55,2.1];
 function chefSecurityStep(dt,goal){const g=chef.g,p=g.position,dx=goal[0]-p.x,dz=goal[1]-p.z,d=Math.hypot(dx,dz);if(d<.015)return true;const step=Math.min(d,dt*1.95),nx=p.x+dx/d*step,nz=p.z+dz/d*step;
  const kitchen= nz<=CHEF_PASS+.015&&nx>=10.02&&nx<=16.42&&nz>=-14.08;
  if(!(kitchen||staffDoorClear(nx,nz)||guestClear(nx,nz,true))||!actorStep(g,p.x,p.z,nx,nz)){askCourtesy(g,nx,nz);return false;}p.x=nx;p.z=nz;g.rotation.y=Math.atan2(dx,dz);pose(chef,clock,true,false);return d-step<.015;}
 function chefSecurityPath(dt,goal){const p=chef.g.position;if(Math.hypot(p.x-goal[0],p.z-goal[1])<.025){chefSecurityRoute=[];return true;}if(!chefSecurityRoute.length&&clock>=chefSecurityRetry){chefSecurityRetry=clock+1;chefSecurityRoute=guestPath([p.x,p.z],goal,navigationBodies(chef.g))||[];}
  if(chefSecurityRoute.length){const q=chefSecurityRoute[0],x=p.x,z=p.z;if(chefSecurityStep(dt,q))chefSecurityRoute.shift();else if(Math.hypot(p.x-x,p.z-z)<.00001&&clock>=chefSecurityRetry){chefSecurityRoute=[];chefSecurityRetry=clock+.5;}}return false;}
 function chefSecurityFrame(dt,p){const e=counterIntrusion,g=chef.g,c=g.position;chefTask=chefReturn?'returning from eviction':'helping remove diner intruder';pose(chef,clock,false,false);
  if(chefReturn){if(c.z>=doorOut[1]-.025){if(!chefSecurityPath(dt,doorOut))return;}openKitchen();if(doorAngle<.83)return;if(c.z>doorIn[1]+.015){chefSecurityStep(dt,doorIn);return;}if(!chefSecurityStep(dt,kitchen))return;chefReturn=false;chefSecurityRoute=[];chefSecurityRetry=0;return;}
  if(!e?.full)return;
  if(c.z<doorOut[1]-.015){openKitchen();if(c.z<doorIn[1]-.015){const q=Math.abs(c.x-16.2)>.015?[16.2,Math.min(c.z,-11.65)]:doorIn;if(Math.abs(c.x-16.2)<.015&&doorAngle<.83)return;chefSecurityStep(dt,q);return;}if(doorAngle<.83)return;chefSecurityStep(dt,doorOut);return;}
  e.chefOut=true;if(chefSecurityPath(dt,chefDoorPost)){e.chefReady=true;if(p){face(chef,p.x,p.z);scoldPose(chef,clock-e.at);}}else if(p&&Math.hypot(c.x-p.x,c.z-p.z)<4){chef.arms[0].rotation.x=-1.05+.28*Math.sin(clock*6);}}

 function inStaffCounter(p){if(!p||p.x<=10.24||p.x>=15.16||p.z< -8.17)return false;return p.z<=-5.2||Math.hypot(p.x-12.7,p.z+5.2)<2.46;}
 function counterEscape(p){const from=[p.x,p.z],choices=[];for(const [side,x] of [['west',8.85],['east',16.65]])for(const z of [-8.85,-9.25,-9.65]){const goal=[x,z],path=guestPath(from,goal);if(!path||!path.length)continue;const length=path.reduce((n,q,i)=>n+Math.hypot(q[0]-(i?path[i-1]:from)[0],q[1]-(i?path[i-1]:from)[1]),0);choices.push({side,goal,path,length});}return choices.sort((a,b)=>a.length-b.length)[0]||null;}
 function counterSeen(p){const w=waitress.g.position;if(!insideDiner(w)||Math.hypot(p.x-w.x,p.z-w.z)>5.5)return false;const n=Math.max(1,Math.ceil(Math.hypot(w.x-p.x,w.z-p.z)/.10));for(let i=1;i<n;i++){const u=i/n,x=w.x+(p.x-w.x)*u,z=w.z+(p.z-w.z)*u;if(lot.solids.some(r=>x>r[0]&&x<r[1]&&z>r[2]&&z<r[3]))return false;}return true;}
 function endCounterIntrusion(completed=false){const e=counterIntrusion;if(completed&&e){if(e.reentry){deniedEntries++;}else if(e.full){dinerEvictions++;counterStrikes=3;dinerBanned=true;notify("WAITRESS · AND DO NOT COME BACK!");}else counterStrikes=Math.min(2,counterStrikes+1);}if(e?.chefCalled){chefReturn=true;chefSecurityRoute=[];chefSecurityRetry=0;}counterIntrusion=null;counterCooldown=clock+2;setAngryEyes(waitress.g,false);setAngryEyes(chef.g,false);if(!e||!staff.startsWith('intruder-'))return;route=[];if(broom.visible){if(walkTo(...broomPoint,'return-broom')){staffState('return-broom');return;}broom.visible=false;broomRack.visible=true;}job=null;if(e.reentry&&waitress.g.position.z>=2.95){const g=waitress.g.position,back=guestPath([g.x,g.z],[16,2.38],navigationBodies(waitress.g))||guestPath([g.x,g.z],[16,2.38]);if(back){move(back,'intruder-return-inside');staffState('intruder-return');return;}}goHome();}
 // A session-local, player-only admission ban. Guests retain their normal routes.
 function beginDeniedEntry(p){if(!dinerBanned||counterIntrusion||!insideDiner(p))return false;
  const path=escortRoute(p,dinerExit,escortBodies(p))||escortRoute(p,dinerExit)||[];
  counterIntrusion={at:clock,stage:'escort',blocked:0,path,side:'front',goal:dinerExit,full:true,reentry:true,chefCalled:false,chefOut:false,chefReady:true,pursuit:[],pursuitAt:0};
  notify('WAITRESS · OH NO YOU DON’T! YOU ARE NOT WELCOME HERE!');if(!chefAbsent())kitchenNotice('CHEF · WE TOLD YOU TO STAY OUT!');return true;}
 function counterIntrusionFrame(active,p){if(!active||!p||kitchenEncounter){if(counterIntrusion)endCounterIntrusion();return;}
  if(!counterIntrusion&&dinerBanned){if(!beginDeniedEntry(p))return;}
  if(!counterIntrusion){if(clock<counterCooldown||!inStaffCounter(p)||!counterSeen(p))return;counterIntrusion={at:clock,stage:'warning',blocked:0,path:[],side:null,full:counterStrikes>=2,chefCalled:false,chefOut:false,chefReady:false};notify(counterStrikes>=2?'WAITRESS · THAT IS THREE TIMES! CHEF, COME HELP ME!':'WAITRESS · HEY! STAFF ONLY! GET OUT FROM BEHIND MY COUNTER!');if(!chefAbsent())kitchenNotice('CHEF · YOU HEARD HER! STAFF ONLY!');}
  const e=counterIntrusion;if(e.reentry){if(staff==='idle'&&!job&&!route.length&&!conversationOpen())staffState('intruder-shoo');if(p.z>=4.8||p.x<4||p.x>21.4||p.z< -10.8){endCounterIntrusion(true);return;}}if(e.stage!=='escort'&&!inStaffCounter(p)){endCounterIntrusion();return;}if(e.stage==='escort'&&(e.full?p.z>=4.8:e.goal&&Math.hypot(p.x-e.goal[0],p.z-e.goal[1])<.08)){endCounterIntrusion(true);return;}
  // Finish existing service work before taking the broom; do not discard an order or tray.
  if(e.stage==='warning'&&staff==='idle'&&!job&&!conversationOpen()&&!route.length){e.warnSince??=clock;if(clock-e.warnSince>=2.0){if(e.full&&!e.chefCalled){if(chefBreak||chefReturn)return;e.chefCalled=true;chefSecurityRoute=[];chefSecurityRetry=0;kitchenNotice('CHEF · THAT IS ENOUGH! OUT OF THE DINER!');}if(walkTo(...broomPoint,'intruder-broom')){e.stage='fetch';staffState('intruder-fetch');}else{e.stage='escort';staffState('intruder-shoo');}}}else if(e.stage==='warning')e.warnSince=null;
  if(e.stage==='fetch'&&staff==='intruder-broom-at'&&elapsed>=.45){broom.visible=true;broomRack.visible=false;e.stage='approach';
   const start=waitress.g.position,goals=[[p.x,p.z-.85],[p.x-.85,p.z],[p.x+.85,p.z],[p.x,p.z+.85]].filter(a=>clear(...a));let best=null;for(const a of goals){const q=guestPath([start.x,start.z],a,navigationBodies(waitress.g));if(q&&(!best||q.length<best.length))best=q;}
   if(best){move(best,'intruder-ready');staffState('intruder-approach');}else{e.stage='escort';staffState('intruder-shoo');}}
  if(e.stage==='approach'&&staff==='intruder-shoo')e.stage='escort';
  if(e.stage==='approach'&&clock-e.at>16){route=[];staffState('intruder-shoo');e.stage='escort';}
  if(e.stage==='escort'&&!e.announced){e.announced=true;planCounterEscort(e,p);notify(e.full?'WAITRESS · OUTSIDE! WE HAVE HAD ENOUGH!':'WAITRESS · OUT! THIS IS MY WORK AREA!');}
 }
 // R023: use the HUMAN collision radius, not the larger visitor radius.
 // Paths are planned with doors open; each actual step uses the live collision callback.
 const escortRadius=.32;
 function escortBodies(p){return navigationBodies(null).filter(a=>Math.hypot(a[0]-p.x,a[1]-p.z)>.001);}
 function escortBodyClear(a,b,bodies){for(const [x,z,r] of bodies){const ax=a[0]-x,az=a[1]-z,dx=b[0]-a[0],dz=b[1]-a[1],rr=(r+escortRadius)**2,before=ax*ax+az*az,after=(ax+dx)**2+(az+dz)**2;if(before<rr-1e-8){if(after<=before+1e-8||ax*dx+az*dz< -1e-8)return false;continue;}const l=dx*dx+dz*dz,u=l?Math.max(0,Math.min(1,-(ax*dx+az*dz)/l)):0;if((ax+u*dx)**2+(az+u*dz)**2<rr-1e-8)return false;}return true;}
 function escortPoint(x,z){const r=escortRadius;if(x<4.2||x>21.2||z< -14.3||z>5.45)return false;
  return !lot.solids.some(a=>x>a[0]-r&&x<a[1]+r&&z>a[2]-r&&z<a[3]+r&&kitchenObstacle(a,x,z,r,true)!==false&&!(a[0]===14.65&&a[1]===17.35&&a[2]===3.30&&a[3]===3.42));}
 function escortPath(from,to,bodies=[],S=.20){
  const edge=(a,b)=>{if(!escortBodyClear(a,b,bodies))return false;const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.055));for(let i=0;i<=n;i++){const u=i/n;if(!escortPoint(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u))return false;}return true;};
  if(edge(from,to))return [to];if(!escortPoint(...from)||!escortPoint(...to))return null;
  const X=4.2,Z=-14.3,W=Math.floor(17/S)+1,H=Math.floor(19.75/S)+1,N=W*H,xy=k=>[X+k%W*S,Z+Math.floor(k/W)*S],grid=new Int8Array(N),prev=new Int32Array(N).fill(-2);
  function valid(k){if(!grid[k])grid[k]=escortPoint(...xy(k))&&escortBodyClear(xy(k),xy(k),bodies)?1:-1;return grid[k]===1;}
  function near(p){let best=-1,d=.45;const i=Math.round((p[0]-X)/S),j=Math.round((p[1]-Z)/S),span=Math.ceil(.45/S);for(let a=Math.max(0,i-span);a<=Math.min(W-1,i+span);a++)for(let b=Math.max(0,j-span);b<=Math.min(H-1,j+span);b++){const k=b*W+a,pt=xy(k),r=Math.hypot(pt[0]-p[0],pt[1]-p[1]);if(r<d&&valid(k)&&edge(p,pt)){best=k;d=r;}}return best;}
  const start=near(from),end=near(to);if(start<0||end<0)return null;const q=[start];prev[start]=-1;
  for(let n=0;n<q.length&&prev[end]===-2;n++){const k=q[n],i=k%W,j=Math.floor(k/W);for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const a=i+di,b=j+dj,v=b*W+a;if(a<0||b<0||a>=W||b>=H||prev[v]!==-2||!valid(v)||!edge(xy(k),xy(v)))continue;prev[v]=k;q.push(v);}}
  if(prev[end]===-2)return null;const path=[];for(let k=end;k!==-1;k=prev[k])path.push(xy(k));path.reverse();path.push(to);const reduced=[];let last=from;for(let i=0;i<path.length;){let j=path.length-1;while(j>i&&!edge(last,path[j]))j--;if(!edge(last,path[j]))return null;reduced.push(path[j]);last=path[j];i=j+1;}return reduced;}
 function escortRoute(p,goal,bodies=[]){return escortPath([p.x,p.z],goal,bodies)||escortPath([p.x,p.z],goal,bodies,.10);}
 function escortLength(p,path){return path.reduce((n,q,i)=>n+Math.hypot(q[0]-(i?path[i-1][0]:p.x),q[1]-(i?path[i-1][1]:p.z)),0);}
 function humanCounterEscape(p,bodies=[]){const choices=[];for(const [side,x] of [['west',8.85],['east',16.65]])for(const z of [-8.85,-9.25,-9.65]){const goal=[x,z],path=escortRoute(p,goal,bodies);if(path)choices.push({side,goal,path,length:escortLength(p,path)});}return choices.sort((a,b)=>a.length-b.length)[0]||null;}
 function planCounterEscort(e,p){const bodies=escortBodies(p);if(!e.side&&!e.reentry){const c=humanCounterEscape(p,bodies)||humanCounterEscape(p);if(!c)return false;Object.assign(e,c);if(e.full){e.sideGoal=e.goal;e.goal=dinerExit;}return true;}
  const goal=e.sideGoal||e.goal;const path=escortRoute(p,goal,bodies)||escortRoute(p,goal);if(!path)return false;e.path=path;return true;}
 // Keep the escort active during congestion. A prolonged impossible blockage
 // gives short periods of manual control, but never clears anger or the offense.
 function escortBlocked(e,dt,p,mover,nx,nz,replan){e.blocked=(e.blocked||0)+dt;if(clock>=(e.retry||0)){e.retry=clock+.8;replan();if(Number.isFinite(nx))askCourtesy(mover,nx,nz);}
  if(e.blocked>8){if(!e.recoveryUntil||clock>=e.recoveryUntil+1.5){e.recoveryUntil=clock+1.5;kitchenNotice('STAFF · MOVE ASIDE! YOU NEED TO LEAVE.');}if(clock<e.recoveryUntil){e.path=[];return false;}}return true;}
 function advanceEscort(e,dt,p,mover,speed,replan){if(!e.path?.length){if(clock>=(e.retry||0)){e.retry=clock+.8;replan();}if(!e.path?.length)return escortBlocked(e,dt,p,mover,NaN,NaN,replan);}
  const q=e.path[0],dx=q[0]-p.x,dz=q[1]-p.z,d=Math.hypot(dx,dz);if(d<.012){e.path.shift();return true;}
  const n=Math.min(d,dt*speed,.085),nx=p.x+dx/d*n,nz=p.z+dz/d*n;
  if(e.full&&Math.abs(nx-16)<1.4&&Math.abs(nz-3.36)<.85&&doorOpen()<.82)return escortBlocked(e,dt,p,mover,nx,nz,replan);
  if(playerExitClear(p.x,p.z,nx,nz)&&escortBodyClear([p.x,p.z],[nx,nz],escortBodies(p))){p.x=nx;p.z=nz;e.blocked=0;e.recoveryUntil=0;if(d-n<.012)e.path.shift();return true;}
  return escortBlocked(e,dt,p,mover,nx,nz,replan);}
 // R024: while fetching the broom, a player who blocks the angry waitress
 // yields through the same live collision and input gate used for escorts.
 let phoneShove={shove:null,shoveRetry:0,shovePoseUntil:0};
 function queueStaffShove(p,nx,nz){const phone=staff==='phone-walk'&&(job?.type==='police-phone'||staffBlocked>=.35);const e=phone?phoneShove:counterIntrusion,g=waitress.g.position;if(!e||!p||!(phone?insideDiner(p):inStaffCounter(p))||clock<(e.shoveRetry||0)||!phone&&!(['fetch','approach'].includes(e.stage)||e.stage==='warning'&&!job))return false;
  if(escortBodyClear([g.x,g.z],[nx,nz],[[p.x,p.z,.39]]))return false;
  const dx=nx-g.x,dz=nz-g.z,d=Math.hypot(dx,dz);if(d<1e-6||Math.hypot(p.x-g.x,p.z-g.z)> .86)return false;
  const side=e.shove?.side||((p.x-g.x)*(-dz)+(p.z-g.z)*dx>=0?1:-1);e.shove={until:clock+.42,dx:dx/d,dz:dz/d,side};return true;}
 function staffShove(e,dt,p){const q=e.shove,g=waitress.g.position;if(!q||clock>q.until||!(e===phoneShove?staff==='phone-walk'&&insideDiner(p):inStaffCounter(p))||Math.hypot(p.x-g.x,p.z-g.z)>1.24){e.shove=null;return false;}
  const dx=p.x-g.x,dz=p.z-g.z,d=Math.hypot(dx,dz),ax=d>.001?dx/d:q.dx,az=d>.001?dz/d:q.dz,n=Math.min(dt*1.95,.085);
  if(n<=0)return false;const bodies=escortBodies(p);for(const angle of [q.side*1.15,q.side*.62,-q.side*1.15,-q.side*.62,0,q.side*1.48,-q.side*1.48]){const ux=ax*Math.cos(angle)-az*Math.sin(angle),uz=ax*Math.sin(angle)+az*Math.cos(angle),nx=p.x+ux*n,nz=p.z+uz*n;
   if(!escortPoint(nx,nz)||!playerExitClear(p.x,p.z,nx,nz)||!escortBodyClear([p.x,p.z],[nx,nz],bodies))continue;
   p.x=nx;p.z=nz;e.shovePoseUntil=clock+.28;return true;}
  // No safe local movement: do not pin the player or bypass a solid.
  e.shove=null;e.shoveRetry=clock+.9;return false;}
 // R024: admission is social, not a collision or input barrier. The angry
 // waitress has to walk into arm's reach before she may displace a visitor.
 function reentryContact(p){const g=waitress.g.position;if(Math.hypot(p.x-g.x,p.z-g.z)>1.12)return false;
  if(Math.abs(p.x-16)<1.4&&Math.abs(g.x-16)<1.4&&(p.z-3.36)*(g.z-3.36)<0&&doorOpen()<.82)return false;
  const n=Math.max(1,Math.ceil(Math.hypot(p.x-g.x,p.z-g.z)/.06));for(let i=1;i<n;i++){const u=i/n,x=g.x+(p.x-g.x)*u,z=g.z+(p.z-g.z)*u;if(lot.solids.some(r=>x>r[0]&&x<r[1]&&z>r[2]&&z<r[3]&&!(r[0]===14.65&&r[1]===17.35&&r[2]===3.30&&r[3]===3.42&&doorOpen()>=.82)))return false;}return true;}
 function reentryPursuit(e,p,dt){const g=waitress.g.position,from=[g.x,g.z];if(!e.path?.length)planCounterEscort(e,p);
  const q=e.path?.[0]||dinerExit,dx=q[0]-p.x,dz=q[1]-p.z,d=Math.hypot(dx,dz)||1,base=Math.atan2(-dz,-dx);
  // Prefer the position behind the player along the exit route, with other
  // accessible sides as alternatives. Never take a shortcut through a person.
  const goals=[0,.65,-.65,1.3,-1.3,Math.PI].map(a=>[p.x+Math.cos(base+a)*.93,p.z+Math.sin(base+a)*.93]);
  if(reentryContact(p)&&Math.hypot(g.x-goals[0][0],g.z-goals[0][1])<.18){e.pursuit=[];return false;}
  if(clock>=e.pursuitAt){e.pursuitAt=clock+.65;e.pursuit=[];for(const to of goals){if(!clear(...to)&&!guestClear(...to,true))continue;const bodies=navigationBodies(waitress.g);const staffPath=clear(...to)&&clear(...from)?pathTo(...to):null;const path=guestPath(from,to,bodies)||(staffPath&&staffPath.every((q,i)=>bodySegment(i?staffPath[i-1]:from,q,bodies))?staffPath:null);if(path){e.pursuit=path;break;}}}
  const a=e.pursuit[0];if(!a)return false;const vx=a[0]-g.x,vz=a[1]-g.z,l=Math.hypot(vx,vz);if(l<.015){e.pursuit.shift();return false;}const n=Math.min(l,dt*2.35),nx=g.x+vx*n/l,nz=g.z+vz*n/l;
  if(!(clear(nx,nz)||guestClear(nx,nz,true))||(Math.abs(nx-16)<1.4&&Math.abs(nz-3.36)<.55&&doorOpen()<.82)||!actorStep(waitress.g,g.x,g.z,nx,nz)){e.pursuit=[];askCourtesy(waitress.g,nx,nz);return false;}g.x=nx;g.z=nz;if(l-n<.015)e.pursuit.shift();return true;}
 function forcedCounterExit(dt,p){if(!p)return false;if(staff==='phone-walk'&&staffShove(phoneShove,dt,p))return true;if(!counterIntrusion&&dinerBanned)beginDeniedEntry(p);const e=counterIntrusion;if(!e)return false;if(e.stage!=='escort')return staffShove(e,dt,p);if(e.reentry&&(staff!=='intruder-shoo'||!reentryContact(p)))return false;
  if(e.full?p.z>=4.8:e.goal&&Math.hypot(p.x-e.goal[0],p.z-e.goal[1])<.08){endCounterIntrusion(true);return false;}
  if(e.full&&!e.chefReady&&clock-e.at<20)return true;
  if(e.sideGoal&&Math.hypot(p.x-e.sideGoal[0],p.z-e.sideGoal[1])<.08){e.sideGoal=null;e.path=[];e.retry=0;}
  if(e.recoveryUntil&&clock<e.recoveryUntil){e.path=[];return false;}
  return advanceEscort(e,dt,p,waitress.g,1.8,()=>planCounterEscort(e,p));}
 function crossingKitchenDoor(p,q){if(!q||Math.abs(p.z+10.7)>1.5)return false;const a=p.z+10.7,b=q[1]+10.7;if(a*b>0||Math.abs(q[1]-p.z)<1e-6)return false;const x=p.x+(q[0]-p.x)*(-a)/(q[1]-p.z);return x>15.45&&x<16.95;}
 function doorwayOccupied(p){return !!p&&Math.abs(p.x-16.2)<.80&&Math.abs(p.z+10.7)<.85;}
 function kitchenDoorFrame(dt,player){const crossing=crossingKitchenDoor(waitress.g.position,route[0]);if(crossing||(Math.abs(waitress.g.position.z+10.7)<.47&&doorwayOccupied(waitress.g.position))||(doorAngle>.05&&doorwayOccupied(player))||kitchenEncounter)doorHold=clock+.9;const open=crossing||clock<doorHold||clock<manualKitchenUntil;doorAngle=Math.max(0,Math.min(1,doorAngle+(open?1:-1)*dt*3.5));door.rotation.y=-doorAngle*Math.PI/2;}
 // Only the original backing volume gets a carefully bounded player opening.
 // All other world colliders stay intact. The pass window is never walkable.
 function kitchenObstacle(rect,x,z,r,planning=false){
  const rear=rearBarriers.has(rect);if(rect!==oldBarrier&&!rear)return null;
  // Use a continuous opening through BOTH layers of the rear wall, including
  // the radius-expanded front edge of the facade wall at z=-10.58.
  const throat=x>=d0+r&&x<=d1-r&&z>=-11.52&&z<=-10.58+r;
  if(rear)return !(throat&&(planning||doorAngle>=.82));
  if(throat)return !planning&&doorAngle<.82;
  const aisle=x>=10.18+r&&x<=16.57-r&&z>=-14.48+r&&z<=-11.48;
  return !aisle;
 }
 function inKitchen(p){return !!p&&p.x>10.45&&p.x<16.7&&p.z< -11.12&&p.z> -14.3;}
 function openKitchen(){manualKitchenUntil=clock+4;}
 function kitchenDoorTarget(x,z){if(Math.abs(x-16.2)>.98||Math.abs(z+10.7)>1.8)return null;return {text:'F · OPEN KITCHEN DOOR',key:'diner-kitchen-door',aim:[[16.2,1.25,-10.65],[15.65,1.2,-10.65]],act:openKitchen};}
 function beginKitchenEncounter(active,p){if(!active||!p){kitchenEncounter=null;chefKnife.visible=false;return;}if(kitchenEncounter){if(p.z> -10.12||!inKitchen(p)&&!doorwayOccupied(p)&&p.z< -15){kitchenEncounter=null;chefKnife.visible=false;kitchenCooldown=clock+2;}return;}
  if(!chefAbsent()&&(!chefBreak||chef.g.position.z> -14.5)&&clock>=kitchenCooldown&&inKitchen(p)&&Math.hypot(p.x-chef.g.position.x,p.z-chef.g.position.z)<7.5){kitchenEncounter={at:clock,stage:'warning',blocked:0};openKitchen();kitchenNotice('CHEF · HEY! WHO ARE YOU? GET OUT OF MY KITCHEN!');}}
 function forcedKitchenExit(dt,p){const e=kitchenEncounter;if(!e||!p)return forcedCounterExit(dt,p);if(p.z> -10.12){kitchenEncounter=null;chefKnife.visible=false;kitchenCooldown=clock+2;return false;}if(clock-e.at<1.1)return false;
  if(e.stage!=='escort'){e.stage='escort';e.goal=[16.2,-9.86];e.path=[];kitchenNotice('CHEF · OUT! STAFF ONLY!');}openKitchen();
  if(e.recoveryUntil&&clock<e.recoveryUntil){e.path=[];return false;}
  return advanceEscort(e,dt,p,chef.g,1.8,()=>{e.path=escortRoute(p,e.goal,escortBodies(p))||escortRoute(p,e.goal)||[];});}
 function writeOrderPose(t){orderPad.visible=true;orderPen.visible=true;const u=t%1.65,stroke=Math.min(1,u/1.35);orderPad.updateMatrix();const tip=new T.Vector3(-.07+stroke*.14,.028,-.074+Math.floor(t/1.65)%5*.037).applyMatrix4(orderPad.matrix);orderPen.position.copy(tip);orderPen.rotation.set(.38,0,-.25);waitressReachLocal(waitress,0,new T.Vector3(-.25,1.25,.39));waitressReachLocal(waitress,1,tip.clone().add(new T.Vector3(.025,.105,.015)));waitress.head.rotation.x=.25+.06*Math.sin(t*2);for(let i=0;i<ink.length;i++)ink[i].visible=i<=Math.floor(t/1.65)%5;}
 // A yielding guest retains their order/seat/route. Walk a collision-checked
 // side step, not a teleport or a disabled collider. Never move a seated guest.
 function courtesyActors(){return [...visitors.filter(v=>!v.sitting&&!v.gesture).map(v=>({g:v.w.g,rec:v})),...takeouts.filter(r=>r.actor.g.visible&&!(staff==='takeout-serve'&&job?.rec===r)&&['waiting','browse-idle','enter','browse-walk','depart'].includes(r.state)).map(r=>({g:r.actor.g,rec:r})),...hotelVisits.filter(r=>r.actor.g.visible&&['lobby','wait-lift','entrance','exit-lobby'].includes(r.state)).map(r=>({g:r.actor.g,rec:r}))];}
 function findCourtesySpot(g,mover,nx,nz){const p=g.position,a=mover.position,dx=nx-a.x,dz=nz-a.z,d=Math.hypot(dx,dz);if(d<1e-6)return null;const ux=dx/d,uz=dz/d;for(const k of [.95,1.3,1.65])for(const side of [1,-1]){const to=[p.x-uz*k*side,p.z+ux*k*side];if(!insideDiner({x:to[0],z:to[1]})||!segmentClear([p.x,p.z],to,false)||!actorStep(g,p.x,p.z,...to))continue;if(Math.hypot(to[0]-a.x,to[1]-a.z)<.85)continue;return to;}return null;}
 function askCourtesy(mover,nx,nz){for(const a of courtesyActors()){const g=a.g,p=g.position;if(g===mover||courtesy.has(g)||!g.visible||!insideDiner(p)||Math.hypot(p.x-nx,p.z-nz)>.84)continue;const to=findCourtesySpot(g,mover,nx,nz);if(to){courtesy.set(g,{...a,to,until:clock+2.7});courtesyCount++;return true;}}return false;}
 function courtesyFrame(dt){for(const [g,c] of courtesy){const p=g.position,dx=c.to[0]-p.x,dz=c.to[1]-p.z,d=Math.hypot(dx,dz),step=Math.min(d,dt*1.35);if(d>.02&&clock<c.until&&g.visible){const nx=p.x+dx/d*step,nz=p.z+dz/d*step;if(guestClear(nx,nz)&&actorStep(g,p.x,p.z,nx,nz)){p.x=nx;p.z=nz;g.rotation.y=Math.atan2(dx,dz);}continue;}if(d<=.02&&clock<c.until)continue;courtesy.delete(g);if(c.rec.route?.length&&c.rec.goal){const next=guestPath([p.x,p.z],c.rec.goal,navigationBodies(g));if(next)c.rec.route=next;}}}

 function move(points,next){route=points.map(p=>p.slice());after=next;staffBlocked=0;staffReplanAt=clock;}
 function state(p){phase=p;}
 function staffState(p){if(p!=='phone-walk'&&staff==='phone-walk')phoneShove={shove:null,shoveRetry:0,shovePoseUntil:0};staff=p;elapsed=0;}
 function place(model,x,y,z,ry=0){model.position.set(x,y,z);model.rotation.set(0,ry,0);}
 function placeTray(x,y,z,ry=0){place(tray,x,y,z,ry);}
 function face(bot,x,z){bot.g.rotation.y=Math.atan2(x-bot.g.position.x,z-bot.g.position.z);}
 function cloneMeal(m,name){const model=tray.clone(true);model.name=name;renderMeal(model,m);model.visible=true;root.add(model);return model;}
 function freeSlot(){return slots.findIndex((p,i)=>!p.returnOnly&&!counterTrays.has(i)&&!reservedSlot(i));}
 function orderCount(){return pending.length+Number(job?.type==='order')+Number(!!cooking)+[...counterTrays.values()].filter(r=>r.type==='ready').length;}
 function playerOrders(){return [...pending.map((r,i)=>({...r,stage:r.submitted?'queued':r.deferred?'waiting on kitchen counter':job?.type==='handoff'&&job.ids.includes(r.id)?'relaying order':'awaiting kitchen handoff',ahead:i+Number(!!cooking||job?.type==='order')})),...(cooking?[{...cooking,stage:!cooking.ready?'cooking':'awaiting delivery'}]:[]),...(job?.type==='order'?[{...job,stage:'being delivered'}]:[]),...[...counterTrays.values()].filter(r=>r.type==='ready').map(r=>({...r,stage:'ready'})),...[...parked.values()].filter(r=>r.type==='ready-table').map(r=>({...r,stage:'served at seat',seatLabel:r.group.label}))].filter(r=>!r.guest).sort((a,b)=>a.id-b.id).map(r=>({id:r.id,kind:r.kind||r.meal.kind,stage:r.stage,tableService:!!r.origin,seatLabel:r.seatLabel,ahead:r.ahead,remaining:r.stage==='cooking'?Math.max(1,Math.ceil(prepSeconds(r.kind)-r.prep)):undefined}));}
 function orderSummary(){const list=playerOrders();return list.length?list.map(r=>'#'+r.id+' '+(r.kind==='burger'?'BURGER & FRIES':'SOUP & TOAST')+' · '+r.stage.toUpperCase()).join(' / '):'NO OUTSTANDING ORDERS';}
 function orderStatus(){const list=playerOrders();if(!list.length){orderQuestions=0;return 'You don’t have an order in right now. Would you like something?';}const ready=list.filter(r=>r.stage==='ready'||r.stage==='served at seat');const busy=list.filter(r=>!ready.includes(r));const readyText=ready.map(r=>'#'+r.id+(r.stage==='ready'?' is ready at the counter.':' is at your '+(r.seatLabel||'seat').toLowerCase()+'.')).join(' ');if(!busy.length){orderQuestions=0;return readyText+' Enjoy your meal!';}
  if(clock-lastQuestion>90)orderQuestions=0;lastQuestion=clock;orderQuestions++;if(orderQuestions>=3)stress=Math.min(5,stress+.5);
  const r=busy[0],detail=r.stage==='awaiting kitchen handoff'?'I have your order; I’ll take it to the chef shortly.':r.stage==='waiting on kitchen counter'?'The kitchen is backed up. Your ticket is on the service window; the chef hasn’t picked it up yet.':r.stage==='relaying order'?'I’m passing your order to the chef.':r.stage==='queued'?(r.ahead?r.ahead+' order(s) ahead of yours.':(freeSlot()<0?'Yours is next, but I need room on the pickup counter.':'Yours is next in the kitchen.')):r.stage==='cooking'?'The chef is working on it; about '+Math.ceil(r.remaining/60)+' minute(s) of cooking left.':(r.tableService?'It’s cooked; I’m bringing it to your seat as soon as I can.':'It’s cooked; I’m getting it to the counter as soon as I can.');
  const prefix=ready.length?readyText+' ':'';
  return prefix+(orderQuestions>=3?'Settle down, please. Asking again won’t make it cook any faster. '+detail:orderQuestions===2?'I haven’t forgotten you. '+detail+' I’ll ring the bell when it’s up.':'Order #'+r.id+' is still in service. '+detail+' I’ll call you when it’s ready.');}

 function request(kind,guest=null,origin=null,carryout=false){if(dinerClosed()||!['burger','soup'].includes(kind)||orderCount()>=8)return false;const id=++orderSeq;pending.push({id,kind,guest,carryout,submitted:false,origin:origin?{seat:origin.seat,group:origin.group}:null});holdUntil=clock+2.5;if(!carryout)writeUntil=clock+1.25;if(!guest){if(playerVisit)playerVisit.served=true;orderQuestions=0;lastQuestion=-Infinity;notify('WAITRESS · ORDER '+id+' RECEIVED. '+(origin?'I’LL BRING IT TO YOUR SEAT.':'I’LL CALL YOU WHEN IT’S READY.'));}return id;}
 function talk(){if(dinerClosed()){notify('WAITRESS · Sorry, I’m not taking orders until this mess is sorted out.');return;}const list=playerOrders(),origin=observedSeat;playerOrderMenu=true;conversation({tableService:!!origin,order:kind=>request(kind,null,origin),count:orderCount(),limit:8,ownCount:list.length,summary:orderSummary(),status:orderStatus,summaryNow:orderSummary});}
 function talkTarget(x,z){if(counterIntrusion)return null;const g=waitress.g.position;if(!insideDiner({x,z})||Math.hypot(x-g.x,z-g.z)>2.7)return null;
  if(staff==='taking-order'&&job?.type==='visit'&&job.customer==='player')return {text:'F · TALK TO WAITRESS',key:'diner-talk',aim:[[g.x,1.73,g.z],[g.x,1.43,g.z]],act:talk};
  if(staff==='idle'&&g.z>-4&&z>=-2.65&&z<=.2)return {text:'F · TALK TO WAITRESS',key:'diner-talk',aim:[[g.x,1.73,g.z],[g.x,1.43,g.z]],act:talk};
  // In the public aisle only, allow a nearby customer to ask about orders.
  if(['homeward','clean-walk','clean-pick','visit-walk','taking-order'].includes(staff)&&clear(x,z)&&guestClear(g.x,g.z)&&segmentClear([x,z],[g.x,g.z],false)&&!(job?.type==='visit'&&job.customer!=='player'))return {text:'F · TALK TO WAITRESS',key:'diner-talk',aim:[[g.x,1.73,g.z],[g.x,1.43,g.z]],act:talk};return null;}

 function adopt(rec){meal={...rec.meal};order=meal.kind;consumed=Number(!meal.main&&!meal.side&&!meal.sips);renderMeal(tray,meal);tray.position.copy(rec.model.position);tray.rotation.copy(rec.model.rotation);root.remove(rec.model);tray.visible=false;state('carried');}
 // The service pass is a real opening, x=11.18..14.22. Restrict its
 // interaction to the public side, near the actual visible object.
 function passReach(x,z,p){return x>=11.20&&x<=14.20&&z>=-10.57&&z<=-8.8&&Math.hypot(x-p.x,z-p.z)<=1.85;}
 function passMeal(){const p=cooking||(job?.type==='order'&&['walking-pass','waiting-pass'].includes(staff)?job:null);return p?.ready&&p.atPass&&clock>=p.shelfAt+.7&&p.model.visible&&Math.abs(p.model.position.z+10.85)<.12&&Math.abs(p.model.position.y-1.24)<.12?p:null;}
 function remakeStolenPass(p,carrying){if(passMeal()!==p||carrying&&phase!=='idle')return false;
  if(carrying)adopt(p);else root.remove(p.model);
  if(cooking===p)cooking=null;if(job===p){job=null;route=[];after='';staffState('idle');}
  removeTicket(p.id);pending.unshift({id:p.id,kind:p.kind,guest:p.guest,carryout:p.carryout,origin:p.origin,submitted:false});holdUntil=Math.max(holdUntil,clock+2.5);
  notify(carrying?'TRAY TAKEN · ORDER #'+p.id+' WILL NEED REPLACING.':'CHEF · Someone took food from order #'+p.id+'! I’ll remake it.');return true;}
 function stealPassPart(p,k){if(passMeal()!==p||!p.meal[k])return false;const m=p.meal;m[k]=0;m.stolenParts=[...new Set([...(m.stolenParts||[]),k])];renderMeal(p.model,m);notify('FOOD TAKEN FROM ORDER #'+p.id);return true;}
 function passTargets(x,z){const out=[],p=passMeal();if(p&&passReach(x,z,p.model.position)){
  const valid=()=>passMeal()===p;
  out.push(...foodTargets(p,valid,'pass-'+p.id,{takePart:k=>stealPassPart(p,k)}));
  if(phase==='idle')out.push(pickupTarget(p,'diner-steal-pass-'+p.id,()=>remakeStolenPass(p,true),'F · TAKE KITCHEN TRAY'));
 }
 for(const [id,m] of deferredTickets){if(!m.visible||!passReach(x,z,m.position))continue;const pos=m.getWorldPosition(new T.Vector3());out.push({text:'F · POCKET ORDER TICKET #'+id,key:'diner-steal-ticket-'+id,aim:[[pos.x,pos.y+.012,pos.z]],act:()=>stealPassTicket(id,m)});}
 return out;}
 function pickup(i){const rec=counterTrays.get(i);if(phase!=='idle'||!rec||rec.locked)return false;adopt(rec);counterTrays.delete(i);if(rec.guest){const v=visitors.find(v=>v.id===rec.guest&&v.orderId===rec.id);if(v){v.orderId=null;if(v.sitting)v.state='waiting-order';else if(!guestRoute(v,v.entry,'to-seat')){v.route=[];v.state='collected';}}}if(rec.type==='ready'){orderQuestions=0;lastQuestion=-Infinity;}notify(rec.type==='ready'?(rec.guest?'TOOK SOMEONE ELSE’S ORDER #'+rec.id:'WAITRESS · ENJOY YOUR MEAL!'):'TRAY COLLECTED');return true;}
 function drop(i){if(phase!=='carried'||counterTrays.has(i)||reservedSlot(i))return false;const p=slots[i],model=cloneMeal(meal,'DINER COUNTER LEFT TRAY');place(model,p.x,p.returnOnly?1.165:1.18,p.z,p.ry||0);counterTrays.set(i,{model,meal:{...meal},type:'dirty',since:clock});tray.visible=false;meal=null;order=null;tableSeat=null;state('idle');return true;}
 function stackTray(i){const count=Math.min(5,++returnCount[i]);if(stacks[i].children.length<count)box(stacks[i],'returned empty tray',0,.027+(count-1)*.045,0,.65,.045,.42,'burgundy');}
 function returnTray(i){if(phase!=='carried')return false;tray.visible=false;order=null;meal=null;tableSeat=null;state('idle');stackTray(i);notify('TRASH DISPOSED · TRAY RETURNED');return true;}
 // Staff route planning uses a clearance corridor rather than walking each grid cell.
 function clear(x,z){return x>4.25&&x<21.15&&z>-10.55&&z<2.95&&!lot.solids.some(r=>x>r[0]-.34&&x<r[1]+.34&&z>r[2]-.34&&z<r[3]+.34);}
 // R018: staff use the real door aperture, never the solid service hatch.
 // The dining-room-only planner still treats the rear wall as solid.
 function staffDoorClear(x,z){const r=.39;if(x<d0+r||x>d1-r||z< -11.52||z>doorOut[1]||doorAngle<.83)return false;
  return !lot.solids.some(rect=>rect!==oldBarrier&&!rearBarriers.has(rect)&&x>rect[0]-r&&x<rect[1]+r&&z>rect[2]-r&&z<rect[3]+r);}
 function staffSegment(a,b){if(!clear(...a)||!clear(...b))return false;
  // Slab intersection with the expanded furniture footprints: never shortcut through a solid.
  for(const r of lot.solids){let lo=0,hi=1;for(let i=0;i<2;i++){const d=b[i]-a[i],mn=r[i*2]-.34,mx=r[i*2+1]+.34;if(Math.abs(d)<1e-9){if(a[i]<mn||a[i]>mx){lo=2;break;}}else{let t0=(mn-a[i])/d,t1=(mx-a[i])/d;if(t0>t1)[t0,t1]=[t1,t0];lo=Math.max(lo,t0);hi=Math.min(hi,t1);if(lo>hi)break;}}if(lo<=hi)return false;}return true;}
 function staffSmooth(from,path){const reduced=[from];for(let i=0;i<path.length;){let j=path.length-1;while(j>i&&!staffSegment(reduced.at(-1),path[j]))j--;if(!staffSegment(reduced.at(-1),path[j]))return null;reduced.push(path[j]);i=j+1;}
  // Round corners only when the complete curved polyline stays in the clear corridor.
  const out=[from];for(let i=1;i<reduced.length-1;i++){const a=reduced[i-1],b=reduced[i],c=reduced[i+1],d1=Math.hypot(b[0]-a[0],b[1]-a[1]),d2=Math.hypot(c[0]-b[0],c[1]-b[1]);let rounded=false;
   if(d1>.001&&d2>.001)for(const radius of [.55,.32,.16]){const r=Math.min(radius,d1*.4,d2*.4),u=b.map((v,k)=>v+(a[k]-v)*r/d1),v=b.map((x,k)=>x+(c[k]-x)*r/d2),curve=[u];for(let k=1;k<=8;k++){const t=k/8;curve.push(u.map((x,j)=>(1-t)**2*x+2*t*(1-t)*b[j]+t*t*v[j]));}if(curve.every((pt,j)=>staffSegment(j?curve[j-1]:out.at(-1),pt))&&staffSegment(v,c)){out.push(...curve);rounded=true;break;}}
   if(!rounded)out.push(b);}
  out.push(reduced.at(-1));return out.slice(1).filter((p,i,arr)=>Math.hypot(p[0]-(i?arr[i-1]:from)[0],p[1]-(i?arr[i-1]:from)[1])>1e-6);}
 function pathTo(tx,tz){const g=waitress.g.position,from=[g.x,g.z],to=[tx,tz],step=.20,X=4.3,Z=-10.5,W=84,H=67,N=W*H,xy=k=>[X+(k%W)*step,Z+Math.floor(k/W)*step],grid=new Int8Array(N);
  if(staffSegment(from,to))return [to];
  function valid(k){if(!grid[k])grid[k]=clear(...xy(k))?1:-1;return grid[k]===1;}
  function near(p,exact){let best=-1,dist=Infinity;for(let k=0;k<N;k++){const a=xy(k),d=Math.hypot(a[0]-p[0],a[1]-p[1]);if(d<dist&&valid(k)&&(!exact||staffSegment(p,a))){best=k;dist=d;}}return best;}
  const start=near(from,true),end=near(to,clear(...to));if(start<0||end<0)return null;
  const prev=new Int32Array(N).fill(-2),q=[start];prev[start]=-1;
  for(let n=0;n<q.length&&prev[end]===-2;n++){const k=q[n],i=k%W,j=Math.floor(k/W);for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const a=i+di,b=j+dj,v=a+b*W;if(a<0||a>=W||b<0||b>=H||prev[v]!==-2||!valid(v)||!staffSegment(xy(k),xy(v)))continue;prev[v]=k;q.push(v);}}
  if(prev[end]===-2)return null;const out=[];for(let k=end;k!==-1;k=prev[k])out.push(xy(k));out.reverse();if(clear(...to))out.push(to);return staffSmooth(from,out);}
 // The service pass has three approach positions. A player watching the chef
 // from the center must not prevent the waitress from approaching the window.
 function planPass(){const g=waitress.g.position,from=[g.x,g.z],bodies=navigationBodies(waitress.g),choices=[pass,[11.65,pass[1]],[13.75,pass[1]]].filter(to=>clear(...to)&&bodySegment(to,to,bodies));
  const length=points=>points.reduce((sum,p,i)=>sum+Math.hypot(p[0]-(i?points[i-1]:from)[0],p[1]-(i?points[i-1]:from)[1]),0);const paths=[];
  for(const to of choices){if(staffSegment(from,to)&&bodySegment(from,to,bodies))paths.push([to]);else{const points=guestPath(from,to,bodies);if(points&&Math.hypot(points.at(-1)[0]-to[0],points.at(-1)[1]-to[1])<.02)paths.push(points);}}
  return paths.sort((a,b)=>length(a)-length(b))[0]||null;}
 function walkTo(x,z,next){const isPass=next==='handoff-at'||next==='waiting-pass',points=isPass?planPass():pathTo(x,z);if(!points)return false;move(points,next);return true;}
 function handoffNeeded(){return !chefReturn&&!counterIntrusion?.chefCalled&&!chefBreak&&!collectingDeferred&&!unposted.length&&pending.some(freshTicket)&&(!cooking||!cooking.ready)&&(!!cooking||!pending[0]?.deferred);}
 function dispatchHandoff(){if(!handoffNeeded()||conversationOpen()||clock<holdUntil)return false;if(!walkTo(...pass,'handoff-at'))return false;job={type:'handoff',ids:pending.filter(freshTicket).map(r=>r.id),talk:0,mode:null};staffState('handoff-walk');return true;}
 function goHome(){if(handoffNeeded()&&clear(waitress.g.position.x,waitress.g.position.z)){if(!dispatchHandoff()){route=[];staffState('idle');}return;}if(walkTo(...counter,'home'))staffState('homeward');else staffState('home-blocked');}
 function goOut(){move([doorIn,doorOut,pass,[12.7,-7.7],counter],'home');}goOut();
 function dirtyTables(seat){return [...parked].filter(([id,r])=>id!==seat?.seat.id&&!seating?.occupied(id)&&!r.locked&&clock-r.since>=(r.type==='ready-table'?600:8));}
 function cleanCounter(i,r){const p=slots[i];if(!walkTo(p.staffX??p.x,p.returnOnly?p.z:-3.35,'clean-at'))return false;r.locked=true;job={type:'clean-counter',id:i,rec:r};staffState('clean-walk');return true;}
 function cleanTable(id,r){const s=r.seat,g=r.group;const pt=g.id==='window-counter'?[s.x,.95]:[8.75,g.centreZ-10.8];if(!walkTo(...pt,'clean-at'))return false;r.locked=true;job={type:'clean-table',id,rec:r};staffState('clean-walk');return true;}
 function startCooking(){if(chefReturn||counterIntrusion?.chefCalled||chefBreak||cooking||collectingDeferred||unposted.length||job?.type==='order'||job?.type==='handoff'||!pending.length||!pending[0].submitted||Math.abs(chef.g.position.z-CHEF_GRILL)>.005)return;const slot=freeSlot();if(slot<0)return;const req=pending.shift(),m={kind:req.kind,main:req.kind==='burger'?3:1,side:req.kind==='burger'?2:1,sips:3,orderedBy:req.guest||'player',orderId:req.id};const model=cloneMeal(m,'DINER ORDER '+req.id);model.visible=false;cooking={type:'order',slot,id:req.id,kind:req.kind,guest:req.guest,carryout:req.carryout,origin:req.origin,meal:m,model,prep:0,step:0,stepTime:0,ready:false};}
 function visitCandidate(seat){const list=visitors.filter(v=>v.state==='waiting-order'&&v.sitting).map(v=>({customer:v.id,arrival:v.arrival,seat:v.seat,group:v.group,visitor:v}));if(playerVisit&&!playerVisit.served&&seat&&clock>=playerVisit.retry&&orderCount()<8)list.push({customer:'player',arrival:playerVisit.arrival,seat:seat.seat,group:seat.group,session:playerVisit});const arriving=visitors.filter(v=>v.state==='to-seat'&&v.arrival!==null).reduce((a,v)=>Math.min(a,v.arrival),Infinity);return list.filter(v=>v.arrival<arriving).sort((a,b)=>a.arrival-b.arrival);}
 function visitValid(j,seat){return j.customer==='player'?playerVisit===j.session&&!j.session.served&&seat?.seat.id===j.seat.id:j.visitor.state==='waiting-order'&&j.visitor.sitting&&visitors.includes(j.visitor);}
 const breakEntry=[16,2.35];
 function beginBreak(forced,frustrated=false){
  if(clock<breakRetry)return false;
  const inside=pathTo(...breakEntry);if(!inside){breakRetry=clock+30;return false;}
  // Stay beside the entrance, not in the walking lane of the double doors.
  // Her regular dry spot is the rightmost place under the diner canopy.
  const candidates=wasRain?[...awningSlots].reverse():[[18.35,4.55],[13.9,4.6],[18.6,5.25],[13.8,5.35]].map(at=>({at,id:null}));
  for(const candidate of candidates){const spot=candidate.at,victim=slotOwner(candidate);if(!guestClear(...spot,true)||!clear(...breakEntry))continue;let bodies=navigationBodies(waitress.g);if(victim){const p=victim.w.g.position;bodies=bodies.filter(([x,z])=>Math.hypot(x-p.x,z-p.z)>.001);}
   if(!bodySegment(spot,spot,bodies))continue;const out=guestPath(breakEntry,spot,bodies),back=guestPath(spot,breakEntry);if(!out||!back)continue;
   let approach=null;if(victim){const stages=[[spot[0]+1.30,spot[1]],[spot[0],spot[1]+1.30],[spot[0]-1.30,spot[1]]];for(const at of stages){if(!guestClear(...at,true))continue;approach=guestPath(breakEntry,at,navigationBodies(waitress.g));if(approach)break;}if(!approach)continue;}
   breakInfo={forced,frustrated,spot,reservedSlot:candidate.id,victim,out,back,approach,started:null,ends:null,gossipAt:0,partner:null,partnerUntil:0,replyAt:0,gossipCount:0,shooAt:0,shooCount:0,shooRetry:0,shooRoute:[]};move(inside,'break-door');staffState('break-walk');return true;}
  breakRetry=clock+30;return false;
 }
 // Move the offender on foot, then take the spot only after real clearance.
 function breakOccupant(b){const w=guestCandidates().find(w=>w.g.visible&&!w.g.userData.dinerVisit&&Math.hypot(w.g.position.x-b.spot[0],w.g.position.z-b.spot[1])<1.12);return w?rainPlans.get(w)||rainPlan(w,'shoo-wait',null):null;}
 function startBreakShoo(){const b=breakInfo,occupant=breakOccupant(b);if(occupant){b.victim=rainPlan(occupant.w,'shoo-wait',null);b.shooed=true;b.shooRoute=[];b.shooRetry=0;b.shooAt=0;b.shooCount=0;staffState('break-shoo');return;}const reserved=b.victim;if(reserved?.kind==='shelter'&&reserved.slot===b.reservedSlot)shooShelter(reserved);b.victim=null;staffState('break-shoo');}
 function breakShooFrame(dt){const b=breakInfo,g=waitress.g.position;if(!b)return;
  const r=b.victim,actor=r?.w.g,p=actor?.position,occupied=actor?.visible&&!actor.userData.dinerVisit&&Math.hypot(p.x-b.spot[0],p.z-b.spot[1])<1.32;
  if(occupied){face(waitress,p.x,p.z);if(clock>=b.shooAt){const lines=['THAT’S MY SPOT! MOVE!','COME ON, OUT OF THE WAY!','MY DINER, MY SMOKING SPOT! GO!','MOVE IT! I’M GETTING SOAKED!'];breakNotice(lines[Math.min(b.shooCount,lines.length-1)],g.x,g.z);b.shooCount++;b.shooAt=clock+2.6;}
   if(!b.shooRoute.length&&clock>=b.shooRetry){b.shooRetry=clock+.55;const from=[p.x,p.z],bodies=navigationBodies(actor),points=[];for(const d of [1.65,2.1])for(let i=0;i<12;i++){const a=i*Math.PI/6,at=[b.spot[0]+Math.cos(a)*d,b.spot[1]+Math.sin(a)*d];if(at[1]<3.85||!guestClear(...at,true)||!bodySegment(at,at,bodies))continue;points.push(at);}points.sort((a,c)=>Math.hypot(c[0]-g.x,c[1]-g.z)-Math.hypot(a[0]-g.x,a[1]-g.z));for(const at of points){if(segmentClear(from,at)&&bodySegment(from,at,bodies)){b.shooRoute=[at];break;}}if(!b.shooRoute.length)for(const at of points.slice(0,4)){const path=guestPath(from,at,bodies);if(path){b.shooRoute=path;break;}}}
   const q=b.shooRoute[0];if(q){const dx=q[0]-p.x,dz=q[1]-p.z,d=Math.hypot(dx,dz),step=Math.min(d,dt*2.15);if(d<.001)b.shooRoute.shift();else{const nx=p.x+dx/d*step,nz=p.z+dz/d*step;if(guestClear(nx,nz)&&actorStep(actor,p.x,p.z,nx,nz)){p.x=nx;p.z=nz;p.y=Math.abs(Math.sin(clock*12))*.035;actor.rotation.y=Math.atan2(dx,dz);if(d-step<.001)b.shooRoute.shift();}else{p.y=0;b.shooRoute=[];b.shooRetry=clock+.22;}}}return;}
  if(r){if(p)p.y=0;shooShelter(r);b.victim=null;}const next=breakOccupant(b);if(next){b.victim=rainPlan(next.w,'shoo-wait',null);b.shooed=true;b.shooAt=0;b.shooRoute=[];b.shooRetry=0;return;}
  if(clock<b.shooRetry)return;b.shooRetry=clock+.45;const path=guestPath([g.x,g.z],b.spot,navigationBodies(waitress.g));if(path){move(path,'break-outside');staffState('break-cross');}
 }
 function finishBreak(){cigarette.visible=false;smoke.forEach(m=>m.visible=false);breakInfo.partner=null;move(breakInfo.back,'break-inside');staffState('break-return');}
 function breakSocial(){const b=breakInfo,g=waitress.g.position;if(b.partner&&b.replyAt&&clock>=b.replyAt){const w=b.partner,p=w.g.position;b.replyAt=0;if(w.g.visible&&!w.g.userData.dinerVisit&&Math.hypot(p.x-g.x,p.z-g.z)<3){const replies=['Oh, you know how people talk.','I heard something about that!','We should catch up later.','Never a dull moment around here.'];gossip(replies[Math.floor(Math.random()*replies.length)],p.x,p.z,w.g.userData.residentId||'NEIGHBOR');}}
  if(clock<b.gossipAt)return;b.gossipAt=clock+18+Math.random()*27;
  const near=guestCandidates().filter(w=>w.g.visible&&!w.g.userData.dinerVisit&&w.g.position.z>3.7&&Math.hypot(w.g.position.x-g.x,w.g.position.z-g.z)<3.0&&segmentClear([g.x,g.z],[w.g.position.x,w.g.position.z],false)).sort((a,b)=>a===b?0:Math.hypot(a.g.position.x-g.x,a.g.position.z-g.z)-Math.hypot(b.g.position.x-g.x,b.g.position.z-g.z));
  if(!near.length)return;const w=near[0],p=w.g.position;b.partner=w;b.partnerUntil=clock+7;b.replyAt=clock+3;b.gossipCount++;w.wait=Math.max(w.wait||0,7);w.g.rotation.y=Math.atan2(g.x-p.x,g.z-p.z);face(waitress,p.x,p.z);
  const lines=['Did you hear who was at the club last night?','The kitchen has been busy today.','Have you seen the new jukebox?','I needed a little fresh air.'];gossip(lines[Math.floor(Math.random()*lines.length)],g.x,g.z);
 }
 function breakPose(){const b=breakInfo,t=clock-b.started,cycle=t%12;const {u}=smokeDrawPose(cycle);const grip=new T.Vector3(.27,.93,.22).lerp(new T.Vector3(.08,1.62,.20),u);waitressReachLocal(waitress,1,grip);waitress.arms[0].rotation.x=b.partner&&clock<b.partnerUntil?-.4+Math.sin(t*3)*.22:0;
  if(b.partner&&clock>=b.partnerUntil){b.partner=null;face(waitress,b.spot[0],b.spot[1]+1);}
  // Small rising puffs at the hand/mouth, no persistent smoke in the diner.
  const origin=waitress.g.localToWorld(new T.Vector3(0,1.62,.245));root.worldToLocal(origin);
  smoke.forEach((m,i)=>{const age=(cycle-3.1-i*.18);m.visible=age>=0&&age<2.0;if(m.visible){m.position.set(origin.x+age*.12,origin.y+age*.27+i*.015,origin.z+age*.09);m.scale.setScalar(1+age*1.1);m.material.opacity=.25*(1-age/2);}});
 }
 function complaintEligible(v,now,carryout=false){const since=carryout?v.pickupAt:v.orderedAt;return Number.isFinite(since)&&now-since>=(carryout?45:240)&&(!carryout?v.state==='waiting':v.state==='waiting'&&!v.ready)&&!(v.complaints>=2)&&now>=(v.complainAgain||0);}
 function complaintStill(j){return j.carryout?takeouts.includes(j.customer)&&j.customer.state==='waiting'&&!j.customer.ready:visitors.includes(j.customer)&&j.customer.state==='waiting'&&j.customer.sitting&&!readyFor(j.customer);}
 function startComplaint(){const candidates=[...visitors.filter(v=>v.sitting&&complaintEligible(v,clock)&&!readyFor(v)).map(v=>({v,goal:seatApproach(v.seat,v.group),carryout:false})),...takeouts.filter(v=>complaintEligible(v,clock,true)).map(v=>({v,goal:registerStaff,carryout:true}))];for(const c of candidates){if(!walkTo(...c.goal,'complaint-at'))continue;c.v.complaints=(c.v.complaints||0)+1;c.v.complainAgain=clock+120;job={type:'complaint',customer:c.v,carryout:c.carryout,line:0};staffState('complaint-walk');return true;}return false;}
 function clearComplaintPose(j){if(j.arm&&j.armBase)j.arm.rotation.copy(j.armBase);}
 function complaintFrame(j){if(!complaintStill(j)){clearComplaintPose(j);job=null;goHome();return;}const v=j.customer,p=(j.carryout?v.actor.g:v.w.g).position,w=waitress.g.position;face(waitress,p.x,p.z);const arm=j.carryout?v.actor.arms?.[1]:v.w.g.children[4];if(arm?.rotation){if(!j.arm){j.arm=arm;j.armBase=arm.rotation.clone();}arm.rotation.x=j.armBase.x-(Math.floor(elapsed/3.4)%2===0?.85+.25*Math.sin(clock*6):.12);}const lines=[['I’ve been waiting forever! Where is my food?',p,v.id],['I put your order in ages ago. I’ll check with the kitchen!',w,'WAITRESS'],['That’s what you said before. This is ridiculous!',p,v.id],['I’m doing my best! Please give me a minute.',w,'WAITRESS']];if(j.line<lines.length&&elapsed>=j.line*3.4){const [msg,pos,who]=lines[j.line++];gossip(msg,pos.x,pos.z,who);}if(elapsed>=13.6){clearComplaintPose(j);stress=Math.min(5,stress+.5);job=null;goHome();}}
 function startTicketDispute(){if(chefBreak||!missingDisputes.size)return false;const id=missingDisputes.keys().next().value;if(!walkTo(...pass,'ticket-dispute-at'))return false;job={type:'ticket-dispute',id,talk:0,line:0};staffState('ticket-dispute-walk');return true;}
 function advanceDispute(j,dt){const w=waitress.g.position,p=chef.g.position,lines=[['I left ticket #'+j.id+' right here on the counter!',w,'WAITRESS'],['There was no ticket! How am I supposed to cook an order I never got?',p,'CHEF'],['I know what I put down! Now the customer is furious.',w,'WAITRESS'],['Fine! I have the replacement. I’ll get to it.',p,'CHEF']];if(j.line<lines.length&&j.talk>=j.line*3.4){const [msg,pos,who]=lines[j.line++];gossip(msg,pos.x,pos.z,who);}j.talk+=dt;if(j.talk>=13.6){missingDisputes.delete(j.id);argumentCount++;job=null;goHome();}}
 function schedule(seat){if(clock<holdUntil||conversationOpen())return;if(incidentSchedule())return;
  if(publicDoorSchedule())return;
  if(!incident&&stress>=3&&clock>=stressBreakAt&&(!wasRain||!stressRainTaken)&&beginBreak(true,true)){stress=0;stressBreakAt=clock+1200;if(wasRain)stressRainTaken=true;takeoutStats.stressBreaks++;notify("WAITRESS · I NEED A MINUTE. I’LL BE BACK.");return;}
  if(carryoutSchedule())return;
  // Only interrupt at a job boundary, never while carrying food or taking an order.
  if(!incident&&clock>=urgentBreak&&beginBreak(true))return;
  if(clock>=nextBreak&&!playerVisit&&!visitors.length&&!takeouts.length&&!incoming&&!pending.length&&!cooking&&![...counterTrays.values()].some(r=>r.type==='ready'||r.type==='dirty')&&!dirtyTables(seat).length&&!catVisits.size&&beginBreak(false))return;
  for(const [i,r] of counterTrays)if(r.type==='dirty'&&!r.locked&&clock-r.since>=6&&cleanCounter(i,r))return;
  if(cooking&&cooking.ready){if(walkTo(...pass,'waiting-pass')){job=cooking;cooking=null;staffState('walking-pass');return;}}
  if(startTicketDispute())return;
  if(dispatchHandoff())return;
  if(startComplaint())return;
  if(!incident&&orderCount()<8)for(const v of visitCandidate(seat)){if(walkTo(...seatApproach(v.seat,v.group),'visit-at')){job={...v,type:'visit'};staffState('visit-walk');return;}}

  if(!incident&&shooCat())return;const dirty=dirtyTables(seat);if(!dirty.length){round=false;if(!incident&&clock>=nextArcadeCheck&&!pending.length&&!cooking){nextArcadeCheck=clock+180+Math.random()*180;if(walkTo(...catLanding,'arcade-check'))staffState('arcade-check');}return;}
  if(new Set(dirty.map(([,r])=>r.group.id)).size>=2||dirty.some(([,r])=>clock-r.since>=120))round=true;
  if(round)for(const [id,r] of dirty)if(cleanTable(id,r))return;
 }
 // Counter orders always remain counter orders. For a seated order, use a
 // currently observed seat, or the original seat when the customer is standing.
 function deliverySeat(j,seat){if(!j.origin)return null;
  const v=j.guest?visitors.find(v=>v.id===j.guest&&v.orderId===j.id):null;
  const dest=j.guest?(v?.sitting?{seat:v.seat,group:v.group}:j.origin):(seat||j.origin);
  const s=dest.seat,id=s.id;
  if(parked.has(id)||tableSeat===id||visitors.some(w=>w.seat.id===id&&w!==v&&w.sitting)||
     (seating?.occupied(id)&&!(j.guest?v?.sitting&&v.seat.id===id:seat?.seat.id===id)))return null;
  if(v?.food)return null;return dest;
 }
 function routeDelivery(seat){if(job.carryout){if(walkTo(...registerStaff,"carryout-ready")){staffState("delivering");return true;}staffState("delivery-blocked");return false;}const dest=deliverySeat(job,seat);job.delivery=dest;
  if(dest&&walkTo(...seatApproach(dest.seat,dest.group),'ready-table')){staffState('delivering');return true;}
  job.delivery=null;const p=slots[job.slot];if(walkTo(p.x,-3.35,'ready-counter')){staffState('delivering');return true;}
  staffState('delivery-blocked');return false;
 }
 function deliverTable(seat){const dest=deliverySeat(job,seat);
  if(!dest||dest.seat.id!==job.delivery?.seat.id){routeDelivery(seat);return;}
  const s=dest.seat,p=tablePose(s,dest.group);face(waitress,p.x,p.z);job.model.visible=true;place(job.model,p.x,p.y,p.z,p.ry);
  const rec={model:job.model,meal:job.meal,type:'ready-table',id:job.id,guest:job.guest,seatId:s.id,seat:s,group:dest.group,since:clock};
  const v=job.guest?visitors.find(v=>v.id===job.guest&&v.orderId===job.id&&v.sitting&&v.seat.id===s.id):null;
  if(v){rec.type='dirty';v.food=rec;v.eatAt=clock;v.state='eating';}else parked.set(s.id,rec);
  if(!job.guest)notify('WAITRESS · ORDER '+job.id+' IS AT YOUR '+(dest.group.id==='window-counter'?'SEAT':'TABLE')+'. ENJOY YOUR MEAL!');
  job=null;goHome();
 }
 function finishRoute(seat){if(after==='break-door'){if(breakInfo.approach){move(breakInfo.approach,'break-confront');staffState('break-cross');}else{move(breakInfo.out,'break-outside');staffState('break-cross');}}
  else if(after==='break-confront'){startBreakShoo();}
  else if(after==='break-outside'){breakInfo.started=clock;breakInfo.ends=clock+180;breakInfo.gossipAt=clock+5;breakCount++;staffState('smoking');cigarette.visible=true;face(waitress,breakInfo.spot[0],breakInfo.spot[1]+1);}
  else if(after==='break-inside'){breakInfo=null;nextBreak=clock+360+Math.random()*240;urgentBreak=clock+900+Math.random()*420;goHome();}
  else if(after==='home'){staffState('idle');waitress.g.rotation.y=0;}
  else if(after==='visit-at'){if(!visitValid(job,seat)){job=null;goHome();return;}face(waitress,job.seat.x,job.seat.z);staffState('taking-order');if(job.customer==='player')notify('WAITRESS · HELLO! WHAT CAN I GET YOU TODAY?');}
  else if(after==='weather-door-at'){staffState('weather-door-at');face(waitress,16,3.36);}
   else if(after==='cat-door-at'){staffState('cat-door-hold');face(waitress,16,3.36);}
   else if(after==='arcade-check'){staffState('idle');if(!shooCat())goHome();}
  else if(after==='takeout-phone'){staffState('takeout-call');face(waitress,17.65,-10.62);}
  else if(after==='carryout-ready'){const r=takeouts.find(r=>r.orderId===job.id);if(!r)throw Error('Missing carryout record');root.remove(job.model);r.bag=makeBag(r.id);place(r.bag,15.56,1.19,-7.91+(r.index%2)*.34);r.ready=true;takeoutStats.ready++;job=null;staffState('idle');ding();}
  else if(after==='takeout-serve'){staffState('takeout-serve');face(waitress,...registerGuest);}
  else if(after==='police-phone'){staffState('phone-call');face(waitress,17.65,-10.62);}
  else if(after==='fight-sweep'){staffState('fight-sweeping');}
  else if(after==='intruder-broom'){staffState('intruder-broom-at');face(waitress,18.65,-10.55);}
  else if(after==='intruder-ready'){staffState('intruder-shoo');}
  else if(after==='intruder-return-inside'){goHome();}
  else if(after==='return-broom'){staffState('return-broom-at');face(waitress,18.65,-10.55);}
  else if(after==='cat-broom'){staffState('cat-broom');face(waitress,18.65,-10.55);}
  else if(after==='cat-at'){staffState('cat-shoo');if(catVisit)face(waitress,catVisit.cat.g.position.x,catVisit.cat.g.position.z);notify('WAITRESS · Shoo! Out you go!');}
  else if(after==='complaint-at'){staffState('complaint-at');}
  else if(after==='ticket-dispute-at'){staffState('ticket-dispute-at');face(waitress,12.7,CHEF_GRILL);}
  else if(after==='handoff-at'){staffState('handoff-call');face(waitress,12.7,CHEF_GRILL);}
  else if(after==='waiting-pass'){staffState('waiting-pass');face(waitress,12.7,-10.85);}
  else if(after==='ready-table'){staffState('serving-table');face(waitress,job.delivery.seat.x,tablePose(job.delivery.seat,job.delivery.group).z);}
  else if(after==='ready-counter'){if(job.origin&&deliverySeat(job,seat)&&!job.counterFallback){job.counterFallback=true;const dest=deliverySeat(job,seat);if(walkTo(...seatApproach(dest.seat,dest.group),'ready-table')){job.delivery=dest;return;}}const p=slots[job.slot];job.model.visible=true;place(job.model,p.x,1.18,p.z);counterTrays.set(job.slot,{model:job.model,meal:job.meal,type:'ready',id:job.id,guest:job.guest});notify('WAITRESS · ORDER '+job.id+' IS UP!'+(job.guest?'':' COLLECT YOUR TRAY AT THE COUNTER.'));ding();job=null;staffState('idle');holdUntil=clock+1.5;waitress.g.rotation.y=0;}
  else if(after==='clean-at'){if(job.type==='clean-table'&&(seat?.seat.id===job.id||seating?.occupied(job.id))){job.rec.locked=false;job=null;goHome();return;}face(waitress,job.rec.model.position.x,job.rec.model.position.z);staffState('clean-pick');}
  else if(after==='clean-bin'){root.remove(job.rec.model);stackTray(job.bin);const table=job.type==='clean-table';if(!table)cleanedCounter++;else cleanedTables++;job=null;
   // Continue an established cleaning round from the bin, rather than walking
   // back behind the horseshoe after each table. New counter mess or orders interrupt it.
   if(table&&round&&!pending.length&&!cooking&&!visitCandidate(seat).length&&![...counterTrays.values()].some(r=>r.type==='dirty')){for(const [id,r] of dirtyTables(seat))if(cleanTable(id,r))return;}goHome();}}
 function frame(dt,active,camera,seat,thirdPose,realDt=dt){clock+=realDt;elapsed+=dt;animalListener=active?thirdPose:null;recoverPassTickets();if(collectingDeferred&&!deferredTickets.size){collectingDeferred=false;collectTime=0;}entertainmentFrame(clock,active);observePlayer(active,thirdPose);observedSeat=active?seat:null;if(!conversationOpen())playerOrderMenu=false;beginKitchenEncounter(active,active?thirdPose:null);counterIntrusionFrame(active,active?thirdPose:null);kitchenDoorFrame(dt,active?thirdPose:null);courtesyFrame(dt);if(active)socialFrame(seat);carryoutFrame(dt);hotelTrafficFrame(dt,active?thirdPose:null);let walking=false;
  if(route.length&&!playerOrderMenu){const g=waitress.g.position;let budget=dt*(staff==='phone-walk'?2.8:1.65),heading=null;while(route.length&&budget>0){const p=route[0],dx=p[0]-g.x,dz=p[1]-g.z,d=Math.hypot(dx,dz);if(d<1e-6){route.shift();continue;}const step=Math.min(d,budget),nx=g.x+dx/d*step,nz=g.z+dz/d*step;if(crossingKitchenDoor(g,p)&&doorAngle<.83&&Math.abs(nz+10.7)<.45)break;const staticBlocked=insideDiner(g)&&insideDiner({x:nx,z:nz})&&!clear(nx,nz)&&!staffDoorClear(nx,nz)&&!(staff==='intruder-return'&&guestClear(nx,nz,true));if(staticBlocked||!actorStep(waitress.g,g.x,g.z,nx,nz)){if(!staticBlocked&&active&&thirdPose&&queueStaffShove(thirdPose,nx,nz)){staffBlocked=0;break;}staffBlocked+=dt;if(staffBlocked>=.7)askCourtesy(waitress.g,nx,nz);if(staffBlocked>=1.2&&clock>=staffReplanAt){staffReplanAt=clock+2;const alt=['handoff-at','waiting-pass'].includes(after)?planPass():guestPath([g.x,g.z],route.at(-1),navigationBodies(waitress.g));if(alt)route=alt;}break;}staffBlocked=0;if((staff==='break-cross'||staff==='break-return'||staff==='intruder-return')&&(!guestClear(nx,nz,staff==='intruder-return')||((Math.abs(nx-16)<1.4&&Math.abs(nz-3.36)<.55)&&doorOpen()<.82)))break;heading=Math.atan2(dx,dz);walking=true;g.x=nx;g.z=nz;budget-=step;if(d-step<1e-6){g.x=p[0];g.z=p[1];route.shift();}}
   if(heading!==null){const yaw=waitress.g.rotation.y,delta=Math.atan2(Math.sin(heading-yaw),Math.cos(heading-yaw));waitress.g.rotation.y=yaw+delta*(1-Math.exp(-dt*12));}
   if(!route.length)finishRoute(seat);}
  if(staffBlocked>=10&&route.length&&staff==='delivering'){route=[];staffBlocked=0;staffState('delivery-blocked');}
  // A blocked startup crossing must retain its portal route: the dining-room
  // planner cannot recover a discarded route from inside the rear wall.
  if(staffBlocked>=10&&route.length&&!(staff==='boot'&&waitress.g.position.z<doorOut[1])&&['visit-at','clean-at','home','complaint-at','ticket-dispute-at'].includes(after)){if(after==='visit-at'&&job?.session)job.session.retry=clock+12;if(after==='clean-at'&&job?.rec)job.rec.locked=false;job=null;route=[];staffBlocked=0;staffState('home-blocked');holdUntil=clock+2;}
  const g=waitress.g.position;
  if(staff==='home-blocked'&&elapsed>3)goHome();
  if(staff==='delivery-blocked'&&elapsed>3)routeDelivery(observedSeat);
  if(staff==='serving-table'&&elapsed>=.65)deliverTable(observedSeat);
  startChefBreak();startCooking();
  if(staff==='idle'&&!counterIntrusion)schedule(seat);
  if((staff==='break-cross'||staff==='break-walk')&&elapsed>45){const p=waitress.g.position;if(insideDiner(p)){breakInfo=null;route=[];breakRetry=clock+60;goHome();}else{const back=guestPath([p.x,p.z],breakEntry,navigationBodies(waitress.g));if(back){move(back,'break-inside');staffState('break-return');}}}
  if(staff==='break-cross'&&breakInfo?.reservedSlot&&after==='break-outside'&&staffBlocked>=.7&&Math.hypot(g.x-breakInfo.spot[0],g.z-breakInfo.spot[1])<2.8&&breakOccupant(breakInfo)){route=[];startBreakShoo();}
  if(staff==='break-shoo')breakShooFrame(dt);
  if(staff==='smoking'){if(clock>=breakInfo.ends||fightActive()||(wasRain&&!breakInfo.reservedSlot))finishBreak();else breakSocial();}
  if(staff==='complaint-at'&&job?.type==='complaint')complaintFrame(job);
  if(staff==='taking-order'){
   if(job.customer==='player'){if(!conversationOpen()&&(!visitValid(job,seat)||elapsed>=25)){if(job.session)job.session.retry=clock+60;job=null;goHome();}}
   else if(!visitValid(job,seat)){job=null;goHome();}else if(elapsed>=2){const id=request(job.visitor.kind,job.customer,{seat:job.seat,group:job.group});if(id){job.visitor.orderId=id;job.visitor.orderedAt=clock;job.visitor.state='waiting';}job=null;goHome();}
  }
  const preparing=cooking||(job?.type==='order'&&['walking-pass','waiting-pass'].includes(staff)?job:null);
  const chefAtGrill=Math.abs(chef.g.position.z-CHEF_GRILL)<.005&&Math.abs(chef.g.position.x-12.7)<.005;
  function chefWalk(target,x=12.7,carry=false,speed=1.35){const p=chef.g.position,dx=x-p.x,dz=target-p.z,d=Math.hypot(dx,dz);if(d>.005){const step=Math.min(d,dt*speed);const nx=p.x+dx/d*step,nz=p.z+dz/d*step;if(actorStep(chef.g,p.x,p.z,nx,nz)){chef.g.rotation.y=Math.atan2(dx,dz);p.x=nx;p.z=nz;}}pose(chef,clock,d>.005,carry);return Math.hypot(x-p.x,target-p.z)<.005;}
  function kitchenGesture(t,kind){chef.g.rotation.y=Math.PI;pose(chef,clock,false,false);tool.visible=true;spatula.visible=kind==='burger';ladle.visible=kind==='soup';
   if(kind==='burger'){chefTask='grilling';grillFood.visible=true;reach(chef,1,12.66+.08*Math.sin(t*2.5),1.30+.06*Math.sin(t*4),-14.65);reach(chef,0,12.27,1.26+.06*Math.sin(t*2.7),-14.60);const f=t%25;patty.rotation.x=f>11&&f<12?2*Math.PI*(f-11):0;patty.position.y=.045+(f>11&&f<12?.36*Math.sin((f-11)*Math.PI):0);chef.head.rotation.x=.10+Math.sin(t*1.3)*.07;chef.head.rotation.z=Math.sin(t*2.7)*.055;}
   else{chefTask='soup';soupBowl.visible=true;const u=t<42?0:t<44?(t-42)/2:t<48?1:Math.max(0,1-(t-48)/2);reach(chef,1,13.23-.49*u+.06*(1-u)*Math.sin(t*2.7),1.44+.14*Math.sin(Math.PI*u),-14.52);reach(chef,0,12.75,1.22,-14.48);ladle.rotation.z=t>=44&&t<48?.65:0;pour.visible=t>=44&&t<48;bowlLiquid.scale.setScalar(Math.max(.01,Math.min(1,(t-44)/4)));chef.head.rotation.x=.12;}
  }
  function workRecipe(p){const a=recipes[p.kind][p.step];if(!a){p.ready=true;return;}const [x,z]=K[a.station];chefTask=a.task;
   if(!chefWalk(z,x)){return;}const t=p.stepTime;pose(chef,clock,false,false);let tx=x,ty=1.20,tz=z-.55;
   if(a.station==='bread'){tx=9.95;ty=1.37;tz=-12.7;breadDoor.rotation.z=Math.min(1,t/.30,Math.max(0,(a.duration-t)/.30))*1.25;}
   if(a.station==='fridge'){tx=16.95;ty=a.fetch==='potatoes'?1.0:a.fetch==='lettuce'?2.14:1.55;tz=-14.28;fridgeDoor.rotation.y=Math.min(1,t/.30,Math.max(0,(a.duration-t)/.30))*1.35;}
   if(a.station==='bowls'){tx=9.70;ty=1.72;tz=-11.65;}
   if(a.station==='rack'){tx=p.kind==='burger'?14.35:14.78;ty=1.52;tz=-14.92;}
   if(a.station==='soda'){tx=17.04;ty=1.42;tz=-12.15;}
   face(chef,tx,tz);reach(chef,a.takeTool||a.returnTool?1:0,tx,ty,tz);chef.head.rotation.x=.07+Math.sin(t*3)*.06;
   if(a.fetch&&t>=a.duration*.65)p.held=a.fetch;
   if(a.drop&&t>=a.duration*.65){(p.stock??={})[a.drop]=true;p.held=null;}
   if(a.takeTool&&t>=.60)p.tool=true;if(a.returnTool&&t>=.60)p.tool=false;
   if(a.task==='load grill'&&t>=.8){p.loaded=true;p.stock.meat=false;p.stock.bread=false;}
   if(a.task==='load soup'&&t>=.8){p.loaded=true;p.stock.stock=false;p.stock.bowl=false;}
   if(a.task==='grilling'||a.task==='soup')kitchenGesture(p.prep,p.kind);
   if(a.task==='frying'){p.frying=true;p.stock.potatoes=false;reach(chef,0,14.03,1.32,-14.55);basket.position.y=.19+(t<2?.13*(1-t/2):t>a.duration-3?.24*Math.min(1,(t-(a.duration-3))/2):0);}
   if(a.task==='toasting'){p.toasting=true;p.stock.bread=false;reach(chef,0,10.02,1.39,-14.65);toastSlice.position.y=.30+(t>a.duration-2?.12*Math.min(1,t-(a.duration-2)):0);}
   if(a.task==='fill soda'){p.held=null;cupAtSoda.visible=true;sodaStream.visible=t>.5&&t<2.8;if(t>=a.duration-realDt)p.held='cup';}
   if(a.cook)p.prep=Math.min(prepSeconds(p.kind),p.prep+Math.min(realDt,a.duration-t));p.stepTime+=realDt;
   if(p.stepTime+1e-8>=a.duration){if(a.fetch)p.held=a.fetch;if(a.drop){(p.stock??={})[a.drop]=true;p.held=null;}if(a.task==='fill soda')p.held='cup';p.step++;p.stepTime=0;if(p.step>=recipes[p.kind].length){p.prep=prepSeconds(p.kind);p.ready=true;}}
  }
  function showRecipe(p){const stock=p?.stock||{},active=p&&!p.finish;for(const [k,m] of Object.entries(ingredientModels))m.visible=!!(active&&p.held===k);heldIngredient.visible=!!(active&&p.held&&!['talking','called to pass','posting ticket','arguing over ticket','refusing ticket','collecting deferred tickets'].includes(chefTask));rackSpatula.visible=!(active&&p.kind==='burger'&&p.tool);rackLadle.visible=!(active&&p.kind==='soup'&&p.tool);tool.visible=!!(active&&p.tool&&!['talking','called to pass','posting ticket','arguing over ticket','refusing ticket','collecting deferred tickets'].includes(chefTask));spatula.visible=p?.kind==='burger';ladle.visible=p?.kind==='soup';
   stagedBread.visible=!!(active&&stock.bread);stagedMeat.visible=!!(active&&stock.meat);stagedPotatoes.visible=!!(active&&stock.potatoes);stagedStock.visible=!!(active&&stock.stock);stagedBowl.visible=!!(active&&stock.bowl);stagedLettuce.visible=!!(stock.lettuce&&(!p.finish||p.finish<1.95));if(p?.kind==='burger')patty.material.color.setHex(0x9b514b).lerp(new T.Color(0x69412d),Math.min(1,p.prep/100));grillFood.visible=!!(p?.loaded&&p.kind==='burger'&&(!p.finish||p.finish<1.95));soupBowl.visible=!!(p?.loaded&&p.kind==='soup'&&(!p.finish||p.finish<1.95));fryerFries.visible=!!(p?.frying&&(!p.finish||p.finish<2.6));toastSlice.visible=!!(p?.toasting&&(!p.finish||p.finish<2.6));platedDrink.visible=!!(stock.cup&&(!p.finish||p.finish<3.10));
  }
  function idleChef(){if(clock>=idleUntil){idleMode=idleMode==='tune'?'dance':idleMode==='dance'?'rest':'tune';idleAt=clock;idleUntil=clock+(idleMode==='tune'?5.0:idleMode==='dance'?8+Math.random()*12:5+Math.random()*8);}
   const t=clock-idleAt;chefTask=idleMode==='tune'?'radio':idleMode==='dance'?'dancing':'idle';
   if(idleMode==='tune'){if(!chefWalk(CHEF_GRILL,10.74))return;face(chef,10.48,-14.57);pose(chef,clock,false,false);reach(chef,0,10.56+.025*Math.sin(t*6),1.385,-14.385);chef.head.rotation.y=.12*Math.sin(t*2);needle.position.x=.11*Math.sin(t*3);}
   else{if(!chefAtGrill&&!chefWalk(CHEF_GRILL))return;chef.g.rotation.y=idleMode==='dance'?Math.PI+Math.sin(t*2)*.22:Math.PI;pose(chef,clock,false,false);if(idleMode==='dance'){chef.head.rotation.z=Math.sin(t*4)*.13;chef.head.rotation.x=.09*Math.sin(t*8);chef.arms.forEach((a,i)=>{a.rotation.x=-.28+Math.sin(t*4+i*Math.PI)*.34;a.rotation.z=(i?1:-1)*.12;});chef.legs.forEach((l,i)=>l.rotation.x=Math.sin(t*4+i*Math.PI)*.12);chef.g.position.y=.026*(1+Math.sin(t*8));}}
  }
  fridgeDoor.rotation.y=0;breadDoor.rotation.z=0;cupAtSoda.visible=false;sodaStream.visible=false;basket.position.y=.19;tool.visible=false;pour.visible=false;grillFood.visible=!!(preparing&&preparing.prep>0&&(!preparing.finish||preparing.finish<1.95)&&preparing.kind==='burger');soupBowl.visible=!!(preparing&&preparing.prep>0&&(!preparing.finish||preparing.finish<1.95)&&preparing.kind==='soup');handPaper.visible=false;chefPaper.visible=false;chef.arms.forEach(a=>a.rotation.z=0);waitress.arms.forEach(a=>a.rotation.z=0);
  if(job?.type==='handoff'&&['handoff-walk','handoff-call'].includes(staff)&&preparing&&preparing.ready){job=null;goHome();}
  if(kitchenEncounter){chefTask='ejecting intruder';const p=thirdPose,cp=chef.g.position;chefKnife.visible=true;
   if(p&&inKitchen(p)&&Math.hypot(p.x-cp.x,p.z-cp.z)>1.05){const tx=Math.max(10.65,Math.min(16.15,p.x)),tz=Math.max(-14.05,Math.min(-11.7,p.z));chefWalk(tz,tx,false,2.3);}else pose(chef,clock,false,false);
   if(p)face(chef,p.x,p.z);chef.head.rotation.z=.14*Math.sin(clock*10);chef.arms[1].rotation.x=-1.85+.24*Math.sin(clock*9);chef.arms[0].rotation.x=kitchenEncounter.stage==='escort'?-1.42+.45*Math.sin(clock*9):-1.05+.28*Math.sin(clock*7);
  }else if(chefBreak){chefBreakFrame(dt,chefWalk);}
  else if(chefReturn||counterIntrusion?.chefCalled){chefSecurityFrame(dt,thirdPose);}
  else if(counterIntrusion&&!job&&!preparing){chefTask='scolding from kitchen';chefWalk(CHEF_PASS);if(thirdPose){face(chef,thirdPose.x,thirdPose.z);scoldPose(chef,clock-counterIntrusion.at);}}
  else if(job?.type==='ticket-dispute'&&staff==='ticket-dispute-at'){
   chefTask='arguing over missing ticket';if(chefWalk(CHEF_PASS)){face(chef,g.x,g.z);pose(chef,clock,false,false);chef.head.rotation.y=.30*Math.sin(clock*6);chef.arms[1].rotation.x=-1.05+.43*Math.sin(clock*6);advanceDispute(job,realDt);}else if(elapsed>15){missingDisputes.delete(job.id);job=null;goHome();}
  }else if(job?.type==='handoff'&&staff==='handoff-call'){
   if(!job.mode){const overloaded=!!preparing&&!preparing.ready&&pending.length+1>=3;job.mode=overloaded?(refusedCount%2===0?'refuse':'argue'):'normal';}
   chefTask='called to pass';handPaper.visible=true;
   if(job.mode==='refuse'){staffState('handoff-refuse');job.talk=0;}
   else if(chefWalk(CHEF_PASS)){face(chef,g.x,g.z);face(waitress,chef.g.position.x,chef.g.position.z);staffState(job.mode==='argue'?'handoff-argue':'handoff-talk');}
  }else if(job?.type==='handoff'&&['handoff-refuse','handoff-argue'].includes(staff)){
   const arguing=staff==='handoff-argue',t=job.talk;chefTask=arguing?'arguing over ticket':'refusing ticket';pose(chef,clock,false,false);face(chef,g.x,g.z);chef.head.rotation.y=.48*Math.sin(t*5.1);chef.head.rotation.x=-.06;
   chef.arms[1].rotation.x=-.95+.53*Math.sin(t*5.4);chef.arms[1].rotation.z=.34+.19*Math.sin(t*4.3);
   const exchange=arguing&&t>1.3&&t<5.9,chefHas=exchange&&Math.floor((t-1.3)/.95)%2===1;
   handPaper.visible=!chefHas;chefPaper.visible=chefHas;
   if(exchange)reach(chef,0,12.7,1.42,-10.95);else chef.arms[0].rotation.x=-.42+.35*Math.sin(t*4.2);
   job.talk+=realDt;
   if(job.talk>=(arguing?8.2:4.2)){for(const r of pending)if(job.ids.includes(r.id)&&freshTicket(r))deferTicket(r);refusedCount++;stress+=arguing?2:1;if(arguing)argumentCount++;job=null;goHome();}
  }else if(job?.type==='handoff'&&staff==='handoff-talk'){
   chefTask='talking';face(chef,g.x,g.z);pose(chef,clock,false,false);const duration=HANDOFF_BASE+HANDOFF_PER_MEAL*job.ids.length;const exchange=job.talk>=duration-1.6;chef.head.rotation.x=.13*Math.sin(job.talk*3);chef.head.rotation.y=.11*Math.sin(job.talk*1.7);chef.arms[0].rotation.x=exchange?-1.35:-.48-Math.sin(job.talk*3)*.22;handPaper.visible=!exchange;chefPaper.visible=exchange;
   job.talk+=realDt;
   if(job.talk>=duration){for(const r of pending)if(job.ids.includes(r.id)&&freshTicket(r))unposted.push(r);ticketPosting=0;handoffCount++;job=null;goHome();}
  }else if(unposted.length){chefTask='posting ticket';chefPaper.visible=true;
   const req=unposted[0],slot=ticketSlot(),x=ticketX(slot);if(!pending.includes(req)){unposted.shift();ticketPosting=0;}else if(slot>=0&&chefWalk(CHEF_GRILL,x)){chef.g.rotation.y=Math.PI;pose(chef,clock,false,false);reach(chef,0,x,1.60,-14.565);chef.head.rotation.x=-.12;ticketPosting+=realDt;if(ticketPosting>=1.15&&postTicket(req)){unposted.shift();ticketPosting=0;}}
  }else if(job?.type==='order'&&staff==='pass-ready'){chefTask='returning';const u=Math.min(1,elapsed/.85);face(waitress,12.7,-10.85);const held=new T.Vector3(0,1.02,.37).applyQuaternion(waitress.g.quaternion).add(g);place(job.model,12.7+(held.x-12.7)*u,1.24+(held.y-1.24)*u,-10.85+(held.z+10.85)*u,waitress.g.rotation.y);if(elapsed>.85){routeDelivery(observedSeat);}chefWalk(CHEF_GRILL);}
  else if(!preparing&&pending[0]?.deferred&&deferredTickets.has(pending[0].id)&&job?.type!=='handoff'){
   // Drain the inbox only between meals. Collect in original order; no duplicate orders.
   collectingDeferred=true;chefTask='collecting deferred tickets';
   if(chefWalk(CHEF_PASS,11.76)){face(chef,11.48,-10.85);pose(chef,clock,false,false);reach(chef,0,11.48,1.25,-10.85);collectTime+=realDt;if(collectTime>=1.8){for(const r of pending)if(r.deferred)collectTicket(r);chefPaper.visible=true;collectTime=0;collectingDeferred=false;ticketPosting=0;}}
  }else if(preparing&&preparing.ready){
   const p=preparing; p.finish??=0;
   if(p.finish<1.2){chefTask='removing ticket';const ticket=tickets.get(p.id),x=ticket?ticketX(ticket.userData.slot):p.ticketX??12.7;p.ticketX=x;if(chefWalk(CHEF_GRILL,x)){chef.g.rotation.y=Math.PI;pose(chef,clock,false,false);reach(chef,0,x,1.60,-14.565);p.finish+=realDt;chefPaper.visible=p.finish>.55;if(p.finish>.55)removeTicket(p.id);}}
   else if(p.finish<3.5){chefTask='plating';if(!chefAtGrill)chefWalk(CHEF_GRILL);else{chef.g.rotation.y=Math.PI;pose(chef,clock,false,false);p.finish+=realDt;reach(chef,0,12.9,1.23,-14.58);reach(chef,1,12.45,1.23,-14.58);p.model.visible=true;place(p.model,12.7,1.12,-14.62,Math.PI);renderMeal(p.model,{...p.meal,main:p.finish>=1.95?p.meal.main:0,side:p.finish>=2.60?p.meal.side:0,sips:p.finish>=3.10?p.meal.sips:0});p.model.getObjectByName('meal-drink').visible=p.finish>=3.10;p.model.getObjectByName('meal-soup').visible=p.meal.kind==='soup'&&p.finish>=1.95;}}
   else if(!p.atPass){chefTask='carrying tray';p.model.visible=true;renderMeal(p.model,p.meal);p.model.getObjectByName('meal-drink').visible=true;const arrived=chefWalk(CHEF_PASS,12.7,true);place(p.model,12.7,1.02,chef.g.position.z+.37);if(arrived){p.atPass=true;p.shelfAt=clock;}}
   else{chefTask='meal at pass';p.model.visible=true;const u=Math.min(1,(clock-p.shelfAt)/.7);place(p.model,12.7,1.02+.22*u,-11.05+.20*u);chef.g.rotation.y=0;pose(chef,clock,false,u<1);if(u>=1){chefTask='awaiting pickup';if(preparing===job&&staff==='waiting-pass'&&elapsed>.3){if(p.meal.stolenParts?.length){remakeStolenPass(p,false);}else{staffState('pass-ready');place(p.model,12.7,1.24,-10.85);}}}}
  }else if(preparing&&preparing.loaded&&preparing.prep>=30&&!preparing.tuned&&['grilling','soup'].includes(recipes[preparing.kind][preparing.step]?.task)){
   chefTask='radio while cooking';if(chefWalk(CHEF_GRILL,10.74)){face(chef,10.48,-14.57);pose(chef,clock,false,false);reach(chef,0,10.56+.025*Math.sin(clock*6),1.385,-14.385);needle.position.x=.11*Math.sin(clock*3);chef.head.rotation.z=.10*Math.sin(clock*4);preparing.tuneTime=(preparing.tuneTime||0)+realDt;if(preparing.tuneTime>=3)preparing.tuned=true;}
  }else if(preparing){workRecipe(preparing);}
  else if(!chefAtGrill&&(pending.length||job?.type==='handoff')){chefTask='returning';chefWalk(CHEF_GRILL);}
  else if(fightActive()){chefTask='alarmed by food fight';face(chef,12.7,-10.85);pose(chef,clock,false,false);}else idleChef();
  showRecipe(preparing);if(chefReturn||counterIntrusion?.chefCalled){heldIngredient.visible=false;tool.visible=false;pour.visible=false;}if(chefBreak||job?.type==='ticket-dispute'){heldIngredient.visible=false;tool.visible=false;pour.visible=false;}if(kitchenEncounter){heldIngredient.visible=false;tool.visible=false;pour.visible=false;}else chefKnife.visible=false;
  if(staff==='takeout-call'&&elapsed>=6){receiver.visible=true;heldReceiver.visible=false;const c=job.call;if(!dinerClosed()){const id=request(c.kind,c.id,null,true);if(id){c.orderId=id;c.acceptedAt=clock;c.pickupAt=clock+180;planCarryoutArrival(c);c.state='scheduled';takeouts.push(c);takeoutStats.accepted++;notify('WAITRESS · CARRYOUT ORDER '+id+' RECEIVED.');}else takeoutStats.missed++;}else takeoutStats.missed++;job=null;staffState('idle');}
  if(staff==='takeout-serve'&&elapsed>=3){const r=job.rec;if(r.ready&&r.state==='waiting'){r.state='depart';r.bag.visible=true;takeoutStats.pickedUp++;takeoutStats.lastPickupAge=clock-r.acceptedAt;takeoutStats[r.human?'humanPickups':'botPickups']++;notify('WAITRESS · CARRYOUT ORDER '+r.orderId+'. THANK YOU!');}job=null;staffState('idle');}
  if(staff==='phone-call'&&elapsed>5){if(incident){incident.callAt=clock;incidentStats.calls++;notify('WAITRESS · POLICE ARE ON THEIR WAY!');}receiver.visible=true;heldReceiver.visible=false;job=null;staffState('idle');}
  if(staff==='fight-sweeping'&&elapsed>2){if(incident){for(const m of incident.litter.slice())if(m.position.distanceTo(job.mesh.position)<.8){root.remove(m);incident.litter.splice(incident.litter.indexOf(m),1);incidentStats.swept++;}}broom.visible=false;broomRack.visible=true;job=null;staffState('idle');}
  if(staff==='cat-broom'&&elapsed>1){const v=catVisit;if(v&&catStaffApproach(v)){broom.visible=true;broomRack.visible=false;staffState('cat-walk');}else{if(v)v.staffRetry=clock+8;catVisit=null;job=null;goHome();}}
  if(staff==='weather-door-at'&&(elapsed>2.2||job?.action!==doorJob)){if(job?.action===doorJob&&Math.hypot(g.x-16,g.z-publicDoorPoint[1])<.36){doorJob=null;}job=null;goHome();}
  if(staff==='cat-shoo'&&elapsed>3){if(catVisit){const v=catVisit,p=v.cat.g.position;if(v.phase==='nap'){v.cat.dinerSleeping=false;v.cat.g.userData.head.rotation.x=0;v.cat.g.scale.copy(v.scale);if(v.spot?.roof){const land=catLandingFor(v);catJump(v,p.toArray(),[land[0],0,land[1]],'jump-down','exit');}else{catStand(v);catRoute(v,[16,6.1],'exit');}}else catRoute(v,[16,6.1],'exit');}
   if(walkTo(...publicDoorPoint,'cat-door-at'))staffState('cat-escort');else{staffState('cat-escort-retry');}}
  if(staff==='cat-escort-retry'&&elapsed>2){if(walkTo(...publicDoorPoint,'cat-door-at'))staffState('cat-escort');else elapsed=0;}
  if(staff==='cat-door-hold'&&!catVisit){if(walkTo(...broomPoint,'return-broom'))staffState('return-broom');else{broom.visible=false;broomRack.visible=true;job=null;goHome();}}
  if(staff==='return-broom-at'&&elapsed>1){broom.visible=false;broomRack.visible=true;job=null;goHome();}
  if(staff==='clean-pick'&&elapsed>1){if(job.type==='clean-table'&&(seat?.seat.id===job.id||seating?.occupied(job.id))){job.rec.locked=false;job=null;goHome();}else{const i=0;if(walkTo(9.25,-8.8,'clean-bin')){job.bin=i;if(job.type==='clean-counter')counterTrays.delete(job.id);else parked.delete(job.id);staffState('clean-carry');}else{job.rec.locked=false;job=null;goHome();}}}
  if(counterIntrusion?.reentry&&staff==='intruder-shoo'&&thirdPose){walking=reentryPursuit(counterIntrusion,thirdPose,dt)||walking;}
  if(counterIntrusion?.stage==='escort'&&!counterIntrusion.reentry&&(!counterIntrusion.full||counterIntrusion.chefReady||clock-counterIntrusion.at>=20)&&staff==='intruder-shoo'&&thirdPose){const e=counterIntrusion,p=thirdPose,g=waitress.g.position,q=e.path[0];if(q){const dx=q[0]-p.x,dz=q[1]-p.z,d=Math.hypot(dx,dz);if(d>.05){const tx=p.x-dx/d*.95,tz=p.z-dz/d*.95,dd=Math.hypot(tx-g.x,tz-g.z);if(dd>.08){const step=Math.min(dd,dt*2.35),nx=g.x+(tx-g.x)*step/dd,nz=g.z+(tz-g.z)*step/dd;if(Math.hypot(nx-p.x,nz-p.z)>.76&&clear(nx,nz)&&staffSegment([g.x,g.z],[nx,nz])&&actorStep(waitress.g,g.x,g.z,nx,nz)){g.x=nx;g.z=nz;walking=true;}}}}}
  pose(waitress,clock,walking,staff==='delivering'||staff==='serving-table'||staff==='delivery-blocked'||staff==='clean-carry');
  orderPad.visible=false;orderPen.visible=false;if((staff==='taking-order'||playerOrderMenu&&conversationOpen()||clock<writeUntil&&!walking)&&!['phone-call','takeout-call','delivering','clean-carry'].includes(staff)){writingSince??=clock;writeOrderPose(clock-writingSince);}else writingSince=null;
  if(staff==='handoff-walk')handPaper.visible=true;
  if(staff==='pass-ready'&&job?.model){face(waitress,12.7,-10.85);const p=job.model.position;reach(waitress,0,p.x+.23,p.y+.02,p.z);reach(waitress,1,p.x-.23,p.y+.02,p.z);}
  if(staff==='handoff-call'){face(waitress,chef.g.position.x,chef.g.position.z);waitress.arms[0].rotation.x=-1.85+Math.sin(clock*4)*.32;waitress.head.rotation.x=.08*Math.sin(clock*3);}
  if(['handoff-refuse','handoff-argue'].includes(staff)&&job?.type==='handoff'){
   const t=job.talk,arguing=staff==='handoff-argue';face(waitress,chef.g.position.x,chef.g.position.z);waitress.head.rotation.y=-.44*Math.sin(t*5.5);waitress.head.rotation.x=-.06;
   waitress.arms[1].rotation.x=-1.05+.5*Math.sin(t*5.3+Math.PI);waitress.arms[1].rotation.z=.46+.16*Math.sin(t*4.1);
   if(t>=(arguing?6.1:2.5))reach(waitress,0,11.48,1.245,-10.85);else if(arguing&&t>1.3)reach(waitress,0,12.7,1.42,-10.72);else waitress.arms[0].rotation.x=-1.4+.22*Math.sin(t*5);
  }
  if(staff==='handoff-talk'&&job?.type==='handoff'){waitress.arms[0].rotation.x=job.talk>=HANDOFF_BASE+HANDOFF_PER_MEAL*job.ids.length-1.6?-1.35:-.48-Math.sin(job.talk*3+Math.PI)*.25;waitress.head.rotation.x=.13*Math.sin(job.talk*2.7+Math.PI);waitress.head.rotation.y=.10*Math.sin(job.talk*1.8);}
  if(staff==='complaint-at'||staff==='ticket-dispute-at'){waitress.head.rotation.y=.18*Math.sin(clock*5);waitress.arms[0].rotation.x=-.8+.35*Math.sin(clock*5);waitress.arms[0].rotation.z=.22*Math.sin(clock*4);}
  if(staff==='break-shoo'){scoldPose(waitress,clock*1.35);waitress.head.rotation.x=-.13+.14*Math.sin(clock*11);waitress.arms[0].rotation.x=-1.6-.66*Math.sin(clock*8);waitress.arms[1].rotation.z=.50+.32*Math.sin(clock*7.7);}
  if(staff==='smoking')breakPose();
  if(staff==='weather-door-at'||staff==='cat-door-hold'){face(waitress,16,3.36);reach(waitress,0,15.72,1.17,3.24);reach(waitress,1,16.28,1.17,3.24);}
  if(clock<catWaveUntil&&catWaveAt&&['idle','homeward','visit-walk','taking-order','clean-walk'].includes(staff)){waitress.head.rotation.y=.35*Math.sin(clock*6);waitress.arms[0].rotation.x=-1.25+.3*Math.sin(clock*9);}
  if(staff==='cat-shoo'){waitress.arms[1].rotation.x=(catVisit?.phase==='nap'?-2.45:-1.1)+Math.sin(clock*5)*.30;waitress.arms[1].rotation.z=.40*Math.sin(clock*5);}
  if(staff==='takeout-serve'&&job?.rec){const r=job.rec;waitress.head.rotation.x=.12*Math.sin(elapsed*3);reach(waitress,0,15.56,1.38,-7.91+(r.index%2)*.34);}
  if(staff==='phone-call'||staff==='takeout-call'){if(elapsed<.65)reach(waitress,0,17.49,1.55,-10.56);else{receiver.visible=false;heldReceiver.visible=true;waitressReachLocal(waitress,0,new T.Vector3(-.205,1.70,.065));}waitress.head.rotation.y=.35*Math.sin(clock*4);}
  phoneRingFrame();
  if(staff==='fight-sweeping'){waitress.arms[1].rotation.x=-.55;waitress.arms[1].rotation.z=.45*Math.sin(clock*6);}
  if(fightActive()&&staff==='idle'){waitress.head.rotation.y=.4*Math.sin(clock*4);waitress.arms[0].rotation.x=-1+.5*Math.sin(clock*6);}
  if(fightActive()&&!preparing){chef.head.rotation.y=.4*Math.sin(clock*4);chef.arms[0].rotation.x=-1.4+.5*Math.sin(clock*6);}
  if(staff==='cat-broom'||staff==='return-broom-at'||staff==='intruder-broom-at')reach(waitress,1,18.65,1.05,-10.55);
  if(counterIntrusion?.stage==='warning'&&counterIntrusion.warnSince!=null&&staff==='idle'&&!job&&!walking&&!conversationOpen()&&thirdPose){face(waitress,thirdPose.x,thirdPose.z);scoldPose(waitress,clock-counterIntrusion.warnSince);}
  if(thirdPose&&((counterIntrusion?.shovePoseUntil>clock&&(!job||['intruder-fetch','intruder-approach'].includes(staff)))||(staff==='phone-walk'&&phoneShove.shovePoseUntil>clock))){face(waitress,thirdPose.x,thirdPose.z);waitress.arms[0].rotation.x=-1.52+.15*Math.sin(clock*12);waitress.arms[0].rotation.z=-.20;waitress.head.rotation.x=-.12;}
  if(staff==='intruder-shoo'&&thirdPose){face(waitress,thirdPose.x,thirdPose.z);scoldPose(waitress,elapsed,broom.visible);}else if(counterIntrusion?.reentry&&thirdPose){waitress.head.rotation.y=.35*Math.sin(clock*7);waitress.head.rotation.z=.12*Math.sin(clock*8);}
  if(counterIntrusion&&!chefAbsent()&&!chefBreak&&!chefReturn&&!counterIntrusion.chefCalled&&chefTask!=='scolding from kitchen'&&thirdPose){chef.head.rotation.y=.27*Math.sin(clock*7);chef.head.rotation.z=.12*Math.sin(clock*9);chef.arms[0].rotation.x=-1.15+.45*Math.sin(clock*6);}
  const staffAnger=!!counterIntrusion||staff==='phone-walk'&&phoneShove.shovePoseUntil>clock||['complaint-at','ticket-dispute-at','handoff-argue','handoff-refuse','cat-shoo','break-shoo'].includes(staff)||!!fightActive();
  setAngryEyes(waitress.g,staffAnger);setAngryEyes(chef.g,!!counterIntrusion&&!chefAbsent()||!!kitchenEncounter||['arguing over missing ticket','arguing over ticket','refusing ticket'].includes(chefTask));
  for(const v of visitors)setAngryEyes(v.w.g,!!(job?.type==='complaint'&&staff==='complaint-at'&&job.customer===v||fightActive()&&incident.members.includes(v)));
  for(const v of takeouts)if(!v.actor.human)setAngryEyes(v.actor.g,!!(job?.type==='complaint'&&staff==='complaint-at'&&job.customer===v));
  if(staff==='clean-pick'&&job?.rec?.model){const p=job.rec.model.position;reach(waitress,0,p.x+.23,p.y+.04,p.z);reach(waitress,1,p.x-.23,p.y+.04,p.z);}
  if(staff==='delivering'||staff==='serving-table'||staff==='delivery-blocked'||staff==='clean-carry'){const model=staff!=='clean-carry'?job?.model:job?.rec?.model;if(model){const held=staffCarryPose(g.x,g.z,waitress.g.rotation.y);model.visible=!!held;if(held){place(model,held.x,held.y,held.z,held.yaw);for(let i=0;i<2;i++)waitressReachLocal(waitress,i,new T.Vector3((i?1:-1)*.25+held.side,held.y,held.forward));}}}
  if(phase==='carried'){tray.visible=false;if(active){const p=thirdPose||{x:camera.position.x,z:camera.position.z,yaw:camera.rotation.y};const held=carryPose(p.x,p.z,p.yaw);if(held){placeTray(held.x,1.04,held.z,held.yaw);tray.visible=true;}}}else if(phase==='table')tray.visible=true;
 }
 // R174: level tray held in front of the player, never camera-pitched through furniture.
 // Conservative rectangular clearance uses the same collision inventory as walking.
 function overlap(x,z,yaw){const a=Math.abs(Math.cos(yaw))*.33+Math.abs(Math.sin(yaw))*.215+.012,b=Math.abs(Math.sin(yaw))*.33+Math.abs(Math.cos(yaw))*.215+.012;let score=0;
  for(const r of lot.solids){const w=Math.min(x+a,r[1])-Math.max(x-a,r[0]),d=Math.min(z+b,r[3])-Math.max(z-b,r[2]);if(w>0&&d>0)score+=w*d;}return score;}
 // A staff tray uses the robot's forward direction (+Z), unlike the player camera.
 function staffCarryPose(x,z,yaw){for(const forward of [.43,.38,.32,.26,.20])for(const side of [0,.08,-.08]){const px=x+Math.sin(yaw)*forward+Math.cos(yaw)*side,pz=z+Math.cos(yaw)*forward-Math.sin(yaw)*side;if(overlap(px,pz,yaw)<1e-8)return {x:px,z:pz,y:1.02,yaw,side,forward};}return null;}
 function candidate(x,z,yaw,d,side=0){return {x:x-Math.sin(yaw)*d+Math.cos(yaw)*side,z:z-Math.cos(yaw)*d-Math.sin(yaw)*side,yaw};}
 function carryPose(x,z,yaw){for(const d of [.65,.52,.39,.26,.13,0])for(const side of [0,.12,-.12,.24,-.24]){const p=candidate(x,z,yaw,d,side);if(overlap(p.x,p.z,yaw)<1e-8)return p;}
  // When looking into a very tight corner, a tray may be held close to the body
  // rather than intersecting the counter. Never render an intersecting pose.
  for(const angle of [0,Math.PI/2])for(const dx of [0,.12,-.12])for(const dz of [0,.12,-.12])if(overlap(x+dx,z+dz,angle)<1e-8)return {x:x+dx,z:z+dz,yaw:angle};return null;}
 function allowsStep(x,z,nx,nz,yaw){if(phase!=='carried')return true;const a=candidate(x,z,yaw,.65),b=candidate(nx,nz,yaw,.65),before=overlap(a.x,a.z,yaw),after=overlap(b.x,b.z,yaw);return after<=before+1e-8&&!!carryPose(nx,nz,yaw);}
 function renderMeal(model,m){for(let i=1;i<=3;i++)model.getObjectByName('burger-stage-'+i).visible=i===m.main;model.getObjectByName('meal-fries').children.forEach((f,i)=>f.visible=i<m.side*3);model.getObjectByName('meal-burger').visible=m.kind==='burger'&&!!m.main;model.getObjectByName('meal-fries').visible=m.kind==='burger'&&!!m.side;model.getObjectByName('meal-soup').visible=m.kind==='soup'&&!m.stolenParts?.includes('main');model.getObjectByName('meal-drink').visible=!m.stolenParts?.includes('sips');model.getObjectByName('soup').visible=!!m.main;model.getObjectByName('meal-toast').visible=m.kind==='soup'&&!!m.side;for(let i=0;i<3;i++)model.getObjectByName('sip-'+i).visible=i<m.sips;}
 function canSeat(s){return phase!=='carried'||!parked.has(s.id);}
 function dropTable(s,g){if(!carried()||!freeTable(s))return false;const p=tablePose(s,g),model=cloneMeal(meal,'DINER LEFT TRAY '+s.id);place(model,p.x,p.y,p.z,p.ry);parked.set(s.id,{model,meal:{...meal},seatId:s.id,seat:s,group:g,since:clock});tray.visible=false;meal=null;order=null;tableSeat=null;state('idle');return true;}
 function sit(seat){observedSeat=seat;if(phase!=='carried'||!canSeat(seat.seat))return false;const s=seat.seat,w=seat.group.id==='window-counter',cz=seat.group.centreZ-10.8;placeTray(s.x,w?1.160:.900,w?2.625:cz+Math.sign(s.z-cz)*.218,s.yaw);tray.visible=true;tableSeat=s.id;state('table');return true;}
 function leave(seat){observedSeat=null;if(phase!=='table'||tableSeat!==seat.seat.id)return false;const model=tray.clone(true);model.name='DINER LEFT TRAY '+tableSeat;model.visible=true;root.add(model);parked.set(tableSeat,{model,meal:{...meal},seatId:tableSeat,seat:seat.seat,group:seat.group,since:clock});tray.visible=false;meal=null;order=null;tableSeat=null;state('idle');return true;}
 function reclaim(id){const rec=parked.get(id);if(!rec||rec.locked||phase!=='idle')return false;adopt(rec);parked.delete(id);notify('TRAY COLLECTED');return true;}
 function takeGuest(v){if(phase!=='idle'||!v.food||!v.sitting)return false;stopGuestMeal(v);adopt(v.food);v.food=null;v.state='finished';if(v.party?.rowdy)rowdyPlan=null;notify('TRAY COLLECTED');return true;}
 function foodTargets(rec,valid,key,options=null){if(!rec||rec.locked)return [];const {model,meal:m}=rec;const out=[];
  function item(k,label,xyz){const group=model.getObjectByName(mealPart(m,k));const p=group.localToWorld(new T.Vector3(...xyz));if(k==='side'&&m.kind==='burger'){const f=group.children.find(f=>f.visible);if(f)p.copy(f.getWorldPosition(new T.Vector3()));}out.push({text:'F · '+(options?.takePart?'TAKE & CONSUME '+(k==='main'?(m.kind==='burger'?'BURGER':'SOUP'):k==='side'?(m.kind==='burger'?'FRIES':'TOAST'):'DRINK'):label),key:'diner-eat-'+key+'-'+k,aim:[[p.x,p.y,p.z]],act(){if(!valid()||!m[k])return false;if(options?.takePart)return options.takePart(k);const v=visitors.find(v=>v.food===rec);if(v?.gesture?.key===k)stopGuestMeal(v);m[k]--;if(rec.type==='ready-table'){rec.type='dirty';rec.since=clock;}renderMeal(model,m);if(model===tray)consumed=Number(!m.main&&!m.side&&!m.sips);return true;}});}
  if(m.main)item('main',m.kind==='burger'?'TAKE A BITE OF BURGER ('+m.main+' LEFT)':'EAT SOUP',[-.13,.16,0]);if(m.side)item('side',m.kind==='burger'?'EAT SOME FRIES ('+m.side+' LEFT)':'EAT TOAST',[.11,.12,-.045]);if(m.sips)item('sips','SIP DRINK ('+m.sips+' LEFT)',[.23,.20,.07]);return out;}
 function pickupTarget(rec,key,act,text='F · COLLECT TRAY'){const p=new T.Vector3(0,.035,.205).applyQuaternion(rec.model.quaternion).add(rec.model.position);return {text,key,aim:[[p.x,p.y,p.z]],act};}
 function reachableFood(x,z,seat){const out=[];const reach=rec=>Math.hypot(rec.model.position.x-x,rec.model.position.z-z)<=2.1;
  function add(rec,key,valid,take){if(!rec||rec.locked||!reach(rec))return;out.push(...foodTargets(rec,valid,key));if((phase==='idle'||(key==='own'&&phase==='table'))&&take)out.push(pickupTarget(rec,'diner-take-'+key,take));}
  if(phase==='table'&&seat&&tableSeat===seat.seat.id)add({model:tray,meal},'own',()=>phase==='table'&&tableSeat===seat.seat.id,()=>{tableSeat=null;state('carried');return true;});
  for(const [id,r] of parked){if(seat?seat.group.id!==r.group.id:!tableApproach(r.group,x,z))continue;add(r,id,()=>parked.get(id)===r&&!r.locked,()=>reclaim(id));}
  for(const v of visitors){if(!v.sitting||!v.food||(seat?seat.group.id!==v.group.id:!tableApproach(v.group,x,z)))continue;const r=v.food;add(r,v.id,()=>v.food===r&&v.sitting,()=>takeGuest(v));}
  for(const [i,r] of counterTrays)if(!seat&&counterApproach(slots[i],x,z))out.push(...foodTargets(r,()=>counterTrays.get(i)===r&&!r.locked,'counter-'+i));return out;}
 function itemTargets(seat){return reachableFood(seat.seat.x,seat.seat.z,seat);}
 function targets(x,z){const out=[];function add(text,key,aim,act,range=1.9){if(Math.hypot(x-aim[0],z-aim[2])<=range)out.push({text,key,aim:[aim],act});}
  // Only serve from the customer-facing outer side of the U, not behind it.
  const tt=talkTarget(x,z);if(tt)out.push(tt);const kd=kitchenDoorTarget(x,z);if(kd)out.push(kd);
  slots.forEach((p,i)=>{const r=counterTrays.get(i);if(counterApproach(p,x,z)&&phase==='idle'&&r&&!r.locked)out.push(pickupTarget(r,'diner-pickup-'+i,()=>pickup(i),r.type==='ready'?(r.guest?'F · TAKE SOMEONE ELSE’S ORDER '+r.id:'F · COLLECT ORDER '+r.id):'F · COLLECT COUNTER TRAY'));});out.push(...passTargets(x,z));
  if(phase==='idle')for(const [id,rec] of parked){if(rec.locked)continue;const p=rec.model.position;const g=rec.group;const lx=x-4,lz=z+10.8;const approach=g.id==='window-counter'?lx>=1.6&&lx<=10.1&&lz>=10.55&&lz<=11.85:lx>=4.15&&lx<=6.05&&Math.abs(lz-g.centreZ)<1.40;if(approach)add('F · COLLECT TABLE TRAY','diner-reclaim-'+id,[p.x,p.y+.05,p.z],()=>reclaim(id),3.0);}
  if(phase==='idle')for(const [id,r] of looseTrays){const p=r.model.position;if(Math.hypot(x-p.x,z-p.z)<=2.2&&traySight(x,z,p.x,p.z,r.support))out.push(pickupTarget(r,'diner-loose-'+id,()=>reclaimLoose(id)));}
  if(phase==='carried')for(const [bx,bz,y,a,b,c,d] of [[20.5,5.7,.90,.4,.4,.4,.4],[38.2,5.9,1.2,1,1,.55,.55]]){const r=supportRect(bx,bz,a,b,c,d);if(r&&Math.hypot(x-bx,z-bz)<2.2&&traySight(x,z,bx,bz,r))add('F · THROW TRAY IN TRASH','diner-outside-trash-'+bx,[bx,y,bz],discardLoose,2.2);}
  out.push(...reachableFood(x,z,null));if(phase==='carried')bins.forEach((b,i)=>{const dx=Math.sin(b.ry),dz=Math.cos(b.ry);if((x-b.x)*dx+(z-b.z)*dz>.25)add('F · EMPTY TRASH & RETURN TRAY','diner-return-'+i,[b.x+dx*.4,1.03,b.z+dz*.4],()=>returnTray(i),1.85);});return out;}
 // R182: rain visits use original resident meshes, shared seats and real order queue.
 const visitors=[],visitedRain=new Set();let socialAt=0;const socialMemory=new Map();
 function neighbours(seat){if(!seat)return [];return visitors.filter(v=>v.sitting&&v.group.id===seat.group.id&&v.seat.id!==seat.seat.id&&(v.group.id!=='window-counter'||Math.abs(v.seat.x-seat.seat.x)<1.15));}
 function socialTargets(seat){return neighbours(seat).map(v=>({text:'F · TALK TO '+v.id.toUpperCase(),key:'diner-social-'+v.id,aim:[[v.w.g.position.x,v.w.g.position.y+1.25,v.w.g.position.z]],act:()=>{if(!neighbours(seat).includes(v))return;const mem=socialMemory.get(v.id)||{next:0,met:0,invite:0};socialMemory.set(v.id,mem);const invited=clock<mem.invite;const willing=invited||clock>=mem.next;mem.invite=0;social({id:v.id,willing,greeting:!willing?'I’d rather finish my meal right now.':invited?'Thanks for chatting with me.':mem.met?'Hello again. Nice to see you.':'Hello there. Nice day to be indoors.',reply:()=>{if(!willing)return 'Maybe another time.';mem.met++;mem.next=clock+90;return v.state==='eating'?'The food is quite good today.':'I’m enjoying a little time away from the street.';},decline:()=>{mem.next=clock+120;}});}}));}
 function socialFrame(seat){if(!seat||clock<socialAt||conversationOpen())return;socialAt=clock+35+Math.random()*65;for(const v of neighbours(seat)){const mem=socialMemory.get(v.id)||{next:0,met:0};if(clock>=mem.next&&Math.random()<.30){mem.next=clock+180;mem.invite=clock+30;socialMemory.set(v.id,mem);socialNotice(v.id.toUpperCase()+' · Mind if we chat?');break;}}}
let wasRain=false,nextGuest=0,admitted=0;
 // R205: real resident meshes, one destination per rain episode. The plant
 // interior is offstage; disappear only at its actual entrance, not in the lot.
 const rainPlans=new Map(),shelterSlots=[{id:'awning-1',at:[9.05,3.94]},{id:'awning-2',at:[10.0,4.94]},{id:'awning-3',at:[11.55,4.55]},{id:'bus-a',at:[34.35,19.35]}];
 const awningSlots=shelterSlots.slice(0,3);
 const cityVisitors=[0,1].map(i=>{const source=localGuests()[i]?.g;if(!source)return null;const g=source.clone(true);while(g.children.length>10)g.remove(g.children.at(-1));g.name='BIG CITY DINER ROBOT '+i;g.userData={residentId:'city-diner-'+(i+1)};g.visible=false;root.add(g);return {g,cityVisitor:true,stationary:true,wait:0};}).filter(Boolean);
 const guestCandidates=()=>[...localGuests(),...cityVisitors];
 let cityNext=clock+rand(45,100),cityArrivals=0,cityDepartures=0;
 function slotOwner(slot){return [...rainPlans.values()].find(r=>r.kind==='shelter'&&r.slot===slot.id);}
 function availableShelters(){return shelterSlots.filter(s=>!slotOwner(s)&&breakInfo?.reservedSlot!==s.id&&guestClear(...s.at,true));}
 function dinerSpace(){return !dinerClosed()&&visitors.length+[...rainPlans.values()].filter(r=>r.kind==='diner').length<8;}
 function cityExit(w){return rainPlan(w,w.cityVisitor?'city-out':'city',citySidewalk);}
 function otherShelter(w){return w.cityVisitor||Math.random()<.30?cityExit(w):rainPlan(w,'plant',plantDoor);}
 function shooShelter(r){if(!r||!['shelter','shoo-wait'].includes(r.kind))return;const w=r.w,p=w.g.position;gossip('Fine, I’ll find somewhere else.',p.x,p.z,r.id);if(dinerSpace()){const plan=rainPlan(w,'diner',null);plan.planAt=clock+1;plan.shooed=true;}else otherShelter(w);}

 // R015: fictional cigarette vending, small local inventories and social smoking.
 // Separate from meal tickets, customer seating, and the provider connection.
 const smokeMachine=new T.Group();smokeMachine.name='1970s CIGARETTE VENDING MACHINE';
 smokeMachine.position.set(20.64,0,-8.65);smokeMachine.rotation.y=-Math.PI/2;root.add(smokeMachine);
 const smokeGold=new T.MeshLambertMaterial({color:0xbba073}),smokeChrome=new T.MeshLambertMaterial({color:0xc2c5bd});
 const smokeLit=new T.MeshBasicMaterial({color:0xf9d9a0}),smokeRed=new T.MeshLambertMaterial({color:0x9d302b}),smokeBlue=new T.MeshLambertMaterial({color:0x416b75});
 box(smokeMachine,'walnut cabinet',0,.97,0,.92,1.94,.76,'wood');
 box(smokeMachine,'cream front panel',0,1.02,.39,.83,1.74,.06,'cream');
 box(smokeMachine,'chrome plinth',0,.09,0,.96,.16,.80,smokeChrome);
 for(const sd of [-1,1])box(smokeMachine,'chrome edging',sd*.455,1.04,.41,.035,1.80,.04,smokeChrome);
 box(smokeMachine,'backlit header',0,1.78,.44,.79,.25,.06,smokeLit);
 sign(smokeMachine,'CIGARETTES header',['CIGARETTES'],0,1.78,.478,.75,.19);
 function brandPanel(parent,name,brand,x,y,z,w,h,ry=0){
  const c=document.createElement('canvas');c.width=256;c.height=256;const ctx=c.getContext('2d');
  ctx.fillStyle=brand==='Hot Wires'?'#9a2c25':'#315c66';ctx.fillRect(0,0,256,256);
  ctx.fillStyle='#e7d5ab';ctx.fillRect(9,9,238,238);
  ctx.fillStyle=brand==='Hot Wires'?'#9a2c25':'#315c66';ctx.fillRect(16,16,224,70);ctx.fillRect(16,210,224,30);
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#25201b';ctx.font='bold 54px serif';
  if(brand==='Hot Wires'){ctx.fillText('HOT',128,117,220);ctx.fillText('WIRES',128,174,220);}
  else{ctx.fillText('MULE',128,144,220);}
  const tex=new T.CanvasTexture(c);tex.minFilter=T.LinearFilter;
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));
  m.name=name;m.position.set(x,y,z);m.rotation.y=ry;parent.add(m);return m;
 }
 const vendLevers=[];
 for(let i=0;i<5;i++){
  const x=-.32+i*.16,brand=i<3?'Hot Wires':'Mule';
  brandPanel(smokeMachine,'display pack '+i,brand,x,1.43,.43,.134,.24);
  box(smokeMachine,'selector slot',x,1.14,.43,.11,.08,.04,'black');
  const g=new T.Group();g.name='pull knob '+i;g.position.set(x,1.14,.48);smokeMachine.add(g);
  box(g,'pull stem',0,0,.015,.035,.035,.075,smokeChrome);box(g,'pull knob',0,0,.06,.105,.055,.047,smokeChrome);vendLevers.push(g);
 }
 box(smokeMachine,'coin slot plate',.30,.93,.43,.17,.14,.04,smokeChrome);
 box(smokeMachine,'coin slot',.30,.95,.46,.075,.016,.018,'black');
 box(smokeMachine,'coin return',.30,.86,.46,.055,.035,.018,'black');
 box(smokeMachine,'dispensing chute',0,.53,.44,.58,.23,.055,'black');
 box(smokeMachine,'chrome chute lip',0,.40,.48,.61,.055,.13,smokeChrome);
 const vendPack=new T.Group();vendPack.name='VENDED FICTIONAL PACK';smokeMachine.add(vendPack);
 const vendBody=box(vendPack,'pack',0,0,0,.13,.20,.065,smokeRed);
 box(vendPack,'pack paper',0,-.045,.037,.119,.10,.009,'cream');vendPack.visible=false;
 let vendAt=-100,vendIndex=0;
 function vendFrame(){const age=clock-vendAt;for(let i=0;i<vendLevers.length;i++)vendLevers[i].position.z=.48+(i===vendIndex&&age>=0&&age<.8?.08*Math.sin(Math.PI*age/.8):0);vendPack.visible=age>=.65&&age<2.1;if(vendPack.visible)vendPack.position.set(0,.62-Math.min(.13,(age-.65)*.22),.49);}
 // R019: side-wall gap; include extended pull knobs and full cabinet width.
 lot.solids.push([20.00,21.04,-9.13,-8.17]);
 // Period shop placards, attached to solid facade panels rather than windows.
 brandPanel(root,'HOT WIRES — exterior poster','Hot Wires',18.35,2.14,3.225,1.20,.95);
 brandPanel(root,'MULE — exterior poster','Mule',20.15,2.14,3.225,1.05,.95);
 // A second pair faces the approach road above the club's ground-floor openings.
 brandPanel(root,'HOT WIRES — Riverfront wall sign','Hot Wires',25.45,3.76,3.43,1.75,1.0);
 brandPanel(root,'MULE — Riverfront wall sign','Mule',36.35,3.76,3.43,1.55,1.0);
 brandPanel(root,'MULE — transit shelter side placard','Mule',37.015,1.58,18.9,.95,1.08,Math.PI/2);
 const smokeShopGoal=[19.35,-8.65],smokeSpots=[[13.9,6.35],[12.35,6.1],[13.05,5.05],[18.35,6.35]];
 const tobacco=new Map(),smokeStats={purchases:0,requests:0,shared:0,refused:0};
 let nextSmoke=clock+18,smokeSerial=0;
 function tobaccoFor(w){const id=w.g.userData.residentId;if(!tobacco.has(id))tobacco.set(id,{brand:Math.random()<.72?'Hot Wires':'Mule',count:Math.random()<.45?0:1+Math.floor(Math.random()*4)});return tobacco.get(id);}
 function isSmokePlan(r){return typeof r?.kind==='string'&&r.kind.startsWith('smoke-');}
 function smokeFreeSpot(w){return smokeSpots.find(at=>![...rainPlans.values()].some(r=>isSmokePlan(r)&&r.w!==w&&r.smokeSpot===at)&&guestClear(...at,true)&&bodySegment(at,at,navigationBodies(w.g)));}
 function beginSmokeTrip(w,mode=null){
  if(!w.g.visible||!w.g.userData.residentId||w.g.userData.dinerVisit||rainPlans.has(w)||dinerClosed())return false;
  const spot=smokeFreeSpot(w);if(!spot)return false;
  const inv=tobaccoFor(w),p=w.g.position,donor=[...rainPlans.values()].some(r=>r.kind==='smoke-social'&&r.arrived&&tobaccoFor(r.w).count>0);
  const action=mode||(inv.count?'social':donor&&Math.random()<.65?'bum':'buy');
  if(action==='buy'&&[...rainPlans.values()].some(r=>r.kind==='smoke-shop'||r.kind==='smoke-buy'))return false;
  const kind=action==='buy'?'smoke-shop':'smoke-social',goal=action==='buy'?smokeShopGoal:spot;
  const path=guestPath([p.x,p.z],goal,navigationBodies(w.g));if(!path)return false;
  const r=rainPlan(w,kind,goal);Object.assign(r,{smokeSpot:spot,route:path,smokeWant:action,smokeUntil:null,smokeAskAt:0,smokeLitAt:null,smokeAsked:false,smokeId:++smokeSerial});return true;
 }
 function smokeVended(r){const inv=tobaccoFor(r.w);inv.count=20;vendAt=clock;vendIndex=inv.brand==='Hot Wires'?1:4;vendBody.material=inv.brand==='Hot Wires'?smokeRed:smokeBlue;smokeStats.purchases++;r.kind='smoke-buy';r.smokeBuyUntil=clock+2.6;r.arrived=true;gossip('Got my pack.',r.w.g.position.x,r.w.g.position.z,r.id);}
 function smokeRoute(r,kind,goal){r.kind=kind;r.goal=goal;r.route=null;r.planAt=clock;r.arrived=false;r.blocked=0;}
 function smokeFinish(r){r.smokeLitAt=null;if(r.w.cityVisitor){cityExit(r.w);return;}releaseRain(r);}
 function smokeArrived(r){const g=r.w.g,p=g.position;
  if(r.kind==='smoke-shop'){g.rotation.y=Math.atan2(smokeMachine.position.x-p.x,smokeMachine.position.z-p.z);smokeVended(r);return;}
  if(r.kind==='smoke-out'||r.kind==='smoke-social'){r.kind='smoke-social';r.arrived=true;r.smokeUntil=clock+rand(75,135);r.smokeAskAt=clock+rand(3,8);g.rotation.y=0;return;}
  if(r.kind==='smoke-leave'){smokeFinish(r);}
 }
 function smokeSocialFrame(r){
  const p=r.w.g.position,inv=tobaccoFor(r.w);
  if(clock>=r.smokeUntil){smokeFinish(r);return;}
  if(r.smokeLitAt!==null&&clock-r.smokeLitAt>=65){r.smokeLitAt=null;r.smokeNext=clock+rand(10,25);}
  if(r.smokeLitAt===null&&inv.count>0&&clock>=(r.smokeNext||0)){inv.count--;r.smokeLitAt=clock;return;}
  if(inv.count||r.smokeLitAt!==null||r.smokeAsked||clock<r.smokeAskAt)return;
  r.smokeAsked=true;const peer=[...rainPlans.values()].find(o=>o!==r&&o.kind==='smoke-social'&&o.arrived&&o.w.g.visible&&Math.hypot(o.w.g.position.x-p.x,o.w.g.position.z-p.z)<4.5);
  if(!peer){r.smokeUntil=Math.min(r.smokeUntil,clock+12);return;}
  const pp=peer.w.g.position,other=tobaccoFor(peer.w);r.w.g.rotation.y=Math.atan2(pp.x-p.x,pp.z-p.z);peer.w.g.rotation.y=Math.atan2(p.x-pp.x,p.z-pp.z);
  gossip('Hey, can I bum a smoke?',p.x,p.z,r.id);smokeStats.requests++;
  r.smokeReply={peer,at:clock+2.5,share:other.count>0&&Math.random()<.62};
 }
 function smokeReplyFrame(r){const req=r.smokeReply;if(!req||clock<req.at)return;r.smokeReply=null;const peer=req.peer,pp=peer.w.g.position,p=r.w.g.position,inv=tobaccoFor(r.w),other=tobaccoFor(peer.w);
  if(rainPlans.get(peer.w)!==peer||!peer.w.g.visible||Math.hypot(pp.x-p.x,pp.z-p.z)>4.5){r.smokeUntil=Math.min(r.smokeUntil,clock+10);return;}
  if(req.share&&other.count>0){other.count--;inv.count++;smokeStats.shared++;peer.smokeHandAt=clock;r.smokeHandAt=clock;gossip('Sure. Here you go.',pp.x,pp.z,peer.id);r.smokeNext=clock+2;r.smokeThanks=clock+1.5;}
  else{smokeStats.refused++;gossip(other.count?'Sorry, I’m down to my last few.':'I’m out myself.',pp.x,pp.z,peer.id);r.smokeUntil=Math.min(r.smokeUntil,clock+12);}
 }
 // Small conversational groups, not a row of forward-facing mannequins.
 function mingleSmokers(dt){const groups=[...rainPlans.values()].filter(r=>r.arrived&&r.w.g.visible&&!r.w.g.userData.dinerVisit&&(r.kind==='shelter'&&r.slot?.startsWith('awning-')||r.kind==='smoke-social'));
  for(const r of groups){const g=r.w.g,p=g.position;if(r.smokeReply||r.smokeHandAt!=null&&clock-r.smokeHandAt<2.5)continue;const peers=groups.filter(o=>o!==r&&Math.hypot(o.w.g.position.x-p.x,o.w.g.position.z-p.z)<3.8);if(!peers.length)continue;if(!peers.includes(r.minglePeer)||clock>=(r.mingleAt||0)){r.minglePeer=peers[Math.floor(Math.random()*peers.length)];r.mingleAt=clock+rand(6,13);r.mingleOffset=rand(-.18,.18);}const q=r.minglePeer.w.g.position,target=Math.atan2(q.x-p.x,q.z-p.z)+r.mingleOffset+.06*Math.sin(clock*1.1);const delta=Math.atan2(Math.sin(target-g.rotation.y),Math.cos(target-g.rotation.y));g.rotation.y+=delta*(1-Math.exp(-dt*3));}
 }
 function smokeSchedule(raining){
  vendFrame();
  if(clock<nextSmoke)return;nextSmoke=clock+rand(28,48);if(raining||dinerClosed()||[...rainPlans.values()].filter(isSmokePlan).length>=3)return;
  const candidates=guestCandidates().filter(w=>{const g=w.g,p=g.position;return g.visible&&g.userData.residentId&&!g.userData.dinerVisit&&!rainPlans.has(w)&&g.children[4]?.isMesh&&Math.abs((g.children[4].geometry?.parameters?.height||0)-.4)<.06&&p.z>3.9&&p.z<19&&p.x>5&&p.x<37;});
  if(!candidates.length)return;const w=candidates[Math.floor(Math.random()*candidates.length)];beginSmokeTrip(w);
 }
 // Actual articulated draw, exhale and rest. Props are separate from the
 // resident hierarchy, so the existing model-count and meal rig remain valid.
 const smokeRigs=new Map();
 function stopSmokeRig(w){const r=smokeRigs.get(w);if(!r)return;const {arm,base,g}=r;arm.position.copy(base.pos);arm.quaternion.copy(base.rot);arm.scale.copy(base.scale);g.visible=false;for(const m of r.puffs)m.visible=false;r.active=false;}
 function smokeRig(w){let r=smokeRigs.get(w);if(r)return r;const arm=w.g.children[4];if(!arm?.isMesh||!arm.geometry?.parameters||Math.abs((arm.geometry.parameters.height||0)-.4)>.06)return null;
  const g=new T.Group();g.name='SOCIAL SMOKER RIG';root.add(g);const fore=arm.clone(true);fore.name='smoker forearm';g.add(fore);
  const cig=new T.Group();g.add(cig);box(cig,'paper',0,0,.055,.025,.025,.13,'white');box(cig,'filter',0,0,-.017,.026,.026,.035,'brass');
  const emberMat=new T.MeshBasicMaterial({color:0xa34124});box(cig,'ember',0,0,.128,.029,.029,.023,emberMat);
  const puffs=[];for(let i=0;i<7;i++){const m=new T.Mesh(new T.SphereGeometry(.043,8,6),new T.MeshBasicMaterial({color:0xc1c1c1,transparent:true,opacity:0,depthWrite:false}));m.name='exhaled smoke';g.add(m);m.visible=false;puffs.push(m);}
  r={g,arm,fore,cig,emberMat,puffs,active:false,base:null};smokeRigs.set(w,r);g.visible=false;return r;
 }
 function smokeDrawPose(t){const c=((t%12)+12)%12,u=c<1?ease(c):c<2.7?1:c<3.6?1-ease((c-2.7)/.9):0;return {c,u};}
 function animateSmokeRig(w,t,mode='smoke'){
  const r=smokeRig(w);if(!r)return false;const actor=w.g,{arm,g,fore,cig,puffs}=r;
  if(!r.active){r.base={pos:arm.position.clone(),rot:arm.quaternion.clone(),scale:arm.scale.clone()};r.active=true;}
  const {c,u}=smokeDrawPose(t),shoulder=new T.Vector3(.32,.95,0),rest=new T.Vector3(.34,.87,.29),mouth=new T.Vector3(.08,1.12,.20),grip=rest.clone().lerp(mouth,u);
  if(mode==='smoke'){grip.y+=.012*Math.sin(t*1.9)*(1-u);grip.x+=.014*Math.sin(t*1.3)*(1-u);}
  if(mode==='vend'){const v=Math.sin(Math.PI*Math.min(1,Math.max(0,t/2.5)));grip.copy(rest).lerp(new T.Vector3(.12,.98,.62),v);}
  if(mode==='handoff'){const v=Math.sin(Math.PI*Math.min(1,Math.max(0,t/1.5)));grip.copy(rest).lerp(new T.Vector3(.15,.83,.50),v);}
  // Fixed shoulder at the top of the original upper arm. Bend outward/down
  // with two equal-length segments, rather than hanging the wrist at the hip.
  const axis=grip.clone().sub(shoulder),distance=axis.length(),unit=axis.clone().normalize(),bend=new T.Vector3(.55,-1,0);bend.addScaledVector(unit,-bend.dot(unit)).normalize();const length=Math.max(.255,distance*.51);const elbow=shoulder.clone().lerp(grip,.5).addScaledVector(bend,Math.sqrt(Math.max(0,length*length-distance*distance*.25)));
  g.position.copy(actor.position);g.quaternion.copy(actor.quaternion);g.scale.copy(actor.scale);g.visible=true;
  limb(arm,shoulder,elbow,r.base.scale);fore.material=arm.material;limb(fore,elbow,grip,r.base.scale);cig.visible=mode!=='vend';cig.position.copy(grip);cig.rotation.set(-.14*(1-u),.15*(1-u),0);
  r.emberMat.color.setHex(u>.95?0xff7c39:0xa34124);
  for(let i=0;i<puffs.length;i++){const m=puffs[i],age=c-3.1-i*.15;m.visible=mode==='smoke'&&age>=0&&age<2.6;if(m.visible){m.position.set(.03+age*.07,1.10+age*.20,.22+age*.28);m.scale.setScalar(1+age*1.6);m.material.opacity=.23*(1-age/2.6);}}
  return true;
 }
 function legacyCig(w){const g=w.g;if(g.children.length<13)return null;const p=g.children[10],e=g.children[11],f=g.children[12];return p?.geometry?.parameters?.depth===.16&&e?.isMesh&&f?.isLineSegments?[p,e,f]:null;}
 function shelterSmoke(){const active=new Set();for(const w of guestCandidates()){const g=w.g,p=g.position,r=rainPlans.get(w),old=legacyCig(w),outside=g.visible&&!g.userData.dinerVisit&&p.z>3.75,managed=isSmokePlan(r);
   let t=null,mode='smoke';if(r?.kind==='smoke-buy'&&g.visible){t=clock-(r.smokeBuyUntil-2.6);mode='vend';}
   else if(outside&&r?.kind==='smoke-social'&&r.arrived&&r.smokeHandAt!=null&&clock-r.smokeHandAt<1.5){t=clock-r.smokeHandAt;mode='handoff';}
   else if(outside&&r?.kind==='smoke-social'&&r.arrived&&r.smokeLitAt!==null)t=clock-r.smokeLitAt;
   else if(outside&&r?.kind==='shelter'&&r.arrived&&old)t=clock+(p.x%5);
   else if(outside&&old&&!managed&&!r&&(w.stationary||w.wait>0))t=clock+(p.x%5);
   if(t!==null&&animateSmokeRig(w,t,mode))active.add(w);
   if(old)for(const m of old)m.visible=outside&&!managed&&!active.has(w)&&(!r||r.kind==='shelter');
  }for(const [w,r] of smokeRigs)if(r.active&&!active.has(w))stopSmokeRig(w);
 }
 function cityTraffic(){if(clock<cityNext)return;cityNext=clock+rand(95,210);const w=cityVisitors.find(w=>!w.g.visible&&!rainPlans.has(w)&&!w.g.userData.dinerVisit);if(!w||!guestClear(...citySidewalk,true)||!actorStep(w.g,...citySidewalk,...citySidewalk)){cityNext=clock+20;return;}w.g.position.set(citySidewalk[0],0,citySidewalk[1]);w.g.visible=true;rainPlan(w,'city-in',sidewalkTurn);cityArrivals++;}

 let nextRainScan=0;
 const plantDoor=[62.5,2.35],rainStats={admitted:0,home:0,sheltered:0,abandoned:0};
 function rainPlan(w,kind,goal,slot=null){const g=w.g,p=g.position;let r=rainPlans.get(w);if(!r){r={w,home:[p.x,p.z],id:g.userData.residentId};rainPlans.set(w,r);}Object.assign(r,{kind,goal,slot,route:null,planAt:clock,blocked:0,arrived:false,shooed:false});g.userData.rainManaged=true;if(g.userData.residentId)visitedRain.add(g.userData.residentId);return r;}
 function startRain(){stressRainTaken=false;rainStats.admitted=rainStats.home=rainStats.sheltered=rainStats.abandoned=0;
  for(const r of [...rainPlans.values()])if(r.kind==='return'&&r.w.g.visible&&r.w.g.position.x<38&&r.w.g.position.z>3.7)releaseRain(r);
  const people=guestCandidates().filter(w=>w.g.visible&&!w.g.userData.dinerVisit&&!rainPlans.has(w)&&w.g.userData.residentId&&w.g.position.z>3.7&&w.g.position.x<38);
  const h=hour(),recent=people.filter(w=>recentClub(w.g.userData.residentId)),special=!incident&&recent.length>=8&&(h>=19||h<6)&&Math.random()<.20;
  rowdyPlan=special?{deadline:clock+2400}:null;
  const homeCount=special?Math.min(1,Math.max(0,people.length-8)):people.length>=11?1:people.length>=7?1:0;
  const shelterCount=special?Math.max(0,people.length-8-homeCount):Math.min(4,Math.max(0,people.length-homeCount-2));
  nextRainScan=clock+8;const reserved=special?recent.slice(0,8):[],free=people.filter(w=>!reserved.includes(w));
  for(const slot of availableShelters().sort((a,b)=>(a.id==='bus-a'?-1:b.id==='bus-a'?1:0)).slice(0,shelterCount)){free.sort((a,b)=>Math.hypot(a.g.position.x-slot.at[0],a.g.position.z-slot.at[1])-Math.hypot(b.g.position.x-slot.at[0],b.g.position.z-slot.at[1]));const w=free.shift();if(w)rainPlan(w,'shelter',slot.at,slot.id);}
  free.sort((a,b)=>b.g.position.x-a.g.position.x);for(let i=0;i<homeCount&&free.length;i++)rainPlan(free.shift(),'plant',plantDoor);
  free.push(...reserved);free.sort((a,b)=>Math.hypot(a.g.position.x-16,a.g.position.z-3.36)-Math.hypot(b.g.position.x-16,b.g.position.z-3.36));
  // R206: nearby residents can decide to eat together. At least one solo
  // visitor remains in a rush of three or more; each party is ephemeral.
  const diners=incident?[]:special?reserved.slice():free.splice(0,8);if(special)for(const w of reserved){const i=free.indexOf(w);if(i>=0)free.splice(i,1);}let i=0,soloAssigned=false;
  while(diners.length){const leader=diners.shift();let size=1;
   if(diners.length===1&&i===0&&Math.random()<.65)size=2;
   else if(diners.length>=2&&i===0)size=2+Math.floor(Math.random()*Math.min(3,diners.length-1));
   else if(i>0&&soloAssigned&&diners.length>=2&&Math.random()<.65)size=2+Math.floor(Math.random()*Math.min(3,diners.length));
   if(special)size=Math.min(4,diners.length+1);if(size===1)soloAssigned=true;const party={size,group:null,rowdy:special};const companions=[leader];
   if(size>1){const p=leader.g.position;diners.sort((a,b)=>Math.hypot(a.g.position.x-p.x,a.g.position.z-p.z)-Math.hypot(b.g.position.x-p.x,b.g.position.z-p.z));companions.push(...diners.splice(0,size-1));}
   for(const w of companions){const r=rainPlan(w,'diner',null);r.party=party;r.planAt=clock+2+i++*4+Math.random()*1.5;}
  }
  for(const w of free)rainFallback(w);
 }
 function rainFallback(w,abandoned=false,home=null){if(abandoned)rainStats.abandoned++;const slot=availableShelters().sort((a,b)=>Math.hypot(w.g.position.x-a.at[0],w.g.position.z-a.at[1])-Math.hypot(w.g.position.x-b.at[0],w.g.position.z-b.at[1]))[0];const r=slot?rainPlan(w,'shelter',slot.at,slot.id):otherShelter(w);if(home)r.home=home;}
 function releaseRain(r){r.w.g.userData.rainManaged=false;r.w.wait=.5;r.w.tx=r.w.g.position.x;r.w.tz=r.w.g.position.z;r.w.wanderBlocked=0;rainPlans.delete(r.w);}
 function rainFrame(dt,raining){
  for(const r of rainPlans.values()){const w=r.w,g=w.g,p=g.position;
   if(g.userData.dinerVisit)continue;
   if(r.kind==='shoo-wait'&&breakInfo?.victim===r)continue;
   if(isSmokePlan(r)){
    if(r.kind==='smoke-buy'){if(clock>=r.smokeBuyUntil)smokeRoute(r,'smoke-out',r.smokeSpot);continue;}
    if(r.kind==='smoke-social'&&r.arrived&&raining){const slot=availableShelters().find(v=>v.id!=='bus-a');if(slot)rainPlan(w,'shelter',slot.at,slot.id);else otherShelter(w);continue;}
    if(r.kind==='smoke-social'&&r.arrived){if(r.smokeThanks&&clock>=r.smokeThanks){r.smokeThanks=0;gossip('Thanks!',p.x,p.z,r.id);}smokeReplyFrame(r);smokeSocialFrame(r);continue;}
   }
   if(!isSmokePlan(r)&&!raining&&!['return','city-in','city-out'].includes(r.kind)&&!(w.cityVisitor&&r.kind==='diner')){
    if(w.cityVisitor){cityExit(w);continue;}
    // Indoor home proxies reappear at the entrance only if it is clear.
    if(['plant','city'].includes(r.kind)&&r.arrived){if(!actorStep(g,p.x,p.z,p.x,p.z))continue;g.visible=true;}
    r.kind='return';r.goal=r.home;r.slot=null;r.route=null;r.planAt=clock;r.arrived=false;r.blocked=0;
   }
   if(r.kind==='return'&&!w.stationary&&p.x>=5&&p.x<=37&&p.z>=5&&p.z<=19.5&&guestClear(p.x,p.z,true)){releaseRain(r);continue;}
   if(r.kind==='shoo-wait'&&(!breakInfo||breakInfo.victim!==r)){otherShelter(w);continue;}if(r.kind==='diner'||r.kind==='shoo-wait'||r.arrived||clock<r.planAt)continue;
   if(!r.route){
    if(!guestClear(p.x,p.z,true)&&p.z>3.7){const from=[p.x,p.z];let safe=null;for(let d=.10;d<=1.21&&!safe;d+=.10)for(let k=0;k<16;k++){const a=k*Math.PI/8,x=from[0]+Math.cos(a)*d,z=from[1]+Math.sin(a)*d;if(guestClear(x,z)&&actorStep(g,from[0],from[1],x,z)){safe=[x,z];break;}}if(safe){p.x=safe[0];p.z=safe[1];}}
    r.route=guestPath([p.x,p.z],r.goal,navigationBodies(g));if(!r.route){r.planAt=clock+3+Math.random()*2;r.blocked+=4;if(r.blocked>32&&r.kind==='shelter')otherShelter(w);else if(r.blocked>40&&isSmokePlan(r)){if(p.z>3.8)smokeFinish(r);else smokeRoute(r,'smoke-leave',[16,5.8]);}else if(r.blocked>32&&r.kind==='return'&&p.x>=5&&p.x<=37&&p.z>=3.7){releaseRain(r);}continue;}}
   const q=r.route[0];if(!q){r.arrived=true;p.y=0;if(isSmokePlan(r)){smokeArrived(r);continue;}if(r.kind==='city-in'){if(dinerSpace())rainPlan(w,'diner',null);else if(raining)rainFallback(w);else cityExit(w);}else if(r.kind==='city-out'){g.visible=false;rainPlans.delete(w);g.userData.rainManaged=false;cityDepartures++;}else if(['plant','city'].includes(r.kind)){g.visible=false;rainStats.home++;}else if(r.kind==='shelter'){g.rotation.y=0;rainStats.sheltered++;}else releaseRain(r);continue;}
   const dx=q[0]-p.x,dz=q[1]-p.z,d=Math.hypot(dx,dz),step=Math.min(d,dt*1.35);if(d<.001){r.route.shift();continue;}
   const nx=p.x+dx/d*step,nz=p.z+dz/d*step;
   if(guestClear(nx,nz)&&actorStep(g,p.x,p.z,nx,nz)&&(!isSmokePlan(r)||!(Math.abs(nx-16)<1.4&&Math.abs(nz-3.36)<.55)||doorOpen()>=.82)){p.x=nx;p.z=nz;p.y=Math.abs(Math.sin(clock*9))* .04;g.rotation.y=Math.atan2(dx,dz);r.blocked=Math.max(0,r.blocked-dt*.3);if(step>=d-.001)r.route.shift();}
   else{p.y=0;r.blocked+=dt;if(isSmokePlan(r)&&r.blocked>.9&&(!(Math.abs(nx-16)<1.4&&Math.abs(nz-3.36)<.55)||doorOpen()>=.82))askCourtesy(g,nx,nz);if(r.blocked>1.3){r.route=null;r.planAt=clock+1+Math.random();}if(r.blocked>32&&r.kind==='shelter')otherShelter(w);if(isSmokePlan(r)&&r.blocked>40){if(p.z>3.8)smokeFinish(r);else if(r.kind!=='smoke-leave')smokeRoute(r,'smoke-leave',[16,5.8]);} }
  }
 }

 function guestClear(x,z,planning=false){const m=planning?.40:.39;return ((x>=4.35&&x<=73.0&&z>=-10.5&&z<=21.5)||(x>=73&&x<=89.8&&z>=19.9&&z<=21.5)||(x>=87.9&&x<=89.8&&z>=-28.8&&z<=21.5)||(x>=81.62&&x<=82.38&&z>=15.94&&z<=20.05))&&!lot.solids.some(r=>!(planning&&r[0]===14.65&&r[1]===17.35&&r[2]===3.30&&r[3]===3.42)&&x>r[0]-m&&x<r[1]+m&&z>r[2]-m&&z<r[3]+m);}
 function segmentClear(a,b,planning=true){const d=Math.hypot(a[0]-b[0],a[1]-b[1]),n=Math.max(1,Math.ceil(d/.08));for(let i=0;i<=n;i++){const u=i/n;if(!guestClear(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,planning))return false;}return true;}
 // Include a snapshot of live actors when rerouting. Segment checks allow escape
 // from a pre-existing overlap, but never movement deeper into another body.
 function bodySegment(a,b,bodies){for(const [x,z,r] of bodies){const ax=a[0]-x,az=a[1]-z,dx=b[0]-a[0],dz=b[1]-a[1],rr=(r+.39)**2,before=ax*ax+az*az,after=(ax+dx)**2+(az+dz)**2;if(before<rr-1e-8){if(after<=before+1e-8||ax*dx+az*dz< -1e-8)return false;continue;}const l=dx*dx+dz*dz,u=l?Math.max(0,Math.min(1,-(ax*dx+az*dz)/l)):0;if((ax+u*dx)**2+(az+u*dz)**2<rr-1e-8)return false;}return true;}
 function guestPath(from,to,bodies=[]){
  // Long district transfers follow the actual street corner instead of crossing buildings.
  const corner=[89,20.8];if((from[0]<87.9&&to[1]<19.9&&to[0]>=87.9)||(to[0]<87.9&&from[1]<19.9&&from[0]>=87.9)){const first=guestPath(from,corner,bodies),second=first&&guestPath(corner,to,bodies);return second?[...first,...second]:null;}
  const edge=(a,b)=>segmentClear(a,b)&&bodySegment(a,b,bodies);if(edge(from,to))return [to];const X=4.4,Z=Math.min(-10.4,Math.floor(Math.min(from[1],to[1])-1)),S=.25,W=Math.max(133,Math.ceil((Math.max(from[0],to[0])+4-X)/S)),H=Math.ceil((21.6-Z)/S),N=W*H,xy=k=>[X+k%W*S,Z+Math.floor(k/W)*S],grid=new Int8Array(N),prev=new Int32Array(N).fill(-2);
  function valid(k){if(!grid[k])grid[k]=guestClear(...xy(k),true)&&bodySegment(xy(k),xy(k),bodies)?1:-1;return grid[k]===1;}
  function near(p){let best=-1,d=.43;const i=Math.round((p[0]-X)/S),j=Math.round((p[1]-Z)/S);for(let a=Math.max(0,i-2);a<=Math.min(W-1,i+2);a++)for(let b=Math.max(0,j-2);b<=Math.min(H-1,j+2);b++){const k=b*W+a,pt=xy(k),r=Math.hypot(pt[0]-p[0],pt[1]-p[1]);if(r<d&&valid(k)&&edge(p,pt)){best=k;d=r;}}return best;}
  const start=near(from),end=near(to);if(start<0||end<0)return null;const q=[start];prev[start]=-1;
  for(let n=0;n<q.length&&prev[end]===-2;n++){const k=q[n],i=k%W,j=Math.floor(k/W);for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=i+di,b=j+dj,v=b*W+a;if(a<0||b<0||a>=W||b>=H||prev[v]!==-2||!valid(v)||!edge(xy(k),xy(v)))continue;prev[v]=k;q.push(v);}}
  if(prev[end]===-2)return null;let path=[];for(let k=end;k!==-1;k=prev[k])path.push(xy(k));path.reverse();if(!edge(path.at(-1),to))return null;path.push(to);const reduced=[];let last=from;for(let i=0;i<path.length;){let j=i;while(j+1<path.length&&edge(last,path[j+1]))j++;reduced.push(path[j]);last=path[j];i=j+1;}return reduced;
 }
 function guestRoute(v,to,state){const g=v.w.g.position,p=guestPath([g.x,g.z],to);if(!p)return false;v.route=p;v.goal=to.slice();v.blocked=0;v.replanAt=clock;v.state=state;return true;}
 function sitGuest(v){const s=v.seat,g=v.w.g;g.position.set(s.x,v.group.id==='window-counter'?.38:.12,s.z);g.rotation.y=s.yaw+Math.PI;v.legs.forEach(([m])=>{m.rotation.x=-Math.PI/2;m.position.y=.48;m.position.z=.22;});v.sitting=true;}
 function standGuest(v){const g=v.w.g;if(!actorStep(g,v.entry[0],v.entry[1],v.entry[0],v.entry[1]))return false;stopGuestMeal(v);g.position.set(v.entry[0],0,v.entry[1]);v.legs.forEach(([m,p,r])=>{m.position.copy(p);m.rotation.copy(r);});v.sitting=false;return true;}
 function guestTable(v){v.food.model.visible=true;const s=v.seat,w=v.group.id==='window-counter',cz=v.group.centreZ-10.8;place(v.food.model,s.x,w?1.160:.900,w?2.625:cz+Math.sign(s.z-cz)*.218,s.yaw);}
 // R202: actual resident arms and actual tray contents, no duplicate food props.
 // All gesture times are seconds on the same real-time clock as the kitchen.
 function mealPart(m,key){return key==='sips'?'meal-drink':key==='main'?(m.kind==='burger'?'meal-burger':'meal-soup'):(m.kind==='burger'?'meal-fries':'meal-toast');}
 function rand(lo,hi){return lo+Math.random()*(hi-lo);}
 function ease(u){u=Math.max(0,Math.min(1,u));return u*u*(3-2*u);}
 function stopGuestMeal(v){const a=v.gesture;if(!a)return;
  for(const part of a.parts){part.node.position.copy(part.home);}
  for(const arm of a.arms){arm.mesh.position.copy(arm.pos);arm.mesh.quaternion.copy(arm.rot);arm.mesh.scale.copy(arm.scale);arm.extra.parent?.remove(arm.extra);}
  v.gesture=null;v.nextEat=clock+rand(10,23);
 }
 function startGuestMeal(v){const rec=v.food,m=rec.meal,keys=['main','side','sips'].filter(k=>m[k]>0);if(!keys.length)return;
  const key=keys[Math.floor(Math.random()*keys.length)],group=rec.model.getObjectByName(mealPart(m,key)),fries=key==='side'&&m.kind==='burger';
  const nodes=fries?group.children.filter(f=>f.visible).slice(-3):[group];
  const pivot=new T.Vector3(...(key==='sips'?[.23,.105,.07]:key==='main'?[m.kind==='burger'?-.13:-.12,m.kind==='burger'?.14:.085,0]:[m.kind==='burger'?.11:.09,m.kind==='burger'?.11:.075,-.025]));
  if(fries){pivot.set(0,0,0);nodes.forEach(n=>pivot.add(n.position));pivot.multiplyScalar(1/nodes.length);}
  const g=v.w.g, parent=fries?group:group.parent, home=parent.localToWorld(pivot.clone()),local=g.worldToLocal(home.clone());
  const both=key==='main'&&m.kind==='burger', side=local.x<0?-1:1, arms=[];
  for(const sd of both?[-1,1]:[side]){const mesh=g.children[sd<0?3:4];if(!mesh?.isMesh)continue;const extra=mesh.clone(true);extra.name='DINER GUEST FOREARM';g.add(extra);arms.push({mesh,extra,sd,pos:mesh.position.clone(),rot:mesh.quaternion.clone(),scale:mesh.scale.clone()});}
  if(!arms.length)return;
  const mouth=new T.Vector3(both?0:side*.025,key==='sips'?.915:key==='main'&&m.kind==='soup'?1.035:1.10,key==='sips'?.24:key==='main'?.31:.265);
  v.gesture={rec,key,group,parent,pivot,home,local,mouth,parts:nodes.map(node=>({node,home:node.position.clone()})),arms,phase:'reach',at:clock,duration:.55,servings:0};
 }
 function limb(mesh,a,b,base){const d=b.clone().sub(a);mesh.position.copy(a).addScaledVector(d,.5);mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize());mesh.scale.copy(base);mesh.scale.y*=Math.max(.025,d.length())/.4;}
 function animateGuestMeal(v){const a=v.gesture,g=v.w.g;if(!a)return;const u=ease((clock-a.at)/a.duration),p=a.phase;
  const hold=a.mouth.clone().add(new T.Vector3(a.arms.length===2?0:a.arms[0].sd*.12,-.17,.08));
  let item=a.local.clone();if(p==='lift')item.lerp(a.mouth,u);else if(p==='consume')item.copy(a.mouth).add(new T.Vector3(0,.009*Math.sin((clock-a.at)*7),0));else if(p==='hold')item.copy(a.mouth).lerp(hold,ease((clock-a.at)/.55));else if(p==='again')item.copy(hold).lerp(a.mouth,u);else if(p==='lower')item.copy(a.lowerFrom).lerp(a.local,u);
  const destination=a.parent.worldToLocal(g.localToWorld(item.clone()));const delta=destination.sub(a.pivot);for(const part of a.parts)part.node.position.copy(part.home).add(delta);
  for(const arm of a.arms){const sd=arm.sd,shoulder=new T.Vector3(sd*.32,.95,0),rest=new T.Vector3(sd*.32,.57,0),grip=item.clone().add(new T.Vector3(sd*(a.arms.length===2?.11:.075),-.035,0));
   if(p==='reach'){grip.lerp(rest,1-u);grip.y+=.13*Math.sin(Math.PI*u);}else if(p==='release'){grip.lerp(rest,u);grip.y+=.13*Math.sin(Math.PI*u);}
   const elbow=shoulder.clone().lerp(grip,.48);elbow.x+=sd*.065;elbow.y=Math.max(elbow.y-.065,Math.min(shoulder.y,grip.y)-.035);elbow.z-=.055;
   arm.extra.material=arm.mesh.material;arm.extra.children.forEach((c,i)=>{if(arm.mesh.children[i]){c.material=arm.mesh.children[i].material;c.visible=arm.mesh.children[i].visible;}});
   limb(arm.mesh,shoulder,elbow,arm.scale);limb(arm.extra,elbow,grip,arm.scale);
  }
  a.itemLocal=item;
 }
 function guestMealFrame(v){if(!v.food||!v.sitting){stopGuestMeal(v);return;}
  const m=v.food.meal;if(v.party?.rowdy&&rowdyPlan&&clock<rowdyPlan.deadline&&!v.gesture&&m.main+m.side+m.sips<=2)return;if(v.nextEat==null)v.nextEat=clock+rand(8,19);
  if(!v.gesture){if(clock>=v.nextEat)startGuestMeal(v);return;}
  const a=v.gesture;if(a.rec!==v.food){stopGuestMeal(v);return;}
  const phase=(name,duration)=>{a.phase=name;a.at=clock;a.duration=duration;};
  if(clock-a.at>=a.duration){switch(a.phase){
   case 'reach':phase('lift',rand(.72,1.05));break;
   case 'lift':case 'again':phase('consume',a.key==='sips'?2:rand(1.0,1.45));break;
   case 'consume':if(m[a.key]>0){m[a.key]--;a.servings++;renderMeal(a.rec.model,m);}
    if(m[a.key]>0&&a.key!=='side'&&a.servings<2&&Math.random()<.48){phase('hold',rand(2,6));}else{a.lowerFrom=a.mouth.clone();phase('lower',rand(.72,1.05));}break;
   case 'hold':phase('again',.65);break;
   case 'lower':phase('release',.45);break;
   case 'release':stopGuestMeal(v);return;
  }}animateGuestMeal(v);
 }
 function readyFor(v){return [...counterTrays].find(([,r])=>r.type==='ready'&&r.guest===v.id&&r.id===v.orderId);}
 function admit(w){if(!seating||!w.g.userData.residentId)return false;const id=w.g.userData.residentId,g=w.g,from=[g.position.x,g.position.z];
  // A party shares one booth if possible. All four place settings use the
  // same legal aisle approach; seat the deeper pair before the aisle pair.
  const party=rainPlans.get(w)?.party||{size:1,group:null};
  const freeSeats=group=>group.seats.filter(s=>!parked.has(s.id)&&!seating.occupied(s.id));
  const claimed=new Set([...rainPlans.values()].filter(r=>r.kind==='diner'&&r.party&&r.party!==party&&r.party.group).map(r=>r.party.group));
  const counts=g=>g.seats.length-freeSeats(g).length;
  const booths=seating.groups.filter(g=>g.id!=='window-counter');
  const windowGroup=seating.groups.find(g=>g.id==='window-counter');
  const unused=booths.filter(g=>!claimed.has(g.id)&&counts(g)===0);
  const bySpace=(a,b)=>counts(a)-counts(b)||a.id.localeCompare(b.id);
  let groups;
  if(party.size>1){const preferred=booths.find(g=>g.id===party.group);const fits=booths.filter(g=>!claimed.has(g.id)&&freeSeats(g).length>=party.size).sort(bySpace);
   groups=[...new Set([preferred,...fits,...booths.filter(g=>!claimed.has(g.id)).sort(bySpace),windowGroup].filter(Boolean))];
  }else{const preferWindow=Math.random()<.45;groups=[...new Set([...(preferWindow?[windowGroup]:[]),...unused,windowGroup,...booths.filter(g=>!claimed.has(g.id)).sort(bySpace),...booths].filter(Boolean))];}
  for(const group of groups){const window=group.id==='window-counter';const choices=freeSeats(group).sort((a,b)=>window?Math.abs(a.x-10)-Math.abs(b.x-10):party.size>1?a.x-b.x||a.z-b.z:b.x-a.x||a.z-b.z);
  for(const seat of choices){const entry=window?[seat.x,.70]:[8.75,group.centreZ-10.8];const direct=guestPath(from,entry);if(!direct)continue;
   const v={w,id,group,seat,entry,rainHome:rainPlans.get(w)?.home||from,route:direct,goal:entry.slice(),blocked:0,replanAt:clock,patience:14+Math.random()*10,state:'to-seat',arrival:null,orderId:null,food:null,sitting:false,admitted:clock,firstSit:null,eatAt:null,kind:admitted%2?'soup':'burger'};if(!seating.reserve(seat.id,v))continue;
   if(!party.group&&!window)party.group=group.id;v.party=party;
   g.userData.dinerVisit=true;g.visible=true;rainPlans.delete(w);g.userData.rainManaged=false;v.legs=g.children.slice(0,2).map(m=>[m,m.position.clone(),m.rotation.clone()]);v.propVisibility=g.children.slice(10).map(m=>[m,m.visible]);v.propVisibility.forEach(([m])=>m.visible=false);visitors.push(v);visitedRain.add(id);admitted++;rainStats.admitted++;return true;
  }}return false;
 }
 function endVisit(v){setAngryEyes(v.w.g,false);stopGuestMeal(v);if(v.food){const r=v.food;parked.set(v.seat.id,{...r,guest:null,seatId:v.seat.id,seat:v.seat,group:v.group,since:clock});v.food=null;}seating.release(v.seat.id,v);v.w.g.userData.dinerVisit=false;v.propVisibility.forEach(([m,b])=>m.visible=b);v.w.tx=v.w.g.position.x;v.w.tz=v.w.g.position.z;v.w.wait=1;visitors.splice(visitors.indexOf(v),1);if(v.w.cityVisitor)cityExit(v.w);else if(wasRain)rainFallback(v.w,!!v.frustrated,v.rainHome);else if(v.w.stationary)rainPlan(v.w,'return',v.rainHome);}
 function retreat(v){const p=v.w.g.position,from=[p.x,p.z],bodies=navigationBodies(v.w.g);if(p.z>3.7){endVisit(v);v.w.wait=1+Math.random()*2;return;}for(const dest of [[13.4,6.8],[18.6,6.8],[16,8.2],[16,6.1]]){const path=guestPath(from,dest,bodies);if(path){v.goal=dest;v.route=path;v.state='leaving';v.blocked=0;v.replanAt=clock+2;return;}}
  // A genuinely sealed exit cannot be crossed. Step away from the door and
  // retry periodically from a free interior point instead of crowding it.
  for(const dest of [[14.8,1.1],[17.4,1.1],[16,.3],[12.7,.1]]){if(Math.hypot(p.x-dest[0],p.z-dest[1])<.9)continue;const path=guestPath(from,dest,bodies);if(path){v.route=path;v.goal=dest;v.state='retreat';v.blocked=0;v.replanAt=clock+4;return;}}v.route=[];v.state='retreat';v.replanAt=clock+4;}
 function abandonVisit(v){const p=v.w.g.position;gossip('Fine, I’ll come back another time.',p.x,p.z,v.id);v.frustrated=true;seating.release(v.seat.id,v);retreat(v);}
 // R208: a rare rainy-night incident is driven by actual served meals.
 const phone=new T.Group();phone.name='DINER WALL TELEPHONE';phone.position.set(17.65,1.55,-10.62);root.add(phone);
 box(phone,'telephone case',0,0,0,.24,.39,.12,'black');box(phone,'dial',0,-.045,.075,.14,.14,.025,'steel');
 // The lens is mounted on the front of the actual wall telephone, above its dial.
 const phoneLensMat=new T.MeshBasicMaterial({color:0x641017});
 const phoneBezel=new T.Mesh(new T.CylinderGeometry(.065,.065,.027,16),mats.steel);phoneBezel.rotation.x=Math.PI/2;phoneBezel.position.set(.035,.118,.074);phoneBezel.name='PHONE INDICATOR BEZEL';phone.add(phoneBezel);
 const phoneLens=new T.Mesh(new T.SphereGeometry(.051,16,8),phoneLensMat);phoneLens.scale.z=.48;phoneLens.position.set(.035,.118,.095);phoneLens.name='PHONE RED RING INDICATOR';phone.add(phoneLens);
 const phoneHalo=new T.Mesh(new T.SphereGeometry(.085,16,8),new T.MeshBasicMaterial({color:0xff2020,transparent:true,opacity:.18,depthWrite:false,blending:T.AdditiveBlending}));phoneHalo.scale.z=.38;phoneHalo.position.copy(phoneLens.position);phoneHalo.visible=false;phoneHalo.name='PHONE RING GLOW';phone.add(phoneHalo);
 // Both effects share one real-time cadence. The pause is deliberately longer than the bursts.
 let ringingCall=null,ringStart=0,ringPulse=-1,ringCancel=null;
 function phoneRingFrame(){
  const call=incoming||((job?.type==='takeout-phone'&&(staff==='phone-walk'||(staff==='takeout-call'&&elapsed<.65)))?job.call:null);
  if(call!==ringingCall){if(typeof ringCancel==='function')ringCancel();ringCancel=null;ringingCall=call;ringStart=clock;ringPulse=-1;}
  const age=Math.max(0,clock-ringStart),cycle=Math.floor(age/4),phase=age-cycle*4;
  const first=phase<.46,second=phase>=.68&&phase<1.14;
  const lit=!!call&&(first||second),pulse=lit?cycle*2+(second?1:0):-1;
  if(pulse!==ringPulse){if(typeof ringCancel==='function')ringCancel();ringCancel=null;ringPulse=pulse;
   if(lit){const remaining=(second?1.14:.46)-phase;if(remaining>.03)ringCancel=ring(remaining);}}
  phoneLensMat.color.setHex(lit?0xff3030:0x641017);phoneHalo.visible=lit;
 }

 const receiver=new T.Group();receiver.name='PHONE HANDSET';receiver.position.set(-.16,0,.06);phone.add(receiver);box(receiver,'receiver',0,0,0,.08,.32,.10,'black');box(receiver,'handset top',0,.13,.03,.13,.075,.11,'black');box(receiver,'handset bottom',0,-.13,.03,.13,.075,.11,'black');const heldReceiver=receiver.clone(true);heldReceiver.position.set(0,-.62,.06);waitress.arms[0].add(heldReceiver);heldReceiver.visible=false;
 const police=robot('DINER POLICE OFFICER','dark',false);police.g.visible=false;const policeBlue=new T.MeshLambertMaterial({color:0x273c6e});police.g.getObjectByName('chassis').material=policeBlue;police.g.getObjectByName('apron').material=policeBlue;police.g.getObjectByName('waitress cap').material=policeBlue;police.g.getObjectByName('cap trim').material=mats.steel;box(police.g,'police badge',.15,.88,.205,.075,.09,.02,'brass');sign(police.g,'police identification',['POLICE'],0,.83,.203,.25,.10);
 const phoneSpot=[17.65,-9.65],policeGoal=[17.55,1.55],policeStart=[16,6.1];
 let creatorFight=null;
 let rowdyPlan=null,incident=null;const incidentStats={started:0,thrown:0,calls:0,policeArrivals:0,evicted:0,swept:0};
 // R209: phone orders use the same physical ticket queue as sit-down customers.
 const registerStaff=[14.7,-6.55],registerGuest=[16.68,-6.55],citySidewalk=[89,-27.8],sidewalkTurn=[22.5,20.8],doorQueue=[17.6,5.9];
 const register=new T.Group();register.name='DINER TAKEOUT REGISTER';register.position.set(15.56,1.19,-6.55);root.add(register);
 box(register,'register base',0,.085,0,.49,.17,.43,'dark');box(register,'register display',0,.23,-.10,.40,.19,.12,'steel');box(register,'display glass',0,.25,-.17,.30,.10,.018,'teal');for(let i=0;i<4;i++)for(let j=0;j<3;j++)box(register,'key',-.14+i*.09,.18,.01+j*.07,.055,.025,.048,'cream');
 sign(root,'carryout sign',['CARRYOUT'],15.56,.86,-6.55,.65,.20).rotation.y=Math.PI/2;
 const carryoutActors=[0,1].map(i=>{const h=carryoutModel?.('human');if(h){h.name='DINER HUMAN CARRYOUT '+i;h.visible=false;root.add(h);return {g:h,arms:h.userData.arms,legs:h.userData.legs,head:h.userData.head,human:true};}const a=robot('DINER CARRYOUT '+i,'teal',false);a.g.visible=false;return a;});
 const bg=carryoutModel?.('robot');const botPickup=bg?{g:bg,arms:bg.userData.arms,legs:bg.userData.legs,head:bg.userData.head}:robot('DINER ROBOT CARRYOUT','teal',false);botPickup.g.name='DINER ROBOT CARRYOUT';botPickup.g.visible=false;root.add(botPickup.g);carryoutActors.push(botPickup);
 const takeouts=[],takeoutStats={calls:0,missed:0,accepted:0,ready:0,pickedUp:0,humanPickups:0,botPickups:0,stressBreaks:0,early:0,onTime:0,late:0,browseArcade:0,browseJukebox:0,browseOutside:0,browseWander:0};let incoming=null,phoneNext=clock+rand(35,65),phoneSerial=0,stress=0,stressBreakAt=clock+240,pressureAt=clock+60,stressRainTaken=false;
 function makeBag(id){const b=new T.Group();b.name='CARRYOUT BAG '+id;root.add(b);box(b,'paper bag',0,.19,0,.27,.38,.20,'brass');box(b,'folded bag top',0,.39,0,.28,.05,.19,'cream');return b;}
 function offerCall(){const free=carryoutActors.filter(a=>!takeouts.some(r=>r.actor===a));if(!free.length)return;const bots=free.filter(a=>!a.human),humans=free.filter(a=>a.human),pool=Math.random()<.30&&humans.length?humans:bots.length?bots:humans,actor=pool[Math.floor(Math.random()*pool.length)];const id='takeout-'+(++phoneSerial);incoming={id,kind:Math.random()<.55?'burger':'soup',actor,human:!!actor.human,index:takeouts.some(r=>r.index===0)?1:0,expires:clock+40};takeoutStats.calls++;}
 // Arrival times vary around the quoted pickup time; actual preparation may vary too.
 function planCarryoutArrival(r){const u=Math.random(),offset=u<.40?rand(-85,-40):u<.72?rand(-12,12):rand(25,105);r.arrivalStyle=u<.40?'early':u<.72?'onTime':'late';r.arriveAt=Math.max(clock+8,r.pickupAt-(r.human?50:35)+offset);r.browseCount=0;takeoutStats[r.arrivalStyle]++;}
 function canCollect(r){return r.ready&&clock>=r.pickupAt;}
 function counterFree(r){return !takeouts.some(o=>o!==r&&['enter','waiting','depart'].includes(o.state));}
 function browseCarryout(r){
  if(r.browseCount>=2)return false;
  const choices=[{kind:'arcade',goal:[19.30,games[Math.floor(Math.random()*games.length)].z],look:[20.64,0],duration:[12,27]},
   {kind:'jukebox',goal:[18.65,-9.05],look:[19.50,-10.0],duration:[9,20]},
   {kind:'outside',goal:[17.6,5.9],look:[17.6,8.0],duration:[8,18]},
   {kind:'wander',goal:[17.3,-1.0],look:[16,1.3],duration:[5,13]}];
  const first=Math.floor(Math.random()*choices.length);
  for(let i=0;i<choices.length;i++){const c=choices[(first+i)%choices.length];if(c.kind==='outside'&&weatherBad)continue;
   if(!carryoutRoute(r,c.goal,'browse-walk'))continue;
   r.browse=c;r.browseCount++;takeoutStats['browse'+c.kind[0].toUpperCase()+c.kind.slice(1)]++;return true;
  }return false;
 }
 function carryoutSchedule(){if(dinerClosed())return false;
  if(incoming&&orderCount()<8&&walkTo(...phoneSpot,'takeout-phone')){job={type:'takeout-phone',call:incoming};incoming=null;staffState('phone-walk');return true;}
  const r=takeouts.find(r=>r.ready&&r.state==='waiting'&&clock>=r.pickupAt&&!courtesy.has(r.actor.g)&&Math.hypot(r.actor.g.position.x-registerGuest[0],r.actor.g.position.z-registerGuest[1])<.45);if(r&&walkTo(...registerStaff,'takeout-serve')){job={type:'takeout-serve',rec:r};staffState('takeout-walk');return true;}return false;
 }
 function carryoutRoute(r,goal,state){const p=r.actor.g.position,path=guestPath([p.x,p.z],goal,navigationBodies(r.actor.g));if(!path)return false;r.route=path;r.goal=goal;r.state=state;r.retry=clock+2;return true;}
 function carryoutFrame(dt){if(clock>=pressureAt){pressureAt=clock+60;if(pending.length>=5)stress=Math.min(5,stress+.75);else stress=Math.max(0,stress-.5);}
  if(!incoming&&!dinerClosed()&&clock>=phoneNext){const gap=Math.random();phoneNext=clock+(gap<.35?rand(45,90):gap<.85?rand(100,210):rand(280,450));if(takeouts.length<2&&!job?.call)offerCall();else phoneNext=clock+rand(35,65);}
  if(incoming){if(clock>=incoming.expires){incoming=null;takeoutStats.missed++;phoneNext=Math.min(phoneNext,clock+rand(45,90));}}
  for(const r of takeouts.slice()){const a=r.actor,g=a.g,p=g.position;if(courtesy.has(g))continue;
   if(r.state==='scheduled'){if(clock<r.arriveAt||dinerClosed())continue;const start=r.human?citySidewalk:[30,17.5];if(!guestClear(...start,true)||!actorStep(g,...start,...start)){r.arriveAt=clock+5;continue;}p.set(start[0],0,start[1]);g.visible=true;r.state='approach';r.retry=clock;r.route=[];}
   if(r.route?.length){const q=r.route[0],dx=q[0]-p.x,dz=q[1]-p.z,d=Math.hypot(dx,dz),step=Math.min(d,dt*1.25);if(d<.008){r.route.shift();continue;}const nx=p.x+dx/d*step,nz=p.z+dz/d*step;if(guestClear(nx,nz)&&actorStep(g,p.x,p.z,nx,nz)&&(!(Math.abs(nx-16)<1.4&&Math.abs(nz-3.36)<.55)||doorOpen()>=.82)){p.x=nx;p.z=nz;g.rotation.y=Math.atan2(dx,dz);pose(a,clock,true,false);if(d-step<.008)r.route.shift();}else if(clock>=r.retry){r.retry=clock+3;askCourtesy(g,nx,nz);const path=guestPath([p.x,p.z],r.goal,navigationBodies(g));if(path)r.route=path;} }
   else{pose(a,clock,false,false);if(r.state==='approach'&&clock>=r.retry){r.retry=clock+3;carryoutRoute(r,r.human?sidewalkTurn:doorQueue,r.human?'sidewalk':'outside');}else if(r.state==='sidewalk'&&clock>=r.retry){r.retry=clock+3;carryoutRoute(r,doorQueue,'outside');}else if(r.state==='outside'&&!dinerClosed()&&counterFree(r)&&clock>=r.retry){r.retry=clock+3;carryoutRoute(r,registerGuest,'enter');}else if(r.state==='enter'){r.state='waiting';r.waitSince=clock;face(a,15.56,-6.55);}
   else if(r.state==='waiting'){face(a,15.56,-6.55);if(canCollect(r)&&Math.hypot(p.x-registerGuest[0],p.z-registerGuest[1])>.45&&clock>=r.retry){r.retry=clock+3;carryoutRoute(r,registerGuest,'enter');}else if(!dinerClosed()&&!canCollect(r)&&clock>=r.retry&&clock-(r.waitSince??clock)>=4){r.retry=clock+4;browseCarryout(r);}}
   else if(r.state==='browse-walk'){r.state='browse-idle';r.browseUntil=clock+rand(...r.browse.duration);}
   else if(r.state==='browse-idle'){const c=r.browse;face(a,c.kind==='arcade'?20.64:c.look[0],c.kind==='arcade'?c.goal[1]:c.look[1]);
    if(c.kind==='arcade'){a.head.rotation.x=.10+.04*Math.sin(clock*2);if(a.arms?.[0])a.arms[0].rotation.x=-.8+.12*Math.sin(clock*7);if(a.arms?.[1])a.arms[1].rotation.x=-.8+.14*Math.sin(clock*8+1);}
    else if(c.kind==='jukebox'){a.head.rotation.z=.08*Math.sin(clock*3);}
    else a.head.rotation.y=.35*Math.sin(clock*.9);
    if((clock>=r.browseUntil||canCollect(r))&&clock>=r.retry&&!dinerClosed()){r.retry=clock+3;if(counterFree(r))carryoutRoute(r,registerGuest,'enter');}
   }else if(r.state==='depart'&&clock>=r.retry){r.retry=clock+3;carryoutRoute(r,r.human?sidewalkTurn:[30,17.5],r.human?'exit-sidewalk':'exit');}else if(r.state==='exit-sidewalk'&&clock>=r.retry){r.retry=clock+3;carryoutRoute(r,citySidewalk,'exit');}else if(r.state==='exit'){setAngryEyes(g,false);g.visible=false;root.remove(r.bag);takeouts.splice(takeouts.indexOf(r),1);}}
   if(r.bag&&['depart','exit-sidewalk','exit'].includes(r.state)){const q=new T.Vector3(.26,.65,.28).applyQuaternion(g.quaternion).add(p);place(r.bag,q.x,q.y,q.z,g.rotation.y);if(a.arms?.[1])a.arms[1].rotation.x=-.8;}
  }
 }
 // R210: independent hotel foot traffic; no meal orders or reserved diner seats.
 const hotelActors=[0,1,2].map(i=>{const human=i===2,g=carryoutModel?.(human?'human':'robot');const a=g?{g,arms:g.userData.arms,legs:g.userData.legs,head:g.userData.head,human}:robot('HOTEL VISITOR '+i,'teal',false);a.g.name='HOTEL VISITOR '+i;a.g.visible=false;root.add(a.g);return a;});
 const hotelVisits=[],hotelStats={arrivals:0,boarded:0,upstairs:0,returned:0,departed:0,abandoned:0};let hotelNext=clock+rand(25,50),hotelSerial=0;
 const hotelWait=b=>[17.45,-3.2+[1.30,3.78][b]],hotelCabin=b=>[19.65,-3.2+[1.30,3.78][b]],hotelStreet=citySidewalk,hotelLoft=[82,15.96],hotelLoftGate=[82,20.8];
 function hotelHome(r){return r.origin==='loft'?hotelLoft:hotelStreet;}
 function hotelOrigin(actor,roll=Math.random()){return !actor.human&&roll<.80?'loft':'city';}
 function hotelPath(from,to,bodies){
  // Use the sidewalk corner on loft journeys rather than repeatedly planning across the entire district.
  const inside=p=>p[0]>=81.62&&p[0]<=82.38&&p[1]>=15.94&&p[1]<19.9;
  if(inside(from)&&!inside(to)){const a=guestPath(from,hotelLoftGate,bodies),b=a&&guestPath(hotelLoftGate,to,bodies);return b?[...a,...b]:null;}
  if(!inside(from)&&inside(to)){const a=guestPath(from,hotelLoftGate,bodies),b=a&&guestPath(hotelLoftGate,to,bodies);return b?[...a,...b]:null;}
  return guestPath(from,to,bodies);
 }
 function hotelRoute(r,to,state){const p=r.actor.g.position,path=hotelPath([p.x,p.z],to,navigationBodies(r.actor.g));r.retry=clock+3;if(!path)return false;r.route=path;r.goal=to;if(r.state!==state){r.deadline=clock+(state==='entrance'||state==='exit-street'?180:90);r.blocked=0;}r.state=state;return true;}
 function hotelWalk(r,dt){const a=r.actor,g=a.g,p=g.position,q=r.route?.[0];if(!q){pose(a,clock,false,false);return true;}const dx=q[0]-p.x,dz=q[1]-p.z,d=Math.hypot(dx,dz),step=Math.min(d,dt*1.35);if(d<.008){r.route.shift();return !r.route.length;}
  const nx=p.x+dx/d*step,nz=p.z+dz/d*step;if(guestClear(nx,nz)&&actorStep(g,p.x,p.z,nx,nz)&&(!(Math.abs(nx-16)<1.4&&Math.abs(nz-3.36)<.55)||doorOpen()>=.82)){p.x=nx;p.z=nz;g.rotation.y=Math.atan2(dx,dz);pose(a,clock,true,false);if(d-step<.008)r.route.shift();r.blocked=0;}else{r.blocked+=dt;if(clock>=r.retry){r.retry=clock+3;askCourtesy(g,nx,nz);const path=hotelPath([p.x,p.z],r.goal,navigationBodies(g));if(path)r.route=path;}}
  return !r.route.length;
 }
 function abortHotelArrival(r,lift){
  // Walk away instead of leaving a permanent queue behind a blocked visitor.
  // A passenger already inside must exit the still-open car before releasing it.
  if(r.state==='board'){
   if(!hotelRoute(r,hotelWait(r.bay),'cancel-lift'))return false;
  }else{
   const p=r.actor.g.position;
   if(p.z>3.9){if(!hotelRoute(r,hotelHome(r),'exit-street'))return false;}
   else if(!hotelRoute(r,doorQueue,'exit-door'))return false;
   if(r.bay!==null){lift.npcRelease(r.bay,r.id);r.bay=null;}
  }
  hotelStats.abandoned++;return true;
 }
 // A reserved lift is private. No player keys are issued in this game version.
 // Only react when both the passenger and the player are physically in the same cabin.
 function hotelIntrusion(r,lift,st,player){
  const a=r.actor,p=a.g.position;
  const together=!!player&&a.g.visible&&r.bay!==null&&st?.npc===r.id&&['opening','open','npcClosing'].includes(st.state)&&['board','depart-lift'].includes(r.state)&&lift.inside(player.x,player.z)===r.bay&&lift.inside(p.x,p.z)===r.bay;
  if(!together){r.intrusion=null;if(typeof setAngryEyes==='function')setAngryEyes(a.g,false);return false;}
  if(!r.intrusion)r.intrusion={since:clock,next:clock,stage:0};
  const i=r.intrusion;
  if(typeof setAngryEyes==='function'&&!a.human)setAngryEyes(a.g,true);
  pose(a,clock,false,false);face(a,player.x,player.z);
  if(a.arms?.[0])a.arms[0].rotation.x=-.8-.22*Math.min(2,i.stage)+.12*Math.sin(clock*10);
  if(clock>=i.next&&i.stage<3){
   const lines=['Excuse me! Do you have a room key? This lift is for guests.','Why are you following me? That is extremely rude. Please step out.','I am not going anywhere with you in here. Get out of the elevator!'];
   elevatorNotice('HOTEL GUEST · '+lines[i.stage]);i.stage++;i.next=clock+5;
  }
  return true;
 }
 function hotelTrafficFrame(dt,player=null){const lift=scope.ConveyorA2ElevatorAlcove;if(!lift?.npcReserve)return;
  if(clock>=hotelNext){hotelNext=clock+rand(80,180);const free=hotelActors.filter(a=>!hotelVisits.some(r=>r.actor===a));const actor=hotelVisits.length>=2?null:(Math.random()<.22?free.find(a=>a.human):null)||free.find(a=>!a.human)||free[0];if(actor){const origin=hotelOrigin(actor),start=hotelHome({origin});if(guestClear(...start,true)&&actorStep(actor.g,...start,...start)){const r={actor,origin,id:'hotel-'+(++hotelSerial),floor:2+Math.floor(Math.random()*22),state:'street',bay:null,route:[],retry:clock,blocked:0,deadline:clock+180};actor.g.position.set(start[0],0,start[1]);actor.g.visible=true;hotelVisits.push(r);hotelStats.arrivals++;hotelStats[origin+'Arrivals']=(hotelStats[origin+'Arrivals']||0)+1;}else hotelNext=clock+rand(20,40);}else hotelNext=clock+rand(20,40);}
  for(const r of hotelVisits.slice()){const g=r.actor.g,p=g.position;if(courtesy.has(g))continue;let st=r.bay===null?null:lift.state()[r.bay];
   if(r.state==='depart-lift'&&st?.state==='open')r.state='board';
   if(g.visible&&['street','entrance','lobby','wait-lift','board'].includes(r.state)&&(clock>=r.deadline||r.blocked>18)&&clock>=r.retry){if(!abortHotelArrival(r,lift))r.retry=clock+3;}
   if(hotelIntrusion(r,lift,st,player))continue;
   if(r.route?.length){hotelWalk(r,dt);if(r.route.length)continue;}
   else if(g.visible)pose(r.actor,clock,false,false);
   if(clock<r.retry)continue;
   if(r.state==='street'){hotelRoute(r,doorQueue,'entrance');}
   else if(r.state==='entrance'){hotelRoute(r,[16.65,1.35],'lobby');}
   else if(r.state==='lobby'){if(r.bay===null)r.bay=lift.npcReserve(r.id,Math.random()<.5?0:1);if(r.bay!==null){if(hotelRoute(r,hotelWait(r.bay),'wait-lift'))r.deadline=clock+100;}else r.retry=clock+3;}
   else if(r.state==='wait-lift'){face(r.actor,19.65,hotelWait(r.bay)[1]);if(st?.state==='open'){if(hotelRoute(r,hotelCabin(r.bay),'board'))r.deadline=clock+35;}else r.retry=clock+1;}
   else if(r.state==='board'){if(lift.npcDepart(r.bay,r.id,r.floor)){r.state='depart-lift';r.retry=clock;}else if(clock>=r.deadline){hotelRoute(r,hotelWait(r.bay),'cancel-lift');}else r.retry=clock+.5;}
   else if(r.state==='depart-lift'){if(st?.state==='npcTravel'||st?.state==='npcArrived'){g.visible=false;r.state='travelling';hotelStats.boarded++;}else if(st?.state==='open'){r.state='board';} }
   else if(r.state==='travelling'){if(st?.state==='npcArrived'){lift.npcRelease(r.bay,r.id);r.bay=null;r.state='upstairs';r.returnAt=clock+300;hotelStats.upstairs++;}}
   else if(r.state==='upstairs'&&clock>=r.returnAt){r.bay=lift.npcReserve(r.id,Math.random()<.5?0:1);if(r.bay!==null){r.state='return-lift';r.retry=clock;}else r.retry=clock+3;}
   else if(r.state==='return-lift'){if(st&&['opening','open'].includes(st.state)&&!g.visible&&actorStep(g,...hotelCabin(r.bay),...hotelCabin(r.bay))){p.set(hotelCabin(r.bay)[0],0,hotelCabin(r.bay)[1]);g.rotation.y=-Math.PI/2;g.visible=true;}if(st?.state==='open'&&g.visible){if(hotelRoute(r,hotelWait(r.bay),'unboard'))hotelStats.returned++;}else r.retry=clock+.2;}
   else if(r.state==='unboard'||r.state==='cancel-lift'){lift.npcRelease(r.bay,r.id);r.bay=null;r.state='exit-lobby';}
   else if(r.state==='exit-lobby'){hotelRoute(r,doorQueue,'exit-door');}
   else if(r.state==='exit-door'){hotelRoute(r,hotelHome(r),'exit-street');}
   else if(r.state==='exit-street'){g.visible=false;hotelVisits.splice(hotelVisits.indexOf(r),1);hotelStats.departed++;hotelStats[(r.origin||'city')+'Returns']=(hotelStats[(r.origin||'city')+'Returns']||0)+1;}
  }
 }
 const fightActive=()=>incident&&['fight','police','evict'].includes(incident.stage);
 const dinerClosed=()=>!!incident;
 function beginIncident(members,manual=false){incident={manual,stage:'fight',members:members.slice(),since:clock,callAt:null,nextThrow:clock+2,throws:[],litter:[],policeRoute:[],policeRetry:0};incidentStats.started++;rowdyPlan=null;notify('DINER · A FOOD FIGHT HAS BROKEN OUT!');members.forEach(v=>stopGuestMeal(v));}
 function throwFood(v,target){if(!v.food)return;const m=v.food.meal,key=['side','main','sips'].find(k=>m[k]>0);if(!key)return;stopGuestMeal(v);m[key]--;renderMeal(v.food.model,m);const a=v.w.g.position,b=target.w.g.position,mesh=box(root,'THROWN FOOD',a.x,a.y+1.1,a.z,.15,.09,.13,key==='main'?'bun':key==='side'?'fries':'cream');const dest=[b.x+.25*(Math.random()-.5),b.z+.25*(Math.random()-.5)],floor=seatApproach(target.seat,target.group);incident.throws.push({mesh,start:[a.x,a.y+1.1,a.z],dest,floor,at:clock});incidentStats.thrown++;const arm=v.w.g.children[4];if(arm){v.throwPose={arm,rot:arm.rotation.clone(),until:clock+.7};arm.rotation.x=-2.2;}}
 function policeWalk(dt,goal){const p=police.g.position;if(Math.hypot(p.x-goal[0],p.z-goal[1])<.08)return true;if(clock>=incident.policeRetry&&!incident.policeRoute.length){incident.policeRetry=clock+2;incident.policeRoute=guestPath([p.x,p.z],goal,navigationBodies(police.g))||[];}const q=incident.policeRoute[0];if(!q)return false;const dx=q[0]-p.x,dz=q[1]-p.z,d=Math.hypot(dx,dz),step=Math.min(d,dt*1.35);if(d<.01){incident.policeRoute.shift();return false;}const nx=p.x+dx/d*step,nz=p.z+dz/d*step;if(actorStep(police.g,p.x,p.z,nx,nz)&&guestClear(nx,nz)&&(!(Math.abs(nx-16)<1.4&&Math.abs(nz-3.36)<.55)||doorOpen()>=.82)){p.x=nx;p.z=nz;police.g.rotation.y=Math.atan2(dx,dz);pose(police,clock,true,false);if(d-step<.01)incident.policeRoute.shift();}else if(clock>=incident.policeRetry){incident.policeRoute=[];incident.policeRetry=clock+1;}return false;}
 function incidentFrame(dt){if(!incident&&creatorFight){const ready=visitors.filter(v=>v.sitting&&v.food&&(v.food.meal.main+v.food.meal.side+v.food.meal.sips)>0);if(ready.length>=2){creatorFight=null;beginIncident(ready.slice(0,4),true);}else if(clock>=creatorFight.deadline){creatorFight=null;notify('DINER · TEST EXPIRED: NOT ENOUGH SERVED GUESTS.');}else if(clock>=creatorFight.next){creatorFight.next=clock+5;const waiting=visitors.filter(v=>!['leaving','retreat','finished'].includes(v.state)).length;if(waiting<3){const w=guestCandidates().find(w=>w.g.visible&&!w.g.userData.dinerVisit&&!rainPlans.has(w)&&w.g.userData.residentId&&w.g.position.z>3.7&&w.g.position.x<38);if(w)admit(w);else cityNext=Math.min(cityNext,clock);}}}
  if(!incident){if(rowdyPlan){const stillComing=[...rainPlans.values()].filter(r=>r.kind==='diner'&&r.party?.rowdy).length,stillHere=visitors.filter(v=>v.party?.rowdy&&v.group.id===v.party.group&&!['leaving','retreat','finished'].includes(v.state)).length;if(stillComing+stillHere<8){rowdyPlan=null;return;}const members=visitors.filter(v=>v.party?.rowdy&&v.group.id===v.party.group&&v.sitting&&v.food&&(v.food.meal.main+v.food.meal.side+v.food.meal.sips)>0);const parties=new Map();for(const v of members)parties.set(v.party,(parties.get(v.party)||0)+1);if([...parties.values()].filter(n=>n===4).length>=2){if(Math.random()<.60)beginIncident(members);else rowdyPlan=null;}else if(clock>=rowdyPlan.deadline)rowdyPlan=null;}return;}
  const e=incident;for(const f of e.throws.slice()){const u=Math.min(1,(clock-f.at)/.8);if(u<1)f.mesh.position.set(f.start[0]+(f.dest[0]-f.start[0])*u,f.start[1]+.8*Math.sin(Math.PI*u),f.start[2]+(f.dest[1]-f.start[2])*u);else{const t=Math.min(1,(clock-f.at-.8)/.55);f.mesh.position.set(f.dest[0]+(f.floor[0]-f.dest[0])*t,(f.start[1]-.06)*(1-t)+.06,f.dest[1]+(f.floor[1]-f.dest[1])*t);if(t>=1){e.throws.splice(e.throws.indexOf(f),1);e.litter.push(f.mesh);}}f.mesh.rotation.x=u*6;}
  for(const v of e.members)if(v.throwPose&&clock>=v.throwPose.until){v.throwPose.arm.rotation.copy(v.throwPose.rot);v.throwPose=null;}
  if(e.stage==='fight'||e.stage==='police'){if(clock>=e.nextThrow){e.nextThrow=clock+rand(6,10);const can=e.members.filter(v=>v.sitting&&v.food&&(v.food.meal.main+v.food.meal.side+v.food.meal.sips)>0);if(can.length){const v=can[Math.floor(Math.random()*can.length)],op=e.members.filter(w=>w.sitting&&w!==v&&(e.manual||w.party!==v.party));if(op.length)throwFood(v,op[Math.floor(Math.random()*op.length)]);}}
   if(e.callAt!==null&&clock-e.callAt>=150&&e.stage==='fight'){e.stage='police';police.g.position.set(policeStart[0],0,policeStart[1]);police.g.visible=true;}
   if(e.stage==='police'&&policeWalk(dt,policeGoal)){e.stage='evict';e.policeRoute=[];incidentStats.policeArrivals++;notify('POLICE · EVERYONE INVOLVED, OUTSIDE. NOW.');police.arms[0].rotation.x=-1.4;}}
  if(e.stage==='evict'){// Officer steps aside after giving orders; do not obstruct the shared exit.
   if(!e.policeAside){const pt=[19.15,.85];if(policeWalk(dt,pt)){e.policeAside=true;e.policeRoute=[];}}
   for(const v of e.members){if(!visitors.includes(v)||v.state==='leaving'||v.state==='retreat')continue;if(v.sitting&&!standGuest(v))continue;if(v.food){const r=v.food;parked.set(v.seat.id,{...r,guest:null,seatId:v.seat.id,seat:v.seat,group:v.group,since:clock-120});v.food=null;}seating.release(v.seat.id,v);v.evicted=true;incidentStats.evicted++;retreat(v);}
   if(e.members.every(v=>!visitors.includes(v))){e.stage='police-exit';e.policeRoute=[];}}
  if(e.stage==='police-exit'&&policeWalk(dt,policeStart)){police.g.visible=false;e.stage='cleanup';round=true;}
  if(e.stage==='cleanup'&&!e.litter.length&&!e.throws.length&&![...parked.values()].some(r=>e.members.some(v=>v.orderId===r.id)&&!seating?.occupied(r.seatId))&&!e.members.some(v=>visitors.includes(v))){incident=null;notify('WAITRESS · Finally. Back to normal.');}
 }
 function incidentSchedule(){if(!incident)return false;const e=incident;
  if(e.callAt===null&&e.stage==='fight'){if(walkTo(...phoneSpot,'police-phone')){job={type:'police-phone'};staffState('phone-walk');}return true;}
  if(e.stage!=='cleanup')return true;
  if(e.litter.length){const m=e.litter[0],p=m.position;const candidates=[[p.x,p.z],[8.75,p.z],[8.75,p.z+.45],[9.1,p.z-.45]];for(const pt of candidates)if(clear(...pt)&&walkTo(...pt,'fight-sweep')){job={type:'fight-sweep',mesh:m};staffState('fight-sweep-walk');broom.visible=true;broomRack.visible=false;return true;}return true;}
  return false;
 }
 function visitorsFrame(dt,raining,playerSeat,player){if(!seating)return;
  if(raining&&!wasRain){visitedRain.clear();nextGuest=clock+2;admitted=0;startRain();}wasRain=raining;
  if(raining&&!dinerClosed()&&clock>=nextRainScan){nextRainScan=clock+8;for(const w of guestCandidates()){const g=w.g,id=g.userData.residentId;if(!g.visible||!id||g.userData.dinerVisit||rainPlans.has(w)||visitedRain.has(id)||g.position.z<=3.7||g.position.x>=38)continue;const waiting=[...rainPlans.values()].filter(r=>r.kind==='diner').length;if(visitors.length+waiting<8){const r=rainPlan(w,'diner',null);r.planAt=clock+2+waiting*4;}else rainFallback(w);}}
  if(!dinerClosed()&&clock>=nextGuest){nextGuest=clock+4;const r=[...rainPlans.values()].find(r=>r.kind==='diner'&&(raining||r.w.cityVisitor)&&clock>=r.planAt);if(r){if(visitors.length>=8||!admit(r.w)){if(r.shooed){rainStats.abandoned++;otherShelter(r.w);}else if(r.w.cityVisitor&&!raining)cityExit(r.w);else rainFallback(r.w,true);}}}
  cityTraffic();smokeSchedule(raining);rainFrame(dt,raining);mingleSmokers(dt);shelterSmoke();incidentFrame(dt);
  for(const v of visitors.slice()){const g=v.w.g,p=g.position;if(courtesy.has(g))continue;if(v.arrival===null&&insideDiner(p))v.arrival=++arrivalSeq;
   if(v.route.length){const target=v.route[0],dx=target[0]-p.x,dz=target[1]-p.z,d=Math.hypot(dx,dz),step=Math.min(d,dt*1.1);if(d<.001)v.route.shift();else{const nx=p.x+dx/d*step,nz=p.z+dz/d*step;
    const doorReady=!(Math.abs(nx-16)<1.4&&Math.abs(nz-3.36)<.55)||doorOpen()>=.82;
    if(actorStep(g,p.x,p.z,nx,nz)&&guestClear(nx,nz)&&doorReady){p.x=nx;p.z=nz;p.y=Math.abs(Math.sin(clock*8))*.04;g.rotation.y=Math.atan2(dx,dz);v.blocked=Math.max(0,(v.blocked||0)-dt*.25);if(d-step<.001)v.route.shift();}
    else{p.y=0;v.blocked=(v.blocked||0)+dt;if(v.blocked>.9&&doorReady)askCourtesy(g,nx,nz);
     // A blocked visitor tries another route before losing patience. Do not
     // release the reserved seat until we actually abandon the visit.
     if(v.blocked>=1.2&&clock>=v.replanAt){v.replanAt=clock+2+Math.random();const from=[p.x,p.z],bodies=navigationBodies(g),alt=guestPath(from,v.goal||v.route.at(-1),bodies);if(alt)v.route=alt;}
     if(v.state==='to-seat'&&v.orderId===null&&(v.blocked>=v.patience||clock-v.admitted>90)){abandonVisit(v);continue;}
     if((v.state==='leaving'||v.state==='retreat')&&v.blocked>=v.patience){if(p.z>3.7){endVisit(v);v.w.wait=1+Math.random()*2;continue;}v.route=[];v.state='retreat';v.replanAt=clock;continue;}
    }}
    if(v.food&&!v.sitting){const held=carryPose(p.x,p.z,g.rotation.y+Math.PI);if(held){place(v.food.model,held.x,1.04,held.z,held.yaw);v.food.model.visible=true;}else v.food.model.visible=false;}continue;}
   switch(v.state){
    case 'retreat':if(clock>=v.replanAt)retreat(v);break;
    case 'to-seat':if(!actorStep(g,v.seat.x,v.seat.z,v.seat.x,v.seat.z)){v.blocked=(v.blocked||0)+dt;if(v.blocked>=v.patience)abandonVisit(v);break;}sitGuest(v);v.firstSit??=clock;v.arrival??=++arrivalSeq;v.state='waiting-order';break;
    case 'waiting':{const r=readyFor(v);if(r&&standGuest(v)){const slot=slots[r[0]];if(!guestRoute(v,[slot.x,-.85],'to-pickup'))sitGuest(v);}break;}
    case 'to-pickup':{const r=readyFor(v);if(!r)break;v.food=r[1];counterTrays.delete(r[0]);v.state='collected';break;}
    case 'collected':guestRoute(v,v.entry,v.food?'to-eat':'to-seat');break;
    case 'to-eat':if(!actorStep(g,v.seat.x,v.seat.z,v.seat.x,v.seat.z))break;sitGuest(v);guestTable(v);v.eatAt=clock;v.state='eating';break;
    case 'eating':{if(fightActive()&&incident.members.includes(v)||creatorFight&&v.food&&(v.food.meal.main+v.food.meal.side+v.food.meal.sips)>0)break;const m=v.food.meal,t=clock-v.eatAt;guestMealFrame(v);
     if((!v.party?.rowdy||!rowdyPlan||clock>=rowdyPlan.deadline)&&clock-v.firstSit>=600&&t>=150&&!v.gesture&&(!m.main&&!m.side&&!m.sips||t>=255)&&standGuest(v)){if(guestRoute(v,[16,6.1],'leaving')){const r=v.food;parked.set(v.seat.id,{...r,guest:null,seatId:v.seat.id,seat:v.seat,group:v.group,since:clock});v.food=null;seating.release(v.seat.id,v);}else sitGuest(v);}break;}
    case 'finished':if(clock-v.firstSit>=600&&standGuest(v)){if(guestRoute(v,[16,6.1],'leaving'))seating.release(v.seat.id,v);else sitGuest(v);}break;case 'leaving':p.y=0;endVisit(v);break;
   }
  }
 }
 function creatorEvent(id){if(id==='cats-dogs'){if(creatorRush||animalWet&&clock<rushUntil)return {ok:false,message:'CAT RUSH ALREADY QUEUED OR ACTIVE'};creatorRush=true;return {ok:true,message:'CAT RUSH QUEUED · WAITING FOR OPEN DOORS'};}
  if(id==='food-fight'){if(incident||creatorFight)return {ok:false,message:'FOOD FIGHT ALREADY QUEUED OR ACTIVE'};creatorFight={deadline:clock+900,next:clock};return {ok:true,message:'FOOD FIGHT QUEUED · WAITING FOR TWO SERVED DINERS'};}
  return {ok:false,message:'EVENT NOT IMPLEMENTED'};}
 function inspect(){return {creatorEvents:{catsDogs:creatorRush?'queued':animalWet&&clock<rushUntil?'active':'idle',foodFight:incident?incident.stage:creatorFight?'queued':'idle'},animals:{...animalStats,rush:animalWet&&clock<rushUntil,pending:rushPending,cats:[...catVisits.values()].map(v=>({phase:v.phase,spot:v.spot?.id||null,position:v.cat.g.position.toArray(),noticed:v.noticed})),dogs:rainDogs.filter(d=>d?.g.visible).map(d=>d.g.position.toArray())},smoking:{...smokeStats,plans:[...rainPlans.values()].filter(isSmokePlan).map(r=>({id:r.id,kind:r.kind,arrived:r.arrived,brand:tobaccoFor(r.w).brand,position:r.w.g.position.toArray()}))},dinerLife:{chefBreak:chefBreak?.stage||null,chefBreakCount,nextChefBreak:chefBreakNext,missingDisputes:[...missingDisputes.keys()],looseTrays:[...looseTrays].map(([id,r])=>({id,position:r.model.position.toArray()}))},kitchenAccess:{counterStrikes,dinerEvictions,dinerBanned,deniedEntries,deniedEncounter:!!counterIntrusion?.reentry,chefReturn,fullEviction:!!counterIntrusion?.full,chefOut:!!counterIntrusion?.chefOut,chefReady:!!counterIntrusion?.chefReady,counterEncounter:counterIntrusion?.stage||null,counterExit:counterIntrusion?.side||null,escortBlockedSeconds:counterIntrusion?.blocked||kitchenEncounter?.blocked||0,escortWaypoints:(counterIntrusion?.path||kitchenEncounter?.path||[]).length,encounter:kitchenEncounter?.stage||null,courtesyCount,writing:orderPad.visible,knife:chefKnife.visible},passTheft:{pocketedTickets:[...pocketedTickets],missingTickets:[...missingPassTickets.keys()]},hotelTraffic:{...hotelStats,visits:hotelVisits.map(r=>({id:r.id,origin:r.origin,state:r.state,human:!!r.actor.human,bay:r.bay,floor:r.floor,returnAt:r.returnAt,visible:r.actor.g.visible,position:r.actor.g.position.toArray()}))},takeout:{...takeoutStats,stress,ringing:!!ringingCall,ringLamp:phoneHalo.visible,orders:takeouts.map(r=>({id:r.id,order:r.orderId,human:r.human,state:r.state,ready:r.ready,acceptedAt:r.acceptedAt,pickupAt:r.pickupAt,arriveAt:r.arriveAt,arrivalStyle:r.arrivalStyle,browse:r.browse?.kind||null,browseCount:r.browseCount,position:r.actor.g.position.toArray()}))},rowdy:{planned:!!rowdyPlan,stage:incident?.stage||null,litter:incident?.litter.length||0,...incidentStats},rain:{...rainStats,cityArrivals,cityDepartures,staffSlot:breakInfo?.reservedSlot||null,shooed:!!breakInfo?.shooed,plans:[...rainPlans.values()].map(r=>({id:r.id,kind:r.kind,arrived:r.arrived,slot:r.slot,position:r.w.g.position.toArray(),visible:r.w.g.visible}))},breaks:{count:breakCount,next:nextBreak,urgent:urgentBreak,current:breakInfo?{forced:breakInfo.forced,started:breakInfo.started,ends:breakInfo.ends,gossipCount:breakInfo.gossipCount,spot:breakInfo.spot}:null},weatherDoor:{bad:weatherBad,job:doorJob,openness:doorOpen()},cat:(()=>{const v=catVisit||catVisits.values().next().value;return v?{phase:v.phase,position:v.cat.g.position.toArray(),noticed:v.noticed,broom:broom.visible}:null;})(),visitors:visitors.map(v=>({id:v.id,state:v.state,arrival:v.arrival,seat:v.seat.id,order:v.orderId,position:v.w.g.position.toArray(),firstSit:v.firstSit,blocked:v.blocked,frustrated:!!v.frustrated,eatAt:v.eatAt,gesture:v.gesture?{key:v.gesture.key,phase:v.gesture.phase,at:v.gesture.at,duration:v.gesture.duration,servings:v.gesture.servings,item:v.gesture.itemLocal?.toArray()}:null,meal:v.food?{...v.food.meal}:null})),clock,phase,order,staff,chef:[chef.g.position.x,chef.g.position.z],handoffCount,kitchen:{task:chefTask,pressure:{refusedCount,argumentCount,peakDeferred,collectingDeferred,ids:[...deferredTickets.keys()]},fridge:fridgeDoor.rotation.y,bread:breadDoor.rotation.z,fries:fryerFries.visible,toast:toastSlice.visible,soda:sodaStream.visible,flip:patty.position.y,tickets:[...tickets.keys()],unposted:unposted.map(r=>r.id),grill:grillFood.visible,soup:soupBowl.visible,radioNeedle:needle.position.x,ticketSlots:[...tickets.values()].map(m=>m.userData.slot),pour:pour.visible,head:chef.head.rotation.toArray(),waitressHead:waitress.head.rotation.toArray(),paper:handPaper.visible||chefPaper.visible},handoff:job?.type==='handoff'?{ids:[...job.ids],talk:job.talk,duration:HANDOFF_BASE+HANDOFF_PER_MEAL*job.ids.length}:null,playerOrders:playerOrders(),arrival:playerVisit?.arrival??null,visit:job?.type==='visit'?job.customer:null,cooking:cooking?{id:cooking.id,guest:cooking.guest,prep:cooking.prep,step:cooking.step,stepTime:cooking.stepTime,ready:cooking.ready,held:cooking.held,tool:!!cooking.tool}:null,pending:pending.map(r=>({...r})),counterTrays:[...counterTrays].map(([slot,r])=>({slot,type:r.type,id:r.id,meal:{...r.meal},locked:!!r.locked})),cleanedCounter,cleanedTables,round,route:route.length,doorAngle,consumed,meal:meal?{...meal}:null,tableSeat,parked:[...parked].map(([id,r])=>({id,type:r.type,orderId:r.meal.orderId,meal:{...r.meal},position:r.model.position.toArray()})),returnCount:[...returnCount],staffBarrier:lot.solids.includes(oldBarrier),waitress:[waitress.g.position.x,waitress.g.position.z],trayVisible:tray.visible};}
 return {root,jukeboxAudio,frame,creatorEvent,setAngryEyes,kitchenObstacle,forcedKitchenExit,targets,talkTarget,inspect,collisionActors:()=>[waitress.g,chef.g,police.g,...carryoutActors.map(a=>a.g),...hotelActors.map(a=>a.g),...cityVisitors.map(w=>w.g)],allowsStep,carryPose,overlap,canSeat,carried,surfaceIntent,sit,leave,itemTargets,socialTargets,catFrame,visitorsFrame,doorDirective,doorGuests:()=>[...(police.g.visible?[police.g.position]:[]),...(breakInfo?[waitress.g.position]:[]),...visitors.filter(v=>v.route.length).map(v=>v.w.g.position),...[...rainPlans.values()].filter(r=>isSmokePlan(r)&&!r.arrived&&r.w.g.visible).map(r=>r.w.g.position),...takeouts.filter(r=>r.actor.g.visible&&(r.route?.length||r.state==='outside')).map(r=>r.actor.g.position),...hotelVisits.filter(r=>r.actor.g.visible&&(r.route?.length||r.state==='entrance'||r.state==='exit-door')).map(r=>r.actor.g.position)]};
}
scope.ConveyorDinerService=Object.freeze({install});
})(typeof window!=='undefined'?window:globalThis);
