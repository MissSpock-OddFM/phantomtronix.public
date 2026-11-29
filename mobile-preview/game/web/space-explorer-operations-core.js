/* SPACE EXPLORER R040 — independent ship operations and power tradeoffs.
 * Prototype systems: choose one engineering posture per mission stage.
 * Commands consume a finite reactor budget, affect mission outcome scores,
 * and produce deterministic shipboard status. No DOM, graphics or saves.
 */
(function(root,factory){'use strict';var api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.ConveyorSpaceExplorerOperations=api;
})(typeof globalThis==='object'?globalThis:this,function(){'use strict';
 var STAGES=['navigation','science','communications'];
 var MODES=[
  {id:'stabilize',label:'REINFORCE SHIELDS',cost:1,impact:'SHIELDS REINFORCED; POWER RESERVED FOR DEFENSE.',
   bonus:{safety:2,knowledge:0,habitat:0},system:'integrity'},
  {id:'analyze',label:'AMPLIFY SENSORS',cost:2,impact:'SENSOR RANGE EXPANDED; SHIP DEFENSES RUN THIN.',
   bonus:{safety:-1,knowledge:2,habitat:0},system:'scan'},
  {id:'synchronize',label:'TUNE LIVING SIGNAL',cost:2,impact:'SIGNAL ARRAY SYNCHRONIZED; SCAN CAPACITY DIVERTED.',
   bonus:{safety:0,knowledge:-1,habitat:2},system:'contact'}
 ];
 function clone(o){return JSON.parse(JSON.stringify(o));}
 function create(){
  var stage=null,selection=null,energy=6,integrity=3,scan=0,contact=0,history=[],challengeHistory=[];
  function reset(){stage=null;selection=null;energy=6;integrity=3;scan=0;contact=0;history=[];challengeHistory=[];return state();}
  function currentMode(){return MODES.find(function(x){return x.id===selection;})||null;}
  function state(){
   return {stage:stage,energy:energy,integrity:integrity,scan:scan,contact:contact,
    selected:selection,options:MODES.map(function(x){return {id:x.id,label:x.label,cost:x.cost,
      affordable:energy>=x.cost,selected:selection===x.id};}),
    history:clone(history),challengeHistory:clone(challengeHistory),message:selection?
      currentMode().impact:'SHIP READY. CHOOSE AN OPTIONAL SYSTEMS ORDER BEFORE YOUR CREW DECISION.'};
  }
  function enterStage(id){
   if(STAGES.indexOf(id)<0)return {ok:false,reason:'UNKNOWN_STAGE',state:state()};
   if(stage!==id){stage=id;selection=null;}
   return {ok:true,state:state()};
  }
  function select(id){
   if(!stage)return {ok:false,reason:'NO_STAGE',state:state()};
   var mode=MODES.find(function(x){return x.id===id;});
   if(!mode)return {ok:false,reason:'INVALID_ORDER',state:state()};
   if(mode.cost>energy)return {ok:false,reason:'INSUFFICIENT_REACTOR_POWER',state:state()};
   selection=id;
   return {ok:true,message:mode.impact+' REACTOR COST '+mode.cost+'.',state:state()};
  }
  function preview(id){
   if(id!==stage)return {ok:false,reason:'STAGE_MISMATCH'};
   var mode=currentMode();
   return {ok:true,adjustment:mode?clone(mode.bonus):{safety:0,knowledge:0,habitat:0},
    mode:mode?mode.id:'balanced',message:mode?mode.impact:'BALANCED POWER: NO ADDITIONAL MODIFIERS.'};
  }
  function commit(id){
   var p=preview(id);
   if(!p.ok)return p;
   var mode=currentMode();
   if(mode){
    energy-=mode.cost;
    if(mode.system==='integrity')integrity=Math.min(6,integrity+1);
    if(mode.system==='scan')scan+=2;
    if(mode.system==='contact')contact+=2;
   }
   history.push({stageId:id,mode:p.mode,adjustment:clone(p.adjustment),
    powerRemaining:energy,message:p.message});
   selection=null;
   return {ok:true,receipt:clone(history[history.length-1]),state:state()};
  }
  // Challenge settlement is stage-scoped, safe against double awards and clamps resources.
  function applyChallenge(id,receipt){
   if(stage!==id||!receipt||receipt.stageId!==id||typeof receipt.success!=='boolean'||
      !Number.isInteger(receipt.reactorCost)||receipt.reactorCost<0||receipt.reactorCost>1||
      !Number.isInteger(receipt.hullDamage)||receipt.hullDamage<0||receipt.hullDamage>1)
    return {ok:false,reason:'INVALID_CHALLENGE_RECEIPT',state:state()};
   if(challengeHistory.some(function(r){return r.stageId===id;}))
    return {ok:false,reason:'CHALLENGE_ALREADY_RECORDED',state:state()};
   energy=Math.max(0,energy-receipt.reactorCost);
   integrity=Math.max(0,integrity-receipt.hullDamage);
   challengeHistory.push({stageId:id,success:receipt.success,
    reactorCost:receipt.reactorCost,hullDamage:receipt.hullDamage,
    energyRemaining:energy,integrityRemaining:integrity});
   return {ok:true,state:state()};
  }
  return Object.freeze({API_MAJOR:1,reset:reset,state:state,enterStage:enterStage,
   select:select,preview:preview,commit:commit,applyChallenge:applyChallenge});
 }
 return Object.freeze({API_MAJOR:1,MODES:clone(MODES),create:create});
});
