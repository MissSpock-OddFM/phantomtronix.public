/* Conveyor Club shared contracts v1. No direct dependency on game jobs. */
(function(root,factory){'use strict';var api=factory();if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.ConveyorSharedCore=api;
})(typeof globalThis==='object'?globalThis:this,function(){'use strict';
 var VALID=/^[a-z][a-z0-9]*(?:[.\-][a-z0-9]+)*$/;
 function check(id){if(typeof id!=='string'||!VALID.test(id))throw new Error('Invalid owner id: '+id);}
 function create(){
  var keys=Object.create(null), panels=Object.create(null), objects=Object.create(null), owned=new WeakMap();
  var input=Object.freeze({keys:keys,press:function(k){keys[String(k).toLowerCase()]=true;},
   release:function(k){keys[String(k).toLowerCase()]=false;},clear:function(){Object.keys(keys).forEach(function(k){delete keys[k];});},
   held:function(k){return !!keys[String(k).toLowerCase()];}});
  var hud=Object.freeze({register:function(id,fn){check(id);if(typeof fn!=='function'||panels[id])throw new Error('HUD invalid or duplicate: '+id);
    panels[id]=fn;return function(){if(panels[id]===fn)delete panels[id];};},
   refresh:function(id){check(id);if(!panels[id])return false;panels[id]();return true;},
   refreshAll:function(){Object.keys(panels).forEach(function(id){panels[id]();});},
   names:function(){return Object.keys(panels).sort();}});
  var world=Object.freeze({own:function(owner,scene,obj){check(owner);if(!scene||typeof scene.remove!=='function'||!obj||typeof obj!=='object')throw new Error('Scene and object required');
   if(owned.has(obj))throw new Error('World object already owned');
   owned.set(obj,owner);(objects[owner]||(objects[owner]=[])).push({scene:scene,obj:obj});return obj;},
   release:function(owner){check(owner);var entries=objects[owner]||[];delete objects[owner];
    entries.slice().reverse().forEach(function(item){item.scene.remove(item.obj);owned.delete(item.obj);});return entries.length;},
   count:function(owner){check(owner);return (objects[owner]||[]).length;},
   owners:function(){return Object.keys(objects).sort();}});
  return Object.freeze({API_MAJOR:1,input:input,hud:hud,world:world});
 }
 return Object.freeze({API_MAJOR:1,create:create});
});
