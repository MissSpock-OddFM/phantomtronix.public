/* SILENT TIDE R044: scenario-specific dynamic staging, briefings and debrief.
 * This is content presentation only. Scores/decisions belong to engine; no saves.
 * One original story; NO second scenario added before Human field playtest.
 */
(function(root,factory){'use strict';var api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.ConveyorSilentTideDirector=api;
})(typeof globalThis==='object'?globalThis:this,function(){'use strict';
 function compose(state){
  if(!state||state.scenarioId!=='se-silent-tide-001')
   return {briefing:'',instructions:'',lastEvent:'',debrief:'',scene:0};
  var history=Array.isArray(state.history)?state.history:[];
  var systems=state.operations||{},logs=Array.isArray(systems.challengeHistory)?systems.challengeHistory:[];
  var crew=state.crew&&state.crew.people||{},stage=state.stage&&state.stage.id||'debrief';
  var nav=history.find(function(x){return x.stageId==='navigation';});
  var survey=history.find(function(x){return x.stageId==='science';});
  var navResult=logs.find(function(x){return x.stageId==='navigation';});
  var scienceResult=logs.find(function(x){return x.stageId==='science';});
  var map={
   navigation:{
    scene:1,
    briefing:'APPROACH — The Sable Crossing is clogged with delayed freighters. One unmanned lantern glides upstream while its neighbors go dark. Far out in the channel, several faint lights pulse in reply. Mira asks whether the convoy matters more than following the impossible drift.',
    instructions:'HELM: choose the convoy plan, then steer LEFT/RIGHT to align the moving heading indicator. LOCK only while the clearance gate is OPEN. Capture TWO gates. Three misses or timeout causes a recoverable failure.'
   },
   science:{
    scene:2,
    briefing:'DISCOVERY — A migrating current of tiny glass-bodied organisms carries the lanterns as if the lights were floating stones. Their shared pulse keeps them in formation. Bright ship instruments could break that rhythm. Ilex needs a reading before the convoy overtakes us.',
    instructions:'SURVEY: choose a study method, tune LEFT/RIGHT to the moving signal, and LOCK inside the accuracy window TWICE. You may retry once after a failed run.'
   },
   communications:{
    scene:3,
    briefing:'THE CROSSING — Freight pilots are running out of patience and fuel. The creatures have reached the narrowest part of the channel. Vale has decoded their short/long warning calls, but the convoy has not heard the signal and the temporary guide is failing.',
    instructions:'SIGNAL: choose what to tell the convoy, then SEND SHORT (LEFT) or LONG (RIGHT) in each lit transmit window. Complete two THREE-PULSE phrases. WAIT/LOCK cannot transmit a symbol.'
   }
  };
  var v=map[stage]||{scene:4,briefing:'',instructions:''};
  var last='';
  if(stage==='science'&&nav){
   last=nav.choiceId==='wide-arc'?
    'AFTERMATH — The convoy accepted Mira’s detour, but an impatient captain is already trying to cut back toward the lantern.':
    'AFTERMATH — Following the drifting light put our hull among the motes. Mira has fresh tracking data, but the convoy is approaching faster.';
   if(navResult&&!navResult.success)last+=' The ship vibrates from the missed corridor; Ilex works around damaged alignment sensors.';
   else if(navResult&&navResult.success)last+=' The clean passage leaves Ilex enough quiet time to measure the migration.';
  }
  if(stage==='communications'&&survey){
   last=survey.choiceId==='dark-observation'?
    'AFTERMATH — In darkness the motes formed a shimmering map across the observation glass. A tiny surviving lantern still knows their path.':
    'AFTERMATH — The active echo charted the passage, but scattered the creatures into smaller groups that now pulse out of sync.';
   if(scienceResult&&!scienceResult.success)last+=' Ilex reports a damaged scan array; Vale must work from imperfect readings.';
   else if(scienceResult&&scienceResult.success)last+=' Ilex sends Vale a precise spectrum of their warning calls.';
  }
  var debrief='';
  if(state.finished&&state.outcome){
   var no=(logs.filter(function(x){return x.success===false;})).length,yes=logs.length-no;
   var gone=history.map(function(x){return x.summary;}).join(' ');
   var out=state.outcome.key;
   var report=out==='quiet'?
    'EXPEDITION RESULT — The channel becomes a shared route rather than a wall. The convoy moves through in patient intervals while the living motes keep their migratory rhythm.':
    out==='safe'?
    'EXPEDITION RESULT — No freighter is lost. The detour costs time, and the creatures remain difficult to study, but the crossing can be marked as safe for another shift.':
    'EXPEDITION RESULT — The lanterns are only partially understood. A crew that returns here may find different conditions. The crossing remains on the watch list.';
   debrief=report+'\n\n'+
    'STATION REPORT — '+yes+' clean skill clearance'+(yes===1?'':'s')+
    '; '+no+' damaged or abandoned station'+(no===1?'':'s')+'. '+
    'Reactor '+(Number.isFinite(systems.energy)?systems.energy:0)+'/6; hull '+(Number.isFinite(systems.integrity)?systems.integrity:0)+'/6.'+
    '\n\nCREW NOTES — Mira '+(crew.MIRA?'trust '+crew.MIRA.trust:'standing by')+
    '; Ilex '+(crew.ILEX?'trust '+crew.ILEX.trust:'standing by')+
    '; Vale '+(crew.VALE?'trust '+crew.VALE.trust:'standing by')+'.'+
    '\n\nNEXT — Replay to try a different plan, or exit to Odd Fairgrounds. No player money or City saves were changed.';
  }
  return {scene:v.scene,briefing:v.briefing,instructions:v.instructions,
   lastEvent:last,debrief:debrief};
 }
 return Object.freeze({API_MAJOR:1,compose:compose});
});
