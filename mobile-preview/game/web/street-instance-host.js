(function(root){
'use strict';
// Preserve the original factory and Batch.flush allocation order; only then
// partition the existing line data and adopt original meshes into groups.
function bind(host,factory){
 const T=host.THREE, records=[], roofRecords=[], directRecords=[], directPending=[], pending=new Map();
 function place(id,B,x,z,...params){
  if(!Number.isFinite(x)||!Number.isFinite(z)||!B||typeof B.p!=='function')throw Error('invalid street origin/batch');
  const scene=host.scene(),meshes=[],ranges=new Map();
  const proxy={p(c){const p=B.p(c);if(!ranges.has(c))ranges.set(c,{array:p,start:p.length,end:null});return p}};
  const wrap=fn=>(...args)=>{const m=fn(...args);meshes.push(m);return m};
  const local=factory.bind({...host,bx:wrap(host.bx),cyl:wrap(host.cyl),cone:wrap(host.cone)});
  local.place(id,proxy,x,z,...params);
  for(const r of ranges.values())r.end=r.array.length;
  const r={group:null,scene,modelId:id,modelVersion:'0.1.0',sceneName:host.sceneName(),x,y:0,z,params:params.slice(),meshes,ranges};
  records.push(r);if(!pending.has(B))pending.set(B,[]);pending.get(B).push(r);
 }
 // Capture the exact append-only ranges of a roof factory, including arrays
 // acquired by the host before the factory call. Original calls are unchanged.
 function captureRoof(B,id,origin,draw){
  if(!B||!B.c||!Array.isArray(origin)||origin.length!==3||!origin.every(Number.isFinite))throw Error('invalid roof batch/origin');
  const entries=()=>B.c instanceof Map?[...B.c]:Object.entries(B.c).map(([c,p])=>[+c,p]);
  const before=new Map(entries().map(([c,p])=>[c,{array:p,start:p.length}]));
  const result=draw();const ranges=new Map();
  for(const [c,p] of entries()){const old=before.get(c);if(old&&old.array!==p)throw Error('roof replaced batch array');const start=old?.start||0;if(p.length<start)throw Error('roof truncated batch');if(p.length>start)ranges.set(c,{array:p,start,end:p.length});}
  const [x,y,z]=origin,r={group:null,scene:host.scene(),modelId:id,modelVersion:'0.1.0',sceneName:host.sceneName(),x,y,z,params:[],meshes:[],ranges};
  roofRecords.push(r);if(ranges.size){if(!pending.has(B))pending.set(B,[]);pending.get(B).push(r);}return result;
 }
 // Only extra renderer UUID allocations use a separate random stream. No
 // original factory, material creation, gameplay or asynchronous code runs here.
 function extraAlloc(fn){const random=Math.random;const buf=new Uint32Array(1);try{Math.random=()=>{root.crypto.getRandomValues(buf);return buf[0]/4294967296};return fn()}finally{Math.random=random}}
 function finish(B,drawn){
  const list=pending.get(B);if(!list)return;
  const byColor=new Map();
  for(const r of list)for(const [c,range] of r.ranges){if(range.end===range.start)continue;if(!byColor.has(c))byColor.set(c,[]);byColor.get(c).push({r,...range})}
  // Validate every range before moving anything.
  for(const [c,ranges] of byColor){const line=drawn.get(c);if(!line)throw Error('missing original batch '+c);const arr=line.geometry.attributes.position.array;let prev=0;for(const r of ranges){if(r.start<prev||r.end>arr.length||r.start%6||r.end%6)throw Error('invalid batch range');prev=r.end;}}
  extraAlloc(()=>{
   for(const r of list){const g=new T.Group();g.name=r.modelId;g.position.set(r.x,r.y,r.z);g.userData.modelId=r.modelId;g.userData.modelVersion=r.modelVersion;g.userData.collisionAuthority='original-host-fixed-placement';r.group=g;r.scene.add(g);for(const m of r.meshes){g.add(m);m.position.x-=r.x;m.position.z-=r.z;}}
   for(const [c,ranges] of byColor){const original=drawn.get(c),arr=original.geometry.attributes.position.array,remaining=[];let prev=0;for(const r of ranges){for(let i=prev;i<r.start;i++)remaining.push(arr[i]);prev=r.end;const l=new T.LineSegments(host.mk(arr.slice(r.start,r.end)),original.material);l.position.set(-r.r.x,-r.r.y,-r.r.z);r.r.group.add(l);}for(let i=prev;i<arr.length;i++)remaining.push(arr[i]);original.geometry.setAttribute('position',new T.Float32BufferAttribute(remaining,3));original.geometry.computeBoundingSphere();}
  });
  pending.delete(B);
 }
 // Adopt the original objects (not copies) after a complete direct factory call.
 function captureDirect(scene,id,origin,sceneName,draw){
  if(!(scene?.isScene||scene?.isGroup)||!Array.isArray(origin)||origin.length!==3||!origin.every(Number.isFinite))throw Error('invalid direct scene/origin');
  const start=scene.children.length, prior=scene.children.slice();
  const result=draw();
  if(prior.some((o,i)=>scene.children[i]!==o))throw Error('direct factory changed existing scene children');
  const children=scene.children.slice(start);
  if(!children.length)throw Error('direct factory produced no geometry '+id);
  // Preserve the entire original construction phase. No new Object3D IDs,
  // reparenting, or changes to the parent child list until the phase commits.
  directPending.push({scene,id,sceneName,origin:origin.slice(),children});
  return result;
 }
 function finishDirect(){
  const claimed=new Set();
  for(const r of directPending)for(const o of r.children){
   if(o.parent!==r.scene||claimed.has(o))throw Error('direct pending ownership drift '+r.id);
   claimed.add(o);
  }
  extraAlloc(()=>{
   for(const r of directPending){
    const {scene,id,sceneName,origin,children}=r,[x,y,z]=origin;
    const insertion=scene.children.indexOf(children[0]);
    const g=new T.Group();g.name=id;g.position.set(x,y,z);g.userData.modelId=id;g.userData.modelVersion='0.1.0';g.userData.collisionAuthority='original-host-fixed-placement';
    for(const o of children){g.add(o);o.position.x-=x;o.position.y-=y;o.position.z-=z;}
    scene.add(g);scene.children.pop();scene.children.splice(insertion,0,g);
    directRecords.push({group:g,scene,id,sceneName,origin});
   }
  });
  directPending.length=0;
 }

 function inspectDirect(){return directRecords.map(r=>({modelId:r.id,scene:r.sceneName,position:r.group.position.toArray(),worldPosition:r.group.getWorldPosition(new T.Vector3()).toArray(),attached:r.group.parent===r.scene,children:r.group.children.length,geometryCount:(()=>{let n=0;r.group.traverse(o=>{if(o.geometry)n++});return n})()}));}
 function snapshot(){return records.map(r=>({modelId:r.modelId,modelVersion:r.modelVersion,scene:r.sceneName,position:{x:r.x,y:0,z:r.z},parameters:r.params.slice()}))}
 function inspect(){return records.map(r=>({modelId:r.modelId,scene:r.sceneName,position:r.group?.position.toArray(),attached:r.group?.parent===r.scene,children:r.group?.children.length||0,geometryCount:(()=>{let n=0;r.group?.traverse(o=>{if(o.geometry)n++});return n})()}))}
 function inspectRoof(){return roofRecords.map(r=>({modelId:r.modelId,scene:r.sceneName,position:[r.x,r.y,r.z],empty:r.ranges.size===0,attached:!!r.group&&r.group.parent===r.scene,children:r.group?.children.length||0}));}
 return Object.freeze({place,finish,snapshot,inspect,captureRoof,inspectRoof,captureDirect,finishDirect,inspectDirect});
}
const api=Object.freeze({bind});if(typeof module==='object'&&module.exports)module.exports=api;else root.ConveyorStreetInstanceHost=api;
})(typeof globalThis==='object'?globalThis:this);
