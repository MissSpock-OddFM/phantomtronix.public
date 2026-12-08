/* R245: registered exterior geography. Region-local coordinates are stable;
   world coordinates are translations, never a relocation of existing parcels. */
(function(root){'use strict';
const G=Object.freeze({cityOffset:Object.freeze([-49,-344]),seam:-112,oldBounds:Object.freeze([-26,120,-112,30]),cityBounds:Object.freeze([0,148,0,232]),avenues:Object.freeze([6,40,74,108,142]),streets:Object.freeze([6,40,74,108,142,176,210]),cemetery:Object.freeze([-26,86,-112,-46]),gates:Object.freeze([{name:'RIVER GATE',x:10,z:-46},{name:'EDSEL GATE',x:52,z:-46},{name:'CITY ALLEY',x:-18,z:-112},{name:'AVENUE GATE',x:86,z:-48},{name:'PLANT GATE',x:78.5,z:-46}].map(Object.freeze)),road:Object.freeze([87,99,-112,-30])});
function world(region,x,z){return region==='city'?[x+G.cityOffset[0],z+G.cityOffset[1]]:[x,z];}
function local(region,x,z){return region==='city'?[x-G.cityOffset[0],z-G.cityOffset[1]]:[x,z];}
function crossing(region,x,z){let p=world(region,x,z),inGate=(p[0]>-19.10&&p[0]<-16.90)||(p[0]>87.30&&p[0]<98.30);if(!inGate)return null; if(region==='old'&&p[1]<G.seam)return {region:'city',position:local('city',...p)};if(region==='city'&&p[1]>G.seam)return {region:'old',position:p};return null;}
// Route uses the existing river road, Edsel Avenue and the real city grid.
// This is an engineering alignment for a future passenger vehicle, NOT an operating timetable.
const cityStops=Object.freeze([{name:'DOCK',x:91,z:202.7},{name:'POST',x:91,z:108},{name:'MALL',x:57,z:40},{name:'MARKET',x:40,z:176}].map(Object.freeze));
const route=Object.freeze([[35,24.4],[70,24.4],[88,24.4],[93,19],[93,-112],...[[142,210],[6,210],[6,40],[142,40],[142,232]].map(p=>world('city',...p)),[93,19],[88,24.4],[70,24.4],[35,24.4]].map(Object.freeze));
function atlas(ctx,rect,opts={}){const [rx,ry,rw,rh]=rect, ext=[-49,120,-344,30], s=Math.min(rw/(ext[1]-ext[0]),rh/(ext[3]-ext[2])), ox=rx+(rw-(ext[1]-ext[0])*s)/2-ext[0]*s,oz=ry+(rh-(ext[3]-ext[2])*s)/2-ext[2]*s;
 const p=(x,z)=>[ox+x*s,oz+z*s];function fill(a,b,c,d,color){ctx.fillStyle=color;let q=p(a,c);ctx.fillRect(q[0],q[1],(b-a)*s,(d-c)*s);}function path(points,color,width){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();points.forEach((v,i)=>{let q=p(...v);if(i)ctx.lineTo(...q);else ctx.moveTo(...q);});ctx.stroke();}function text(t,x,z,color){let q=p(x,z);ctx.fillStyle=color;ctx.font=`bold ${opts.font||12}px monospace`;ctx.textAlign='center';ctx.fillText(t,...q);}function mark(x,z){let q=p(x,z);ctx.fillStyle='#ffe2a4';ctx.beginPath();ctx.arc(...q,Math.max(1.6,s*1.6),0,Math.PI*2);ctx.fill();}
 fill(-49,99,-344,-112,'#34334b');fill(-12,120,-46,30,'#3c343d');fill(-26,120,-112,-46,'#363d35');fill(-26,86,-112,-46,'#33544a');fill(-49,-26,-112,30,'#1b3f59');fill(-26,-12,-46,30,'#1b3f59');fill(-49,120,28.4,30,'#1b3f59');fill(87,99,-112,-30,'#66616a');fill(-12,98,21.9,26.9,'#66616a');
 G.avenues.forEach(x=>{let a=world('city',x,0),b=world('city',x,216);path([a,b],'#77727b',12*s);});G.streets.forEach(z=>path([world('city',0,z),world('city',148,z)],'#77727b',12*s));
 path([[10,-46],[10,-64],[-18,-64],[-18,-112]],'#a8c4a0',Math.max(1,2.2*s));path([[52,-46],[52,-64],[10,-64]],'#a8c4a0',Math.max(1,2.2*s));path([[86,-48],[78.5,-64],[52,-64]],'#a8c4a0',Math.max(1,2.2*s));path([[78.5,5.4],[78.5,-64]],'#a8c4a0',Math.max(1,1.3*s));
 if(opts.route){ctx.setLineDash([6,5]);path(route,'#e3b65b',2.5);ctx.setLineDash([]);}
 [[35,19],[70,19],world('city',91,202.7)].forEach(v=>mark(...v)); if(opts.labels){text('BIG CITY',25,-290,'#e3edf2');text('CEMETERY',30,-88,'#c7e9be');text('OLD TOWN',33,11,'#e3edf2');}
 return {p,s,ox,oz};}
// R246: perimeter architecture is built on the existing boundary, never on a parcel.
function perimeter({T,lv,label},region){
 const root=new T.Group();root.name=region==='city'?'CITY · SECURE PERIMETER':'OLD TOWN · RIVER AND MUNICIPAL BOUNDARIES';lv.scene.add(root);
 const batches=new Map();let count=0;
 function box(x,z,w,d,h,c,y=0){if(w<=0||d<=0)return;const list=batches.get(c)||[];list.push([x,y+h/2,z,w,h,d]);batches.set(c,list);count++;}
 function segment(axis,k,a,b,style){
  if(b<=a)return;const at=(u,depth,h,c,y=0,width=.22)=>axis==='x'?box(k,u,depth,width,h,c,y):box(u,k,width,depth,h,c,y);
  const rail=(depth,h,c,y)=>at((a+b)/2,depth,h,c,y,b-a);
  const stone=style==='stone',river=style==='river',works=style==='works';
  const base=stone?0x77716b:river?0x65686c:works?0x6a6661:0x5c6468, metal=river?0x8c9498:works?0x9a8b68:0x7d8788;
  rail(.28,stone?1.9:river?.42:.56,base,0);rail(.36,.12,0x99938c,stone?1.9:river?.42:.56);
  if(!stone){const top=river?1.1:2.35;for(let u=a+.22;u<b;u+=river?1.3:2.2){at(u,.16,top,metal,0,.15);if(!river)at(u,.08,top-.52,metal,.52,.06);}
   for(let y of river?[.62,1.04]:[.72,1.42,2.24])rail(.10,.09,metal,y);
   if(!river){for(let u=a+.65;u<b;u+=.65)at(u,.06,1.52,metal,.65,.045);}}
  else for(let u=a+.6;u<b;u+=4.5){at(u,.42,2.18,base,0,.54);at(u,.53,.12,0xa39a8b,2.18,.66);}
 }
 function board(text,x,z,ry,w=4.8){box(x,z,.12,.12,2.7,0x77777c);let m=label(text,'#f3d9a1',w,.55,x,2.25,z,false,false);m.rotation.y=ry;root.add(m);}
 function barricade(axis,k,u){const along=axis==='x';const put=(off,depth,w,h,c,y)=>along?box(k+depth,u+off,.28,w,h,c,y):box(u+off,k+depth,w,.28,h,c,y);for(const off of [-2.4,2.4])put(off,0,.24,1.25,0x555a61,0);put(0,0,5.2,.36,0xd18c3c,.72);for(let i=-5;i<=5;i+=2)put(i*.43,0,.35,.36,0xf2e5bf,.72);}
 if(region==='city'){
  // Inward faces align with the existing 0.4m / 147.6m / 216m collision limits.
  segment('x',.13,0,73,'stone');segment('x',.13,73,216,'works');
  segment('x',147.87,0,86,'works');segment('x',147.87,86,216,'works');
  segment('z',.13,0,74,'works');segment('z',.13,74,148,'works');
  // South city frontage: two existing openings only, never close the Edsel or cemetery routes.
  segment('z',216.14,0,29.6,'stone');segment('z',216.14,32.4,136,'stone');
  // City edge north of the two portal mouths; the continuation shares Old Town's seam.
  segment('x',147.87,216,232,'works');
  for(const z of [40,108,176]){barricade('x',.22,z);barricade('x',147.78,z);}
  for(const x of [6,40,74,108,142])barricade('z',.22,x);
  for(const x of [6,74,108]){barricade('z',216.22,x);board('CITY WORKS · ROAD CLOSED',x,216.02,Math.PI,4.6);}
  // Safety backstop is wider than any possible movement step, not a new walkable zone.
  lv.solids.push([-1000,0.4,-1000,1000],[147.6,1000,-1000,1000],[-1000,1000,-1000,.4],[-1000,1000,233,1000]);
 }else{
  // Existing river promenade collision begins at 28.2; give it a continuous visible railing.
  segment('z',28.34,-12,100,'river');segment('z',28.6,100,119.8,'river');
  segment('x',-26.0,-112,-46,'river');segment('x',119.8,-46,28.6,'works');
  // Retaining walls on the seam only where no road or pedestrian opening exists.
  segment('z',-112,-26,-19.4,'stone');segment('z',-112,-16.6,87,'stone');segment('z',-112,98.6,120,'stone');
  board('RIVERFRONT · NO ACCESS BEYOND RAIL',64,28.34,Math.PI,5.5);
  board('MUNICIPAL LAND · NO ACCESS',119.8,8,-Math.PI/2,4.8);
 }
 const g=new T.BoxGeometry(1,1,1),matrix=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),sc=new T.Vector3();
 for(const [color,rows] of batches){const m=new T.InstancedMesh(g,new T.MeshPhongMaterial({color,flatShading:true,shininess:6}),rows.length);rows.forEach((v,i)=>{matrix.compose(p.set(...v.slice(0,3)),q,sc.set(...v.slice(3)));m.setMatrixAt(i,matrix);});m.instanceMatrix.needsUpdate=true;m.frustumCulled=false;root.add(m);}
 root.userData.perimeterInstances=count;return root;
}
function installOld({T,lv,label,ghost}){
 const root=new T.Group();root.name='OLD TOWN · EXPANSION CEMETERY';lv.scene.add(root);const boxes=new Map(),edges=[];let seed=421;function rnd(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;}function solid(a,b,c,d){lv.solids.push([a,b,c,d]);}
 function box(x,z,w,d,h,c,y=0,collide=false){let a=boxes.get(c)||[];a.push([x,y+h/2,z,w,h,d]);boxes.set(c,a);if(collide)solid(x-w/2,x+w/2,z-d/2,z+d/2);}
 function plane(a,b,c,d,col,y=.012){const m=new T.Mesh(new T.PlaneGeometry(b-a,d-c),new T.MeshBasicMaterial({color:col,side:T.DoubleSide}));m.rotation.x=-Math.PI/2;m.position.set((a+b)/2,y,(c+d)/2);root.add(m);}
 function line(a,b,c,d,y,col=0xd4b26b){let v=edges.find(e=>e.color===col);if(!v){v={color:col,pts:[]};edges.push(v);}v.pts.push(a,y,b,c,y,d);}
 function sign(t,x,z,y,w=4,ry=0){let s=label(t,'#f1deb2',w,.45,x,y,z,false,false);s.rotation.y=ry;root.add(s);}
 function wall(a,b,c,d,h=1.6,col=0x5c5b62){box((a+b)/2,(c+d)/2,b-a,d-c,h,col,0,true);}
 function fenceX(x,a,b){wall(x-.15,x+.15,a,b,.42,0x55535a);for(let z=a+.4;z<b;z+=2)box(x,z,.16,.16,1.8,0x7d8184,.4);line(x,a,x,b,2.04,0x7d8184);line(x,a,x,b,1.1,0x7d8184);}
 function fenceZ(z,a,b){wall(a,b,z-.15,z+.15,.42,0x55535a);for(let x=a+.4;x<b;x+=2)box(x,z,.16,.16,1.8,0x7d8184,.4);line(a,z,b,z,2.04,0x7d8184);line(a,z,b,z,1.1,0x7d8184);}
 function tree(x,z,old=false){box(x,z,.34,.36,3.8,0x624b40,0,true);for(let j=0;j<3;j++){let g=new T.Mesh(new T.ConeGeometry(old?1.1:1.55,2.8,7),new T.MeshBasicMaterial({color:old?0x445149:0x50724c}));g.position.set(x,3.4+j*.65,z);root.add(g);}}
 function grave(x,z,old){let h=.65+rnd()*.65;box(x,z,.65,.22,h,old?0x777777:0xb8b8ac,0,true);box(x,z+.6,.95,1.35,.17,old?0x4c514a:0x91968b,0);if(old&&rnd()<.3){box(x,z,.12,.17,.55,0x77706a,h);box(x,z,.55,.18,.12,0x77706a,h+.29);}}
 function lamp(x,z){box(x,z,.14,.14,3.4,0x55505a,0,true);box(x,z,.52,.52,.26,0xffdca0,3.35);}
 function arch(x,z,t){box(x-1.6,z,.6,.7,3.1,0x878479,0,true);box(x+1.6,z,.6,.7,3.1,0x878479,0,true);box(x,z,3.8,.7,.5,0x878479,3.0);sign(t,x,z+.37,3.24,3.45);sign(t,x,z-.37,3.24,3.45,Math.PI);}
 // New continuous terrain. Existing buildings are not moved.
 plane(-26,120,-112,-46,0x303a33);plane(76,120,-46,-30,0x3c393c);plane(-26,-12,-46,-45.9,0x303a33);plane(-47,-26,-112,-46,0x214657,-.15);plane(-26,-12,-46,28.4,0x214657,-.15);
 plane(87,99,-112,-30,0x242631,.032);plane(85,87,-112,-30,0x77706b,.034);plane(99,101,-112,-30,0x77706b,.034);for(let z=-111;z<-30;z+=4)line(93,z,93,Math.min(z+2,-30),.045);
 // Waterfront and perimeter. Seam openings are the only exceptions.
 solid(-26.15,-25.85,-112,-46);fenceZ(-46,-26,-12);fenceX(119.8,-112,-46);solid(119.65,119.95,-46,30);solid(100,119.8,28.45,28.75);solid(-26,-19.4,-112.15,-111.85);solid(-16.6,87,-112.15,-111.85);solid(98.6,120,-112.15,-111.85);
 // Rebuild outer limit at the river and close the gaps behind existing frontage.
 solid(-1000,-26,-1000,1000);solid(120,1000,-1000,1000);solid(-1000,1000,30,1000);solid(-1000,1000,-1000,-113);
 solid(-26,-19.4,-113,-112);solid(-16.6,87,-113,-112);solid(98.6,120,-113,-112);
 // The old gate line is still the boundary between the gardens and cemetery, with two real openings.
 arch(10,-46,'RIVER GATE');arch(52,-46,'EDSEL GATE');arch(-18,-110.9,'CITY ALLEY');arch(78.5,-46,'PLANT GATE');plane(77.1,79.9,-46,6.1,0x6d6960,.021);fenceX(80.4,-45,9);fenceX(76.1,-45,-11);sign('CEMETERY ↑',78.5,4.0,2.2,2.5);
 // Main path and crossing corridors; the smaller paths lead to grave plots.
 plane(-19.3,-16.7,-112,-62,0x706b62,.025);plane(-19.3,85,-65.4,-62.6,0x81796a,.025);plane(8.6,11.4,-64,-46,0x81796a,.025);plane(50.6,53.4,-64,-46,0x81796a,.025);plane(74,85,-64,-46,0x615f55,.024);plane(25,27.8,-105,-64,0x706b62,.025);plane(24,66,-96.5,-93.5,0x706b62,.025);plane(64,67,-95,-64,0x706b62,.025);
 // A ceremonial plaza with a lit monument and a separate old coastal quarter.
 plane(45,76,-93,-68,0x77746b,.027);box(59,-80,6,6,.45,0x9a9587,0,true);box(59,-80,3.5,3.5,.65,0xa9a397,.45);box(59,-80,1.6,1.6,6.8,0xc0b8a8,1.1);box(59,-80,2.2,2.2,.35,0xd3c5a6,7.9);sign('FOUNDERS MEMORIAL',59,-76.75,1.55,5.6);for(let x of [47,72])for(let z of [-91,-70])lamp(x,z);
 // Historical-inspired lattice moon tower, beside the old riverbank.
 const tx=-22,tz=-83;box(tx,tz,3.8,3.8,.55,0x64666a,0,true);for(let j=0;j<4;j++){let a=j*Math.PI/2+Math.PI/4;let x=tx+Math.cos(a)*1.25,z=tz+Math.sin(a)*1.25;box(x,z,.13,.13,17,0x9b9ba0,.55);for(let y=1;y<17;y+=2.6){const b=a+Math.PI/2,xx=tx+Math.cos(b)*1.25,zz=tz+Math.sin(b)*1.25;let v=edges.find(e=>e.color===0x9b9ba0);if(!v){v={color:0x9b9ba0,pts:[]};edges.push(v);}v.pts.push(x,y,z,xx,y+2.6,zz,x,y+2.6,z,xx,y,zz);}}
 box(tx,tz,4.0,4.0,.22,0x9799a0,17.4);for(let j=0;j<6;j++){let a=j*Math.PI/3;box(tx+Math.cos(a)*1.6,tz+Math.sin(a)*1.6,.64,.64,.45,0xd4e7ff,17.62);}const moon=new T.PointLight(0xc8dcff,1.9,42,1.5);moon.position.set(tx,17.6,tz);root.add(moon);sign('MOONLIGHT TOWER · 1890',-22,-80.6,2.2,4.2);
 // Grave fields separated by broad public walking paths. Keep the principal routes clear.
 const fields=[[-14,5,-108,-69,true],[15,23,-108,-69,true],[30,42,-107,-69,false],[69,82,-108,-99,false],[-14,5,-59,-49,true],[15,47,-59,-49,false],[57,70,-59,-49,false]];
 for(let [a,b,c,d,old] of fields){for(let z=c+2;z<d-1;z+=4.2)for(let x=a+1.6;x<b-1;x+=3.8){if(rnd()<.16)continue;grave(x+(rnd()-.5)*.4,z,old);}for(let x=a+1;x<b-1;x+=9){tree(x,c+.8,old);}}
 // Low hedge partitions provide winding side passages; their gaps are intentional.
 for(let [a,b,z] of [[-13,1,-89],[15,22,-89],[30,41,-89],[30,41,-78],[15,22,-77],[-13,0,-77]])wall(a,b,z-.28,z+.28,1.25,0x465747);
 sign('OLD RIVER BURIAL GROUNDS',-9,-67,2.1,5.4);sign('FOUNDERS WALK',43,-67,2.1,4.2);sign('CITY SHORTCUT',-18,-66,2.1,3.7);sign('OLD HEDGE MAZE',66,-60.6,2.1,3.8);
 // East edge industrial reserve: inaccessible storage silhouettes behind its fence.
 for(let z=-108;z<-48;z+=13){box(112,z,10,8,4.5,0x514b49,0,true);box(112,z,10.4,8.4,.28,0x73706c,4.5);}
 fenceX(104,-112,-47);sign('MUNICIPAL WORKS · NO ACCESS',104,-68,2.2,6,Math.PI/2);
 const geo=new T.BoxGeometry(1,1,1),matrix=new T.Matrix4(),pos=new T.Vector3(),q=new T.Quaternion(),sc=new T.Vector3();for(let [color,rows] of boxes){let m=new T.InstancedMesh(geo,new T.MeshPhongMaterial({color,flatShading:true,shininess:5}),rows.length);rows.forEach((r,i)=>{matrix.compose(pos.set(...r.slice(0,3)),q,sc.set(...r.slice(3)));m.setMatrixAt(i,matrix);});m.instanceMatrix.needsUpdate=true;m.frustumCulled=false;root.add(m);}for(let e of edges){let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(e.pts,3));root.add(new T.LineSegments(g,new T.LineBasicMaterial({color:e.color})));}
 const gs=[ghost(),ghost()];gs.forEach((g,i)=>{g.visible=false;g.position.set(i?1:-12,.3,i?-101:-81);root.add(g);});let wasIn=false,roll=false,notice=0;
 function frame(dt,t,x,z,night,wet){let inside=x>-26&&x<24&&z<-46&&z>-112;if(inside&&!wasIn)roll=Math.random()<.5;wasIn=inside;let n=night?(wet?2:roll?1:0):0;notice=Math.max(0,notice-dt);gs.forEach((g,i)=>{g.visible=i<n;if(!g.visible)return;let p=g.position,dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);if(inside&&d<14&&d>1.3){p.x+=dx/d*.95*dt;p.z+=dz/d*.95*dt;}else{p.x+=Math.cos(t*.17+i*2)*.3*dt;p.z+=Math.sin(t*.13+i*2)*.3*dt;}p.x=Math.max(-24,Math.min(22,p.x));p.z=Math.max(-110,Math.min(-48,p.z));p.y=.3+.14*Math.sin(t*2+i);g.rotation.y=Math.atan2(dx,dz);g.userData.mat.opacity=.24+.10*Math.sin(t*5+i);g.userData.emat.opacity=.44;});return inside&&gs.some(g=>g.visible&&Math.hypot(x-g.position.x,z-g.position.z)<1.5)&&notice===0?(notice=15,true):false;}
 perimeter({T,lv,label},'old');
 return {root,frame,moon,ghosts:gs};
}
function installCity({T,lv,label}){
 const root=new T.Group();root.name='BIG CITY · PERIMETER RESERVES';lv.scene.add(root);const material=new Map();function box(x,z,w,d,h,c,y=0){if(!material.has(c))material.set(c,new T.MeshBasicMaterial({color:c}));let m=new T.Mesh(new T.BoxGeometry(w,h,d),material.get(c));m.position.set(x,y+h/2,z);root.add(m);return m;}
 function sign(text,x,z,ry){let m=label(text,'#ffe7ae',5.7,.45,x,2.5,z,false,false);m.rotation.y=ry;root.add(m);}
 // Existing city collision perimeter remains. These visible barriers explain it.
 for(let x of G.avenues){sign(x<74?'MUNICIPAL AIRPORT · CLOSED':'MILITARY RESERVE · CLOSED',x,.55,0);}

 // Scenery beyond existing boundaries only; no interior map parcels are replaced.
 for(let x=5;x<70;x+=13){box(x,-20,11,12,4.2,0x777f83);box(x,-20,11.6,12.6,.3,0x9d9a8d,4.2);}for(let x=81;x<146;x+=13){box(x,-22,10,14,5.5,0x586153);box(x,-22,10.6,14.6,.3,0x717763,5.5);}
 for(let z=10;z<215;z+=18){box(165,z,12,12,4+z%7,0x514c4b);box(-17,z,9,13,3.5,0x515f59);}
 // Airport beyond the north-west perimeter: runway, apron and a small aircraft silhouette.
 box(35,-44,70,13,.08,0x55585e,-.06);for(let x=6;x<66;x+=7)box(x,-44,3.8,.22,.025,0xe9e5d5,.025);
 box(41,-29,1.8,11,1.6,0xc0c8cc,.2);box(41,-30,10,2.1,.38,0xc0c8cc,.9);box(41,-24.8,4.2,1.3,.28,0xc0c8cc,1.1);box(41,-24.9,.26,1.5,1.6,0x7496b6,1.2);
 box(12,-18,3.8,3.8,9,0x707f8b);box(12,-18,5,5,1.7,0x9fc1cf,9);box(12,-18,5.5,5.5,.4,0x55616a,10.7);
 // Closed military reservation with warehouses and watch posts, not playable facilities.
 for(let x of [83,144]){box(x,-15,2.8,2.8,5.6,0x6d6c57);box(x,-15,3.8,3.8,1.4,0x858573,5.6);box(x,-15,4.2,4.2,.25,0x525b50,7);}
 for(let x=78;x<148;x+=2)box(x,-3,.10,.10,2.6,0x747c6c);box(113,-3,70,.10,.1,0x747c6c,2.4);
 // Derelict industrial edge: tanks, stacks and storage containers. West side remains closed municipal land.
 for(let z=80;z<180;z+=17){box(160,z,3.2,7,3,0x6d5950);box(160,z+3.1,3.2,.12,3,0x8e7965);box(170,z,2.5,2.5,13,0x625756);}
 for(let z=20;z<205;z+=17){box(-13,z,.8,.8,4,0x5e5247);let t=new T.Mesh(new T.ConeGeometry(2.5,4.8,7),new T.MeshBasicMaterial({color:0x465b4d}));t.position.set(-13,5,z);root.add(t);}
 sign('INDUSTRIAL WASTELAND · CLOSED',147.2,142,-Math.PI/2);sign('ROAD CLOSED · CITY WORKS',.8,108,Math.PI/2);
 // Real pavement at the two portals, coincident with the Old Town region.
 box(142,224,12,16,.025,0x242631,-.01);box(31,224,2.8,16,.025,0x706b62,-.01);
 perimeter({T,lv,label},'city');
 return root;
}
const api=Object.freeze({G,world,local,crossing,route,cityStops,atlas,installOld,installCity});if(typeof module==='object'&&module.exports)module.exports=api;else root.ConveyorWorldGeography=api;
})(globalThis);
