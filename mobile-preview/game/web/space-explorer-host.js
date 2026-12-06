/* SPACE EXPLORER / S10.2.0 — stand-alone low-poly bridge scene adapter.
 * Engine owns all choices/outcomes. This adapter owns ONLY graphics, F consoles,
 * transitions to the existing fairground, and transient session state.
 * No wallet, jobs, HTML widgets, global player state, copyrighted ship parts.
 */
(function(root,factory){'use strict';var api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.ConveyorSpaceExplorerHost=api;
})(typeof globalThis==='object'?globalThis:this,function(){'use strict';
 function create(host){
  if(!host||!host.engine||!host.stories||!host.newLevel||!host.withLevel||
     !host.box||!host.cylinder||!host.label||!host.block||!host.enter||
     !host.fairground||!host.toast)throw Error('Space Explorer host missing services');
  // Physical layout contract: v0 bridge has exactly three paired stations.
  // Fail clearly on an incompatible replacement instead of silently placing
  // controls in undefined positions or corrupting another scenario's input.
  var prototype=host.stories.get(host.stories.defaultId);
  if(!prototype||!Array.isArray(prototype.stages)||
     prototype.stages.length!==3||
     prototype.stages.map(function(s){return s.id;}).join('|')!==
       'navigation|science|communications')
    throw Error('Space Explorer v0 bridge requires HELM, SURVEY, SIGNAL stages');
  var ride=host.engine.create({stories:host.stories}),bridge=null,controls=[],panel=null;
  var effects=host.effects?host.effects.create({withLevel:host.withLevel,
    box:host.box,
    // FX uses (radius,height,color,x,y,z), whereas the main renderer's
    // cyl() expects (topRadius,bottomRadius,height,segments,color,x,y,z).
    cylinder:function(r,h,color,x,y,z){return host.cylinder(r,r,h,10,color,x,y,z);}}):null;
  var systems=host.operations?host.operations.create():null;
  var challenges=host.challenges?host.challenges.create():null;
  var storyDirector=host.director&&host.director.API_MAJOR===1?host.director:null;
  var crewMind=host.crew?host.crew.create():null;
  var skillControls=[];
  var pending=null,lastChallenge=null,keysListening=false;
  function snapshot(){
   var state=ride.current();
   if(systems)state.operations=systems.state();
   if(effects)state.effects=effects.inspect();
   if(crewMind)state.crew=crewMind.state();
   if(challenges){state.challenge=challenges.state();state.challengePending=!!pending;
    state.challengeResult=lastChallenge;}
   if(storyDirector)state.scene=storyDirector.compose(state);
   return state;
  }
  function operate(id){
   if(!systems||!ride.current().active)return {ok:false,reason:'NO_ACTIVE_SHIP_SYSTEMS'};
   if(pending)return {ok:false,reason:'FINISH_CHALLENGE_BEFORE_CHANGING_ORDER'};
   var out=systems.select(id);
   if(out.ok){if(effects)effects.event('order',snapshot());
    refresh();announce(out.message);}
   else announce('SHIP ORDER REFUSED: '+out.reason);
   return out;
  }
  function cycleOrder(){
   if(!systems||!ride.current().active)return {ok:false,reason:'NO_ACTIVE_SHIP_SYSTEMS'};
   var modes=systems.state().options,selected=systems.state().selected;
   var start=modes.findIndex(function(m){return m.id===selected;});
   for(var i=1;i<=modes.length;i++){
    var m=modes[(start+i)%modes.length];
    if(m.affordable)return operate(m.id);
   }
   return {ok:false,reason:'POWER_EXHAUSTED'};
  }
  function ensurePanel(){
   if(!panel && host.panel){
    if(!host.document)throw Error('Space Explorer panel requires injected document');
    panel=host.panel.create({document:host.document,
      onChoose:function(id){return chooseById(id);},
      onOperate:function(id){return operate(id);},
      onChallenge:function(action){return challengeCommand(action);},
      onRestart:function(){return restart();},
      onExit:function(){return exit();}});
   }
   return panel;
  }
  var CREW=[{name:'MIRA',job:'NAVIGATION',x:9,z:11,color:0x4fc3f7},
   {name:'ILEX',job:'SCIENCE',x:18,z:9,color:0x2ee6d3},
   {name:'VALE',job:'SIGNAL',x:27,z:11,color:0xffb35c}];
  var crewFigures=[];
  var POS=[
   {station:'navigation',choice:0,x:12,z:21},{station:'navigation',choice:1,x:24,z:21},
   {station:'science',choice:0,x:12,z:15},{station:'science',choice:1,x:24,z:15},
   {station:'communications',choice:0,x:12,z:9},{station:'communications',choice:1,x:24,z:9}
  ];
  function box(w,h,d,c,x,y,z){return host.box(w,h,d,c,x,y,z);}
  function label(t,col,w,h,x,y,z){return host.label(t,col,w,h,x,y,z,true,false);}
  function cyl(r,h,col,x,y,z){return host.cylinder(r,r,h,10,col,x,y,z);}
  function stripe(x0,z0,x1,z1,color){
   host.lines([x0,0.08,z0,x1,0.08,z0,x1,0.08,z0,x1,0.08,z1,
    x1,0.08,z1,x0,0.08,z1,x0,0.08,z1,x0,0.08,z0],color);
  }
  function scenery(lv){
   host.withLevel(lv,function(){
    // Original crescent-layout survey craft: a central observation window,
    // asymmetric overhead instrumentation, and six low reachable consoles.
    box(35.2,0.14,27.8,0x182637,18,-0.09,14.8);
    stripe(4,3.5,32,26.5,0x4fc3f7);
    for(var i=0;i<7;i++){
     box(0.15,0.04,19,0x244f6a,5+i*4.3,0.01,15);
    }
    box(35.2,4.2,0.6,0x172b45,18,0,2.0);
    box(0.6,4.2,27.5,0x172b45,1.4,0,14.5);
    box(0.6,4.2,27.5,0x172b45,34.6,0,14.5);
    box(15,0.45,0.5,0x456884,18,3.9,3.0);
    box(31,0.30,1.5,0x182333,18,3.9,14.5);
    box(9.0,2.8,0.20,0x070e25,18,1.1,2.5);
    label('THE SABLE CROSSING', '#b9f6ff',9,0.8,18,3.4,3.0);
    label('SURVEY VESSEL · NIGHT GLASS', '#2ee6d3',12,0.65,18,4.2,4.3);
    // Stardust display and a drifting navigation lantern (static, not a simulation).
    for(var k=0;k<25;k++){
     var px=14+(k*7%43)/43*8,pz=2.73;
     cyl(0.045,0.06,k%4?0xb9f6ff:0xffd36d,px,1.35+(k*11%19)/19*1.9,pz);
    }
    cyl(0.42,0.12,0xffe03a,21.2,1.7,2.76);
    // Clearly distinct work areas along both sides of a broad clear aisle.
    POS.forEach(function(p,i){
     var c=i<2?0x4fc3f7:i<4?0x2ee6d3:0xffb35c;
     var x=p.x<18?8.7:27.3;
     box(3.1,1.15,2.8,0x1b344b,x,0, p.z);
     box(2.7,0.12,2.4,c,x,1.14,p.z);
     box(2.2,1.25,0.24,0x111d31,x,1.3,p.z-0.9);
     label(i<2?'HELM':i<4?'SURVEY':'SIGNAL','#b9f6ff',3.0,0.45,x,2.75,p.z);
     label(p.choice===0?'PORT':'STARBOARD','#ffe03a',2.5,0.35,x,2.22,p.z+0.7);
     host.block(x-1.6,x+1.6,p.z-1.5,p.z+1.5);
    });
    // Crew NPC placeholders — original staff names and silhouettes.
    CREW.forEach(function(c){
     var body=cyl(0.55,1.25,c.color,c.x,0,c.z);
     var head=box(0.62,0.65,0.6,0xd3ddf5,c.x,1.25,c.z);
     crewFigures.push({name:c.name,x:c.x,z:c.z,body:body,head:head});
     label(c.name+' · '+c.job,'#ffe03a',5.1,0.46,c.x,2.45,c.z);
    });
    box(5.2,0.25,3.0,0x465b79,18,0.04,14.0);
    box(1.5,1.0,1.5,0x8a5cf6,18,0.25,14.0);
    label('EXPEDITION LEAD','#ffffff',6.8,0.55,18,2.4,15.5);
    label('F · STATUS / F · CONSOLE','#aee9ff',12,0.55,18,3.0,24.5);
    box(2.0,0.22,1.1,0x7af5bd,18,0.24,18.0);
    label('ENGINEERING POWER ORDERS','#a5ffd7',9.0,0.44,18,1.55,18.0);
    label('EXIT TO FAIRGROUNDS','#ffe03a',8.2,0.55,18,2.55,27.0);
    // Collision keeps the player in the bridge; exit is an interaction.
    host.block(1.0,1.7,1.5,28.0);host.block(34.3,35.0,1.5,28.0);
    host.block(1.2,34.8,1.5,2.25);host.block(1.2,34.8,27.6,28.4);
   });
  }
  function announce(msg){host.toast(String(msg),9);}
  function currentText(){
   var s=ride.current();
   if(s.finished)return 'MISSION COMPLETE: '+s.outcome.title+' · '+s.outcome.text+
     '  RESTART AT THE CENTER CONSOLE OR EXIT TO THE FAIRGROUNDS.';
   if(!s.active)return 'SPACE EXPLORER READY · USE THE CENTRAL CONSOLE TO START.';
   return 'STAGE '+(s.step+1)+'/'+s.total+' · '+s.stage.speaker+' / '+s.stage.station+
     ': '+s.stage.situation+' WALK TO THE LIT STATION AND PRESS F TO CHOOSE.';
  }
  function refresh(){
   var state=ride.current(),active=state.stage;
   if(systems&&active)systems.enterStage(active.id);
   if(crewMind&&active)crewMind.enterStage(active.id);
   skillControls.forEach(function(control){
    control.text=pending&&pending.stageId==='communications'?
      'F · SIGNAL '+(control._skill==='left'?'SHORT':control._skill==='right'?'LONG':'WAIT'):
      'F · SKILL '+control._skill.toUpperCase();
   });
   controls.forEach(function(c){
    var on=active&&c.stageId===active.id;
    c.interaction.text=on?(pending?'F · CHALLENGE ACTIVE — USE SKILL CONTROLS':
      'F · '+c.option.label):'F · '+c.stationName+' CONSOLE (STANDBY)';
   });
   if(panel)panel.update(snapshot());
  }
  // Same validated route for physical F consoles and the touch/click panel.
  // Never call engine.choose() directly from UI; refresh prompts after success.
  function chooseById(choiceId){
   var stage=ride.current().stage;
   var control=stage&&controls.find(function(c){
     return c.stageId===stage.id&&c.option.id===choiceId;
   });
   if(!control)return {ok:false,reason:'CHOICE_NOT_AVAILABLE'};
   return select(control);
  }
  // A story decision commissions an active station task; the choice does NOT
  // silently advance until two real precision checks succeed or failure is accepted.
  function select(c){
   var st=ride.current().stage;
   if(!st||st.id!==c.stageId){announce(currentText());return {ok:false,reason:'STATION_NOT_ACTIVE'};}
   if(pending)return {ok:false,reason:'CHALLENGE_ALREADY_ACTIVE'};
   if(challenges&&['navigation','science','communications'].includes(st.id)){
    var begun=challenges.begin(st.id);
    if(!begun.ok)return begun;
    pending={stageId:st.id,choiceId:c.option.id};
    if(effects)effects.event('challenge',snapshot());
    refresh();announce(st.id==='communications'?
     'VALE: DECODE SHORT/LONG BEACON PULSES DURING THE LIT WINDOW.':
     'STATION SKILL ACTIVE. STEER OR TUNE WITH LEFT/RIGHT, THEN LOCK.');
    return {ok:true,challengeStarted:true,stageId:st.id};
   }
   return settle(c.option.id,null);
  }
  function settle(choiceId,receipt){
   var st=ride.current().stage;
   if(!st)return {ok:false,reason:'NO_ACTIVE_STAGE'};
   var operation=systems?systems.preview(st.id):null;
   if(operation&&!operation.ok)return {ok:false,reason:operation.reason};
   var adj=operation?operation.adjustment:{safety:0,knowledge:0,habitat:0};
   var crewBonus=crewMind?crewMind.preview(st.id):null;
   if(crewBonus&&!crewBonus.ok)return crewBonus;
   // One bounded score modifier combines power, previous crew confidence and
   // this stage's actual skill outcome. It cannot bypass the engine validator.
   var extra=receipt?receipt.score:{safety:0,knowledge:0,habitat:0};
   var crewAdj=crewBonus?crewBonus.adjustment:{safety:0,knowledge:0,habitat:0};
   adj={safety:Math.max(-2,Math.min(2,adj.safety+extra.safety+crewAdj.safety)),
    knowledge:Math.max(-2,Math.min(2,adj.knowledge+extra.knowledge+crewAdj.knowledge)),
    habitat:Math.max(-2,Math.min(2,adj.habitat+extra.habitat+crewAdj.habitat))};
   var result=ride.choose(choiceId,adj);
   if(result.ok){
    if(systems)systems.commit(st.id);
    if(receipt&&systems)systems.applyChallenge(st.id,receipt);
    if(crewMind){
     if(operation&&operation.mode!=='balanced')crewMind.order(st.id,operation.mode);
     if(receipt)crewMind.complete(st.id,receipt);
    }
    lastChallenge=receipt||null;
    if(challenges)challenges.clear();
    pending=null;
    if(effects)effects.event('choice',snapshot());
   }
   refresh();
   if(result.ok)announce((receipt?receipt.message+' ':'')+result.message);
   else announce('THAT CHOICE IS NOT AVAILABLE. '+currentText());
   return result;
  }
  function challengeCommand(action){
   if(!challenges||!pending)return {ok:false,reason:'NO_ACTIVE_CHALLENGE'};
   var out=challenges.input(action);
   if(!out.ok)return out;
   if(out.done){
    if(!out.receipt||out.receipt.stageId!==pending.stageId)
     throw Error('Space Explorer challenge receipt mismatch');
    return settle(pending.choiceId,out.receipt);
   }
   if(effects)effects.event('challenge',snapshot());
   refresh();
   if(out.failed)announce('CHALLENGE FAILED. RETRY ONCE OR ACCEPT SHIP DAMAGE.');
   return out;
  }
  function keyControl(e){
   if(!pending||!e)return;
   var key=e.key||'',action={
    ArrowLeft:'left',ArrowRight:'right',a:'left',A:'left',
    d:'right',D:'right',j:'left',J:'left',l:'right',L:'right',
    ' ':'lock',Enter:'lock',k:'lock',K:'lock',
    r:'retry',R:'retry',Escape:'accept'
   }[key];
   if(!action)return;
   if(typeof e.preventDefault==='function')e.preventDefault();
   if(typeof e.stopPropagation==='function')e.stopPropagation();
   challengeCommand(action);
  }
  function bindKeys(){
   if(!keysListening&&host.document&&typeof host.document.addEventListener==='function'){
    host.document.addEventListener('keydown',keyControl,true);keysListening=true;
   }
  }
  function unbindKeys(){
   if(keysListening&&host.document&&typeof host.document.removeEventListener==='function'){
    host.document.removeEventListener('keydown',keyControl,true);
   }
   keysListening=false;
  }
  function bridgeLevel(){
   if(bridge)return bridge;
   bridge=host.newLevel({name:'SPACE EXPLORER · SURVEY BRIDGE',W:36,D:30,
    fogNear:25,fogFar:50,bounds:{x0:2,x1:34,z0:2.5,z1:27.4}});
   bridge.spaceExplorer=true;
   scenery(bridge);
   if(effects)effects.mount(bridge,crewFigures);
   var story=host.stories.get(host.stories.defaultId);
   story.stages.forEach(function(stage,stageN){
    for(var k=0;k<2;k++){
     var pos=POS[stageN*2+k],opt=stage.choices[k];
     var record={stageId:stage.id,stationName:stage.station,option:{id:opt.id,label:opt.label},interaction:null};
     var it={x0:pos.x-1.55,x1:pos.x+1.55,z0:pos.z-1.3,z1:pos.z+1.3,aim:[[pos.x<18?8.7:27.3,1.6,pos.z]],
      text:'F · '+opt.label,act:(function(rec){return function(){return select(rec);};})(record)};
     record.interaction=it;bridge.interacts.push(it);controls.push(record);
    }
   });
   if(challenges){
    ['left','lock','right'].forEach(function(action,i){
     var x=[12,18,24][i];
     host.withLevel(bridge,function(){label('SKILL '+action.toUpperCase(),'#a2f9e8',3.8,0.4,x,2.2,5.5);});
     var skill={x0:x-1.5,x1:x+1.5,z0:4.8,z1:6.8,aim:[[x,2.2,5.5]],_skill:action,
      text:'F · SKILL '+action.toUpperCase(),act:function(){return challengeCommand(action);}};
     bridge.interacts.push(skill);skillControls.push(skill);
    });
   }
   bridge.interacts.push({x0:16.8,x1:19.2,z0:16.3,z1:18.8,aim:[[18,1.55,18]],
    text:'F · ENGINEERING POWER ORDER',act:function(){return cycleOrder();}});
   bridge.interacts.push({x0:16.4,x1:19.6,z0:19.6,z1:22.4,aim:[[18,1.5,24.5]],
    text:'F · MISSION STATUS',act:function(){announce(currentText());return ride.current();}});
   bridge.interacts.push({x0:16.4,x1:19.6,z0:11.2,z1:13.2,aim:[[18,1.35,14]],
    text:'F · RESTART MISSION',act:function(){return restart();}});
   bridge.interacts.push({x0:15.8,x1:20.2,z0:25.0,z1:27.5,aim:[[18,1.5,27]],
    text:'F · EXIT SPACE EXPLORER',act:function(){return exit();}});
   refresh();return bridge;
  }
  function enter(){
   var initial=ride.start(host.stories.defaultId);
   if(systems)systems.reset();
   if(challenges){challenges.reset();pending=null;lastChallenge=null;}
   if(crewMind)crewMind.reset();
   if(!initial.ok){announce('MISSION DATA UNAVAILABLE.');return false;}
   host.enter(bridgeLevel(),18,24,0,
    'SPACE EXPLORER · SILENT TIDE. YOU ARE EXPEDITION LEAD. WALK TO THE HELM CONSOLES FIRST. PRESS F FOR CHOICES.');
   if(effects)effects.start(snapshot());
   ensurePanel();
   bindKeys();
   refresh();
   // The panel retains full briefing text. Toast is only a short arrival cue.
   announce(panel?'MISSION 1/3 · MIRA AT HELM. READ YOUR BRIEFING IN THE SPACE EXPLORER PANEL.':currentText());
   return true;
  }
  function restart(){
   var result=ride.start(host.stories.defaultId);
   if(systems)systems.reset();
   if(challenges){challenges.reset();pending=null;lastChallenge=null;}
   if(crewMind)crewMind.reset();
   if(effects){effects.start(snapshot());effects.event('restart',snapshot());}
   refresh();announce('MISSION RESTARTED. '+currentText());return result;
  }
  function exit(){
   var status=ride.current();ride.exit();
   if(systems)systems.reset();
   if(challenges){challenges.reset();pending=null;lastChallenge=null;}
   if(crewMind)crewMind.reset();
   unbindKeys();
   if(effects)effects.stop();
   if(panel){panel.close();panel=null;}
   host.enter(host.fairground(),81,66,Math.PI/2,
    'BACK AT ODD FAIRGROUNDS · SPACE EXPLORER CAN BE REPLAYED ANY TIME.');
   return {ok:true,completed:status.finished,ending:status.outcome?status.outcome.id:null};
  }
  function summary(){return Object.assign({sceneBuilt:!!bridge,parkOwned:false,
    rideType:'walkable-interactive-prototype',storyCount:ride.list().length,
    playablePrototype:true,savesWritten:false,crewRoles:3,
    missionPanel:!!panel,engineeringOrders:!!systems,
    reactiveShipEffects:!!effects,fxState:effects?effects.inspect():null,
    activeSkillChallenges:!!challenges,challengePending:!!pending,
    independentCrewState:!!crewMind},ride.inspect());}
  return Object.freeze({API_MAJOR:1,enter:enter,exit:exit,restart:restart,
   level:bridgeLevel,mission:snapshot,choose:chooseById,operate:operate,
   refresh:refresh,summary:summary,challenge:challengeCommand,
   frame:function(dt){
    if(challenges&&pending){
     var before=challenges.state().status,ev=challenges.frame(dt);
     if(ev.done)return settle(pending.choiceId,ev.receipt);
     if(ev.failed||before!==challenges.state().status){
      if(effects)effects.event('challenge',snapshot());
     }
     if(panel)panel.update(snapshot());
    }
    return effects?effects.frame(dt):null;
   }});
 }
 return Object.freeze({API_MAJOR:1,create:create});
});
