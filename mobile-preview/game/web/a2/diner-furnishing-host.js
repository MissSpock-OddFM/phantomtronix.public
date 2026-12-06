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
function install({THREE:T,lot,hotel,furniture,notify}){
 const root=new T.Group();root.name='AUTOMATON DINER — KITCHEN AND COUNTER SERVICE';lot.scene.add(root);
 const shell=lot.scene.children.find(g=>g.name==='AUTOMATON DINER — A2 WINDOW SHELL PROTOTYPE');
 const floor=hotel.group.children.find(g=>g.userData.floor===1);
 const block=floor.children.find(m=>m.geometry?.parameters?.width===36&&m.geometry?.parameters?.depth===21.2);
 const rear=shell.children.find(m=>m.userData.role==='rear-wall');
 if(!block||!rear||!furniture.group)throw Error('R173 kitchen baseline geometry mismatch');
 const oldBarrier=lot.solids.find(c=>c[0]===4&&c[1]===40&&c[2]===-32&&c[3]===-10.8);
 if(!oldBarrier)throw Error('R173 staff barrier missing');
 const mats={};for(const [k,v] of Object.entries({wall:0x9a9280,tile:0xc2bdb0,steel:0x7d8c8e,dark:0x252d31,brass:0xb99655,burgundy:0x713245,wood:0x4a2d28,cream:0xffe6c1,teal:0x4d9b99,white:0xe9e9df,black:0x14191c,red:0xbf4330,bun:0xc78c43,lettuce:0x559d43,patty:0x69412d,fries:0xf0c262,soup:0x9a4525}))mats[k]=new T.MeshLambertMaterial({color:v});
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
  // The low inner shelf is shifted left to clear the staff's central aisle.
  if(m.name==='interior-service-rail'||m.name==='service-shelf'){m.position.x=6.55;m.scale.x=.33;}}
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
 worktop(12.1,-15.05,4.8,1.05);worktop(9.7,-13.1,.85,3.4);worktop(17.25,-14.5,1.05,1.8);
 for(let x=10.4;x<13.9;x+=1.05){box(root,'stove-burner',x,1.10,-14.99,.65,.065,.61,'black');box(root,'stove-dial',x,.78,-14.48,.16,.16,.055,'brass');}
 box(root,'exhaust-hood',12.1,2.75,-15.0,4.85,.56,1.2,'steel');
 box(root,'exhaust-duct',12.1,3.38,-15.04,1.15,.75,.9,'steel');
 box(root,'fridge',17.1,1.35,-14.9,1.15,2.55,1.18,'steel');box(root,'fridge-handle',16.72,1.5,-14.28,.09,.62,.08,'black');
 for(const x of [10.8,14.4,16.3]){const light=new T.PointLight(0xffe4c2,.72,8);light.position.set(x,3.35,-13.1);root.add(light);box(root,'kitchen-light',x,3.68,-13.1,1.7,.08,.28,new T.MeshBasicMaterial({color:0xfff0d7}));}
 // Existing-style low-poly robots, with moving limbs and explicit uniforms.
 function robot(name,color,chef){const g=new T.Group();g.name=name;root.add(g);let legs=[],arms=[];
  for(const s of [-1,1]){const leg=new T.Group();leg.position.set(s*.13,.5,0);g.add(leg);box(leg,'leg',0,-.24,0,.15,.48,.15,'steel');box(leg,'foot',0,-.46,.06,.20,.10,.26,'dark');legs.push(leg);
   const arm=new T.Group();arm.position.set(s*.32,1.02,0);g.add(arm);box(arm,'arm',0,-.22,0,.12,.44,.13,'white');box(arm,'hand',0,-.45,.025,.15,.13,.16,'steel');arms.push(arm);}
  box(g,'chassis',0,.78,0,.50,.55,.32,color);box(g,'apron',0,.72,.177,.34,.52,.035,'cream');box(g,'head',0,1.25,0,.42,.31,.32,'white');
  for(const x of [-.10,.10])box(g,'eyes',x,1.28,.169,.065,.06,.02,eyeMat);
  box(g,'mouth grille',0,1.17,.169,.19,.035,.02,'dark');
  if(chef){box(g,'chef hat band',0,1.46,0,.43,.13,.34,'white');box(g,'chef toque',0,1.63,0,.48,.24,.39,'cream');}
  else{box(g,'waitress cap',0,1.47,0,.43,.14,.33,'burgundy');box(g,'cap trim',0,1.43,.17,.43,.045,.02,'cream');box(g,'name badge',.14,.91,.20,.17,.08,.02,'brass');}
  return {g,legs,arms};}
 const waitress=robot('DINER WAITRESS BOT','burgundy',false),chef=robot('DINER CHEF BOT','teal',true);
 function pose(bot,t,walking,carry){bot.legs.forEach((m,i)=>m.rotation.x=walking?Math.sin(t*9+i*Math.PI)*.34:0);bot.arms.forEach((m,i)=>m.rotation.x=carry?-1.40:walking?Math.sin(t*9+i*Math.PI+Math.PI)*.22:0);}
 // One physical tray per order, with distinguishable food models.
 const tray=new T.Group();tray.name='DINER FOOD TRAY';root.add(tray);tray.visible=false;
 box(tray,'tray-base',0,0,0,.66,.05,.43,'burgundy');for(const s of [-1,1]){box(tray,'tray-rim',s*.318,.035,0,.025,.045,.43,'brass');box(tray,'tray-rim',0,.035,s*.203,.66,.045,.025,'brass');}
 const food=new T.Group();tray.add(food);const burger=new T.Group(),soup=new T.Group(),fries=new T.Group(),toastFood=new T.Group(),drink=new T.Group();food.add(burger,soup,fries,toastFood,drink);burger.name='meal-burger';soup.name='meal-soup';fries.name='meal-fries';toastFood.name='meal-toast';drink.name='meal-drink';
 function cyl(p,name,x,y,z,r,h,mat){const m=new T.Mesh(new T.CylinderGeometry(r,r,h,12),mats[mat]);m.name=name;m.position.set(x,y,z);p.add(m);return m;}
 cyl(burger,'bottom bun',-.13,.055,0,.115,.06,'bun');cyl(burger,'patty',-.13,.105,0,.12,.04,'patty');cyl(burger,'lettuce',-.13,.14,0,.12,.025,'lettuce');cyl(burger,'top bun',-.13,.18,0,.115,.06,'bun');
 for(let i=0;i<6;i++)box(fries,'fries',.06+i*.022,.11,-.06+(i%2)*.04,.022,.16,.022,'fries');
 cyl(soup,'soup bowl',-.12,.085,0,.14,.12,'cream');cyl(soup,'soup',-.12,.15,0,.123,.02,'soup');box(toastFood,'toast',.09,.075,0,.16,.055,.12,'bun');
 cyl(drink,'drink',.23,.105,.07,.062,.17,'white');box(drink,'straw',.24,.23,.07,.018,.12,.018,'red');for(let i=0;i<3;i++)box(drink,'sip-'+i,.23,.065+i*.042,.134,.065,.021,.009,'teal');
 const menuA=sign(root,'burger-order',['BURGER & FRIES','ORDER HERE'],11.14,1.46,-2.86,1.45,.61),menuB=sign(root,'soup-order',['SOUP & TOAST','ORDER HERE'],14.26,1.46,-2.86,1.45,.61);
 for(const x of [11.14,14.26])box(root,'menu-stand',x,1.2,-2.88,.12,.16,.12,'brass');
 sign(root,'pickup-sign',['PICK UP'],12.7,1.01,-1.98,1.25,.30);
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
 let phase='boot',order=null,route=[],after='',wait=0,clock=0,consumed=0,meal=null,tableSeat=null,returnCount=[0,0],doorAngle=0,prepTime=0;
 const parked=new Map();
 const pass=[12.7,-9.86],counter=[12.7,-3.18],kitchen=[16.2,-12.1],doorIn=[16.2,-11.35],doorOut=[16.2,-9.78];
 waitress.g.position.set(...[kitchen[0],0,kitchen[1]]);chef.g.position.set(12.7,0,-13.9);
 function move(points,next){route=points.map(p=>p.slice());after=next;}
 function state(p){phase=p;wait=0;}
 function goCounter(){move([[12.7,-7.7],counter],'ready-counter');}
 function goKitchen(){move([[12.7,-7.7],pass,doorOut,doorIn,kitchen],'kitchen-idle');}
 function goOut(){move([doorIn,doorOut,pass,[12.7,-7.7],counter],'idle');}
 goOut();
 function placeTray(x,y,z,ry=0){tray.position.set(x,y,z);tray.rotation.set(0,ry,0);}
 function face(bot,x,z){bot.g.rotation.y=Math.atan2(x-bot.g.position.x,z-bot.g.position.z);}
 function request(kind){if(phase!=='idle')return false;order=kind;meal={kind,main:1,side:1,sips:3};renderMeal(tray,meal);consumed=0;prepTime=0;state('preparing');move([[12.7,-7.7],pass],'waiting-pass');notify('ORDER RECEIVED · THE KITCHEN IS PREPARING YOUR TRAY');return true;}
 function pickup(){if(phase!=='pickup')return false;state('carried');goKitchen();notify('TRAY COLLECTED · FIND A SEAT');return true;}
 function returnTray(i){if(phase!=='carried')return false;tray.visible=false;order=null;meal=null;tableSeat=null;state('returning');const count=Math.min(5,++returnCount[i]);if(stacks[i].children.length<count)box(stacks[i],'returned empty tray',0,.027+(count-1)*.045,0,.65,.045,.42,'burgundy');notify('TRASH DISPOSED · TRAY RETURNED');return true;}
 function frame(dt,active,camera,seat,thirdPose){clock+=dt;let walking=false;
  if(route.length){let p=route[0],g=waitress.g.position,dx=p[0]-g.x,dz=p[1]-g.z,d=Math.hypot(dx,dz);if(d<=dt*1.65+.005){g.x=p[0];g.z=p[1];route.shift();if(!route.length){if(after==='idle'){if(phase!=='carried'&&phase!=='table')state('idle');waitress.g.rotation.y=0;}else if(after==='waiting-pass'){state('waiting-pass');waitress.g.rotation.y=Math.PI;}else if(after==='ready-counter'){state('pickup');waitress.g.rotation.y=0;placeTray(12.7,1.18,-2.38);notify('YOUR TRAY IS READY AT THE HORSESHOE');}else if(after==='kitchen-idle'){if(phase==='returning')goOut();}}}else{walking=true;face(waitress,p[0],p[1]);g.x+=dx/d*dt*1.65;g.z+=dz/d*dt*1.65;}}
  const g=waitress.g.position,nearDoor=Math.abs(g.x-16.2)<.75&&Math.abs(g.z+10.7)<1.50;
  doorAngle+=(nearDoor?1:-1)*dt*4;doorAngle=Math.max(0,Math.min(1,doorAngle));door.rotation.y=-doorAngle*Math.PI/2;
  wait+=dt;
  if(phase==='waiting-pass'&&prepTime>=4.2&&wait>.3){tray.visible=true;placeTray(12.7,1.24,-10.85);state('pass-ready');}
  else if(phase==='pass-ready'&&wait>.85){state('delivering');goCounter();}
  else if(phase==='returning'&&!route.length)goOut();
  if(phase==='preparing'||phase==='waiting-pass'){
   prepTime+=dt;
   if(prepTime<1.6){chef.g.rotation.y=Math.PI;pose(chef,clock,false,false);chef.arms[0].rotation.x=-.8+Math.sin(clock*5)*.4;chef.arms[1].rotation.x=-.9;}
   else if(prepTime<3.6){chef.g.rotation.y=0;chef.g.position.z=-13.9+(prepTime-1.6)*1.24;pose(chef,clock,true,true);tray.visible=true;placeTray(12.7,1.02,chef.g.position.z+.37);}
   else{chef.g.position.z=-11.42;chef.g.rotation.y=0;pose(chef,clock,false,true);tray.visible=true;const u=Math.min(1,(prepTime-3.6)/.6);placeTray(12.7,1.02+.22*u,-11.05+.20*u);}
  }else if(phase==='pass-ready'){
   // Move the tray across the actual pass into the waitress's reach.
   placeTray(12.7,1.24-.22*Math.min(1,wait/.85),-10.85+.62*Math.min(1,wait/.85));pose(chef,clock,false,false);
  }else{
   const delta=-13.9-chef.g.position.z;chef.g.rotation.y=Math.PI;chef.g.position.z+=Math.sign(delta)*Math.min(Math.abs(delta),dt*1.35);pose(chef,clock,Math.abs(delta)>.03,false);chef.arms[0].rotation.x=-.65+Math.sin(clock*2)*.15;
  }
  pose(waitress,clock,walking,phase==='delivering');
  if(phase==='delivering'){const p=new T.Vector3(0,1.02,.37).applyQuaternion(waitress.g.quaternion).add(g);placeTray(p.x,p.y,p.z,waitress.g.rotation.y);}
  if(phase==='carried'){
   tray.visible=false;
   if(active&&!seat){const p=thirdPose||{x:camera.position.x,z:camera.position.z,yaw:camera.rotation.y};const held=carryPose(p.x,p.z,p.yaw);if(held){placeTray(held.x,1.04,held.z,held.yaw);tray.visible=true;}}
  }else if(phase==='table')tray.visible=true;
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
 function renderMeal(model,m){model.getObjectByName('meal-burger').visible=m.kind==='burger'&&!!m.main;model.getObjectByName('meal-fries').visible=m.kind==='burger'&&!!m.side;model.getObjectByName('meal-soup').visible=m.kind==='soup';model.getObjectByName('soup').visible=!!m.main;model.getObjectByName('meal-toast').visible=m.kind==='soup'&&!!m.side;for(let i=0;i<3;i++)model.getObjectByName('sip-'+i).visible=i<m.sips;}
 function canSeat(s){return phase!=='carried'||!parked.has(s.id);}
 function sit(seat){if(phase!=='carried'||!canSeat(seat.seat))return false;const s=seat.seat,w=seat.group.id==='window-counter',cz=seat.group.centreZ-10.8;placeTray(s.x,w?1.160:.900,w?2.625:cz+Math.sign(s.z-cz)*.218,s.yaw);tray.visible=true;tableSeat=s.id;state('table');return true;}
 function leave(seat){if(phase!=='table'||tableSeat!==seat.seat.id)return false;const model=tray.clone(true);model.name='DINER LEFT TRAY '+tableSeat;model.visible=true;root.add(model);parked.set(tableSeat,{model,meal:{...meal},seatId:tableSeat,seat:seat.seat,group:seat.group});tray.visible=false;meal=null;order=null;tableSeat=null;state('returning');return true;}
 function reclaim(id){const rec=parked.get(id);if(!rec||!['idle','returning'].includes(phase))return false;meal={...rec.meal};order=meal.kind;consumed=Number(!meal.main&&!meal.side&&!meal.sips);renderMeal(tray,meal);tray.position.copy(rec.model.position);tray.rotation.copy(rec.model.rotation);root.remove(rec.model);parked.delete(id);tray.visible=false;state('carried');notify('TRAY COLLECTED');return true;}
 function itemTargets(seat){const rec=phase==='table'&&tableSeat===seat.seat.id?{model:tray,meal}:parked.get(seat.seat.id);if(!rec)return [];const {model,meal:m}=rec;const out=[];
  function item(key,label,xyz){const p=new T.Vector3(...xyz).applyQuaternion(model.quaternion).add(model.position);out.push({text:'F · '+label,key:'diner-eat-'+key,aim:[[p.x,p.y,p.z]],act(){const current=phase==='table'&&tableSeat===seat.seat.id?meal:parked.get(seat.seat.id)?.meal;if(current!==m||!m[key])return false;m[key]--;renderMeal(model,m);if(model===tray)consumed=Number(!m.main&&!m.side&&!m.sips);return true;}});}
  if(m.main)item('main',m.kind==='burger'?'EAT BURGER':'EAT SOUP',[-.13,.16,0]);if(m.side)item('side',m.kind==='burger'?'EAT FRIES':'EAT TOAST',[.11,.12,-.045]);if(m.sips)item('sips','SIP DRINK ('+m.sips+' LEFT)',[.23,.20,.07]);return out;}
 function targets(x,z){const out=[];function add(text,key,aim,act,range=1.9){if(Math.hypot(x-aim[0],z-aim[2])<=range)out.push({text,key,aim:[aim],act});}
  // Only serve from the customer-facing outer side of the U, not behind it.
  if(z>=-2.65&&z<=.2){if(phase==='idle'){add('F · ORDER BURGER & FRIES','diner-order-burger',[11.14,1.46,-2.86],()=>request('burger'),2.3);add('F · ORDER SOUP & TOAST','diner-order-soup',[14.26,1.46,-2.86],()=>request('soup'),2.3);}
   if(phase==='pickup')add('F · COLLECT FOOD TRAY','diner-pickup',[12.7,1.23,-2.38],pickup,2.1);}
  if(['idle','returning'].includes(phase))for(const [id,rec] of parked){const p=rec.model.position;const g=rec.group;const lx=x-4,lz=z+10.8;const approach=g.id==='window-counter'?lx>=1.6&&lx<=10.1&&lz>=10.55&&lz<=11.85:lx>=4.15&&lx<=6.05&&Math.abs(lz-g.centreZ)<1.40;if(approach)add('F · COLLECT TABLE TRAY','diner-reclaim-'+id,[p.x,p.y+.05,p.z],()=>reclaim(id),3.0);}
  if(phase==='carried')bins.forEach((b,i)=>{const dx=Math.sin(b.ry),dz=Math.cos(b.ry);if((x-b.x)*dx+(z-b.z)*dz>.25)add('F · EMPTY TRASH & RETURN TRAY','diner-return-'+i,[b.x+dx*.4,1.03,b.z+dz*.4],()=>returnTray(i),1.85);});return out;}
 function inspect(){return {phase,order,route:route.length,doorAngle,consumed,meal:meal?{...meal}:null,tableSeat,parked:[...parked].map(([id,r])=>({id,meal:{...r.meal},position:r.model.position.toArray()})),returnCount:[...returnCount],staffBarrier:lot.solids.includes(oldBarrier),waitress:[waitress.g.position.x,waitress.g.position.z],trayVisible:tray.visible};}
 return {root,frame,targets,inspect,allowsStep,carryPose,overlap,canSeat,sit,leave,itemTargets};
}
scope.ConveyorDinerService=Object.freeze({install});
})(typeof window!=='undefined'?window:globalThis);
