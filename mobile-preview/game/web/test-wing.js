/* R244: isolated test wing and Sunset Cove neighborhood. */
(function(scope){'use strict';
function install(api,foyer,studio,box,sign){
 const T=api.THREE;
 function level(name,w,d,ceiling=3.4){const lv=api.newLevel({name,W:w,D:d,bounds:{x0:.25,x1:w-.25,z0:.25,z1:d-.25},fogNear:40,fogFar:75});lv.scene.background=new T.Color(0x171d25);box(lv,0,0,w,d,-.16,.16,0x353b46,false,true);box(lv,0,0,w,d,ceiling,.16,0x232833,false,true);for(const q of [[0,0,.2,d],[w-.2,0,w,d],[.2,0,w-.2,.2],[.2,d-.2,w-.2,d]])box(lv,...q,0,ceiling,0x333746,true,true);return lv;}
 function door(lv,x,z,axis,label){const side=axis==='west'?1:axis==='east'?-1:0;const rot=side*Math.PI/2;const m=axis==='north'?0:axis==='south'?Math.PI:rot;const face=axis==='west'?x+.035:axis==='east'?x-.035:x;const fz=axis==='north'?z+.035:axis==='south'?z-.035:z;
 if(side){box(lv,x-.04,z-.82,x+.04,z+.82,0,2.4,0x202c35,false,true);box(lv,x-.055,z-.90,x+.055,z+.90,2.4,.12,0x72a6a7,false,true);box(lv,x-.08,z+.53,x+.08,z+.62,1,.08,0xd7b576,false,true);}else{box(lv,x-.82,z-.04,x+.82,z+.04,0,2.4,0x202c35,false,true);box(lv,x-.90,z-.055,x+.90,z+.055,2.4,.12,0x72a6a7,false,true);box(lv,x+.53,z-.08,x+.62,z+.08,1,.08,0xd7b576,false,true);}
 // Sign in front of the solid door, with actual readable text facing the approach.
 sign(lv.scene,label,face+side*.065,2.78,fz+(axis==='north'?.065:axis==='south'?-.065:0),2.6,m,'#b8e4de');}
 function interact(lv,rect,aim,text,act){lv.interacts.push({x0:rect[0],x1:rect[1],z0:rect[2],z1:rect[3],aim:[aim],text:'F · '+text,once:true,act});}
 const hall=level('CONVEYOR CLUB · TEST WING',6,34);
 door(hall,3,.24,'north','RETURN TO CLUB');interact(hall,[1.9,4.1,.55,2.0],[3,1.4,.25],'RETURN TO CLUB',()=>api.enter(foyer,9.12,16.25,Math.PI/2));
 sign(hall.scene,'EXPERIMENTAL TEST WING',3,2.85,33.73,5.1,Math.PI,'#e5bf7c');
 hall.atlasLabels=[{x:3,z:1,text:'EXIT'}];const rooms=[];
 for(let j=0;j<5;j++){const z=5+j*6;box(hall,.25,z-2.7,5.75,z-2.45,.004,.015,0x506671,false,true);box(hall,1.0,z-.9,5.0,z+.9,3.26,.08,0xc0d8c9,false,true);}
 // R244: a separate, measured outdoor neighborhood, not an editor.
 const lab=api.newLevel({name:'TEST 01 · SUNSET COVE',W:64,D:54,bounds:{x0:.25,x1:63.75,z0:.25,z1:53.75},fogNear:55,fogFar:110});
 lab.scene.background=new T.Color(0x9edce4);lab.scene.fog=new T.Fog(0x9edce4,55,110);
 const B=(x0,z0,x1,z1,y,h,c,solid=false)=>box(lab,x0,z0,x1,z1,y,h,c,solid,true);
 const labels=[],buildings=[];
 function plate(text,x,y,z,w,h,rot,bg,fg){const c=scope.document.createElement('canvas');c.width=768;c.height=Math.max(96,Math.round(768*h/w));const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);g.strokeStyle=fg;g.lineWidth=5;g.strokeRect(8,8,c.width-16,c.height-16);g.fillStyle=fg;g.font=`bold ${Math.floor(c.height*.67)}px sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(text,c.width/2,c.height/2,c.width-30);const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),side:T.DoubleSide}));m.position.set(x,y,z);m.rotation.y=rot;lab.scene.add(m);}
 function cylinder(x,z,y,h,r1,r2,c){const m=new T.Mesh(new T.CylinderGeometry(r1,r2,h,9),new T.MeshBasicMaterial({color:c}));m.position.set(x,y+h/2,z);lab.scene.add(m);return m;}
 function palm(x,z){cylinder(x,z,0,3.8,.12,.19,0x98734d);lab.solids.push([x-.20,x+.20,z-.20,z+.20]);for(let k=0;k<8;k++){const a=k*Math.PI/4,m=new T.Mesh(new T.BoxGeometry(.37,.11,1.9),new T.MeshBasicMaterial({color:k%2?0x3e9b65:0x287a52}));m.position.set(x+Math.sin(a)*.78,3.72+(k%2)*.12,z+Math.cos(a)*.78);m.rotation.y=a;m.rotation.x=.22;lab.scene.add(m);}cylinder(x,z,3.64,.35,.2,.3,0x387c4c);}
 function pot(x,z){cylinder(x,z,0,.52,.33,.23,0xcb7655);cylinder(x,z,.45,.46,.39,.25,0x559b54);lab.solids.push([x-.34,x+.34,z-.34,z+.34]);}
 function bench(x,z){B(x-1,z-.3,x+1,z+.3,.45,.12,0xe5d5a5,true);B(x-1,z-.32,x+1,z-.23,.57,.45,0xf0ebcc);for(const q of [-.72,.72])B(x+q-.09,z-.24,x+q+.09,z+.24,0,.45,0x567b7e);}
 function lamp(x,z){cylinder(x,z,0,2.7,.06,.12,0x3b7075);cylinder(x,z,2.7,.34,.23,.15,0xffe6a3);cylinder(x,z,3.04,.12,.15,.25,0x3b7075);lab.solids.push([x-.14,x+.14,z-.14,z+.14]);}
 // Sand, ocean, promenade, landscaped square and a quiet residential street.
 B(0,0,64,54,-.22,.22,0xe9cf9d);B(0,0,64,8,-.19,.18,0x279caf);B(0,8,64,9,-.08,.08,0x91d5ce);
 for(let j=0;j<4;j++)for(let x=1;x<63;x+=4)B(x,1.2+j*1.6,x+2.6,1.24+j*1.6,.001,.012,0x99dcd6);
 B(0,9,64,13,.002,.025,0xd9b484);for(let x=1;x<64;x+=.8)B(x,9,x+.025,13,.029,.009,0xb38a64);
 B(0,13,64,15,.003,.022,0xf7e7c6);B(0,28,64,35,.005,.028,0x647b83);B(0,26,64,28,.006,.035,0xf5dfb9);B(0,35,64,37,.006,.035,0xf5dfb9);
 for(let x=1;x<63;x+=4)B(x,31.43,x+2,31.57,.035,.01,0xf7ebbf);
 for(let x=0;x<64;x+=2){B(x,26,x+.035,28,.043,.01,0xc0ad90);B(x,35,x+.035,37,.043,.01,0xc0ad90);}
 B(25,15,39,26,.004,.03,0xe9c69b);for(let x=25;x<39;x+=1.3)B(x,15,x+.028,26,.035,.009,0xc99d79);
 B(27,37,37,53,.006,.03,0xf7e7c6);
 for(const q of [[0,0,.24,54],[63.76,0,64,54],[0,53.76,64,54],[0,8.7,64,8.92]])lab.solids.push([q[0],q[2],q[1],q[3]]);
 for(let x=.4;x<64;x+=2){B(x,8.65,x+.11,8.85,0,1.02,0xf5ead2);if(x<62)B(x,8.7,x+2,8.79,.85,.11,0xf5ead2);}
 // Every storefront has a real opening and an interior, using shared measured wall dimensions.
 function shop(id,name,x,z,w,d,c,accent,front,kind){const f=front>0?z+d:z,back=front>0?z:z+d,mid=x+w/2,H=3.35,doorW=1.6;
 B(x,z,x+w,z+d,.045,.045,0xf1dfbf);B(x,z,x+.17,z+d,0,H,c,true);B(x+w-.17,z,x+w,z+d,0,H,c,true);
 B(x,back-.08,x+w,back+.08,0,H,c,true);const a=f-.085,b=f+.085;
 for(const [lo,hi] of [[x,mid-doorW/2],[mid+doorW/2,x+w]]){B(lo,a,hi,b,0,.70,c,true);B(lo,a,hi,b,2.38,H-2.38,c);for(const px of [lo+.08,hi-.12,(lo+hi)/2])B(px,a,px+.06,b,.7,1.68,accent);B(lo,a,hi,b,1.47,.07,accent);}
 B(mid-doorW/2,a,mid+doorW/2,b,2.45,.9,c);B(x-.17,z-.17,x+w+.17,z+d+.17,H,.16,accent);B(x-.10,z-.10,x+w+.10,z+d+.10,H+.16,.32,c);
 B(x+.12,f+front*.12-.07,x+w-.12,f+front*.12+.07,2.55,.65,accent);plate(name,mid,2.87,f+front*.215,w-.55,.53,front>0?0:Math.PI,'#244d56','#fff3cd');
 for(let i=0;i<Math.floor(w/.5);i++){let xx=x+i*.5;const zz=f+front*.65;B(xx,Math.min(f,zz),Math.min(x+w,xx+.49),Math.max(f,zz),2.29,.08,i%2?0xffead0:accent);}
 const rear=back+front*1.0;B(x+.52,rear-.34,x+w-.52,rear+.34,0,.94,accent,true);for(let i=0;i<5;i++){const xx=x+.8+i*(w-1.6)/5;B(xx,rear-.17,xx+.29,rear+.17,.94,.24,[0xe9ba72,0x7bb6bb,0xc77b73][i%3]);}
 if(kind==='cafe'||kind==='ice'){for(const xx of [x+1.1,x+w-1.1]){const zz=(f+back)/2;cylinder(xx,zz,0,.72,.10,.17,0x4c777a);cylinder(xx,zz,.72,.12,.52,.52,0xffefcb);lab.solids.push([xx-.52,xx+.52,zz-.52,zz+.52]);}}
 else {for(const xx of [x+.42,x+w-.82]){B(xx,Math.min(f,back)+1.2,xx+.40,Math.max(f,back)-1.2,0,1.3,0xd0a47c,true);for(let j=0;j<4;j++)B(xx+.04,Math.min(f,back)+1.3+j*.65,xx+.35,Math.min(f,back)+1.6+j*.65,1.3,.28,accent);}}
 labels.push({x:mid,z:f+front*.75,text:name});buildings.push({id,x,z,w,d,entry:[mid,f+front*.8],inside:[mid,f-front*1.4]});}
 shop('surf','TIDE & BOARD',3,17,9,8,0x64b7b2,0x2d777e,1,'surf');shop('cafe','SUNSET CAFE',14,17,9,8,0xe9a080,0xb65f55,1,'cafe');shop('ice','CLOUD NINE ICE CREAM',41,17,9,8,0xf2ce8f,0xcd796e,1,'ice');shop('market','COVE MARKET',52,17,9,8,0x8db7a1,0x487e77,1,'market');
 function cottage(id,x,z,w,d,c,roof){const mid=x+w/2;B(x,z,x+w,z+d,0,3.1,c,true);// pitched roof formed with a ridge and two sloping planes
 const shape=new T.Shape();shape.moveTo(-w/2-.23,0);shape.lineTo(w/2+.23,0);shape.lineTo(0,1.35);shape.closePath();const r=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:d+.5,bevelEnabled:false}),new T.MeshBasicMaterial({color:roof}));r.position.set(mid,3.1,z-.25);lab.scene.add(r);
 B(mid-.47,z-.045,mid+.47,z+.045,0,2.12,0x42696e);B(mid-.54,z-.09,mid+.54,z-.045,2.12,.10,0xfff0cc);for(const xx of [x+.65,x+w-1.65]){B(xx,z-.07,xx+1,z-.02,1.05,1.12,0x467e88);B(xx+.47,z-.10,xx+.53,z-.07,1.05,1.12,0xfff0cc);B(xx,z-.1,xx+1,z-.07,1.57,.06,0xfff0cc);B(xx-.1,z-.14,xx+1.1,z-.07,.9,.13,0xe8c08b);}
 B(x+.1,z-1.05,x+w-.1,z,.02,.12,0xc7a779);B(mid-.65,z-2.3,mid+.65,z-1.05,.006,.035,0xe9dbbc);plate(id,mid,2.42,z-.10,1.2,.30,Math.PI,'#35646a','#fff3cf');labels.push({x:mid,z:z-1,text:id});buildings.push({id:'cottage-'+id,x,z,w,d,entry:[mid,z-1],kind:'exterior'});}
 for(const [id,x,z,w,d,c,r] of [['101',3,40,9,9,0xf2c4a0,0xb65d50],['103',15,40,9,9,0xc3decc,0x4e8d92],['102',40,40,9,9,0xf1d994,0xa96a49],['104',52,40,9,9,0xc0c7e5,0x676f99]])cottage(id,x,z,w,d,c,r);
 // Central fountain, shade and outdoor furniture; no invisible blocked paths.
 cylinder(32,20,0,.48,2.05,2.15,0xe3e9d8);cylinder(32,20,.48,.06,1.82,1.82,0x5abdc2);cylinder(32,20,.52,1.05,.25,.40,0xf7e2bb);cylinder(32,20,1.57,.16,.68,.26,0xf7e2bb);lab.solids.push([29.85,34.15,17.85,22.15]);
 for(const q of [[27,16.3],[37,16.3],[27,24.5],[37,24.5],[2,11],[14,11],[25,11],[39,11],[51,11],[62,11],[2,37.9],[25,38.2],[39,38.2],[62,38]])palm(...q);
 for(const q of [[28,18],[36,22],[7,11.8],[19,11.8],[45,11.8],[57,11.8]])bench(...q);
 for(const q of [[12,27],[24,27],[40,27],[52,27],[12,36],[25,36],[39,36],[51,36]])lamp(...q);
 for(const q of [[3,25.7],[23,25.7],[41,25.7],[61,25.7],[3,39],[24,39],[40,39],[61,39]])pot(...q);
 plate('SUNSET COVE',32,3.6,47,6.8,.85,0,'#2d7b81','#fff0bb');B(28.6,46.94,28.76,47.06,0,3.25,0x40777b,true);B(35.24,46.94,35.40,47.06,0,3.25,0x40777b,true);
 plate('WATERFRONT',32,2.2,13.3,4,.55,0,'#347d88','#fff4d0');B(29.95,13.24,30.08,13.36,0,2.0,0x487a80,true);B(33.92,13.24,34.05,13.36,0,2.0,0x487a80,true);
 lab.atlasLabels=[...labels,{x:32,z:20,text:'PLAZA'},{x:32,z:11,text:'BOARDWALK'},{x:32,z:52,text:'EXIT'}];
 // Batch static untextured architecture by color; keep signs independent.
 const batches=new Map();for(const mesh of [...lab.scene.children]){if(!mesh.isMesh||!mesh.material.isMeshBasicMaterial||mesh.material.map||mesh.material.transparent)continue;const color=mesh.material.color.getHex();let list=batches.get(color);if(!list)batches.set(color,list=[]);mesh.updateMatrix();const g=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();g.applyMatrix4(mesh.matrix);list.push(g);lab.scene.remove(mesh);mesh.geometry.dispose();mesh.material.dispose();}
 for(const [color,list] of batches){let count=0;for(const g of list)count+=g.attributes.position.array.length;const positions=new Float32Array(count);let offset=0;for(const g of list){positions.set(g.attributes.position.array,offset);offset+=g.attributes.position.array.length;g.dispose();}const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(positions,3));geometry.computeBoundingSphere();lab.scene.add(new T.Mesh(geometry,new T.MeshBasicMaterial({color})));}
 const snapshot=()=>({schema:'conveyor.test-neighborhood.v1',name:'Sunset Cove',units:'metres',width:64,depth:54,buildings:buildings.map(b=>({...b}))});
 for(let i=0;i<10;i++){const west=i%2===0,z=5+Math.floor(i/2)*6,n=String(i+1).padStart(2,'0'),label=i===0?'SUNSET COVE':i===1?'CARTOON STUDIO':'TEST ROOM';const room=i===0?lab:i===1?studio:level('TEST '+n+' · AVAILABLE',12,10);rooms.push(room);const returnToHall=()=>api.enter(hall,west?1.35:4.65,z,west?-Math.PI/2:Math.PI/2);door(hall,west?.24:5.76,z,west?'west':'east',n+' · '+label);hall.atlasLabels.push({x:west?.7:5.3,z,text:n});interact(hall,[west?.55:3.9,west?2.1:5.45,z-1.1,z+1.1],[west?.25:5.75,1.4,z],'ENTER '+n+' · '+label,()=>api.enter(room,i===0?32:6,i===0?51.6:9.1,0));if(i===1){const back=studio.interacts.find(it=>it.text==='F · RETURN TO ENTRANCE');if(back){back.text='F · RETURN TO TEST HALL';back.act=returnToHall;}continue;}
 const w=i===0?64:12,d=i===0?54:10;if(i===0){B(30.8,53.65,31.12,53.9,0,3.25,0x527b81);B(32.88,53.65,33.2,53.9,0,3.25,0x527b81);B(31.12,53.65,32.88,53.9,2.4,.85,0x527b81);}door(room,w/2,d-.24,'south','RETURN TO HALL');interact(room,[w/2-1.2,w/2+1.2,d-1.5,d-.55],[w/2,1.4,d-.24],'RETURN TO TEST HALL',returnToHall);if(i>1){sign(room.scene,'TEST '+n+' · AVAILABLE',w/2,2.5,.25,6,0,'#b8e4de');room.atlasLabels=[{x:w/2,z:d-1,text:'EXIT'}];}}
 return {hall,rooms,lab,close:()=>{},isOpen:()=>false,snapshot};
}
scope.ConveyorTestWing=Object.freeze({install});
})(typeof window!=='undefined'?window:globalThis);
