/* Conveyor Club S09.9.1 — persistent scene-slot adapter, API major 1.
 * Pure identity-to-visual-slot reconciliation. Never owns world geometry,
 * physical travel, careers, wallet, browser storage or rendered appearances.
 * Portable CommonJS + browser global ConveyorResidentPresenceCore.
 */
(function(root,factory){
  'use strict';
  var api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.ConveyorResidentPresenceCore=api;
})(typeof globalThis==='object'?globalThis:this,function(){
  'use strict';
  function create(){
    var slots=[];
    function reconcile(candidates,capacity){
      if(!Array.isArray(candidates)||!Number.isInteger(capacity)||
         capacity<0||capacity>78)throw Error('Invalid resident visibility input');
      var seen=Object.create(null),byId=Object.create(null),ordered=[];
      for(var i=0;i<candidates.length;i++){
        var c=candidates[i];
        if(!c || typeof c.residentId!=='string'||
           !/^human-\d{3}$/.test(c.residentId)||seen[c.residentId]||
           c.onStreet!==true)throw Error('Non-unique or invalid street candidate');
        seen[c.residentId]=true;
        byId[c.residentId]=c;ordered.push(c.residentId);
      }
      var next=new Array(capacity).fill(null),kept=Object.create(null),used=0;
      // Preserve an eligible person's exact mesh slot across clock ticks.
      for(var k=0;k<capacity;k++){
        var prev=slots[k];
        if(prev && Object.prototype.hasOwnProperty.call(byId,prev)){
          next[k]=prev;kept[prev]=true;used++;
        }
      }
      var cursor=0;
      for(var j=0;j<capacity;j++){
        if(next[j])continue;
        while(cursor<ordered.length && kept[ordered[cursor]])cursor++;
        if(cursor>=ordered.length)break;
        next[j]=ordered[cursor++];
        kept[next[j]]=true;
      }
      slots=next;
      return next.map(function(id){
        if(!id)return null;
        var v=byId[id];
        return Object.assign({},v,{targetDoor:Array.isArray(v.targetDoor)?v.targetDoor.slice():null});
      });
    }
    function inspect(){return slots.slice();}
    function reset(){slots=[];}
    return Object.freeze({API_MAJOR:1,reconcile:reconcile,inspect:inspect,reset:reset});
  }
  return Object.freeze({API_MAJOR:1,create:create});
});
