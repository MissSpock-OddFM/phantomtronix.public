/* Space Explorer R043: deterministic ship crew, separate from story and UI.
 * No storage, network, clock, random, game wallet or global world mutation.
 * Crew live across all 3 stations of one expedition, reset on replay/exit.
 */
(function(root,factory){'use strict';var api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.ConveyorSpaceExplorerCrew=api;
})(typeof globalThis==='object'?globalThis:this,function(){'use strict';
 var STAGE={navigation:'MIRA',science:'ILEX',communications:'VALE'};
 var KEY={navigation:'safety',science:'knowledge',communications:'habitat'};
 function clamp(x){return Math.max(0,Math.min(6,x));}
 function copy(x){return JSON.parse(JSON.stringify(x));}
 function create(){
  var crew,history,stage;
  function reset(){
   crew={MIRA:{trust:3,focus:3,stress:0,role:'HELM'},
     ILEX:{trust:3,focus:3,stress:0,role:'SURVEY'},
     VALE:{trust:3,focus:3,stress:0,role:'SIGNAL'}};
   stage=null;history=[];
   return state();
  }
  function speak(name){
   var p=crew[name],tone=p.stress>=4?'WORRIED':p.trust>=5&&p.focus>=4?'CONFIDENT':
     p.focus<=2?'DISTRACTED':'ALERT';
   var note=name==='MIRA'?'Keep the crossing stable':
     name==='ILEX'?'Trust the instruments':'Listen for the returning signal';
   return name+' · '+tone+': '+note+'.';
  }
  function state(){
   return {stage:stage,people:copy(crew),history:copy(history),
    lines:Object.keys(crew).map(speak)};
  }
  function enterStage(id){
   if(!STAGE[id])return {ok:false,reason:'INVALID_CREW_STAGE'};
   stage=id;
   return {ok:true,state:state()};
  }
  function order(id,mode){
   if(!STAGE[id]||id!==stage)return {ok:false,reason:'CREW_STAGE_MISMATCH'};
   if(history.some(function(h){return h.kind==='order'&&h.stageId===id;}))
     return {ok:false,reason:'CREW_ORDER_ALREADY_RECORDED'};
   if(!['stabilize','analyze','synchronize'].includes(mode))
     return {ok:false,reason:'INVALID_CREW_ORDER'};
   var p=crew[STAGE[id]];
   if(mode==='stabilize'){p.stress=clamp(p.stress-1);p.trust=clamp(p.trust+1);}
   if(mode==='analyze'){p.focus=clamp(p.focus+1);p.stress=clamp(p.stress+1);}
   if(mode==='synchronize'){crew.VALE.trust=clamp(crew.VALE.trust+1);
     crew.VALE.focus=clamp(crew.VALE.focus+1);}
   history.push({kind:'order',stageId:id,mode:mode});
   return {ok:true,state:state()};
  }
  function preview(id){
   if(!STAGE[id]||stage!==id)return {ok:false,reason:'CREW_STAGE_MISMATCH'};
   var p=crew[STAGE[id]],value=p.focus>=4&&p.trust>=3?1:
     p.stress>=4||p.focus<=2?-1:0;
   var score={safety:0,knowledge:0,habitat:0};score[KEY[id]]=value;
   return {ok:true,adjustment:score,crew:STAGE[id],message:speak(STAGE[id])};
  }
  function complete(id,receipt){
   if(stage!==id||!STAGE[id]||!receipt||receipt.stageId!==id||
     typeof receipt.success!=='boolean')
    return {ok:false,reason:'INVALID_CREW_REPORT'};
   if(history.some(function(h){return h.kind==='completed'&&h.stageId===id;}))
    return {ok:false,reason:'CREW_STAGE_ALREADY_RECORDED'};
   var leader=crew[STAGE[id]],success=receipt.success;
   leader.focus=clamp(leader.focus+(success?1:-1));
   leader.trust=clamp(leader.trust+(success?1:-1));
   leader.stress=clamp(leader.stress+(success?-1:2));
   Object.keys(crew).forEach(function(name){
    if(name!==STAGE[id])crew[name].stress=clamp(crew[name].stress+(success?0:1));
   });
   // Failure has a lingering effect on the next station, not just dialogue.
   var next=id==='navigation'?'ILEX':id==='science'?'VALE':null;
   if(next){crew[next].focus=clamp(crew[next].focus+(success?1:-1));}
   history.push({kind:'completed',stageId:id,success:success,
     leader:STAGE[id],line:speak(STAGE[id])});
   return {ok:true,state:state(),line:speak(STAGE[id])};
  }
  reset();
  return Object.freeze({API_MAJOR:1,reset:reset,state:state,
   enterStage:enterStage,order:order,preview:preview,complete:complete});
 }
 return Object.freeze({API_MAJOR:1,create:create});
});
