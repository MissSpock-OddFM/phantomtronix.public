(function(root){'use strict';
// R241: Edsel Avenue's local destinations. All dimensions in the existing riverfront world.
const parcels=Object.freeze([
 {id:'lou-salvage',name:'LOU’S SALVAGE',sub:'USED PARTS • CASH PAID',side:1,z:4.7,w:7.6,kind:'salvage',floors:2,brick:0x68423a,trim:0x9a8b70,accent:0xe9b65b,old:true},
 {id:'barber',name:'CLIP JOINT',sub:'BARBER • EST. 1968',side:1,z:-3.3,w:7.8,kind:'barber',floors:2,brick:0x69524a,trim:0xccc1a9,accent:0xc95753,old:true},
 {id:'circuit-repair',name:'CIRCUIT & SOCKET',sub:'RADIO • TV • ROBOT REPAIR',side:1,z:-11.5,w:8.2,kind:'repair',floors:2,brick:0x55474a,trim:0x857a66,accent:0x61b8c5,old:true},
 {id:'brickline-flats',name:'BRICKLINE FLATS',sub:'APARTMENTS • 1–12',side:1,z:-20.9,w:10,kind:'residence',floors:4,brick:0x75463b,trim:0xb29b80,accent:0xe5ca9d,units:12,old:true},
 {id:'river-residences',name:'RIVER HOTEL',sub:'RESIDENCES • 1–16',side:-1,z:18.3,w:9.2,kind:'residence',floors:5,brick:0x77434d,trim:0xc4ad8e,accent:0xf1cb8e,units:16,old:true},
 {id:'corner-market',name:'EDSEL MARKET',sub:'GROCERIES • COFFEE • NEWS',side:-1,z:9.1,w:8.8,kind:'market',floors:2,brick:0x735343,trim:0xbaa98c,accent:0xd9bd63,old:true},
 {id:'betty-salon',name:'BETTY BOLTS',sub:'SALON • ANTENNA STYLING',side:-1,z:.3,w:8.4,kind:'salon',floors:2,brick:0x6a555e,trim:0xd1a9b5,accent:0xee8fbb},
 {id:'romeo-flowers',name:'ROMEO’S FLOWERS',sub:'FLOWERS • GIFTS',side:-1,z:-7.9,w:7.6,kind:'florist',floors:2,brick:0x6f6556,trim:0xa7b29b,accent:0x83c79a},
 {id:'lola-boutique',name:'LASER / STUDIO',sub:'LOLA • DESIGN & VINTAGE',side:-1,z:-15.6,w:7.4,kind:'boutique',floors:3,brick:0x464954,trim:0x9ea5ae,accent:0xdba1dc},
 {id:'doc-socket',name:'DOC SOCKET',sub:'NEIGHBORHOOD CLINIC',side:-1,z:-22.9,w:6.8,kind:'clinic',floors:2,brick:0x626568,trim:0xbac6b9,accent:0x9bd6c0}
].map(Object.freeze));
function install({THREE:T,lot,block,label}){
 const group=new T.Group();group.name='EDSEL AVENUE • SMALL LIVES';lot.scene.add(group);
 const mats=new Map(),edges=new T.LineBasicMaterial({color:0x403944,transparent:true,opacity:.32});
 const destinations=[], batches=new Map(), outlinePositions=[];let current;
 function mat(c,glow=false){let key=c+':'+glow;if(!mats.has(key))mats.set(key,glow?new T.MeshBasicMaterial({color:c}):new T.MeshPhongMaterial({color:c,flatShading:true,shininess:8}));return mats.get(key);}
 function worldBox(n,x,y,z,w,h,d,c,glow=false,outline=false){const material=mat(c,glow),rows=batches.get(material)||[];rows.push({x,y:y+h/2,z,w,h,d});batches.set(material,rows);
  if(outline){const corners=[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1],[-1,1,-1],[1,1,-1],[1,1,1],[-1,1,1]];for(const [a,b] of [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]])for(const i of [a,b]){let q=corners[i];outlinePositions.push(x+q[0]*w/2,y+h/2+q[1]*h/2,z+q[2]*d/2);}}
 }
 function flush(){const geo=new T.BoxGeometry(1,1,1),matrix=new T.Matrix4(),scale=new T.Vector3(),position=new T.Vector3(),rotation=new T.Quaternion();for(const [material,rows] of batches){const o=new T.InstancedMesh(geo,material,rows.length);o.name='Edsel Avenue architecture';rows.forEach((r,i)=>{matrix.compose(position.set(r.x,r.y,r.z),rotation,scale.set(r.w,r.h,r.d));o.setMatrixAt(i,matrix);});o.instanceMatrix.needsUpdate=true;o.frustumCulled=false;group.add(o);}if(outlinePositions.length){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(outlinePositions,3));group.add(new T.LineSegments(g,edges));}}

 // Local u is along the street, v increases inward from the storefront.
 function px(v){return current.front-current.p.side*v;}
 function zz(u){return current.p.z+u;}
 function box(n,u,y,v,w,h,d,c,glow=false,outline=false){return worldBox(n,px(v),y,zz(u),d,h,w,c,glow,outline);}
 function solid(u0,u1,v0,v1){let a=px(v0),b=px(v1);block(Math.min(a,b),Math.max(a,b),zz(u0),zz(u1));}
 function furniture(n,u,y,v,w,h,d,c){box(n,u,y,v,w,h,d,c,false,true);if(y<1.6)solid(u-w/2,u+w/2,v-d/2,v+d/2);}
 function sign(text,color,w,h,u,y,v){const o=label(text,color,w,h,px(v),y,zz(u),false,false);o.rotation.y=current.p.side*Math.PI/2;group.add(o);return o;}
 function windowPane(u,y,v,w,h,lit){box('window recess',u,y,v,w+.15,h+.12,.075,0x353640);box('window glass',u,y+.04,v-.047,w,h,.025,lit?0xc1ac7e:0x424e60,lit);box('window mullion',u,y+.04,v-.075,.047,h,.035,current.p.trim);box('window sill',u,y-.045,v-.10,w+.24,.09,.19,current.p.trim);}
 function display(u,w){const v=-.018;const m=new T.Mesh(new T.PlaneGeometry(w,1.9),new T.MeshBasicMaterial({color:0xb5ddd9,transparent:true,opacity:.13,depthWrite:false,side:T.DoubleSide}));m.name='storefront glass';m.position.set(px(v),1.46,zz(u));m.rotation.y=current.p.side*Math.PI/2;group.add(m);box('display sill',u,.06,0,w,.44,.24,current.p.trim);box('window frame',u,1.39,-.06,w,.065,.09,current.p.trim);box('window divider',u,.50,-.06,.07,1.92,.09,current.p.trim);}
 function shelf(u,v,w){furniture('display shelving',u,0,v,w,.19,.52,0x55493e);for(let i=0;i<3;i++){box('shelf',u,.44+i*.43,v,w,.07,.50,0x9b8166);for(let j=0;j<Math.floor(w/.34);j++){box('stock',u-w/2+.18+j*.34,.51+i*.43,v,.21,.24,.28,[0xbb9564,0x779c9e,0xa27b81,0xd1c7a5][(i+j)%4]);}}}
 function counter(u,v,w=2.3){furniture('service counter',u,0,v,w,.91,.62,0x675346);box('countertop',u,.91,v,w+.12,.09,.74,0xc3b39a);box('cash register',u+.55,1,v,.36,.25,.31,0x38414b);}
 function seat(u,v,c=0x8c514b){furniture('chair base',u,0,v,.49,.42,.49,0x4c4948);box('chair cushion',u,.42,v,.55,.13,.55,c);box('chair back',u,.55,v+.21,.55,.48,.12,c);}
 function plant(u,v){furniture('plant pot',u,0,v,.32,.38,.32,0x966b4d);box('plant leaves',u,.36,v,.48,.51,.44,0x52855b);box('flowers',u,.80,v,.24,.13,.24,0xde8eae);}
 function decorate(p){const a=p.w/2;
  if(p.kind==='residence'){furniture('mailboxes',-a+1.05,0,1.2,.92,1.30,.38,0x777e81);for(let i=0;i<4;i++)for(let j=0;j<3;j++)box('mail slot',-a+.71+j*.28,.40+i*.23,.99,.22,.11,.035,0x333943);seat(a-1,2.1,0x797e89);plant(-a+.8,4.2);box('stairwell door',0,.08,4.95,1.2,2.35,.10,0x5c514b);sign('RESIDENT ACCESS','#e6ceac',2.4,.31,0,2.73,4.82);}
  else if(p.kind==='barber'||p.kind==='salon'){for(const u of [-a+1.05,a-1.05]){seat(u,2.35,p.kind==='salon'?0xa86589:0x9b5046);box('mirror',u,1.03,3.55,1.0,1.10,.06,0x91b4ba,true);furniture('styling shelf',u,0,3.45,1.2,.85,.4,0x655660);}counter(0,4.35,1.6);if(p.kind==='barber'){for(let i=0;i<7;i++)box('barber pole',a-.30,.80+i*.18,-.21,.17,.17,.22,i%2?0xe7e3dc:0xbd454c,true);}}
  else if(p.kind==='florist'){for(const u of [-a+1,a-1])for(const v of [1.1,2.25,3.4])plant(u,v);counter(0,4.5,1.65);}
  else if(p.kind==='boutique'){for(const u of [-a+1,a-1]){furniture('display plinth',u,0,1.6,.68,.28,.66,0x777580);box('display torso',u,.28,1.6,.40,.65,.32,u<0?0xc58bab:0x80a5b1);box('display head',u,.93,1.6,.27,.25,.25,0xaaaab1);shelf(u,3.45,1.1);}counter(0,4.4,1.65);}
  else if(p.kind==='clinic'){seat(-a+.8,1.2,0x78999b);seat(-a+.8,2.25,0x78999b);furniture('exam couch',a-1,0,3.55,.72,.72,1.75,0x9bbdb3);counter(0,4.4,1.5);}
  else {for(const u of [-a+1,a-1]){shelf(u,1.25,1.25);shelf(u,3.15,1.25);}counter(0,4.5);if(p.kind==='repair'||p.kind==='salvage'){box('old radio',-a+1,.75,1.25,.60,.38,.36,0x333c47);box('radio dial',-a+1,.85,1.04,.22,.12,.04,0xc5c194,true);}}
 }
 function building(p){const front=p.side===1?85.92:100.08,depth=5.25,a=p.w/2,h=3.25+(p.floors-1)*2.65;current={p,front};
  box('foundation and floor',0,-.045,depth/2,p.w,.06,depth,0x736d68);box('rear wall',0,0,depth,p.w,h,.22,p.brick);solid(-a,a,depth-.12,depth+.12);
  for(const u of [-a+.11,a-.11]){box('party wall',u,0,depth/2,.22,h,depth,p.brick);solid(u-.11,u+.11,0,depth);}
  box('roof',0,h-.14,depth/2,p.w+.13,.22,depth+.24,0x3e3a40);box('ground floor ceiling',0,3.07,depth/2,p.w,.14,depth,0x68636a);
  box('upper masonry',0,3.2,0,p.w,h-3.2,.27,p.brick);box('sign fascia',0,2.54,-.055,p.w,.63,.24,p.old?p.trim:0x34333c);
  box('cornice',0,3.12,-.14,p.w+.12,.12,.38,p.trim);box('roof cornice',0,h-.24,-.16,p.w+.22,.22,.40,p.trim);
  const gap=.78;for(const s of [-1,1]){let u=s*(a+gap)/2;let w=a-gap;display(u,w-.35);box('entry jamb',s*(gap+.06),0,0,.12,2.53,.28,p.trim);box('outer pilaster',s*(a-.13),0,0,.26,2.54,.28,p.brick);solid(s<0?-a:gap,s<0?-gap:a,-.12,.15);}
  box('entry threshold',0,.01,0,1.56,.035,.43,0x9e978d);box('entry lintel',0,2.40,-.055,1.56,.13,.19,p.trim);
  // Recessed portal remains clear for a .39-radius resident and .32-radius player.
  sign(p.name,p.old?'#292329':'#f2dfdd',p.w-.40,.50,0,2.88,-.19);sign(p.sub,'#ffe7b0',p.w-.65,.26,0,2.36,-.16);
  if(p.kind!=='residence'&&p.kind!=='clinic'){box('awning',0,2.59,-.48,p.w-.5,.10,.80,p.accent);if(p.old)for(let k=0;k<Math.floor(p.w/.72);k++)box('awning stripe',-a+.42+k*.72,2.695,-.48,.29,.035,.77,p.trim);}
  for(let f=1;f<p.floors;f++){const yy=3.25+(f-1)*2.65;box('stone floor band',0,yy+.07,-.12,p.w,.11,.20,p.trim);const n=Math.max(3,Math.floor(p.w/1.65));for(let j=0;j<n;j++){let u=-a+(j+.5)*p.w/n;windowPane(u,yy+.6,-.16,.83,1.26,(j+f+p.z*10|0)%3===0);}}
  if(p.old){for(let j=0;j<8;j++){const u=-a+.37+((j*1.73)% (p.w-.75));box('weathered brick patch',u,3.42+(j%3)*.35,-.145,.43,.105,.035,j%2?0x59464a:0x947164);}}
  decorate(p);
  destinations.push(Object.freeze({id:p.id,name:p.name,kind:p.kind,units:p.units||0,entrance:{x:px(-.95),z:p.z},inside:{x:px(1.0),z:p.z},footprint:{x0:Math.min(px(0),px(depth)),x1:Math.max(px(0),px(depth)),z0:p.z-a,z1:p.z+a}}));
 }
 // Two continuous sidewalk slabs; the historic loft, street lamps, road and turn are untouched.
 worldBox('west concrete sidewalk',87,.001,-3.15,1.98,.025,45.1,0x59535a);
 worldBox('east concrete sidewalk',99,.001,-1.15,1.98,.025,49.5,0x696267);
 for(let z=-25;z<=20;z+=2.4){worldBox('west sidewalk expansion joint',87,.027,z,1.95,.007,.024,0x413b44);worldBox('east sidewalk expansion joint',99,.027,z,1.95,.007,.024,0x4a4247);}
 // Continuous back boundary replaces the original broad building blockers. Close side gaps without blocking doors.
 block(76.6,80.55,-45,9);block(105.45,120,-45,30);
 for(const side of [1,-1]){const rows=parcels.filter(p=>p.side===side).sort((a,b)=>a.z-b.z),front=side===1?85.92:100.08,back=front-side*5.25,lo=-45,hi=side===1?9:30;let start=lo;
  for(const p of rows){let edge=p.z-p.w/2;if(edge>start)block(Math.min(front,back),Math.max(front,back),start,edge);start=p.z+p.w/2;}
  if(start<hi)block(Math.min(front,back),Math.max(front,back),start,hi);
 }
 parcels.forEach(building);flush();
 lot.neighborhoodDestinations=Object.freeze(destinations);lot.atlasLabels=(lot.atlasLabels||[]).concat([{text:'EDSEL AVE',x:93,z:-9},{text:'BRICKLINE',x:83,z:-21},{text:'RIVER APTS',x:103,z:18}]);
 return Object.freeze({group,destinations,contains(x,z){return destinations.find(d=>x>d.footprint.x0&&x<d.footprint.x1&&z>d.footprint.z0&&z<d.footprint.z1)||null;}});
}
const api=Object.freeze({parcels,install});if(typeof module==='object'&&module.exports)module.exports=api;else root.ConveyorEdselNeighborhood=api;
})(globalThis);
