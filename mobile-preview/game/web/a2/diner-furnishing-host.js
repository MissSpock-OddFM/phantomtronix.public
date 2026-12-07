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
function install({THREE:T,lot,hotel,furniture,notify,conversation=()=>{},ding=()=>{},ring=()=>{},carryoutModel=null,seating=null,doorOpen=()=>1,guestCandidates:localGuests=()=>[],conversationOpen=()=>false,social=()=>{},socialNotice=()=>{},playerStepClear=()=>true,actorStep=(g,x,z,nx,nz)=>playerStepClear(x,z,nx,nz),navigationBodies=()=>[],gossip=()=>{},hour=()=>21,recentClub=()=>false}){
 const root=new T.Group();root.name='AUTOMATON DINER — KITCHEN AND COUNTER SERVICE';lot.scene.add(root);
 const shell=lot.scene.children.find(g=>g.name==='AUTOMATON DINER — A2 WINDOW SHELL PROTOTYPE');
 const floor=hotel.group.children.find(g=>g.userData.floor===1);
 const block=floor.children.find(m=>m.geometry?.parameters?.width===36&&m.geometry?.parameters?.depth===21.2);
 const rear=shell.children.find(m=>m.userData.role==='rear-wall');
 if(!block||!rear||!furniture.group)throw Error('R173 kitchen baseline geometry mismatch');
 const oldBarrier=lot.solids.find(c=>c[0]===4&&c[1]===40&&c[2]===-32&&c[3]===-10.8);
 if(!oldBarrier)throw Error('R173 staff barrier missing');
 const mats={};for(const [k,v] of Object.entries({wall:0x9a9280,tile:0xa8a497,steel:0x7d8c8e,dark:0x252d31,brass:0xb99655,burgundy:0x713245,wood:0x4a2d28,cream:0xffe6c1,teal:0x4d9b99,white:0xe9e9df,black:0x14191c,red:0xbf4330,bun:0xc78c43,lettuce:0x559d43,patty:0x69412d,fries:0xf0c262,soup:0x9a4525}))mats[k]=new T.MeshLambertMaterial({color:v});
 const eyeMat=new T.MeshBasicMaterial({color:0xffdc80});
 function box(parent,name,x,y,z,w,h,d,mat){const m=new T.Mesh(new T.BoxGeometry(w,h,d),typeof mat==='string'?mats[mat]:mat);m.name=name;m.position.set(x,y,z);parent.add(m);return m;}
 function rect(parent,name,x0,x1,y0,y1,z0,z1,mat){return box(parent,name,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,x1-x0,y1-y0,z1-z0,mat);}
 function sign(parent,name,lines,x,y,z,w,h,ry=0){const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d');g.fillStyle='#322622';g.fillRect(0,0,512,256);g.strokeStyle='#c7a36a';g.lineWidth=7;g.strokeRect(7,7,498,242);g.fillStyle='#fff0ce';g.textAlign='center';g.textBaseline='middle';lines.forEach((s,i)=>{g.font='bold '+(lines.length===1?52:42)+'px monospace';g.fillText(s,256,256*(i+1)/(lines.length+1),475);});const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),side:T.DoubleSide}));m.position.set(x,y,z);m.rotation.y=ry;m.name=name;parent.add(m);return m;}
 // Split only the hidden ground-floor backing volume. Keep the original
 // hotel collider intact, so the kitchen is inaccessible even with the staff door open.
 block.visible=false;
 rect(floor,'hotel-backing-west',4,9,0,4.6,-32,-10.8,block.material);
 rect(floor,'hotel-backing-east',18,40,0,4.6,-32,-10.8,block.material);
 rect(floor,'hotel-backing-rear',9,18,0,4.6,-32,-15.8,block.material);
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
 rect(root,'kitchen-tile-back',9,18,0,3.75,-15.8,-15.68,'tile');
 for(let x=9.4;x<18;x+=.6)box(root,'tile-grout-v',x,1.5,-15.61,.016,2.9,.015,'steel');
 for(let y=.6;y<3.1;y+=.6)box(root,'tile-grout-h',13.5,y,-15.60,8.8,.015,.015,'steel');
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
 const waitress=robot('DINER WAITRESS BOT','burgundy',false),chef=robot('DINER CHEF BOT','teal',true);
 // R203: observable kitchen work, using the actual order queue.
 const rail=new T.Group();rail.name='CHEF ORDER TICKET RAIL';rail.position.set(12.65,1.80,-14.63);root.add(rail);
 box(rail,'stainless ticket rail',0,0,0,3.65,.075,.09,'steel');for(const x of [-1.76,1.76])box(rail,'rail wall bracket',x,0,-.52,.075,.075,1.04,'steel');
 const tickets=new Map(),unposted=[],deferredTickets=new Map();let ticketPosting=0,chefTask='idle',idleAt=0,idleMode='rest',idleUntil=0;
 // A separate physical inbox on the left side of the pass, away from the food tray.
 let refusedCount=0,argumentCount=0,peakDeferred=0,collectingDeferred=false,collectTime=0;
 function deferTicket(r){if(r.submitted||r.deferred||deferredTickets.has(r.id))return;const m=makeTicket(r),i=deferredTickets.size;m.name='DEFERRED ORDER '+r.id;m.rotation.x=-Math.PI/2;m.rotation.z=(i%3-1)*.12;m.position.set(11.48+(i%2)*.24,1.237+Math.floor(i/2)*.009,-10.85+(i%2)*.04);root.add(m);deferredTickets.set(r.id,m);r.deferred=true;peakDeferred=Math.max(peakDeferred,deferredTickets.size);}
 function collectTicket(r){const m=deferredTickets.get(r.id);if(!m)return;root.remove(m);m.material.map.dispose();m.material.dispose();m.geometry.dispose();deferredTickets.delete(r.id);r.deferred=false;unposted.push(r);}
 function freshTicket(r){return !r.submitted&&!r.deferred;}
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
 const handPaper=new T.Group();handPaper.name='ORDER HANDOFF PAPER';waitress.arms[0].add(handPaper);handPaper.position.set(0,-.49,.08);box(handPaper,'receipt',0,0,0,.13,.21,.012,'cream');handPaper.visible=false;
 const chefPaper=new T.Group();chefPaper.name='CHEF HELD TICKET';chef.arms[0].add(chefPaper);chefPaper.position.set(0,-.49,.08);box(chefPaper,'receipt',0,0,0,.13,.21,.012,'cream');chefPaper.visible=false;
 const broom=new T.Group();broom.name='WAITRESS BROOM';waitress.arms[1].add(broom);broom.position.set(0,-.43,.10);box(broom,'broom handle',0,-.20,0,.035,1.10,.035,'wood');box(broom,'broom bristles',0,-.80,0,.29,.16,.09,'brass');broom.visible=false;
 // R200: personal breaks use the actual staff model and the public doorway.
 const cigarette=new T.Group();cigarette.name='WAITRESS CIGARETTE';waitress.arms[1].add(cigarette);cigarette.position.set(0,-.46,.11);
 box(cigarette,'paper',0,-.055,0,.026,.13,.026,'white');box(cigarette,'filter',0,.025,0,.027,.035,.027,'brass');box(cigarette,'ember',0,-.125,0,.028,.018,.028,new T.MeshBasicMaterial({color:0xe37c47}));cigarette.visible=false;
 const smoke=[];for(let i=0;i<6;i++){const m=new T.Mesh(new T.SphereGeometry(.055,8,6),new T.MeshBasicMaterial({color:0xb8b8b8,transparent:true,opacity:0,depthWrite:false}));m.name='CIGARETTE SMOKE';m.visible=false;root.add(m);smoke.push(m);}
 let nextBreak=120+Math.random()*120,urgentBreak=900+Math.random()*420,breakRetry=0,breakInfo=null,breakCount=0;
 const catLanding=[19.55,-6.25],catRoof=[20.64,2.15,-6.25],broomPoint=[18.65,-9.6];
 const broomRack=new T.Group();broomRack.name='BROOM STORAGE';root.add(broomRack);box(broomRack,'handle',18.65,.85,-10.55,.035,1.35,.035,'wood');box(broomRack,'bristles',18.65,.18,-10.55,.29,.16,.09,'brass');
 function catClear(x,z){return x>=4.2&&x<=73&&z>=-10.65&&z<=21.5&&!lot.solids.some(r=>x>r[0]-.12&&x<r[1]+.12&&z>r[2]-.12&&z<r[3]+.12);}
 let catVisit=null,catRain=false,catAttempt=false,catTryAt=0,nextArcadeCheck=180+Math.random()*180;
 function catFrame(dt,raining,cat){if(!cat)return;if(raining&&!catRain){catAttempt=false;catTryAt=clock+20+Math.random()*90;}catRain=raining;
  if(!catVisit&&raining&&!catAttempt&&clock>=catTryAt){catAttempt=true;if(clock>=(cat.dinerAvoidUntil||0)&&Math.random()<.30){const g=cat.g,p=g.position;const path=guestPath([p.x,p.z],[16,.80]);if(path){catVisit={cat,route:path,phase:'enter',scale:g.scale.clone(),noticed:false};cat.dinerManaged=true;g.visible=true;}}}
  if(!catVisit)return;const v=catVisit,g=v.cat.g,p=g.position;
  if(v.phase==='jump'||v.phase==='jump-down'){const up=v.phase==='jump',u=Math.min(1,(clock-v.jumpAt)/.8),a=up?[catLanding[0],0,catLanding[1]]:catRoof,b=up?catRoof:[catLanding[0],0,catLanding[1]];p.set(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u+.65*Math.sin(Math.PI*u),a[2]+(b[2]-a[2])*u);if(u>=1){if(up){v.phase='nap';v.until=clock+15;g.scale.y=v.scale.y*.64;g.rotation.y=Math.PI/2;v.cat.dinerSleeping=true;g.userData.head.rotation.x=.45;g.userData.tail.rotation.x=.05;}else{g.scale.copy(v.scale);v.phase='exit';v.route=guestPath(catLanding,[16,6.1])||[];}}return;}
  if(v.phase==='nap'){const w=waitress.g.position;if(clock>=v.until&&Math.hypot(w.x-p.x,w.z-p.z)<3.0)v.noticed=true;return;}
  if(v.route.length){const a=v.route[0],dx=a[0]-p.x,dz=a[1]-p.z,d=Math.hypot(dx,dz),step=Math.min(d,dt*(v.phase==='exit'?2.3:1.15));if(d<.01)v.route.shift();else if(catClear(p.x+dx/d*step,p.z+dz/d*step)&&(!(Math.abs(p.x-16)<1.4&&Math.abs(p.z-3.36)<.55)||doorOpen()>=.82)){p.x+=dx/d*step;p.z+=dz/d*step;g.rotation.y=Math.atan2(dx,dz);v.blocked=0;if(d-step<.01)v.route.shift();}else if((v.blocked=(v.blocked||0)+dt)>2){v.blocked=0;const path=guestPath([p.x,p.z],v.route.at(-1));if(path)v.route=path;}return;}
  if(v.phase==='enter'){const path=guestPath([p.x,p.z],catLanding);if(path){v.route=path;v.phase='arcade';}else{v.phase='inside';v.until=clock+12;}}
  else if(v.phase==='arcade'){v.phase='jump';v.jumpAt=clock;}
  else if(v.phase==='exit'){if(p.z<3.7){v.route=guestPath([p.x,p.z],[16,6.1])||[];return;}v.cat.x=p.x;v.cat.z=p.z;v.cat.tx=p.x;v.cat.tz=p.z;v.cat.dinerManaged=false;v.cat.dinerAvoidUntil=clock+900+Math.random()*1800;g.scale.copy(v.scale);catVisit=null;}
 }
 function shooCat(){if(!catVisit||!(catVisit.phase==='nap'&&catVisit.noticed||catVisit.phase==='inside'&&clock>=catVisit.until))return false;if(!walkTo(...broomPoint,'cat-broom'))return false;job={type:'cat'};staffState('cat-fetch');return true;}

 function pose(bot,t,walking,carry){bot.head.rotation.set(0,0,0);bot.g.position.y=0;bot.legs.forEach((m,i)=>m.rotation.x=walking?Math.sin(t*9+i*Math.PI)*.34:0);bot.arms.forEach((m,i)=>{m.scale.set(1,1,1);m.rotation.set(carry?-1.40:walking?Math.sin(t*9+i*Math.PI+Math.PI)*.22:0,0,0);});}
 // Aim the actual articulated arm at a kitchen object. Limit telescoping on this simple robot rig.
 function reach(bot,i,x,y,z){const arm=bot.arms[i],v=bot.g.worldToLocal(new T.Vector3(x,y,z)).sub(arm.position),d=v.length();if(d<.001)return;arm.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),v.normalize());arm.scale.y=Math.max(.65,Math.min(1.70,d/.45));}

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
 const bins=[{x:9.25,z:-10.04,ry:0},{x:20.55,z:-8.5,ry:-Math.PI/2}];
 const stacks=[];
 bins.forEach((b,i)=>{const g=new T.Group();g.position.set(b.x,0,b.z);g.rotation.y=b.ry;g.name='TRASH AND TRAY RETURN '+(i+1);root.add(g);
  box(g,'waste cabinet lower',0,.32,0,.78,.64,.68,'wood');box(g,'burgundy front',0,.34,.351,.70,.58,.045,'burgundy');for(const side of [-1,1])box(g,'upper cabinet side',side*.325,.84,0,.13,.40,.68,'wood');box(g,'recessed bin back',0,.84,-.25,.53,.40,.06,'black');box(g,'bin opening sill',0,.66,.29,.55,.055,.12,'steel');box(g,'bin opening header',0,.99,.29,.55,.10,.12,'wood');box(g,'return shelf',0,1.08,0,.83,.09,.74,'steel');
  sign(g,'return instructions',['TRASH','TRAYS ON TOP'],0,1.38,.36,.83,.48);
  const stack=new T.Group();g.add(stack);stack.position.y=1.13;stacks.push(stack);
  lot.solids.push([b.x-.39,b.x+.39,b.z-.42,b.z+.42]);
 });
 // R176: three decorative, non-interactive arcade cabinets beside the east
 // tray-return station. Their physical footprints participate in normal
 // player and carried-tray collision checks. Fronts face the public aisle.
 const arcade=new T.Group();arcade.name='AUTOMATON DINER — ARCADE NOOK';root.add(arcade);
 const games=[{title:'NEON ORBIT',accent:0x45cad9,z:-7.35,style:0},{title:'ROBOT RALLY',accent:0xffbb54,z:-6.25,style:1},{title:'GHOST MAZE',accent:0xd779f2,z:-5.15,style:2}];
 function arcadeArt(g,game){
  const c=document.createElement('canvas');c.width=256;c.height=224;const ctx=c.getContext('2d');
  const accent='#'+game.accent.toString(16).padStart(6,'0');
  function px(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
  px(0,0,256,224,'#070d1d');
  ctx.fillStyle=accent;ctx.font='bold 17px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('HIGH SCORE 02300',128,16);
  if(game.style===0){
   for(let i=0;i<32;i++)px(12+(i*47)%232,30+(i*31)%155,2+(i%2),2,'#bccdd8');
   for(let row=0;row<3;row++)for(let col=0;col<6;col++){const x=27+col*36,y=48+row*24;px(x,y,18,8,accent);px(x+4,y-4,10,16,accent);px(x+5,y+2,3,3,'#070d1d');px(x+11,y+2,3,3,'#070d1d');}
   px(116,166,24,10,'#fff5b4');px(124,156,8,20,'#fff5b4');px(129,137,2,9,'#f3fcff');
  }else if(game.style===1){
   for(let i=0;i<10;i++){let y=39+i*14,w=24+i*20;px(128-w/2,y,w,14,'#323d49');px(128-w/2,y,4,14,accent);px(128+w/2-4,y,4,14,accent);if(i%2===0)px(126,y,4,8,'#faf1ba');}
   px(109,155,38,23,'#e85443');px(117,148,22,10,'#d7eff2');for(const x of [105,145])px(x,164,6,13,'#030507');px(146,93,15,12,'#57d5cb');
  }else{
   for(let i=0;i<5;i++){let x=22+i*40;px(x,43,27,6,accent);px(x,70,6,30,accent);px(x+18,100,24,6,accent);px(x+12,130,6,36,accent);px(x,177,28,6,accent);}
   for(let i=0;i<12;i++)px(24+i*18,61,3,3,'#ffecb6');for(let i=0;i<12;i++)px(24+i*18,117,3,3,'#ffecb6');
   px(77,106,14,14,'#ffce57');px(87,111,5,4,'#070d1d');px(158,145,16,14,'#f47a9d');px(161,149,4,4,'#fff');px(168,149,4,4,'#fff');
  }
  ctx.fillStyle='#f9ebce';ctx.font='bold 14px monospace';ctx.fillText('ATTRACT MODE',128,205);
  const screen=new T.Mesh(new T.PlaneGeometry(.59,.52),new T.MeshBasicMaterial({map:new T.CanvasTexture(c)}));screen.name='static attract screen';screen.position.set(0,1.39,.353);g.add(screen);
 }
 for(const game of games){
  const g=new T.Group();g.name='ARCADE — '+game.title;g.position.set(20.64,0,game.z);g.rotation.y=-Math.PI/2;arcade.add(g);
  const trim=new T.MeshLambertMaterial({color:game.accent});const glow=new T.MeshBasicMaterial({color:game.accent});
  box(g,'cabinet plinth',0,.055,0,.91,.11,.84,'black');
  box(g,'lower cabinet',0,.53,0,.84,.92,.78,'black');
  box(g,'upper CRT housing',0,1.48,-.045,.84,.99,.69,'dark');
  for(const side of [-1,1]){
   box(g,'painted side panel',side*.435,.98,-.015,.035,1.87,.80,trim);
   box(g,'vertical colored trim',side*.395,1.46,.325,.035,.92,.045,glow);
  }
  box(g,'coin door',0,.53,.397,.30,.34,.026,'steel');box(g,'coin slot',0,.61,.416,.105,.025,.015,'black');box(g,'coin return',0,.47,.416,.105,.045,.015,'black');
  box(g,'CRT bezel',0,1.39,.320,.70,.65,.062,'black');arcadeArt(g,game);
  box(g,'marquee case',0,2.02,.025,.88,.25,.78,'black');
  box(g,'marquee lower light',0,1.89,.426,.78,.024,.025,glow);
  sign(g,'game title',[game.title],0,2.02,.421,.78,.19);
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
 function surfaceIntent(eye,x,z){if(!carried()||!insideDiner({x,z}))return null;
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
 const pass=[12.7,-9.86],counter=[12.7,-3.18],kitchen=[16.2,-12.1],doorIn=[16.2,-11.35],doorOut=[16.2,-9.78];
 waitress.g.position.set(kitchen[0],0,kitchen[1]);chef.g.position.set(12.7,0,CHEF_GRILL);
 let staffBlocked=0,staffReplanAt=0;
 function move(points,next){route=points.map(p=>p.slice());after=next;staffBlocked=0;staffReplanAt=clock;}
 function state(p){phase=p;}
 function staffState(p){staff=p;elapsed=0;}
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

 function request(kind,guest=null,origin=null,carryout=false){if(dinerClosed()||!['burger','soup'].includes(kind)||orderCount()>=8)return false;const id=++orderSeq;pending.push({id,kind,guest,carryout,submitted:false,origin:origin?{seat:origin.seat,group:origin.group}:null});holdUntil=clock+2.5;if(!guest){if(playerVisit)playerVisit.served=true;orderQuestions=0;lastQuestion=-Infinity;notify('WAITRESS · ORDER '+id+' RECEIVED. '+(origin?'I’LL BRING IT TO YOUR SEAT.':'I’LL CALL YOU WHEN IT’S READY.'));}return id;}
 function talk(){if(dinerClosed()){notify('WAITRESS · Sorry, I’m not taking orders until this mess is sorted out.');return;}const list=playerOrders(),origin=observedSeat;conversation({tableService:!!origin,order:kind=>request(kind,null,origin),count:orderCount(),limit:8,ownCount:list.length,summary:orderSummary(),status:orderStatus,summaryNow:orderSummary});}
 function talkTarget(x,z){const g=waitress.g.position;if(!insideDiner({x,z})||Math.hypot(x-g.x,z-g.z)>2.7)return null;
  if(staff==='taking-order'&&job?.type==='visit'&&job.customer==='player')return {text:'F · TALK TO WAITRESS',key:'diner-talk',aim:[[g.x,1.28,g.z]],act:talk};
  if(staff==='idle'&&g.z>-4&&z>=-2.65&&z<=.2)return {text:'F · TALK TO WAITRESS',key:'diner-talk',aim:[[g.x,1.28,g.z]],act:talk};
  // In the public aisle only, allow a nearby customer to ask about orders.
  if(['homeward','clean-walk','clean-pick','visit-walk','taking-order'].includes(staff)&&clear(x,z)&&guestClear(g.x,g.z)&&segmentClear([x,z],[g.x,g.z],false)&&!(job?.type==='visit'&&job.customer!=='player'))return {text:'F · TALK TO WAITRESS',key:'diner-talk',aim:[[g.x,1.28,g.z]],act:talk};return null;}

 function adopt(rec){meal={...rec.meal};order=meal.kind;consumed=Number(!meal.main&&!meal.side&&!meal.sips);renderMeal(tray,meal);tray.position.copy(rec.model.position);tray.rotation.copy(rec.model.rotation);root.remove(rec.model);tray.visible=false;state('carried');}
 function pickup(i){const rec=counterTrays.get(i);if(phase!=='idle'||!rec||rec.locked)return false;adopt(rec);counterTrays.delete(i);if(rec.guest){const v=visitors.find(v=>v.id===rec.guest&&v.orderId===rec.id);if(v){v.orderId=null;if(v.sitting)v.state='waiting-order';else if(!guestRoute(v,v.entry,'to-seat')){v.route=[];v.state='collected';}}}if(rec.type==='ready'){orderQuestions=0;lastQuestion=-Infinity;}notify(rec.type==='ready'?'WAITRESS · ENJOY YOUR MEAL!':'TRAY COLLECTED');return true;}
 function drop(i){if(phase!=='carried'||counterTrays.has(i)||reservedSlot(i))return false;const p=slots[i],model=cloneMeal(meal,'DINER COUNTER LEFT TRAY');place(model,p.x,p.returnOnly?1.165:1.18,p.z,p.ry||0);counterTrays.set(i,{model,meal:{...meal},type:'dirty',since:clock});tray.visible=false;meal=null;order=null;tableSeat=null;state('idle');return true;}
 function stackTray(i){const count=Math.min(5,++returnCount[i]);if(stacks[i].children.length<count)box(stacks[i],'returned empty tray',0,.027+(count-1)*.045,0,.65,.045,.42,'burgundy');}
 function returnTray(i){if(phase!=='carried')return false;tray.visible=false;order=null;meal=null;tableSeat=null;state('idle');stackTray(i);notify('TRASH DISPOSED · TRAY RETURNED');return true;}
 // Staff route planning uses a clearance corridor rather than walking each grid cell.
 function clear(x,z){return x>4.25&&x<21.15&&z>-10.55&&z<2.95&&!lot.solids.some(r=>x>r[0]-.24&&x<r[1]+.24&&z>r[2]-.24&&z<r[3]+.24);}
 function staffSegment(a,b){if(!clear(...a)||!clear(...b))return false;
  // Slab intersection with the expanded furniture footprints: never shortcut through a solid.
  for(const r of lot.solids){let lo=0,hi=1;for(let i=0;i<2;i++){const d=b[i]-a[i],mn=r[i*2]-.24,mx=r[i*2+1]+.24;if(Math.abs(d)<1e-9){if(a[i]<mn||a[i]>mx){lo=2;break;}}else{let t0=(mn-a[i])/d,t1=(mx-a[i])/d;if(t0>t1)[t0,t1]=[t1,t0];lo=Math.max(lo,t0);hi=Math.min(hi,t1);if(lo>hi)break;}}if(lo<=hi)return false;}return true;}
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
 function handoffNeeded(){return !collectingDeferred&&!unposted.length&&pending.some(freshTicket)&&(!cooking||!cooking.ready)&&(!!cooking||!pending[0]?.deferred);}
 function dispatchHandoff(){if(!handoffNeeded()||conversationOpen()||clock<holdUntil)return false;if(!walkTo(...pass,'handoff-at'))return false;job={type:'handoff',ids:pending.filter(freshTicket).map(r=>r.id),talk:0,mode:null};staffState('handoff-walk');return true;}
 function goHome(){if(handoffNeeded()&&clear(waitress.g.position.x,waitress.g.position.z)){if(!dispatchHandoff()){route=[];staffState('idle');}return;}if(walkTo(...counter,'home'))staffState('homeward');else staffState('home-blocked');}
 function goOut(){move([doorIn,doorOut,pass,[12.7,-7.7],counter],'home');}goOut();
 function dirtyTables(seat){return [...parked].filter(([id,r])=>id!==seat?.seat.id&&!seating?.occupied(id)&&!r.locked&&clock-r.since>=(r.type==='ready-table'?600:8));}
 function cleanCounter(i,r){const p=slots[i];if(!walkTo(p.staffX??p.x,p.returnOnly?p.z:-3.35,'clean-at'))return false;r.locked=true;job={type:'clean-counter',id:i,rec:r};staffState('clean-walk');return true;}
 function cleanTable(id,r){const s=r.seat,g=r.group;const pt=g.id==='window-counter'?[s.x,.95]:[8.75,g.centreZ-10.8];if(!walkTo(...pt,'clean-at'))return false;r.locked=true;job={type:'clean-table',id,rec:r};staffState('clean-walk');return true;}
 function startCooking(){if(cooking||collectingDeferred||unposted.length||job?.type==='order'||job?.type==='handoff'||!pending.length||!pending[0].submitted||Math.abs(chef.g.position.z-CHEF_GRILL)>.005)return;const slot=freeSlot();if(slot<0)return;const req=pending.shift(),m={kind:req.kind,main:req.kind==='burger'?3:1,side:req.kind==='burger'?2:1,sips:3,orderedBy:req.guest||'player',orderId:req.id};const model=cloneMeal(m,'DINER ORDER '+req.id);model.visible=false;cooking={type:'order',slot,id:req.id,kind:req.kind,guest:req.guest,carryout:req.carryout,origin:req.origin,meal:m,model,prep:0,step:0,stepTime:0,ready:false};}
 function visitCandidate(seat){const list=visitors.filter(v=>v.state==='waiting-order'&&v.sitting).map(v=>({customer:v.id,arrival:v.arrival,seat:v.seat,group:v.group,visitor:v}));if(playerVisit&&!playerVisit.served&&seat&&clock>=playerVisit.retry&&orderCount()<8)list.push({customer:'player',arrival:playerVisit.arrival,seat:seat.seat,group:seat.group,session:playerVisit});const arriving=visitors.filter(v=>v.state==='to-seat'&&v.arrival!==null).reduce((a,v)=>Math.min(a,v.arrival),Infinity);return list.filter(v=>v.arrival<arriving).sort((a,b)=>a.arrival-b.arrival);}
 function visitValid(j,seat){return j.customer==='player'?playerVisit===j.session&&!j.session.served&&seat?.seat.id===j.seat.id:j.visitor.state==='waiting-order'&&j.visitor.sitting&&visitors.includes(j.visitor);}
 const breakEntry=[16,2.35];
 function beginBreak(forced,frustrated=false){
  if(clock<breakRetry)return false;
  const inside=pathTo(...breakEntry);if(!inside){breakRetry=clock+30;return false;}
  // Stay beside the entrance, not in the walking lane of the double doors.
  const available=availableShelters().filter(s=>s.id.startsWith('awning-'));
  const candidates=wasRain?[...available,...awningSlots.filter(s=>!available.includes(s)&&slotOwner(s)).sort((a,b)=>b.at[0]-a.at[0])]:[[18.35,4.55],[13.9,4.6],[18.6,5.25],[13.8,5.35]].map(at=>({at,id:null}));
  for(const candidate of candidates){const spot=candidate.at,victim=slotOwner(candidate);if(!guestClear(...spot,true)||!clear(...breakEntry))continue;let bodies=navigationBodies(waitress.g);if(victim){const p=victim.w.g.position;bodies=bodies.filter(([x,z])=>Math.hypot(x-p.x,z-p.z)>.001);}
   if(!bodySegment(spot,spot,bodies))continue;const out=guestPath(breakEntry,spot,bodies),back=guestPath(spot,breakEntry);if(!out||!back)continue;
   breakInfo={forced,frustrated,spot,reservedSlot:candidate.id,victim,out,back,started:null,ends:null,gossipAt:0,partner:null,partnerUntil:0,replyAt:0,gossipCount:0};if(victim){rainPlan(victim.w,'shoo-wait',null);breakInfo.shooed=true;}move(inside,'break-door');staffState('break-walk');return true;}
  breakRetry=clock+30;return false;
 }
 function finishBreak(){cigarette.visible=false;smoke.forEach(m=>m.visible=false);breakInfo.partner=null;move(breakInfo.back,'break-inside');staffState('break-return');}
 function breakSocial(){const b=breakInfo,g=waitress.g.position;if(b.partner&&b.replyAt&&clock>=b.replyAt){const w=b.partner,p=w.g.position;b.replyAt=0;if(w.g.visible&&!w.g.userData.dinerVisit&&Math.hypot(p.x-g.x,p.z-g.z)<3){const replies=['Oh, you know how people talk.','I heard something about that!','We should catch up later.','Never a dull moment around here.'];gossip(replies[Math.floor(Math.random()*replies.length)],p.x,p.z,w.g.userData.residentId||'NEIGHBOR');}}
  if(clock<b.gossipAt)return;b.gossipAt=clock+18+Math.random()*27;
  const near=guestCandidates().filter(w=>w.g.visible&&!w.g.userData.dinerVisit&&w.g.position.z>3.7&&Math.hypot(w.g.position.x-g.x,w.g.position.z-g.z)<3.0&&segmentClear([g.x,g.z],[w.g.position.x,w.g.position.z],false)).sort((a,b)=>a===b?0:Math.hypot(a.g.position.x-g.x,a.g.position.z-g.z)-Math.hypot(b.g.position.x-g.x,b.g.position.z-g.z));
  if(!near.length)return;const w=near[0],p=w.g.position;b.partner=w;b.partnerUntil=clock+7;b.replyAt=clock+3;b.gossipCount++;w.wait=Math.max(w.wait||0,7);w.g.rotation.y=Math.atan2(g.x-p.x,g.z-p.z);face(waitress,p.x,p.z);
  const lines=['Did you hear who was at the club last night?','The kitchen has been busy today.','Have you seen the new jukebox?','I needed a little fresh air.'];gossip(lines[Math.floor(Math.random()*lines.length)],g.x,g.z);
 }
 function breakPose(){const b=breakInfo,t=clock-b.started,cycle=t%12;const raised=cycle<2.8;waitress.arms[1].rotation.x=raised?-2.25:-.35;waitress.arms[0].rotation.x=b.partner&&clock<b.partnerUntil?-.4+Math.sin(t*3)*.22:0;
  if(b.partner&&clock>=b.partnerUntil){b.partner=null;face(waitress,b.spot[0],b.spot[1]+1);}
  // Small rising puffs at the hand/mouth, no persistent smoke in the diner.
  const origin=cigarette.getWorldPosition(new T.Vector3());root.worldToLocal(origin);
  smoke.forEach((m,i)=>{const age=(cycle-2.2-i*.23);m.visible=age>=0&&age<2.0;if(m.visible){m.position.set(origin.x+age*.12,origin.y+age*.27+i*.015,origin.z+age*.09);m.scale.setScalar(1+age*1.1);m.material.opacity=.25*(1-age/2);}});
 }
 function schedule(seat){if(clock<holdUntil||conversationOpen())return;if(incidentSchedule())return;
  if(!incident&&stress>=3&&clock>=stressBreakAt&&(!wasRain||!stressRainTaken)&&beginBreak(true,true)){stress=0;stressBreakAt=clock+1200;if(wasRain)stressRainTaken=true;takeoutStats.stressBreaks++;notify("WAITRESS · I NEED A MINUTE. I’LL BE BACK.");return;}
  if(carryoutSchedule())return;
  // Only interrupt at a job boundary, never while carrying food or taking an order.
  if(!incident&&clock>=urgentBreak&&beginBreak(true))return;
  if(clock>=nextBreak&&!playerVisit&&!visitors.length&&!takeouts.length&&!incoming&&!pending.length&&!cooking&&![...counterTrays.values()].some(r=>r.type==='ready'||r.type==='dirty')&&!dirtyTables(seat).length&&!catVisit&&beginBreak(false))return;
  for(const [i,r] of counterTrays)if(r.type==='dirty'&&!r.locked&&clock-r.since>=6&&cleanCounter(i,r))return;
  if(cooking&&cooking.ready){if(walkTo(...pass,'waiting-pass')){job=cooking;cooking=null;staffState('walking-pass');return;}}
  if(dispatchHandoff())return;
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
  const s=dest.seat,p=tablePose(s,dest.group);face(waitress,p.x,p.z);place(job.model,p.x,p.y,p.z,p.ry);
  const rec={model:job.model,meal:job.meal,type:'ready-table',id:job.id,guest:job.guest,seatId:s.id,seat:s,group:dest.group,since:clock};
  const v=job.guest?visitors.find(v=>v.id===job.guest&&v.orderId===job.id&&v.sitting&&v.seat.id===s.id):null;
  if(v){rec.type='dirty';v.food=rec;v.eatAt=clock;v.state='eating';}else parked.set(s.id,rec);
  if(!job.guest)notify('WAITRESS · ORDER '+job.id+' IS AT YOUR '+(dest.group.id==='window-counter'?'SEAT':'TABLE')+'. ENJOY YOUR MEAL!');
  job=null;goHome();
 }
 function finishRoute(seat){if(after==='break-door'){if(breakInfo.victim?.kind==='shoo-wait'){staffState('break-shoo');face(waitress,breakInfo.spot[0],breakInfo.spot[1]);notify('WAITRESS · MAKE ROOM, I NEED A SMOKE.');}else{move(breakInfo.out,'break-outside');staffState('break-cross');}}
  else if(after==='break-outside'){breakInfo.started=clock;breakInfo.ends=clock+180;breakInfo.gossipAt=clock+5;breakCount++;staffState('smoking');cigarette.visible=true;face(waitress,breakInfo.spot[0],breakInfo.spot[1]+1);}
  else if(after==='break-inside'){breakInfo=null;nextBreak=clock+360+Math.random()*240;urgentBreak=clock+900+Math.random()*420;goHome();}
  else if(after==='home'){staffState('idle');waitress.g.rotation.y=0;}
  else if(after==='visit-at'){if(!visitValid(job,seat)){job=null;goHome();return;}face(waitress,job.seat.x,job.seat.z);staffState('taking-order');if(job.customer==='player')notify('WAITRESS · HELLO! WHAT CAN I GET YOU TODAY?');}
  else if(after==='arcade-check'){staffState('idle');if(!shooCat())goHome();}
  else if(after==='takeout-phone'){staffState('takeout-call');face(waitress,17.65,-10.62);}
  else if(after==='carryout-ready'){const r=takeouts.find(r=>r.orderId===job.id);if(!r)throw Error('Missing carryout record');root.remove(job.model);r.bag=makeBag(r.id);place(r.bag,15.56,1.19,-7.91+(r.index%2)*.34);r.ready=true;takeoutStats.ready++;job=null;staffState('idle');ding();}
  else if(after==='takeout-serve'){staffState('takeout-serve');face(waitress,...registerGuest);}
  else if(after==='police-phone'){staffState('phone-call');face(waitress,17.65,-10.62);}
  else if(after==='fight-sweep'){staffState('fight-sweeping');}
  else if(after==='return-broom'){staffState('return-broom-at');face(waitress,18.65,-10.55);}
  else if(after==='cat-broom'){staffState('cat-broom');face(waitress,18.65,-10.55);}
  else if(after==='cat-at'){staffState('cat-shoo');if(catVisit)face(waitress,catVisit.cat.g.position.x,catVisit.cat.g.position.z);notify('WAITRESS · Shoo! Out you go!');}
  else if(after==='handoff-at'){staffState('handoff-call');face(waitress,12.7,CHEF_GRILL);}
  else if(after==='waiting-pass'){staffState('waiting-pass');face(waitress,12.7,-10.85);}
  else if(after==='ready-table'){staffState('serving-table');face(waitress,job.delivery.seat.x,tablePose(job.delivery.seat,job.delivery.group).z);}
  else if(after==='ready-counter'){if(job.origin&&deliverySeat(job,seat)&&!job.counterFallback){job.counterFallback=true;const dest=deliverySeat(job,seat);if(walkTo(...seatApproach(dest.seat,dest.group),'ready-table')){job.delivery=dest;return;}}const p=slots[job.slot];place(job.model,p.x,1.18,p.z);counterTrays.set(job.slot,{model:job.model,meal:job.meal,type:'ready',id:job.id,guest:job.guest});notify('WAITRESS · ORDER '+job.id+' IS UP!'+(job.guest?'':' COLLECT YOUR TRAY AT THE COUNTER.'));ding();job=null;staffState('idle');holdUntil=clock+1.5;waitress.g.rotation.y=0;}
  else if(after==='clean-at'){if(job.type==='clean-table'&&(seat?.seat.id===job.id||seating?.occupied(job.id))){job.rec.locked=false;job=null;goHome();return;}face(waitress,job.rec.model.position.x,job.rec.model.position.z);staffState('clean-pick');}
  else if(after==='clean-bin'){root.remove(job.rec.model);stackTray(job.bin);const table=job.type==='clean-table';if(!table)cleanedCounter++;else cleanedTables++;job=null;
   // Continue an established cleaning round from the bin, rather than walking
   // back behind the horseshoe after each table. New counter mess or orders interrupt it.
   if(table&&round&&!pending.length&&!cooking&&!visitCandidate(seat).length&&![...counterTrays.values()].some(r=>r.type==='dirty')){for(const [id,r] of dirtyTables(seat))if(cleanTable(id,r))return;}goHome();}}
 function frame(dt,active,camera,seat,thirdPose,realDt=dt){clock+=realDt;elapsed+=dt;observePlayer(active,thirdPose);observedSeat=active?seat:null;if(active)socialFrame(seat);carryoutFrame(dt);hotelTrafficFrame(dt);let walking=false;
  if(route.length){const g=waitress.g.position;let budget=dt*(staff==='phone-walk'?2.8:1.65),heading=null;while(route.length&&budget>0){const p=route[0],dx=p[0]-g.x,dz=p[1]-g.z,d=Math.hypot(dx,dz);if(d<1e-6){route.shift();continue;}const step=Math.min(d,budget),nx=g.x+dx/d*step,nz=g.z+dz/d*step;if(!actorStep(waitress.g,g.x,g.z,nx,nz)){staffBlocked+=dt;if(staffBlocked>=1.2&&clock>=staffReplanAt){staffReplanAt=clock+2;const alt=['handoff-at','waiting-pass'].includes(after)?planPass():guestPath([g.x,g.z],route.at(-1),navigationBodies(waitress.g));if(alt)route=alt;}break;}staffBlocked=0;if((staff==='break-cross'||staff==='break-return')&&(!guestClear(nx,nz)||((Math.abs(nx-16)<1.4&&Math.abs(nz-3.36)<.55)&&doorOpen()<.82)))break;heading=Math.atan2(dx,dz);walking=true;g.x=nx;g.z=nz;budget-=step;if(d-step<1e-6){g.x=p[0];g.z=p[1];route.shift();}}
   if(heading!==null){const yaw=waitress.g.rotation.y,delta=Math.atan2(Math.sin(heading-yaw),Math.cos(heading-yaw));waitress.g.rotation.y=yaw+delta*(1-Math.exp(-dt*12));}
   if(!route.length)finishRoute(seat);}
  const g=waitress.g.position,nearDoor=Math.abs(g.x-16.2)<.75&&Math.abs(g.z+10.7)<1.50;
  doorAngle=Math.max(0,Math.min(1,doorAngle+(nearDoor?1:-1)*dt*4));door.rotation.y=-doorAngle*Math.PI/2;
  if(staff==='home-blocked'&&elapsed>3)goHome();
  if(staff==='delivery-blocked'&&elapsed>3)routeDelivery(observedSeat);
  if(staff==='serving-table'&&elapsed>=.65)deliverTable(observedSeat);
  startCooking();
  if(staff==='idle')schedule(seat);
  if((staff==='break-cross'||staff==='break-walk')&&elapsed>45){const p=waitress.g.position;if(insideDiner(p)){breakInfo=null;route=[];breakRetry=clock+60;goHome();}else{const back=guestPath([p.x,p.z],breakEntry,navigationBodies(waitress.g));if(back){move(back,'break-inside');staffState('break-return');}}}
  if(staff==='break-shoo'&&elapsed>=2){shooShelter(breakInfo.victim);move(breakInfo.out,'break-outside');staffState('break-cross');}
  if(staff==='smoking'){if(clock>=breakInfo.ends||fightActive()||(wasRain&&!breakInfo.reservedSlot))finishBreak();else breakSocial();}
  if(staff==='taking-order'){
   if(job.customer==='player'){if(!conversationOpen()&&(!visitValid(job,seat)||elapsed>=25)){if(job.session)job.session.retry=clock+60;job=null;goHome();}}
   else if(!visitValid(job,seat)){job=null;goHome();}else if(elapsed>=2){const id=request(job.visitor.kind,job.customer,{seat:job.seat,group:job.group});if(id){job.visitor.orderId=id;job.visitor.state='waiting';}job=null;goHome();}
  }
  const preparing=cooking||(job?.type==='order'&&['walking-pass','waiting-pass'].includes(staff)?job:null);
  const chefAtGrill=Math.abs(chef.g.position.z-CHEF_GRILL)<.005&&Math.abs(chef.g.position.x-12.7)<.005;
  function chefWalk(target,x=12.7,carry=false){const p=chef.g.position,dx=x-p.x,dz=target-p.z,d=Math.hypot(dx,dz);if(d>.005){const step=Math.min(d,dt*1.35);const nx=p.x+dx/d*step,nz=p.z+dz/d*step;if(actorStep(chef.g,p.x,p.z,nx,nz)){chef.g.rotation.y=Math.atan2(dx,dz);p.x=nx;p.z=nz;}}pose(chef,clock,d>.005,carry);return Math.hypot(x-p.x,target-p.z)<.005;}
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
  if(job?.type==='handoff'&&staff==='handoff-call'){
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
  else if(!preparing&&pending[0]?.deferred&&job?.type!=='handoff'){
   // Drain the inbox only between meals. Collect in original order; no duplicate orders.
   collectingDeferred=true;chefTask='collecting deferred tickets';
   if(chefWalk(CHEF_PASS,11.76)){face(chef,11.48,-10.85);pose(chef,clock,false,false);reach(chef,0,11.48,1.25,-10.85);collectTime+=realDt;if(collectTime>=1.8){for(const r of pending)if(r.deferred)collectTicket(r);chefPaper.visible=true;collectTime=0;collectingDeferred=false;ticketPosting=0;}}
  }else if(preparing&&preparing.ready){
   const p=preparing; p.finish??=0;
   if(p.finish<1.2){chefTask='removing ticket';const ticket=tickets.get(p.id),x=ticket?ticketX(ticket.userData.slot):p.ticketX??12.7;p.ticketX=x;if(chefWalk(CHEF_GRILL,x)){chef.g.rotation.y=Math.PI;pose(chef,clock,false,false);reach(chef,0,x,1.60,-14.565);p.finish+=realDt;chefPaper.visible=p.finish>.55;if(p.finish>.55)removeTicket(p.id);}}
   else if(p.finish<3.5){chefTask='plating';if(!chefAtGrill)chefWalk(CHEF_GRILL);else{chef.g.rotation.y=Math.PI;pose(chef,clock,false,false);p.finish+=realDt;reach(chef,0,12.9,1.23,-14.58);reach(chef,1,12.45,1.23,-14.58);p.model.visible=true;place(p.model,12.7,1.12,-14.62,Math.PI);renderMeal(p.model,{...p.meal,main:p.finish>=1.95?p.meal.main:0,side:p.finish>=2.60?p.meal.side:0,sips:p.finish>=3.10?p.meal.sips:0});p.model.getObjectByName('meal-drink').visible=p.finish>=3.10;p.model.getObjectByName('meal-soup').visible=p.meal.kind==='soup'&&p.finish>=1.95;}}
   else if(!p.atPass){chefTask='carrying tray';p.model.visible=true;renderMeal(p.model,p.meal);p.model.getObjectByName('meal-drink').visible=true;const arrived=chefWalk(CHEF_PASS,12.7,true);place(p.model,12.7,1.02,chef.g.position.z+.37);if(arrived){p.atPass=true;p.shelfAt=clock;}}
   else{chefTask='meal at pass';p.model.visible=true;const u=Math.min(1,(clock-p.shelfAt)/.7);place(p.model,12.7,1.02+.22*u,-11.05+.20*u);chef.g.rotation.y=0;pose(chef,clock,false,u<1);if(u>=1){chefTask='awaiting pickup';if(preparing===job&&staff==='waiting-pass'&&elapsed>.3){staffState('pass-ready');place(p.model,12.7,1.24,-10.85);}}}
  }else if(preparing&&preparing.loaded&&preparing.prep>=30&&!preparing.tuned&&['grilling','soup'].includes(recipes[preparing.kind][preparing.step]?.task)){
   chefTask='radio while cooking';if(chefWalk(CHEF_GRILL,10.74)){face(chef,10.48,-14.57);pose(chef,clock,false,false);reach(chef,0,10.56+.025*Math.sin(clock*6),1.385,-14.385);needle.position.x=.11*Math.sin(clock*3);chef.head.rotation.z=.10*Math.sin(clock*4);preparing.tuneTime=(preparing.tuneTime||0)+realDt;if(preparing.tuneTime>=3)preparing.tuned=true;}
  }else if(preparing){workRecipe(preparing);}
  else if(!chefAtGrill&&(pending.length||job?.type==='handoff')){chefTask='returning';chefWalk(CHEF_GRILL);}
  else if(fightActive()){chefTask='alarmed by food fight';face(chef,12.7,-10.85);pose(chef,clock,false,false);}else idleChef();
  showRecipe(preparing);
  if(staff==='takeout-call'&&elapsed>=6){receiver.visible=true;heldReceiver.visible=false;const c=job.call;if(!dinerClosed()){const id=request(c.kind,c.id,null,true);if(id){c.orderId=id;c.acceptedAt=clock;c.pickupAt=clock+180;c.arriveAt=clock+(c.human?35:145);c.state='scheduled';takeouts.push(c);takeoutStats.accepted++;notify('WAITRESS · CARRYOUT ORDER '+id+' RECEIVED.');}else takeoutStats.missed++;}else takeoutStats.missed++;job=null;staffState('idle');}
  if(staff==='takeout-serve'&&elapsed>=3){const r=job.rec;if(r.ready&&r.state==='waiting'){r.state='depart';r.bag.visible=true;takeoutStats.pickedUp++;takeoutStats.lastPickupAge=clock-r.acceptedAt;takeoutStats[r.human?'humanPickups':'botPickups']++;notify('WAITRESS · CARRYOUT ORDER '+r.orderId+'. THANK YOU!');}job=null;staffState('idle');}
  if(staff==='phone-call'&&elapsed>5){if(incident){incident.callAt=clock;incidentStats.calls++;notify('WAITRESS · POLICE ARE ON THEIR WAY!');}receiver.visible=true;heldReceiver.visible=false;job=null;staffState('idle');}
  if(staff==='fight-sweeping'&&elapsed>2){if(incident){for(const m of incident.litter.slice())if(m.position.distanceTo(job.mesh.position)<.8){root.remove(m);incident.litter.splice(incident.litter.indexOf(m),1);incidentStats.swept++;}}broom.visible=false;broomRack.visible=true;job=null;staffState('idle');}
  if(staff==='cat-broom'&&elapsed>1){const v=catVisit;if(v&&walkTo(...(v.phase==='nap'?catLanding:[v.cat.g.position.x,v.cat.g.position.z-.65]),'cat-at')){broom.visible=true;broomRack.visible=false;staffState('cat-walk');}else{job=null;goHome();}}
  if(staff==='cat-shoo'&&elapsed>3){if(catVisit){const v=catVisit,p=v.cat.g.position;if(v.phase==='nap'){v.phase='jump-down';v.jumpAt=clock;v.cat.dinerSleeping=false;v.cat.g.userData.head.rotation.x=0;v.cat.g.scale.copy(v.scale);}else{const path=guestPath([p.x,p.z],[16,6.1]);if(path){v.route=path;v.phase='exit';}}}if(walkTo(...broomPoint,'return-broom'))staffState('return-broom');else{broom.visible=false;broomRack.visible=true;job=null;goHome();}}
  if(staff==='return-broom-at'&&elapsed>1){broom.visible=false;broomRack.visible=true;job=null;goHome();}
  if(staff==='clean-pick'&&elapsed>1){if(job.type==='clean-table'&&(seat?.seat.id===job.id||seating?.occupied(job.id))){job.rec.locked=false;job=null;goHome();}else{const i=0;if(walkTo(9.25,-8.8,'clean-bin')){job.bin=i;if(job.type==='clean-counter')counterTrays.delete(job.id);else parked.delete(job.id);staffState('clean-carry');}else{job.rec.locked=false;job=null;goHome();}}}
  pose(waitress,clock,walking,staff==='delivering'||staff==='serving-table'||staff==='delivery-blocked'||staff==='clean-carry');
  if(staff==='handoff-walk')handPaper.visible=true;
  if(staff==='pass-ready'&&job?.model){face(waitress,12.7,-10.85);const p=job.model.position;reach(waitress,0,p.x+.23,p.y+.02,p.z);reach(waitress,1,p.x-.23,p.y+.02,p.z);}
  if(staff==='handoff-call'){face(waitress,chef.g.position.x,chef.g.position.z);waitress.arms[0].rotation.x=-1.85+Math.sin(clock*4)*.32;waitress.head.rotation.x=.08*Math.sin(clock*3);}
  if(['handoff-refuse','handoff-argue'].includes(staff)&&job?.type==='handoff'){
   const t=job.talk,arguing=staff==='handoff-argue';face(waitress,chef.g.position.x,chef.g.position.z);waitress.head.rotation.y=-.44*Math.sin(t*5.5);waitress.head.rotation.x=-.06;
   waitress.arms[1].rotation.x=-1.05+.5*Math.sin(t*5.3+Math.PI);waitress.arms[1].rotation.z=.46+.16*Math.sin(t*4.1);
   if(t>=(arguing?6.1:2.5))reach(waitress,0,11.48,1.245,-10.85);else if(arguing&&t>1.3)reach(waitress,0,12.7,1.42,-10.72);else waitress.arms[0].rotation.x=-1.4+.22*Math.sin(t*5);
  }
  if(staff==='handoff-talk'&&job?.type==='handoff'){waitress.arms[0].rotation.x=job.talk>=HANDOFF_BASE+HANDOFF_PER_MEAL*job.ids.length-1.6?-1.35:-.48-Math.sin(job.talk*3+Math.PI)*.25;waitress.head.rotation.x=.13*Math.sin(job.talk*2.7+Math.PI);waitress.head.rotation.y=.10*Math.sin(job.talk*1.8);}
  if(staff==='break-shoo'){waitress.arms[0].rotation.x=-1.25+.28*Math.sin(clock*9);waitress.arms[0].rotation.z=.62*Math.sin(clock*8);waitress.head.rotation.y=.27*Math.sin(clock*8);}
  if(staff==='smoking')breakPose();
  if(staff==='cat-shoo'){waitress.arms[1].rotation.x=(catVisit?.phase==='nap'?-2.45:-1.1)+Math.sin(clock*5)*.30;waitress.arms[1].rotation.z=.40*Math.sin(clock*5);}
  if(staff==='takeout-serve'&&job?.rec){const r=job.rec;waitress.head.rotation.x=.12*Math.sin(elapsed*3);reach(waitress,0,15.56,1.38,-7.91+(r.index%2)*.34);}
  if(staff==='phone-call'||staff==='takeout-call'){if(elapsed<.65)reach(waitress,0,17.49,1.55,-10.56);else{receiver.visible=false;heldReceiver.visible=true;waitress.arms[0].rotation.x=-2.55;waitress.arms[0].rotation.z=-.42;}waitress.head.rotation.y=.35*Math.sin(clock*4);}
  if(staff==='fight-sweeping'){waitress.arms[1].rotation.x=-.55;waitress.arms[1].rotation.z=.45*Math.sin(clock*6);}
  if(fightActive()&&staff==='idle'){waitress.head.rotation.y=.4*Math.sin(clock*4);waitress.arms[0].rotation.x=-1+.5*Math.sin(clock*6);}
  if(fightActive()&&!preparing){chef.head.rotation.y=.4*Math.sin(clock*4);chef.arms[0].rotation.x=-1.4+.5*Math.sin(clock*6);}
  if(staff==='cat-broom'||staff==='return-broom-at')reach(waitress,1,18.65,1.05,-10.55);
  if(staff==='clean-pick'){waitress.arms.forEach(a=>a.rotation.x=-1.05);}
  if(staff==='delivering'||staff==='serving-table'||staff==='delivery-blocked'||staff==='clean-carry'){const p=new T.Vector3(0,1.02,.37).applyQuaternion(waitress.g.quaternion).add(g);place(staff!=='clean-carry'?job.model:job.rec.model,p.x,p.y,p.z,waitress.g.rotation.y);}
  if(phase==='carried'){tray.visible=false;if(active){const p=thirdPose||{x:camera.position.x,z:camera.position.z,yaw:camera.rotation.y};const held=carryPose(p.x,p.z,p.yaw);if(held){placeTray(held.x,1.04,held.z,held.yaw);tray.visible=true;}}}else if(phase==='table')tray.visible=true;
 }
 // R174: level tray held in front of the player, never camera-pitched through furniture.
 // Conservative rectangular clearance uses the same collision inventory as walking.
 function overlap(x,z,yaw){const a=Math.abs(Math.cos(yaw))*.33+Math.abs(Math.sin(yaw))*.215+.012,b=Math.abs(Math.sin(yaw))*.33+Math.abs(Math.cos(yaw))*.215+.012;let score=0;
  for(const r of lot.solids){const w=Math.min(x+a,r[1])-Math.max(x-a,r[0]),d=Math.min(z+b,r[3])-Math.max(z-b,r[2]);if(w>0&&d>0)score+=w*d;}return score;}
 function candidate(x,z,yaw,d,side=0){return {x:x-Math.sin(yaw)*d+Math.cos(yaw)*side,z:z-Math.cos(yaw)*d-Math.sin(yaw)*side,yaw};}
 function carryPose(x,z,yaw){for(const d of [.65,.52,.39,.26,.13,0])for(const side of [0,.12,-.12,.24,-.24]){const p=candidate(x,z,yaw,d,side);if(overlap(p.x,p.z,yaw)<1e-8)return p;}
  // When looking into a very tight corner, a tray may be held close to the body
  // rather than intersecting the counter. Never render an intersecting pose.
  for(const angle of [0,Math.PI/2])for(const dx of [0,.12,-.12])for(const dz of [0,.12,-.12])if(overlap(x+dx,z+dz,angle)<1e-8)return {x:x+dx,z:z+dz,yaw:angle};return null;}
 function allowsStep(x,z,nx,nz,yaw){if(phase!=='carried')return true;const a=candidate(x,z,yaw,.65),b=candidate(nx,nz,yaw,.65),before=overlap(a.x,a.z,yaw),after=overlap(b.x,b.z,yaw);return after<=before+1e-8&&!!carryPose(nx,nz,yaw);}
 function renderMeal(model,m){for(let i=1;i<=3;i++)model.getObjectByName('burger-stage-'+i).visible=i===m.main;model.getObjectByName('meal-fries').children.forEach((f,i)=>f.visible=i<m.side*3);model.getObjectByName('meal-burger').visible=m.kind==='burger'&&!!m.main;model.getObjectByName('meal-fries').visible=m.kind==='burger'&&!!m.side;model.getObjectByName('meal-soup').visible=m.kind==='soup';model.getObjectByName('soup').visible=!!m.main;model.getObjectByName('meal-toast').visible=m.kind==='soup'&&!!m.side;for(let i=0;i<3;i++)model.getObjectByName('sip-'+i).visible=i<m.sips;}
 function canSeat(s){return phase!=='carried'||!parked.has(s.id);}
 function dropTable(s,g){if(!carried()||!freeTable(s))return false;const p=tablePose(s,g),model=cloneMeal(meal,'DINER LEFT TRAY '+s.id);place(model,p.x,p.y,p.z,p.ry);parked.set(s.id,{model,meal:{...meal},seatId:s.id,seat:s,group:g,since:clock});tray.visible=false;meal=null;order=null;tableSeat=null;state('idle');return true;}
 function sit(seat){observedSeat=seat;if(phase!=='carried'||!canSeat(seat.seat))return false;const s=seat.seat,w=seat.group.id==='window-counter',cz=seat.group.centreZ-10.8;placeTray(s.x,w?1.160:.900,w?2.625:cz+Math.sign(s.z-cz)*.218,s.yaw);tray.visible=true;tableSeat=s.id;state('table');return true;}
 function leave(seat){observedSeat=null;if(phase!=='table'||tableSeat!==seat.seat.id)return false;const model=tray.clone(true);model.name='DINER LEFT TRAY '+tableSeat;model.visible=true;root.add(model);parked.set(tableSeat,{model,meal:{...meal},seatId:tableSeat,seat:seat.seat,group:seat.group,since:clock});tray.visible=false;meal=null;order=null;tableSeat=null;state('idle');return true;}
 function reclaim(id){const rec=parked.get(id);if(!rec||rec.locked||phase!=='idle')return false;adopt(rec);parked.delete(id);notify('TRAY COLLECTED');return true;}
 function takeGuest(v){if(phase!=='idle'||!v.food||!v.sitting)return false;stopGuestMeal(v);adopt(v.food);v.food=null;v.state='finished';if(v.party?.rowdy)rowdyPlan=null;notify('TRAY COLLECTED');return true;}
 function foodTargets(rec,valid,key){if(!rec||rec.locked)return [];const {model,meal:m}=rec;const out=[];
  function item(k,label,xyz){const group=model.getObjectByName(mealPart(m,k));const p=group.localToWorld(new T.Vector3(...xyz));if(k==='side'&&m.kind==='burger'){const f=group.children.find(f=>f.visible);if(f)p.copy(f.getWorldPosition(new T.Vector3()));}out.push({text:'F · '+label,key:'diner-eat-'+key+'-'+k,aim:[[p.x,p.y,p.z]],act(){if(!valid()||!m[k])return false;const v=visitors.find(v=>v.food===rec);if(v?.gesture?.key===k)stopGuestMeal(v);m[k]--;if(rec.type==='ready-table'){rec.type='dirty';rec.since=clock;}renderMeal(model,m);if(model===tray)consumed=Number(!m.main&&!m.side&&!m.sips);return true;}});}
  if(m.main)item('main',m.kind==='burger'?'TAKE A BITE OF BURGER ('+m.main+' LEFT)':'EAT SOUP',[-.13,.16,0]);if(m.side)item('side',m.kind==='burger'?'EAT SOME FRIES ('+m.side+' LEFT)':'EAT TOAST',[.11,.12,-.045]);if(m.sips)item('sips','SIP DRINK ('+m.sips+' LEFT)',[.23,.20,.07]);return out;}
 function pickupTarget(rec,key,act){const p=new T.Vector3(0,.035,.205).applyQuaternion(rec.model.quaternion).add(rec.model.position);return {text:'F · COLLECT TRAY',key,aim:[[p.x,p.y,p.z]],act};}
 function reachableFood(x,z,seat){const out=[];const reach=rec=>Math.hypot(rec.model.position.x-x,rec.model.position.z-z)<=2.1;
  function add(rec,key,valid,take){if(!rec||rec.locked||!reach(rec))return;out.push(...foodTargets(rec,valid,key));if((phase==='idle'||(key==='own'&&phase==='table'))&&take)out.push(pickupTarget(rec,'diner-take-'+key,take));}
  if(phase==='table'&&seat&&tableSeat===seat.seat.id)add({model:tray,meal},'own',()=>phase==='table'&&tableSeat===seat.seat.id,()=>{tableSeat=null;state('carried');return true;});
  for(const [id,r] of parked){if(seat?seat.group.id!==r.group.id:!tableApproach(r.group,x,z))continue;add(r,id,()=>parked.get(id)===r&&!r.locked,()=>reclaim(id));}
  for(const v of visitors){if(!v.sitting||!v.food||(seat?seat.group.id!==v.group.id:!tableApproach(v.group,x,z)))continue;const r=v.food;add(r,v.id,()=>v.food===r&&v.sitting,()=>takeGuest(v));}
  for(const [i,r] of counterTrays)if(!seat&&counterApproach(slots[i],x,z))out.push(...foodTargets(r,()=>counterTrays.get(i)===r&&!r.locked,'counter-'+i));return out;}
 function itemTargets(seat){return reachableFood(seat.seat.x,seat.seat.z,seat);}
 function targets(x,z){const out=[];function add(text,key,aim,act,range=1.9){if(Math.hypot(x-aim[0],z-aim[2])<=range)out.push({text,key,aim:[aim],act});}
  // Only serve from the customer-facing outer side of the U, not behind it.
  const tt=talkTarget(x,z);if(tt)out.push(tt);
  slots.forEach((p,i)=>{const r=counterTrays.get(i);if(counterApproach(p,x,z)&&phase==='idle'&&r&&!r.locked)add(r.type==='ready'?'F · COLLECT ORDER '+r.id:'F · COLLECT COUNTER TRAY','diner-pickup-'+i,[p.x,1.25,p.z],()=>pickup(i),2.1);});
  if(phase==='idle')for(const [id,rec] of parked){if(rec.locked)continue;const p=rec.model.position;const g=rec.group;const lx=x-4,lz=z+10.8;const approach=g.id==='window-counter'?lx>=1.6&&lx<=10.1&&lz>=10.55&&lz<=11.85:lx>=4.15&&lx<=6.05&&Math.abs(lz-g.centreZ)<1.40;if(approach)add('F · COLLECT TABLE TRAY','diner-reclaim-'+id,[p.x,p.y+.05,p.z],()=>reclaim(id),3.0);}
  out.push(...reachableFood(x,z,null));if(phase==='carried')bins.forEach((b,i)=>{const dx=Math.sin(b.ry),dz=Math.cos(b.ry);if((x-b.x)*dx+(z-b.z)*dz>.25)add('F · EMPTY TRASH & RETURN TRAY','diner-return-'+i,[b.x+dx*.4,1.03,b.z+dz*.4],()=>returnTray(i),1.85);});return out;}
 // R182: rain visits use original resident meshes, shared seats and real order queue.
 const visitors=[],visitedRain=new Set();let socialAt=0;const socialMemory=new Map();
 function neighbours(seat){if(!seat)return [];return visitors.filter(v=>v.sitting&&v.group.id===seat.group.id&&v.seat.id!==seat.seat.id&&(v.group.id!=='window-counter'||Math.abs(v.seat.x-seat.seat.x)<1.15));}
 function socialTargets(seat){return neighbours(seat).map(v=>({text:'F · TALK TO '+v.id.toUpperCase(),key:'diner-social-'+v.id,aim:[[v.w.g.position.x,v.w.g.position.y+1.25,v.w.g.position.z]],act:()=>{if(!neighbours(seat).includes(v))return;const mem=socialMemory.get(v.id)||{next:0,met:0,invite:0};socialMemory.set(v.id,mem);const invited=clock<mem.invite;const willing=invited||clock>=mem.next;mem.invite=0;social({id:v.id,willing,greeting:!willing?'I’d rather finish my meal right now.':invited?'Thanks for chatting with me.':mem.met?'Hello again. Nice to see you.':'Hello there. Nice day to be indoors.',reply:()=>{if(!willing)return 'Maybe another time.';mem.met++;mem.next=clock+90;return v.state==='eating'?'The food is quite good today.':'I’m enjoying a little time away from the street.';},decline:()=>{mem.next=clock+120;}});}}));}
 function socialFrame(seat){if(!seat||clock<socialAt||conversationOpen())return;socialAt=clock+35+Math.random()*65;for(const v of neighbours(seat)){const mem=socialMemory.get(v.id)||{next:0,met:0};if(clock>=mem.next&&Math.random()<.30){mem.next=clock+180;mem.invite=clock+30;socialMemory.set(v.id,mem);socialNotice(v.id.toUpperCase()+' · Mind if we chat?');break;}}}
let wasRain=false,nextGuest=0,admitted=0;
 // R205: real resident meshes, one destination per rain episode. The plant
 // interior is offstage; disappear only at its actual entrance, not in the lot.
 const rainPlans=new Map(),shelterSlots=[{id:'awning-1',at:[7.2,4.35]},{id:'awning-2',at:[9.45,4.55]},{id:'awning-3',at:[11.55,4.55]},{id:'bus-a',at:[34.35,19.35]}];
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
 // Four actual smoker props, keyed by reserved position rather than crowd size.
 const shelterProps=shelterSlots.map(slot=>{const g=new T.Group();g.name='SHELTER SMOKER '+slot.id;root.add(g);box(g,'cigarette',.08,1.11,.24,.028,.028,.16,'white');box(g,'ember',.08,1.11,.33,.03,.03,.025,'red');const puff=new T.Mesh(new T.SphereGeometry(.055,8,6),new T.MeshBasicMaterial({color:0xb8b8b8,transparent:true,opacity:0,depthWrite:false}));g.add(puff);g.visible=false;return {slot,g,puff};});
 function shelterSmoke(){for(const {slot,g,puff} of shelterProps){const r=slotOwner(slot);g.visible=!!(r?.arrived&&r.w.g.visible&&r.w.g.children.length===10);if(!g.visible)continue;const actor=r.w.g;g.position.copy(actor.position);g.rotation.y=actor.rotation.y;const t=(clock+(slot.at[0]%5))%5;puff.position.set(.08+t*.06,1.14+t*.20,.34);puff.scale.setScalar(1+t*.3);puff.material.opacity=Math.max(0,.27*(1-t/3));}}
 function cityTraffic(){if(clock<cityNext)return;cityNext=clock+rand(95,210);const w=cityVisitors.find(w=>!w.g.visible&&!rainPlans.has(w)&&!w.g.userData.dinerVisit);if(!w||!guestClear(...citySidewalk,true)||!actorStep(w.g,...citySidewalk,...citySidewalk)){cityNext=clock+20;return;}w.g.position.set(citySidewalk[0],0,citySidewalk[1]);w.g.visible=true;rainPlan(w,'city-in',sidewalkTurn);cityArrivals++;}

 let nextRainScan=0;
 const plantDoor=[58,2.35],rainStats={admitted:0,home:0,sheltered:0,abandoned:0};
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
 function releaseRain(r){r.w.g.userData.rainManaged=false;r.w.wait=1;r.w.tx=r.w.g.position.x;r.w.tz=r.w.g.position.z;rainPlans.delete(r.w);}
 function rainFrame(dt,raining){
  for(const r of rainPlans.values()){const w=r.w,g=w.g,p=g.position;
   if(g.userData.dinerVisit)continue;
   if(!raining&&!['return','city-in','city-out'].includes(r.kind)&&!(w.cityVisitor&&r.kind==='diner')){
    if(w.cityVisitor){cityExit(w);continue;}
    // Indoor home proxies reappear at the entrance only if it is clear.
    if(['plant','city'].includes(r.kind)&&r.arrived){if(!actorStep(g,p.x,p.z,p.x,p.z))continue;g.visible=true;}
    r.kind='return';r.goal=r.home;r.slot=null;r.route=null;r.planAt=clock;r.arrived=false;r.blocked=0;
   }
   if(r.kind==='return'&&!w.stationary&&p.x>=5&&p.x<=37&&p.z>=5&&p.z<=19.5){releaseRain(r);continue;}
   if(r.kind==='shoo-wait'&&(!breakInfo||breakInfo.victim!==r)){otherShelter(w);continue;}if(r.kind==='diner'||r.kind==='shoo-wait'||r.arrived||clock<r.planAt)continue;
   if(!r.route){
    if(!guestClear(p.x,p.z,true)&&p.z>3.7){const from=[p.x,p.z];let safe=null;for(let d=.10;d<=1.21&&!safe;d+=.10)for(let k=0;k<16;k++){const a=k*Math.PI/8,x=from[0]+Math.cos(a)*d,z=from[1]+Math.sin(a)*d;if(guestClear(x,z)&&actorStep(g,from[0],from[1],x,z)){safe=[x,z];break;}}if(safe){p.x=safe[0];p.z=safe[1];}}
    r.route=guestPath([p.x,p.z],r.goal,navigationBodies(g));if(!r.route){r.planAt=clock+3+Math.random()*2;r.blocked+=4;if(r.blocked>32&&r.kind==='shelter')otherShelter(w);else if(r.blocked>32&&r.kind==='return'&&p.x>=5&&p.x<=37&&p.z>=3.7){releaseRain(r);}continue;}}
   const q=r.route[0];if(!q){r.arrived=true;p.y=0;if(r.kind==='city-in'){if(dinerSpace())rainPlan(w,'diner',null);else if(raining)rainFallback(w);else cityExit(w);}else if(r.kind==='city-out'){g.visible=false;rainPlans.delete(w);g.userData.rainManaged=false;cityDepartures++;}else if(['plant','city'].includes(r.kind)){g.visible=false;rainStats.home++;}else if(r.kind==='shelter'){g.rotation.y=0;rainStats.sheltered++;}else releaseRain(r);continue;}
   const dx=q[0]-p.x,dz=q[1]-p.z,d=Math.hypot(dx,dz),step=Math.min(d,dt*1.35);if(d<.001){r.route.shift();continue;}
   const nx=p.x+dx/d*step,nz=p.z+dz/d*step;
   if(guestClear(nx,nz)&&actorStep(g,p.x,p.z,nx,nz)){p.x=nx;p.z=nz;p.y=Math.abs(Math.sin(clock*9))* .04;g.rotation.y=Math.atan2(dx,dz);r.blocked=Math.max(0,r.blocked-dt*.3);if(step>=d-.001)r.route.shift();}
   else{p.y=0;r.blocked+=dt;if(r.blocked>1.3){r.route=null;r.planAt=clock+1+Math.random();}if(r.blocked>32&&r.kind==='shelter')otherShelter(w);}
  }
 }

 function guestClear(x,z,planning=false){const m=planning?.32:.29;return ((x>=4.35&&x<=73.0&&z>=-10.5&&z<=21.5)||(x>=73&&x<=89.8&&z>=19.9&&z<=21.5)||(x>=87.9&&x<=89.8&&z>=-28.8&&z<=21.5))&&!lot.solids.some(r=>!(planning&&r[0]===14.65&&r[1]===17.35&&r[2]===3.30&&r[3]===3.42)&&x>r[0]-m&&x<r[1]+m&&z>r[2]-m&&z<r[3]+m);}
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
 function endVisit(v){stopGuestMeal(v);if(v.food){const r=v.food;parked.set(v.seat.id,{...r,guest:null,seatId:v.seat.id,seat:v.seat,group:v.group,since:clock});v.food=null;}seating.release(v.seat.id,v);v.w.g.userData.dinerVisit=false;v.propVisibility.forEach(([m,b])=>m.visible=b);v.w.tx=v.w.g.position.x;v.w.tz=v.w.g.position.z;v.w.wait=1;visitors.splice(visitors.indexOf(v),1);if(v.w.cityVisitor)cityExit(v.w);else if(wasRain)rainFallback(v.w,!!v.frustrated,v.rainHome);else if(v.w.stationary)rainPlan(v.w,'return',v.rainHome);}
 function retreat(v){const p=v.w.g.position,from=[p.x,p.z],bodies=navigationBodies(v.w.g);if(p.z>3.7){endVisit(v);v.w.wait=1+Math.random()*2;return;}for(const dest of [[13.4,6.8],[18.6,6.8],[16,8.2],[16,6.1]]){const path=guestPath(from,dest,bodies);if(path){v.goal=dest;v.route=path;v.state='leaving';v.blocked=0;v.replanAt=clock+2;return;}}
  // A genuinely sealed exit cannot be crossed. Step away from the door and
  // retry periodically from a free interior point instead of crowding it.
  for(const dest of [[14.8,1.1],[17.4,1.1],[16,.3],[12.7,.1]]){if(Math.hypot(p.x-dest[0],p.z-dest[1])<.9)continue;const path=guestPath(from,dest,bodies);if(path){v.route=path;v.goal=dest;v.state='retreat';v.blocked=0;v.replanAt=clock+4;return;}}v.route=[];v.state='retreat';v.replanAt=clock+4;}
 function abandonVisit(v){const p=v.w.g.position;gossip('Fine, I’ll come back another time.',p.x,p.z,v.id);v.frustrated=true;seating.release(v.seat.id,v);retreat(v);}
 // R208: a rare rainy-night incident is driven by actual served meals.
 const phone=new T.Group();phone.name='DINER WALL TELEPHONE';phone.position.set(17.65,1.55,-10.62);root.add(phone);
 box(phone,'telephone case',0,0,0,.24,.39,.12,'black');box(phone,'dial',0,-.045,.075,.14,.14,.025,'steel');
 const receiver=new T.Group();receiver.name='PHONE HANDSET';receiver.position.set(-.16,0,.06);phone.add(receiver);box(receiver,'receiver',0,0,0,.08,.32,.10,'black');box(receiver,'handset top',0,.13,.03,.13,.075,.11,'black');box(receiver,'handset bottom',0,-.13,.03,.13,.075,.11,'black');const heldReceiver=receiver.clone(true);heldReceiver.position.set(0,-.46,.06);waitress.arms[0].add(heldReceiver);heldReceiver.visible=false;
 const police=robot('DINER POLICE OFFICER','dark',false);police.g.visible=false;const policeBlue=new T.MeshLambertMaterial({color:0x273c6e});police.g.getObjectByName('chassis').material=policeBlue;police.g.getObjectByName('apron').material=policeBlue;police.g.getObjectByName('waitress cap').material=policeBlue;police.g.getObjectByName('cap trim').material=mats.steel;box(police.g,'police badge',.15,.88,.205,.075,.09,.02,'brass');sign(police.g,'police identification',['POLICE'],0,.83,.203,.25,.10);
 const phoneSpot=[17.65,-9.65],policeGoal=[17.55,1.55],policeStart=[16,6.1];
 let rowdyPlan=null,incident=null;const incidentStats={started:0,thrown:0,calls:0,policeArrivals:0,evicted:0,swept:0};
 // R209: phone orders use the same physical ticket queue as sit-down customers.
 const registerStaff=[14.7,-6.55],registerGuest=[16.68,-6.55],citySidewalk=[89,-27.8],sidewalkTurn=[22.5,20.8],doorQueue=[17.6,5.9];
 const register=new T.Group();register.name='DINER TAKEOUT REGISTER';register.position.set(15.56,1.19,-6.55);root.add(register);
 box(register,'register base',0,.085,0,.49,.17,.43,'dark');box(register,'register display',0,.23,-.10,.40,.19,.12,'steel');box(register,'display glass',0,.25,-.17,.30,.10,.018,'teal');for(let i=0;i<4;i++)for(let j=0;j<3;j++)box(register,'key',-.14+i*.09,.18,.01+j*.07,.055,.025,.048,'cream');
 sign(root,'carryout sign',['CARRYOUT'],15.56,.86,-6.55,.65,.20).rotation.y=Math.PI/2;
 const carryoutActors=[0,1].map(i=>{const h=carryoutModel?.('human');if(h){h.name='DINER HUMAN CARRYOUT '+i;h.visible=false;root.add(h);return {g:h,arms:h.userData.arms,legs:h.userData.legs,head:h.userData.head,human:true};}const a=robot('DINER CARRYOUT '+i,'teal',false);a.g.visible=false;return a;});
 const bg=carryoutModel?.('robot');const botPickup=bg?{g:bg,arms:bg.userData.arms,legs:bg.userData.legs,head:bg.userData.head}:robot('DINER ROBOT CARRYOUT','teal',false);botPickup.g.name='DINER ROBOT CARRYOUT';botPickup.g.visible=false;root.add(botPickup.g);carryoutActors.push(botPickup);
 const takeouts=[],takeoutStats={calls:0,missed:0,accepted:0,ready:0,pickedUp:0,humanPickups:0,botPickups:0,stressBreaks:0};let incoming=null,phoneNext=clock+rand(35,65),phoneSerial=0,stress=0,stressBreakAt=clock+240,pressureAt=clock+60,stressRainTaken=false;
 function makeBag(id){const b=new T.Group();b.name='CARRYOUT BAG '+id;root.add(b);box(b,'paper bag',0,.19,0,.27,.38,.20,'brass');box(b,'folded bag top',0,.39,0,.28,.05,.19,'cream');return b;}
 function offerCall(){const free=carryoutActors.filter(a=>!takeouts.some(r=>r.actor===a));if(!free.length)return;const bots=free.filter(a=>!a.human),humans=free.filter(a=>a.human),pool=Math.random()<.30&&humans.length?humans:bots.length?bots:humans,actor=pool[Math.floor(Math.random()*pool.length)];const id='takeout-'+(++phoneSerial);incoming={id,kind:Math.random()<.55?'burger':'soup',actor,human:!!actor.human,index:takeouts.some(r=>r.index===0)?1:0,expires:clock+40,ringAt:clock};takeoutStats.calls++;}
 function carryoutSchedule(){if(dinerClosed())return false;
  if(incoming&&orderCount()<8&&walkTo(...phoneSpot,'takeout-phone')){job={type:'takeout-phone',call:incoming};incoming=null;staffState('phone-walk');return true;}
  const r=takeouts.find(r=>r.ready&&r.state==='waiting'&&clock>=r.pickupAt);if(r&&walkTo(...registerStaff,'takeout-serve')){job={type:'takeout-serve',rec:r};staffState('takeout-walk');return true;}return false;
 }
 function carryoutRoute(r,goal,state){const p=r.actor.g.position,path=guestPath([p.x,p.z],goal,navigationBodies(r.actor.g));if(!path)return false;r.route=path;r.goal=goal;r.state=state;r.retry=clock+2;return true;}
 function carryoutFrame(dt){if(clock>=pressureAt){pressureAt=clock+60;if(pending.length>=5)stress=Math.min(5,stress+.75);else stress=Math.max(0,stress-.5);}
  if(!incoming&&!dinerClosed()&&clock>=phoneNext){const gap=Math.random();phoneNext=clock+(gap<.35?rand(45,90):gap<.85?rand(100,210):rand(280,450));if(takeouts.length<2&&!job?.call)offerCall();else phoneNext=clock+rand(35,65);}
  if(incoming){if(clock>=incoming.expires){incoming=null;takeoutStats.missed++;phoneNext=Math.min(phoneNext,clock+rand(45,90));}else if(clock>=incoming.ringAt){ring();incoming.ringAt=clock+4;}}
  for(const r of takeouts.slice()){const a=r.actor,g=a.g,p=g.position;
   if(r.state==='scheduled'){if(clock<r.arriveAt||dinerClosed())continue;const start=r.human?citySidewalk:[30,17.5];if(!guestClear(...start,true)||!actorStep(g,...start,...start)){r.arriveAt=clock+5;continue;}p.set(start[0],0,start[1]);g.visible=true;r.state='approach';r.retry=clock;r.route=[];}
   if(r.route?.length){const q=r.route[0],dx=q[0]-p.x,dz=q[1]-p.z,d=Math.hypot(dx,dz),step=Math.min(d,dt*1.25);if(d<.008){r.route.shift();continue;}const nx=p.x+dx/d*step,nz=p.z+dz/d*step;if(guestClear(nx,nz)&&actorStep(g,p.x,p.z,nx,nz)&&(!(Math.abs(nx-16)<1.4&&Math.abs(nz-3.36)<.55)||doorOpen()>=.82)){p.x=nx;p.z=nz;g.rotation.y=Math.atan2(dx,dz);pose(a,clock,true,false);if(d-step<.008)r.route.shift();}else if(clock>=r.retry){r.retry=clock+3;const path=guestPath([p.x,p.z],r.goal,navigationBodies(g));if(path)r.route=path;} }
   else{pose(a,clock,false,false);if(r.state==='approach'&&clock>=r.retry){r.retry=clock+3;carryoutRoute(r,r.human?sidewalkTurn:doorQueue,r.human?'sidewalk':'outside');}else if(r.state==='sidewalk'&&clock>=r.retry){r.retry=clock+3;carryoutRoute(r,doorQueue,'outside');}else if(r.state==='outside'&&!dinerClosed()&&!takeouts.some(o=>o!==r&&['enter','waiting','depart'].includes(o.state))&&clock>=r.retry){r.retry=clock+3;carryoutRoute(r,registerGuest,'enter');}else if(r.state==='enter'){r.state='waiting';face(a,15.56,-6.55);}else if(r.state==='depart'&&clock>=r.retry){r.retry=clock+3;carryoutRoute(r,r.human?sidewalkTurn:[30,17.5],r.human?'exit-sidewalk':'exit');}else if(r.state==='exit-sidewalk'&&clock>=r.retry){r.retry=clock+3;carryoutRoute(r,citySidewalk,'exit');}else if(r.state==='exit'){g.visible=false;root.remove(r.bag);takeouts.splice(takeouts.indexOf(r),1);}}
   if(r.bag&&['depart','exit-sidewalk','exit'].includes(r.state)){const q=new T.Vector3(.26,.65,.28).applyQuaternion(g.quaternion).add(p);place(r.bag,q.x,q.y,q.z,g.rotation.y);if(a.arms?.[1])a.arms[1].rotation.x=-.8;}
  }
 }
 // R210: independent hotel foot traffic; no meal orders or reserved diner seats.
 const hotelActors=[0,1,2].map(i=>{const human=i===2,g=carryoutModel?.(human?'human':'robot');const a=g?{g,arms:g.userData.arms,legs:g.userData.legs,head:g.userData.head,human}:robot('HOTEL VISITOR '+i,'teal',false);a.g.name='HOTEL VISITOR '+i;a.g.visible=false;root.add(a.g);return a;});
 const hotelVisits=[],hotelStats={arrivals:0,boarded:0,upstairs:0,returned:0,departed:0,abandoned:0};let hotelNext=clock+rand(25,50),hotelSerial=0;
 const hotelWait=b=>[17.45,-3.2+[1.30,3.78][b]],hotelCabin=b=>[19.65,-3.2+[1.30,3.78][b]],hotelStreet=citySidewalk;
 function hotelRoute(r,to,state){const p=r.actor.g.position,path=guestPath([p.x,p.z],to,navigationBodies(r.actor.g));r.retry=clock+3;if(!path)return false;r.route=path;r.goal=to;if(r.state!==state){r.deadline=clock+(state==='entrance'||state==='exit-street'?180:90);r.blocked=0;}r.state=state;return true;}
 function hotelWalk(r,dt){const a=r.actor,g=a.g,p=g.position,q=r.route?.[0];if(!q){pose(a,clock,false,false);return true;}const dx=q[0]-p.x,dz=q[1]-p.z,d=Math.hypot(dx,dz),step=Math.min(d,dt*1.35);if(d<.008){r.route.shift();return !r.route.length;}
  const nx=p.x+dx/d*step,nz=p.z+dz/d*step;if(guestClear(nx,nz)&&actorStep(g,p.x,p.z,nx,nz)&&(!(Math.abs(nx-16)<1.4&&Math.abs(nz-3.36)<.55)||doorOpen()>=.82)){p.x=nx;p.z=nz;g.rotation.y=Math.atan2(dx,dz);pose(a,clock,true,false);if(d-step<.008)r.route.shift();r.blocked=0;}else{r.blocked+=dt;if(clock>=r.retry){r.retry=clock+3;const path=guestPath([p.x,p.z],r.goal,navigationBodies(g));if(path)r.route=path;}}
  return !r.route.length;
 }
 function abortHotelArrival(r,lift){
  // Walk away instead of leaving a permanent queue behind a blocked visitor.
  // A passenger already inside must exit the still-open car before releasing it.
  if(r.state==='board'){
   if(!hotelRoute(r,hotelWait(r.bay),'cancel-lift'))return false;
  }else{
   const p=r.actor.g.position;
   if(p.z>3.9){if(!hotelRoute(r,hotelStreet,'exit-street'))return false;}
   else if(!hotelRoute(r,doorQueue,'exit-door'))return false;
   if(r.bay!==null){lift.npcRelease(r.bay,r.id);r.bay=null;}
  }
  hotelStats.abandoned++;return true;
 }
 function hotelTrafficFrame(dt){const lift=scope.ConveyorA2ElevatorAlcove;if(!lift?.npcReserve)return;
  if(clock>=hotelNext){hotelNext=clock+rand(80,180);const free=hotelActors.filter(a=>!hotelVisits.some(r=>r.actor===a));const actor=hotelVisits.length>=2?null:(Math.random()<.22?free.find(a=>a.human):null)||free.find(a=>!a.human)||free[0];if(actor&&guestClear(...hotelStreet,true)&&actorStep(actor.g,...hotelStreet,...hotelStreet)){const r={actor,id:'hotel-'+(++hotelSerial),floor:2+Math.floor(Math.random()*9),state:'street',bay:null,route:[],retry:clock,blocked:0,deadline:clock+180};actor.g.position.set(hotelStreet[0],0,hotelStreet[1]);actor.g.visible=true;hotelVisits.push(r);hotelStats.arrivals++;}else hotelNext=clock+rand(20,40);}
  for(const r of hotelVisits.slice()){const g=r.actor.g,p=g.position;let st=r.bay===null?null:lift.state()[r.bay];
   if(g.visible&&['street','entrance','lobby','wait-lift','board'].includes(r.state)&&(clock>=r.deadline||r.blocked>18)&&clock>=r.retry){if(!abortHotelArrival(r,lift))r.retry=clock+3;}
   if(r.route?.length){hotelWalk(r,dt);if(r.route.length)continue;}
   else if(g.visible)pose(r.actor,clock,false,false);
   if(clock<r.retry)continue;
   if(r.state==='street'){hotelRoute(r,doorQueue,'entrance');}
   else if(r.state==='entrance'){hotelRoute(r,[16.65,1.35],'lobby');}
   else if(r.state==='lobby'){if(r.bay===null)r.bay=lift.npcReserve(r.id,Math.random()<.5?0:1);if(r.bay!==null){if(hotelRoute(r,hotelWait(r.bay),'wait-lift'))r.deadline=clock+40;}else r.retry=clock+3;}
   else if(r.state==='wait-lift'){face(r.actor,19.65,hotelWait(r.bay)[1]);if(st?.state==='open'){if(hotelRoute(r,hotelCabin(r.bay),'board'))r.deadline=clock+35;}else r.retry=clock+1;}
   else if(r.state==='board'){if(lift.npcDepart(r.bay,r.id,r.floor)){r.state='depart-lift';r.retry=clock;}else if(clock>=r.deadline){hotelRoute(r,hotelWait(r.bay),'cancel-lift');}else r.retry=clock+.5;}
   else if(r.state==='depart-lift'){if(st?.state==='npcTravel'||st?.state==='npcArrived'){g.visible=false;r.state='travelling';hotelStats.boarded++;}else if(st?.state==='open'){r.state='board';} }
   else if(r.state==='travelling'){if(st?.state==='npcArrived'){lift.npcRelease(r.bay,r.id);r.bay=null;r.state='upstairs';r.returnAt=clock+300;hotelStats.upstairs++;}}
   else if(r.state==='upstairs'&&clock>=r.returnAt){r.bay=lift.npcReserve(r.id,Math.random()<.5?0:1);if(r.bay!==null){r.state='return-lift';r.retry=clock;}else r.retry=clock+3;}
   else if(r.state==='return-lift'){if(st&&['opening','open'].includes(st.state)&&!g.visible&&actorStep(g,...hotelCabin(r.bay),...hotelCabin(r.bay))){p.set(hotelCabin(r.bay)[0],0,hotelCabin(r.bay)[1]);g.rotation.y=-Math.PI/2;g.visible=true;}if(st?.state==='open'&&g.visible){if(hotelRoute(r,hotelWait(r.bay),'unboard'))hotelStats.returned++;}else r.retry=clock+.2;}
   else if(r.state==='unboard'||r.state==='cancel-lift'){lift.npcRelease(r.bay,r.id);r.bay=null;r.state='exit-lobby';}
   else if(r.state==='exit-lobby'){hotelRoute(r,doorQueue,'exit-door');}
   else if(r.state==='exit-door'){hotelRoute(r,hotelStreet,'exit-street');}
   else if(r.state==='exit-street'){g.visible=false;hotelVisits.splice(hotelVisits.indexOf(r),1);hotelStats.departed++;}
  }
 }
 const fightActive=()=>incident&&['fight','police','evict'].includes(incident.stage);
 const dinerClosed=()=>!!incident;
 function beginIncident(members){incident={stage:'fight',members:members.slice(),since:clock,callAt:null,nextThrow:clock+2,throws:[],litter:[],policeRoute:[],policeRetry:0};incidentStats.started++;rowdyPlan=null;notify('DINER · A FOOD FIGHT HAS BROKEN OUT!');members.forEach(v=>stopGuestMeal(v));}
 function throwFood(v,target){if(!v.food)return;const m=v.food.meal,key=['side','main','sips'].find(k=>m[k]>0);if(!key)return;stopGuestMeal(v);m[key]--;renderMeal(v.food.model,m);const a=v.w.g.position,b=target.w.g.position,mesh=box(root,'THROWN FOOD',a.x,a.y+1.1,a.z,.15,.09,.13,key==='main'?'bun':key==='side'?'fries':'cream');const dest=[b.x+.25*(Math.random()-.5),b.z+.25*(Math.random()-.5)],floor=seatApproach(target.seat,target.group);incident.throws.push({mesh,start:[a.x,a.y+1.1,a.z],dest,floor,at:clock});incidentStats.thrown++;const arm=v.w.g.children[4];if(arm){v.throwPose={arm,rot:arm.rotation.clone(),until:clock+.7};arm.rotation.x=-2.2;}}
 function policeWalk(dt,goal){const p=police.g.position;if(Math.hypot(p.x-goal[0],p.z-goal[1])<.08)return true;if(clock>=incident.policeRetry&&!incident.policeRoute.length){incident.policeRetry=clock+2;incident.policeRoute=guestPath([p.x,p.z],goal,navigationBodies(police.g))||[];}const q=incident.policeRoute[0];if(!q)return false;const dx=q[0]-p.x,dz=q[1]-p.z,d=Math.hypot(dx,dz),step=Math.min(d,dt*1.35);if(d<.01){incident.policeRoute.shift();return false;}const nx=p.x+dx/d*step,nz=p.z+dz/d*step;if(actorStep(police.g,p.x,p.z,nx,nz)&&guestClear(nx,nz)&&(!(Math.abs(nx-16)<1.4&&Math.abs(nz-3.36)<.55)||doorOpen()>=.82)){p.x=nx;p.z=nz;police.g.rotation.y=Math.atan2(dx,dz);pose(police,clock,true,false);if(d-step<.01)incident.policeRoute.shift();}else if(clock>=incident.policeRetry){incident.policeRoute=[];incident.policeRetry=clock+1;}return false;}
 function incidentFrame(dt){if(!incident){if(rowdyPlan){const stillComing=[...rainPlans.values()].filter(r=>r.kind==='diner'&&r.party?.rowdy).length,stillHere=visitors.filter(v=>v.party?.rowdy&&v.group.id===v.party.group&&!['leaving','retreat','finished'].includes(v.state)).length;if(stillComing+stillHere<8){rowdyPlan=null;return;}const members=visitors.filter(v=>v.party?.rowdy&&v.group.id===v.party.group&&v.sitting&&v.food&&(v.food.meal.main+v.food.meal.side+v.food.meal.sips)>0);const parties=new Map();for(const v of members)parties.set(v.party,(parties.get(v.party)||0)+1);if([...parties.values()].filter(n=>n===4).length>=2){if(Math.random()<.60)beginIncident(members);else rowdyPlan=null;}else if(clock>=rowdyPlan.deadline)rowdyPlan=null;}return;}
  const e=incident;for(const f of e.throws.slice()){const u=Math.min(1,(clock-f.at)/.8);if(u<1)f.mesh.position.set(f.start[0]+(f.dest[0]-f.start[0])*u,f.start[1]+.8*Math.sin(Math.PI*u),f.start[2]+(f.dest[1]-f.start[2])*u);else{const t=Math.min(1,(clock-f.at-.8)/.55);f.mesh.position.set(f.dest[0]+(f.floor[0]-f.dest[0])*t,(f.start[1]-.06)*(1-t)+.06,f.dest[1]+(f.floor[1]-f.dest[1])*t);if(t>=1){e.throws.splice(e.throws.indexOf(f),1);e.litter.push(f.mesh);}}f.mesh.rotation.x=u*6;}
  for(const v of e.members)if(v.throwPose&&clock>=v.throwPose.until){v.throwPose.arm.rotation.copy(v.throwPose.rot);v.throwPose=null;}
  if(e.stage==='fight'||e.stage==='police'){if(clock>=e.nextThrow){e.nextThrow=clock+rand(6,10);const can=e.members.filter(v=>v.sitting&&v.food&&(v.food.meal.main+v.food.meal.side+v.food.meal.sips)>0);if(can.length){const v=can[Math.floor(Math.random()*can.length)],op=e.members.filter(w=>w.sitting&&w.party!==v.party);if(op.length)throwFood(v,op[Math.floor(Math.random()*op.length)]);}}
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
  cityTraffic();rainFrame(dt,raining);shelterSmoke();incidentFrame(dt);
  for(const v of visitors.slice()){const g=v.w.g,p=g.position;if(v.arrival===null&&insideDiner(p))v.arrival=++arrivalSeq;
   if(v.route.length){const target=v.route[0],dx=target[0]-p.x,dz=target[1]-p.z,d=Math.hypot(dx,dz),step=Math.min(d,dt*1.1);if(d<.001)v.route.shift();else{const nx=p.x+dx/d*step,nz=p.z+dz/d*step;
    const doorReady=!(Math.abs(nx-16)<1.4&&Math.abs(nz-3.36)<.55)||doorOpen()>=.82;
    if(actorStep(g,p.x,p.z,nx,nz)&&guestClear(nx,nz)&&doorReady){p.x=nx;p.z=nz;p.y=Math.abs(Math.sin(clock*8))*.04;g.rotation.y=Math.atan2(dx,dz);v.blocked=Math.max(0,(v.blocked||0)-dt*.25);if(d-step<.001)v.route.shift();}
    else{p.y=0;v.blocked=(v.blocked||0)+dt;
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
    case 'eating':{if(fightActive()&&incident.members.includes(v))break;const m=v.food.meal,t=clock-v.eatAt;guestMealFrame(v);
     if((!v.party?.rowdy||!rowdyPlan||clock>=rowdyPlan.deadline)&&clock-v.firstSit>=600&&t>=150&&!v.gesture&&(!m.main&&!m.side&&!m.sips||t>=255)&&standGuest(v)){if(guestRoute(v,[16,6.1],'leaving')){const r=v.food;parked.set(v.seat.id,{...r,guest:null,seatId:v.seat.id,seat:v.seat,group:v.group,since:clock});v.food=null;seating.release(v.seat.id,v);}else sitGuest(v);}break;}
    case 'finished':if(clock-v.firstSit>=600&&standGuest(v)){if(guestRoute(v,[16,6.1],'leaving'))seating.release(v.seat.id,v);else sitGuest(v);}break;case 'leaving':p.y=0;endVisit(v);break;
   }
  }
 }
 function inspect(){return {hotelTraffic:{...hotelStats,visits:hotelVisits.map(r=>({id:r.id,state:r.state,human:!!r.actor.human,bay:r.bay,floor:r.floor,returnAt:r.returnAt,visible:r.actor.g.visible,position:r.actor.g.position.toArray()}))},takeout:{...takeoutStats,stress,ringing:!!incoming,orders:takeouts.map(r=>({id:r.id,order:r.orderId,human:r.human,state:r.state,ready:r.ready,acceptedAt:r.acceptedAt,pickupAt:r.pickupAt,position:r.actor.g.position.toArray()}))},rowdy:{planned:!!rowdyPlan,stage:incident?.stage||null,litter:incident?.litter.length||0,...incidentStats},rain:{...rainStats,cityArrivals,cityDepartures,staffSlot:breakInfo?.reservedSlot||null,shooed:!!breakInfo?.shooed,plans:[...rainPlans.values()].map(r=>({id:r.id,kind:r.kind,arrived:r.arrived,slot:r.slot,position:r.w.g.position.toArray(),visible:r.w.g.visible}))},breaks:{count:breakCount,next:nextBreak,urgent:urgentBreak,current:breakInfo?{forced:breakInfo.forced,started:breakInfo.started,ends:breakInfo.ends,gossipCount:breakInfo.gossipCount,spot:breakInfo.spot}:null},cat:catVisit?{phase:catVisit.phase,position:catVisit.cat.g.position.toArray(),broom:broom.visible}:null,visitors:visitors.map(v=>({id:v.id,state:v.state,arrival:v.arrival,seat:v.seat.id,order:v.orderId,position:v.w.g.position.toArray(),firstSit:v.firstSit,blocked:v.blocked,frustrated:!!v.frustrated,eatAt:v.eatAt,gesture:v.gesture?{key:v.gesture.key,phase:v.gesture.phase,at:v.gesture.at,duration:v.gesture.duration,servings:v.gesture.servings,item:v.gesture.itemLocal?.toArray()}:null,meal:v.food?{...v.food.meal}:null})),clock,phase,order,staff,chef:[chef.g.position.x,chef.g.position.z],handoffCount,kitchen:{task:chefTask,pressure:{refusedCount,argumentCount,peakDeferred,collectingDeferred,ids:[...deferredTickets.keys()]},fridge:fridgeDoor.rotation.y,bread:breadDoor.rotation.z,fries:fryerFries.visible,toast:toastSlice.visible,soda:sodaStream.visible,flip:patty.position.y,tickets:[...tickets.keys()],unposted:unposted.map(r=>r.id),grill:grillFood.visible,soup:soupBowl.visible,radioNeedle:needle.position.x,ticketSlots:[...tickets.values()].map(m=>m.userData.slot),pour:pour.visible,head:chef.head.rotation.toArray(),waitressHead:waitress.head.rotation.toArray(),paper:handPaper.visible||chefPaper.visible},handoff:job?.type==='handoff'?{ids:[...job.ids],talk:job.talk,duration:HANDOFF_BASE+HANDOFF_PER_MEAL*job.ids.length}:null,playerOrders:playerOrders(),arrival:playerVisit?.arrival??null,visit:job?.type==='visit'?job.customer:null,cooking:cooking?{id:cooking.id,guest:cooking.guest,prep:cooking.prep,step:cooking.step,stepTime:cooking.stepTime,ready:cooking.ready,held:cooking.held,tool:!!cooking.tool}:null,pending:pending.map(r=>({...r})),counterTrays:[...counterTrays].map(([slot,r])=>({slot,type:r.type,id:r.id,meal:{...r.meal},locked:!!r.locked})),cleanedCounter,cleanedTables,round,route:route.length,doorAngle,consumed,meal:meal?{...meal}:null,tableSeat,parked:[...parked].map(([id,r])=>({id,type:r.type,orderId:r.meal.orderId,meal:{...r.meal},position:r.model.position.toArray()})),returnCount:[...returnCount],staffBarrier:lot.solids.includes(oldBarrier),waitress:[waitress.g.position.x,waitress.g.position.z],trayVisible:tray.visible};}
 return {root,jukeboxAudio,frame,targets,talkTarget,inspect,collisionActors:()=>[waitress.g,chef.g,police.g,...carryoutActors.map(a=>a.g),...hotelActors.map(a=>a.g),...cityVisitors.map(w=>w.g)],allowsStep,carryPose,overlap,canSeat,carried,surfaceIntent,sit,leave,itemTargets,socialTargets,catFrame,visitorsFrame,doorGuests:()=>[...(police.g.visible?[police.g.position]:[]),...(breakInfo?[waitress.g.position]:[]),...visitors.map(v=>v.w.g.position),...takeouts.filter(r=>r.actor.g.visible).map(r=>r.actor.g.position),...hotelVisits.filter(r=>r.actor.g.visible).map(r=>r.actor.g.position),...(catVisit?[catVisit.cat.g.position]:[])]};
}
scope.ConveyorDinerService=Object.freeze({install});
})(typeof window!=='undefined'?window:globalThis);
