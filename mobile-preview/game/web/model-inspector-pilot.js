/* MISS SPOCK ALPHA · M1 · READ-ONLY IN-CARTRIDGE MODEL VIEWER PILOT.
   This uses an independent Three.js scene. It does not touch original game
   scenes, collision lists, triggers, progression, navigation or saves.
   STAGING ONLY. NEVER attach to production without verified signed update. */
(function(scope){
'use strict';
const d=scope.document;
const IDS=[{id:'hotel-exterior',key:'hotelExterior',title:'Original Hotel Exterior'},
 {id:'city-club-stairway',key:'cityClubStairway',title:'Original City Club Stairway'}];
let panel=null,button=null,renderer=null,scene=null,camera=null,raf=0,active=0,
 currentObject=null,center=null,boxRadius=1;
function modelAt(index){
 const x=IDS[index],m=(scope.ConveyorModels||{})[x.key];
 if(!m||typeof m.create!=='function'||m.id!==x.id)
   throw Error('MODEL_PILOT_MISSING_'+x.id);
 return m;
}
function stop(){
 if(raf){scope.cancelAnimationFrame(raf);raf=0;}
 currentObject=null;scene=null;camera=null;center=null;
 if(renderer){renderer.dispose();renderer=null;}
}
function paint(){
 if(!panel||panel.hidden||!renderer||!scene||!camera)return;
 const t=scope.THREE,now=scope.performance.now()*.00018;
 camera.position.set(center.x+Math.sin(now)*boxRadius*2.2,
   center.y+boxRadius*.95,center.z+Math.cos(now)*boxRadius*2.2);
 camera.lookAt(center);
 renderer.render(scene,camera);
 raf=scope.requestAnimationFrame(paint);
}
function draw(){
 stop();
 const t=scope.THREE;
 if(!t||!t.Scene||!t.WebGLRenderer||!t.Box3||!t.PerspectiveCamera)
  throw Error('MODEL_PILOT_THREE_MISSING');
 const source=modelAt(active);
 const built=source.create(t,{document:d});
 const object=built.root||built.group||built;
 if(!object||!object.isObject3D)throw Error('MODEL_PILOT_INVALID_GROUP_'+source.id);
 const canvas=panel.querySelector('canvas');
 scene=new t.Scene();scene.background=new t.Color(0x0b1522);
 scene.add(object);currentObject=object;
 scene.add(new t.AmbientLight(0xffffff,.78));
 const sun=new t.DirectionalLight(0xffffff,.85);
 sun.position.set(50,70,30);scene.add(sun);
 const bounds=new t.Box3().setFromObject(object);
 const size=new t.Vector3(),target=new t.Vector3();
 bounds.getSize(size);bounds.getCenter(target);
 if(![size.x,size.y,size.z].every(Number.isFinite)||
   Math.max(size.x,size.y,size.z)<=0)throw Error('MODEL_PILOT_INVALID_BOUNDS');
 center=target;boxRadius=Math.max(size.x,size.y,size.z,2);
 camera=new t.PerspectiveCamera(50,720/420,.1,Math.max(4000,boxRadius*20));
 renderer=new t.WebGLRenderer({canvas:canvas,antialias:true,alpha:false});
 renderer.setPixelRatio(Math.min(scope.devicePixelRatio||1,2));
 renderer.setSize(720,420,false);
 panel.querySelector('[data-model-label]').textContent=
  IDS[active].title+' · '+IDS[active].id+' · source-backed';
 panel.querySelector('[data-model-count]').textContent=(active+1)+' / '+IDS.length;
 raf=scope.requestAnimationFrame(paint);
}
function show(){
 if(!panel)return;
 panel.hidden=false;
 try{draw();panel.querySelector('[data-error]').textContent='';}
 catch(err){stop();panel.querySelector('[data-error]').textContent=String(err.message||err);}
}
function hide(){if(panel)panel.hidden=true;stop();}
function next(delta){active=(active+delta+IDS.length)%IDS.length;show();}
function elt(tag,text){const x=d.createElement(tag);if(text)x.textContent=text;return x;}
function setup(){
 if(!d||!d.body||panel)return;
 
 button=elt('button','MODELS · PREVIEW');button.className='m1-model-launch';
 button.type='button';button.addEventListener('click',show);
 panel=elt('section');panel.className='m1-model-layer';panel.hidden=true;
 panel.setAttribute('aria-label','Read-only model gallery');
 const card=elt('div');card.className='m1-model-card';
 const title=elt('div');title.className='m1-model-row';
 title.appendChild(elt('strong','CONVEYOR CLUB · SOURCE MODEL INSPECTION'));
 const close=elt('button','CLOSE');close.type='button';close.addEventListener('click',hide);
 title.appendChild(close);card.appendChild(title);
 card.appendChild(elt('div','TWO-MODEL HOST PILOT · NOT CREATIVE MODE · GAME WORLD UNCHANGED'));
 const canvas=elt('canvas');canvas.width=720;canvas.height=420;card.appendChild(canvas);
 const row=elt('div');row.className='m1-model-row';
 const prev=elt('button','◀ PREVIOUS');prev.type='button';prev.addEventListener('click',()=>next(-1));
 const label=elt('span');label.setAttribute('data-model-label','');
 const nx=elt('button','NEXT ▶');nx.type='button';nx.addEventListener('click',()=>next(1));
 row.append(prev,label,nx);card.appendChild(row);
 const bottom=elt('div');bottom.className='m1-model-row';
 const count=elt('span');count.setAttribute('data-model-count','');bottom.appendChild(count);
 bottom.appendChild(elt('small','Preview scene only · original game continues underneath'));
 card.appendChild(bottom);
 const error=elt('div');error.setAttribute('data-error','');error.setAttribute('role','status');card.appendChild(error);
 panel.appendChild(card);
 panel.addEventListener('click',e=>e.stopPropagation());
 d.body.append(button,panel);
}
if(d&&d.readyState==='loading')d.addEventListener('DOMContentLoaded',setup,{once:true});
else setup();
scope.ConveyorModelInspectorPilot=Object.freeze({
 inspect(){return Object.freeze({modelIds:IDS.map(x=>x.id),modelCount:IDS.length,
   open:!!panel&&!panel.hidden,rendering:!!renderer,productionModified:false,
   worldSceneTouched:false,hostCollisionTouched:false,creativeMode:false});},
 open:show,close:hide
});
})(typeof window!=='undefined'?window:globalThis);
