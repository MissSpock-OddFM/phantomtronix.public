/* SPACE EXPLORER / S10.2.0: independent interactive ride state engine.
 * Data in story module; scene, controls, saves and game modules injected later.
 * No DOM, THREE, localStorage, game world objects, money or network.
 */
(function(root,factory){'use strict';var api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.ConveyorSpaceExplorerEngine=api;
})(typeof globalThis==='object'?globalThis:this,function(){'use strict';
 var copy=function(x){return JSON.parse(JSON.stringify(x));};
 function validate(story){
  if(!story||typeof story.id!=='string'||!/^se-[a-z0-9-]+$/.test(story.id)||
     typeof story.title!=='string'||!Array.isArray(story.stages)||
     story.stages.length<1||story.stages.length>12||!story.outcomes)throw Error('Invalid scenario');
  var used=Object.create(null);
  story.stages.forEach(function(stage){
   if(!stage||typeof stage.id!=='string'||used[stage.id]||
      typeof stage.situation!=='string'||!Array.isArray(stage.choices)||
      stage.choices.length!==2||!['HELM','SURVEY','SIGNAL'].includes(stage.station))
     throw Error('Invalid scenario stage');
   used[stage.id]=true;
   var opts=Object.create(null);
   stage.choices.forEach(function(c){
    if(!c||typeof c.id!=='string'||opts[c.id]||typeof c.label!=='string'||
       typeof c.summary!=='string'||!c.effects||
       !['safety','knowledge','habitat'].every(function(k){
        return Number.isInteger(c.effects[k])&&c.effects[k]>=-2&&c.effects[k]<=2;
       }))throw Error('Invalid choice');
    opts[c.id]=true;
   });
  });
  return true;
 }
 function create(opts){
  opts=opts||{};
  if(!opts.stories||typeof opts.stories.get!=='function')throw Error('Scenario provider required');
  var id=null,story=null,step=0,history=[],scores=null,outcome=null;
  function blank(){return {safety:0,knowledge:0,habitat:0};}
  function active(){return !!story&&!outcome;}
  function getStage(){return active()?story.stages[step]:null;}
  function view(){
   var stage=getStage();
   return {active:active(),finished:!!outcome,scenarioId:id,
     title:story?story.title:null,step:step,total:story?story.stages.length:0,
     stage:stage?{id:stage.id,station:stage.station,speaker:stage.speaker,
       situation:stage.situation,choices:stage.choices.map(function(c){
         return {id:c.id,label:c.label};})}:null,
     last:history.length?copy(history[history.length-1]):null,
     scores:scores?copy(scores):null,outcome:outcome?copy(outcome):null,
     history:copy(history)};
  }
  function start(scenarioId){
   var src=opts.stories.get(scenarioId);
   if(!src)return {ok:false,reason:'SCENARIO_NOT_FOUND',state:view()};
   validate(src);
   story=copy(src);id=story.id;step=0;history=[];scores=blank();outcome=null;
   return {ok:true,message:'SHIP READY · '+story.title+'. '+story.premise,state:view()};
  }
  function finish(){
   var o=story.outcomes;
   var key=scores.habitat>=4?'quiet':scores.safety>=3?'safe':'uncertain';
   if(!o[key]||!o[key].text||!o[key].title)throw Error('Scenario outcome missing');
   outcome=Object.assign({scenarioId:id,key:key,scores:copy(scores)},copy(o[key]));
  }
  // Operations are optional: old story-only callers retain identical results.
  // A ship-operations adapter can add validated tactical modifiers without
  // owning or mutating the authored mission story.
  function choose(choiceId,adjustment){
   if(!story)return {ok:false,reason:'NO_SESSION',state:view()};
   if(outcome)return {ok:false,reason:'MISSION_FINISHED',state:view()};
   var stage=getStage(),ch=stage.choices.find(function(c){return c.id===choiceId;});
   if(!ch)return {ok:false,reason:'CHOICE_NOT_AVAILABLE',state:view()};
   if(adjustment!==undefined && (!adjustment||typeof adjustment!=='object'||
      !['safety','knowledge','habitat'].every(function(k){
        return Number.isInteger(adjustment[k])&&Math.abs(adjustment[k])<=2;
      })||Object.keys(adjustment).length!==3))
     return {ok:false,reason:'INVALID_OPERATION_MODIFIER',state:view()};
   Object.keys(scores).forEach(function(k){
     scores[k]+=ch.effects[k]+(adjustment?adjustment[k]:0);
   });
   history.push({stageId:stage.id,choiceId:ch.id,station:stage.station,label:ch.label,
     summary:ch.summary,step:step});
   step++;
   if(step===story.stages.length)finish();
   var now=view();
   return {ok:true,finished:!!outcome,message:ch.summary+
     (outcome?' ENDING: '+outcome.title+'. '+outcome.text:
      ' NEXT: '+now.stage.station+' · '+now.stage.situation),state:now};
  }
  function exit(){var before=view();story=null;id=null;step=0;scores=null;history=[];outcome=null;return {ok:true,previous:before};}
  return Object.freeze({API_MAJOR:1,start:start,choose:choose,current:view,exit:exit,
    list:function(){return copy(opts.stories.list());},
    inspect:function(){return {active:active(),finished:!!outcome,storyId:id,completed:history.length};}});
 }
 return Object.freeze({API_MAJOR:1,create:create,validate:validate});
});
