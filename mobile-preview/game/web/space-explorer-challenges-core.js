/* SPACE EXPLORER R042: portable deterministic active station challenges.
 * Pure logic. No DOM, THREE, random, timers, network or save keys.
 * A story choice starts a challenge; only completed success OR accepted failure
 * may settle it. There is no skip-as-success path.
 */
(function(root,factory){'use strict';var api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.ConveyorSpaceExplorerChallenges=api;
})(typeof globalThis==='object'?globalThis:this,function(){'use strict';
 var MODES={navigation:{name:'HELM CORRIDOR',speed:8,limit:26},
  science:{name:'SURVEY CALIBRATION',speed:8,limit:28},
  communications:{name:'SIGNAL CADENCE',speed:0,limit:30}};
 // Original short/long beacon pattern; two distinct three-pulse exchanges.
 var CODES=[['short','long','short'],['long','short','long']];
 function clip(x,a,b){return Math.max(a,Math.min(b,x));}
 function copy(x){return JSON.parse(JSON.stringify(x));}
 function create(){
  var active=null,history=[],sequence=0;
  function target(){
   if(!active)return 0;
   if(active.stage==='communications')return CODES[Math.min(active.round,1)][active.signalIndex]||'DONE';
   if(active.stage==='navigation')return 22*Math.sin(active.clock*0.77+active.round*1.1);
   return 50+29*Math.sin(active.clock*0.88+0.8+active.round*1.35);
  }
  function gate(){
   if(!active)return false;
   if(active.stage==='communications'){
    var phase=active.clock%1.8,slot=Math.floor(active.clock/1.8);
    return phase>=0.45&&phase<=1.30&&slot!==active.lastPulse;
   }
   return active.stage==='navigation'?Math.sin(active.clock*1.7)>0.38:true;
  }
  function accuracy(){return active&&active.stage!=='communications'?Math.abs(active.dial-target()):0;}
  function state(){
   if(!active)return {active:false,stage:null,status:'idle',history:copy(history)};
   return {active:active.status!=='settled',stage:active.stage,mode:MODES[active.stage].name,
    status:active.status,round:active.round+1,rounds:2,
    clock:Math.round(active.clock*100)/100,limit:MODES[active.stage].limit,
    dial:Math.round(active.dial*10)/10,
    target:active.stage==='communications'?null:Math.round(target()*10)/10,
    accuracy:Math.round(accuracy()*10)/10,
    gateOpen:active.status==='playing'&&!!gate(),
    attempts:active.misses,remainingMisses:Math.max(0,3-active.misses),
    signalPattern:active.stage==='communications'?CODES[Math.min(active.round,1)].join(' · ').toUpperCase():null,
    signalNext:active.stage==='communications'?target():null,
    signalProgress:active.stage==='communications'?active.signalIndex:0,
    signalTotal:active.stage==='communications'?CODES[Math.min(active.round,1)].length:0,
    retriesLeft:1-active.retries,receipt:active.receipt?copy(active.receipt):null,
    message:active.message,history:copy(history)};
  }
  function reset(){active=null;history=[];sequence=0;return state();}
  function begin(stageId){
   if(!MODES[stageId])return {ok:false,reason:'NO_CHALLENGE_FOR_STAGE',state:state()};
   if(active&&active.status!=='settled')return {ok:false,reason:'CHALLENGE_ALREADY_ACTIVE',state:state()};
   active={stage:stageId,status:'playing',clock:0,dial:stageId==='science'?50:0,
    round:0,misses:0,retries:0,receipt:null,signalIndex:0,lastPulse:-1,
    message:stageId==='communications'?
      'READ THE THREE-PULSE CODE. SEND SHORT (LEFT) OR LONG (RIGHT) IN THE LIT WINDOW; ONE PER PULSE.':
      'ADJUST WITH LEFT/RIGHT; LOCK WHEN ALIGNED.'};
   return {ok:true,state:state()};
  }
  function receipt(success){
   var r={id:++sequence,stageId:active.stage,success:success,
    retries:active.retries,reactorCost:success?active.retries:1,
    hullDamage:success?0:1,score:active.stage==='communications'?
      (success?{safety:0,knowledge:0,habitat:2}:{safety:-1,knowledge:0,habitat:-2}):
      active.stage==='navigation'?
      (success?{safety:1,knowledge:0,habitat:0}:{safety:-2,knowledge:0,habitat:0}):
      (success?{safety:0,knowledge:2,habitat:0}:{safety:0,knowledge:-2,habitat:-1}),
    message:success?(active.stage==='navigation'?'MIRA: CORRIDOR CLEARED.':
      active.stage==='science'?'ILEX: SENSOR LOCK CONFIRMED.':'VALE: BEACON CADENCE DECODED.'):
      (active.stage==='navigation'?'MIRA: CORRIDOR MISSED; HULL DAMAGED.':
       active.stage==='science'?'ILEX: SCAN LOST; REACTOR AND HULL STRAINED.':
       'VALE: SIGNAL MISREAD. CONTACT ARRAY DAMAGED.')};
   active.receipt=r;active.status='settled';active.message=r.message;
   history.push(copy(r));
   return {ok:true,done:true,receipt:copy(r),state:state()};
  }
  function failure(){
   if(active.retries===0){active.status='recoverable';
     active.message='MISSED WINDOW. RETRY ONCE OR ACCEPT DAMAGE AND CONTINUE.';
     return {ok:true,done:false,failed:true,state:state()};}
   return receipt(false);
  }
  function input(command){
   if(!active)return {ok:false,reason:'NO_CHALLENGE',state:state()};
   if(active.status==='settled')return {ok:false,reason:'ALREADY_SETTLED',state:state()};
   if(active.status==='recoverable'){
    if(command==='accept')return receipt(false);
    if(command!=='retry')return {ok:false,reason:'CHOOSE_RETRY_OR_ACCEPT',state:state()};
    active.retries++;active.clock=0;active.round=0;active.misses=0;
    active.dial=active.stage==='science'?50:0;
    active.signalIndex=0;active.lastPulse=-1;active.status='playing';
    active.message='EMERGENCY RESTART. ONE REACTOR UNIT RESERVED FOR RECOVERY.';
    return {ok:true,done:false,state:state()};
   }
   if(active.stage==='communications'){
    if(command!=='left'&&command!=='right'&&command!=='lock')
      return {ok:false,reason:'INVALID_SIGNAL_COMMAND',state:state()};
    // LOCK cannot substitute for composing the short/long cadence.
    if(command==='lock')return {ok:true,done:false,waiting:true,state:state()};
    var slot=Math.floor(active.clock/1.8),symbol=command==='left'?'short':'long';
    if(gate()&&symbol===target()){
     active.lastPulse=slot;active.signalIndex++;active.misses=0;
     if(active.signalIndex>=CODES[active.round].length){
      active.round++;active.signalIndex=0;
      if(active.round>=2)return receipt(true);
      active.message='SIGNAL PATTERN ACCEPTED. READ THE NEXT CODE.';
      return {ok:true,done:false,checkpoint:true,state:state()};
     }
     active.message='PULSE ACCEPTED. WAIT FOR NEXT LIT TRANSMIT WINDOW.';
     return {ok:true,done:false,pulse:true,state:state()};
    }
    // Only one charged mistake per time slot even if touch repeats.
    if(active.lastPulse===slot)return {ok:false,reason:'PULSE_ALREADY_USED',state:state()};
    active.lastPulse=slot;active.misses++;
    active.message='VALE: WRONG SYMBOL OR TRANSMIT WINDOW CLOSED.';
    if(active.misses>=3)return failure();
    return {ok:true,done:false,miss:true,state:state()};
   }
   if(command==='left'||command==='right'){
    var inc=(command==='left'?-1:1)*MODES[active.stage].speed;
    active.dial=active.stage==='navigation'?
      clip(active.dial+inc,-45,45):clip(active.dial+inc,0,100);
    return {ok:true,done:false,state:state()};
   }
   if(command!=='lock')return {ok:false,reason:'INVALID_COMMAND',state:state()};
   var tol=active.stage==='navigation'?8:9,within=accuracy()<=tol;
   if(within&&gate()){
    active.round++;active.misses=0;
    if(active.round>=2)return receipt(true);
    active.message='CHECKPOINT CAPTURED. ALIGN NEXT TARGET.';
    return {ok:true,done:false,checkpoint:true,state:state()};
   }
   active.misses++;
   active.message=within?'GATE CLOSED — WAIT FOR CLEARANCE.':'MISALIGNED — CORRECT YOUR DIAL.';
   if(active.misses>=3)return failure();
   return {ok:true,done:false,miss:true,state:state()};
  }
  function frame(dt){
   if(!active||active.status!=='playing')return {ok:true,done:false,state:state()};
   if(typeof dt!=='number'||!isFinite(dt)||dt<0)throw Error('Invalid challenge delta');
   active.clock+=Math.min(dt,0.1);
   if(active.clock>=MODES[active.stage].limit)return failure();
   return {ok:true,done:false,state:state()};
  }
  function clear(){active=null;return state();}
  return Object.freeze({API_MAJOR:1,begin:begin,input:input,frame:frame,
   state:state,reset:reset,clear:clear});
 }
 return Object.freeze({API_MAJOR:1,create:create});
});
