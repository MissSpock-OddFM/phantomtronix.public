/* Conveyor Club prefab: hotel-exterior v1.0.0
   Literal R499 THREE geometry generation separated from the original trial's
   scene injection; NO gameplay, no patching app.js, no city assumptions.
   Original source: projects/conveyor-club/big-city-2/r499/build-hotel-exterior-trial.cjs
   This is a PROCEDURAL Three.js model, not yet an exported GLB. */
(function(scope){
'use strict';
function createModel(THREE){
 const root=new THREE.Group();root.name='R499 HOTEL — EXTERIOR CONSTRUCTION TRIAL';
 const heights=[4.6,6,4.1,4.1,...Array(16).fill(3.2),3.4,3.4];
 const material={brick:new THREE.MeshLambertMaterial({color:0xc2aa85,fog:false}),stone:new THREE.MeshLambertMaterial({color:0xe4cdab,fog:false}),dark:new THREE.MeshBasicMaterial({color:0x27363f,fog:false}),lit:new THREE.MeshBasicMaterial({color:0xd4b47e,fog:false})};
 let y=0,draws=0,windows=0;const slices=[],batches={stone:[],dark:[],lit:[]};
 const addBox=(parent,x,z,w,d,low,h,mat)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material[mat]);m.position.set(x,low+h/2,z);m.onBeforeRender=()=>{draws++;};parent.add(m);return m;};
 const batch=(k,x,z,w,d,low,h)=>batches[k].push([x,z,w,d,low,h]);
 function window(x,z,low,w,h,side,i,j){const east=side==='east'||side==='west';const mat=(i*17+j*7)%9===0?'lit':'dark';batch('stone',x,z,east?.20:w+.22,east?w+.22:.20,low-.11,h+.22);batch(mat,x+(side==='east'?.13:side==='west'?-.13:0),z+(side==='front'?.13:side==='back'?-.13:0),east?.10:w,east?w:.10,low,h);windows++;}
 for(let i=1;i<=22;i++){
   const f=new THREE.Group();f.name='HOTEL F'+String(i).padStart(2,'0');f.userData={floor:i,bottom:y,height:heights[i-1],exteriorOnly:true};root.add(f);
   const h=heights[i-1],top=y+h;
   if(i===1){ // Original front F01 and entrance remain literally untouched.
     addBox(f,22,-21.4,36,21.2,y,h,'brick');
   }else if(i<=4){addBox(f,22,-14.4,36,35.2,y,h,'brick');}
   else{ // U-shaped open courtyard at the rear/north, toward the industrial district.
     addBox(f,22,-3.4,36,13.2,y,h,'brick');
     addBox(f,8,-21,8,22,y,h,'brick');
     addBox(f,36,-21,8,22,y,h,'brick');
   }
   if(i>1){
      for(let j=0;j<11;j++)window(6.5+j*3.1,3.22,y+(i===2?.7:.75),i===2?2.3:1.65,Math.min(h-1.05,i===2?4.4:1.8),'front',i,j);
      for(let j=0;j<10;j++){window(40.02,1-j*3.4,y+.75,1.65,Math.min(1.9,h-.9),'east',i,j);window(3.98,1-j*3.4,y+.75,1.65,Math.min(1.9,h-.9),'west',i,j);}
      for(const x of [6,9.5,34.5,38])window(x,-32.02,y+.75,1.6,Math.min(1.9,h-.9),'back',i,Math.round(x));
      if(i<=4)for(let j=0;j<7;j++)window(13+j*3,-32.02,y+.75,1.6,Math.min(1.9,h-.9),'back',i,j);
   }
   if(i===2){ // Solid arched terra-cotta crowns; ornamental, not entrances.
      for(let j=0;j<11;j++){
         const x=6.5+j*3.1,r=1.27,cy=y+4.62;
         const shape=new THREE.Shape();shape.absarc(0,0,r,0,Math.PI,false);shape.lineTo(-r+.21,0);shape.absarc(0,0,r-.21,Math.PI,0,true);shape.closePath();
         const arch=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.15,bevelEnabled:false,curveSegments:10}),material.stone);arch.position.set(x,cy,3.32);f.add(arch);
      }
   }
   if(i===4||i===20||i===22){const t=i===22?.36:.24;batch('stone',22,3.2,36.45,.55,top-t,t);batch('stone',4,-14.4,.55,35.65,top-t,t);batch('stone',40,-14.4,.55,35.65,top-t,t);if(i===4)batch('stone',22,-32,36.45,.55,top-t,t);}
   slices.push({floor:i,bottom:y,top,parts:f.children.filter(c=>c.geometry&&c.geometry.type==='BoxGeometry').length});y=top;
 }
 // Repeated windows and horizontal bands: three instanced mesh batches, not hundreds of draw calls.
 for(const [k,rows] of Object.entries(batches)){const m=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),material[k],rows.length),obj=new THREE.Object3D();
   rows.forEach((r,i)=>{obj.position.set(r[0],r[4]+r[5]/2,r[1]);obj.scale.set(r[2],r[5],r[3]);obj.updateMatrix();m.setMatrixAt(i,obj.matrix);});m.instanceMatrix.needsUpdate=true;m.frustumCulled=false;root.add(m);}
 return {root,slices,windows,height:y,drawCount:()=>draws};
};
const MODEL = Object.freeze({
 id:'hotel-exterior',
 version:'1.0.0',
 source:'R499',
 format:'procedural-threejs',
 geometryUnits:'original-conveyor-club-local',
 floors:22,
 collision:[Object.freeze({minX:4,maxX:40,minZ:-32,maxZ:-10.8})],
 anchors:Object.freeze({
  hotelDoor:Object.freeze({x:16,y:0,z:3.6}),
  clubDoor:Object.freeze({x:30,y:0,z:3.6})
 }),
 // Creates scene-independent meshes and metadata. Model does NOT register
 // triggers, add collision to host, touch saves, or change the world.
 create:function(THREE){return createModel(THREE);},
 mount:function(THREE,scene,opts){
  if(!scene||typeof scene.add!=='function'||typeof scene.remove!=='function')
    throw Error('hotel-exterior requires a Three.js scene group');
  opts=opts||{};
  const pos=opts.position||{x:0,y:0,z:0};
  for(const axis of ['x','y','z'])
    if(!Number.isFinite(pos[axis]))throw Error('hotel-exterior invalid origin '+axis);
  const yaw=opts.yaw===undefined?0:opts.yaw;
  if(!Number.isFinite(yaw))throw Error('hotel-exterior invalid yaw');
  const made=createModel(THREE);
  made.root.position.set(pos.x,pos.y,pos.z);
  made.root.rotation.y=yaw;
  scene.add(made.root);
  let connected=true;
  return Object.freeze({
    group:made.root,windows:made.windows,height:made.height,
    floors:made.slices.length,modelId:'hotel-exterior',
    collisionLocal:MODEL.collision,
    anchorsLocal:MODEL.anchors,
    unmount:function(){
      if(!connected)return false;
      scene.remove(made.root);
      connected=false;
      return true;
    }
  });
 }
});
if(typeof module==='object'&&module.exports)module.exports=MODEL;
if(scope){scope.ConveyorModels=scope.ConveyorModels||{};scope.ConveyorModels.hotelExterior=MODEL;}
})(typeof globalThis==='object'?globalThis:this);
