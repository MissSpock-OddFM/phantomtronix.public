/* SPACE EXPLORER R041 — independent live ship visual and crew-response host.
 * Owns only disposable/persistent-in-bridge visual geometry and transient cues.
 * Deterministic tick(dt), no timers, no DOM, no saves, no jobs and no network.
 * Effects are original survey-ship visuals, not recognizable TV ship designs.
 */
(function(root,factory){'use strict';var api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.ConveyorSpaceExplorerFXHost=api;
})(typeof globalThis==='object'?globalThis:this,function(){'use strict';
 var STAGES={navigation:'MIRA',science:'ILEX',communications:'VALE'};
 var CREW=[
  {name:'MIRA',role:'HELM',x:9,z:11},
  {name:'ILEX',role:'SURVEY',x:18,z:9},
  {name:'VALE',role:'SIGNAL',x:27,z:11}
 ];
 function clamp(n,a,b){return Math.max(a,Math.min(b,n));}
 function create(host){
  if(!host||typeof host.withLevel!=='function'||typeof host.box!=='function'||
     typeof host.cylinder!=='function')throw Error('Space Explorer FX requires scene primitives');
  var level=null,mounted=false,active=false,time=0,age=0,frames=0;
  var visual={bars:[],radar:null,anomaly:null,indicators:[]},crew=[];
  var state={event:'STANDBY',stage:null,alarm:'OFF',message:'SHIP SYSTEMS STANDBY',
   crew:'CREW STANDBY',sensor:'NO ACTIVE SURVEY',pulse:0,scanX:18,frames:0};
  function show(mesh,yes){if(mesh)mesh.visible=!!yes;}
  function move(mesh,x,y,z){
   if(!mesh||!mesh.position)return;
   if(typeof mesh.position.set==='function')mesh.position.set(x,y,z);
   else {mesh.position.x=x;mesh.position.y=y;mesh.position.z=z;}
  }
  function scale(mesh,x,y,z){
   if(!mesh||!mesh.scale)return;
   if(typeof mesh.scale.set==='function')mesh.scale.set(x,y,z);
   else {mesh.scale.x=x;mesh.scale.y=y;mesh.scale.z=z;}
  }
  function mount(lv,figures){
   if(mounted){if(lv!==level)throw Error('Space Explorer FX bridge changed');return inspect();}
   if(!lv)throw Error('FX level required');
   level=lv;crew=Array.isArray(figures)?figures.slice():[];
   host.withLevel(lv,function(){
    // Three original bridge alarm bars; only one visible at a time.
    [0x32eeac,0xffd26d,0xff537b].forEach(function(color,i){
     visual.bars.push(host.box(2.8,0.15,0.18,color,10+i*8,3.45,3.20));
    });
    visual.radar=host.box(0.3,0.36,0.13,0x5ce8ef,18,1.3,2.79);
    visual.anomaly=host.cylinder(0.36,0.15,0x8f96ff,22,1.7,2.84);
    CREW.forEach(function(c,i){
     visual.indicators.push(host.cylinder(0.14,0.26,
       [0x4fc3f7,0x2ee6d3,0xffb35c][i],c.x,2.05,c.z));
    });
   });
   mounted=true;hide();
   return inspect();
  }
  function hide(){
   visual.bars.forEach(function(o){show(o,false);});
   show(visual.radar,false);show(visual.anomaly,false);
   visual.indicators.forEach(function(o){show(o,false);});
   crew.forEach(function(c){
    if(c.body)move(c.body,c.x,0,c.z);
    if(c.head)move(c.head,c.x,1.25,c.z);
   });
  }
  function chooseResponse(snapshot,event){
   var stage=snapshot&&snapshot.stage&&snapshot.stage.id||null;
   var op=snapshot&&snapshot.operations||{};
   var hist=Array.isArray(snapshot&&snapshot.history)?snapshot.history:[];
   var last=hist.length?hist[hist.length-1]:null;
   var prior=last&&last.choiceId||null;
   var alarm=op.integrity<=1||op.energy<=1?'RED':op.energy<=3?'AMBER':'GREEN';
   if(event==='order'&&op.selected==='analyze')alarm='AMBER';
   if(event==='order'&&op.selected==='stabilize')alarm='GREEN';
   if(snapshot&&snapshot.finished)alarm=op.integrity<=1?'RED':
       (snapshot.outcome&&snapshot.outcome.key==='uncertain')?'AMBER':'GREEN';
   var name=STAGES[stage]||'CREW',msg='',sensor='';
   if(snapshot&&snapshot.finished){
    msg='MISSION REPORT · '+(snapshot.outcome?snapshot.outcome.title:'AWAITING REPORT');
    sensor='POST-MISSION SCAN · '+hist.length+' DECISIONS LOGGED';
    name='ALL CREW'; 
   }else if(stage==='navigation'){
    msg=event==='order'?'MIRA: HELM POWER POSTURE SET.':
      'MIRA: TRACKING DRIFT AND CONVOY SEPARATION.';
    sensor='NAV TRACK · LANTERN DRIFT VISIBLE';
   }else if(stage==='science'){
    msg=event==='order'?'ILEX: SURVEY ARRAY RECONFIGURED.':
      'ILEX: SENSOR MOTES REACT TO OUR APPROACH.';
    sensor='SURVEY SWEEP · PARTICLE RETURN';
   }else if(stage==='communications'){
    msg=event==='order'?'VALE: SIGNAL CHANNEL ADJUSTED.':
      'VALE: CONVOY CHANNEL WAITING FOR ANSWER.';
    sensor='COMMS WAVE · BEACON SYNCHRONIZING';
   }else{msg='BRIDGE INITIALIZING';sensor='WAITING FOR MISSION';}
   if(event==='choice'&&prior){
    msg=(snapshot.finished?'ALL CREW':'CREW')+': '+last.summary;
   }
   if(event==='restart'){msg='MIRA: NEW SURVEY RUN. STATIONS RESET.';}
   if(event==='challenge'&&snapshot&&snapshot.challenge){
    var c=snapshot.challenge;
    msg=name+': '+c.message;
    sensor=c.stage==='communications'?
     'SIGNAL CODE '+c.signalPattern+' · PULSE '+(c.signalProgress+1)+'/'+c.signalTotal+
       ' · '+(c.gateOpen?'TRANSMIT':'WAIT'):
     'SKILL '+c.mode+' · DIAL '+c.dial+' / TARGET '+c.target+
       ' · GATE '+(c.gateOpen?'OPEN':'CLOSED');
    if(c.status==='recoverable'||c.attempts>=2)alarm='RED';
    else if(c.attempts)alarm='AMBER';
   }
   if(event==='choice'&&snapshot&&snapshot.challengeResult){
    msg=snapshot.challengeResult.message;
    if(!snapshot.challengeResult.success)alarm='RED';
   }
   var crewStress=0;
   if(snapshot&&snapshot.crew&&snapshot.crew.people){
    var person=snapshot.crew.people[STAGES[stage]];
    if(person){crewStress=person.stress;
     if(crewStress>=4)alarm='RED';
     if(event==='choice'||event==='order'){
      var lines=snapshot.crew.lines||[];
      var line=lines.filter(function(x){return x.indexOf(STAGES[stage]+' ·')===0;})[0];
      if(line)msg+=' '+line;
     }
    }
   }
   return {event:event,stage:stage,alarm:alarm,message:msg,crew:name,
    sensor:sensor,crewStress:crewStress,pulse:0,scanX:18,frames:frames};
  }
  function start(snapshot){
   if(!mounted)throw Error('Mount FX before starting');
   time=0;age=0;frames=0;active=true;
   state=chooseResponse(snapshot,'enter');render();return inspect();
  }
  function event(kind,snapshot){
   if(!active)return inspect();
   if(['order','choice','restart','enter','challenge'].indexOf(kind)<0)
    throw Error('Unknown ship event');
   age=0;state=chooseResponse(snapshot,kind);
   render();return inspect();
  }
  function render(){
   if(!mounted)return;
   if(!active){hide();return;}
   var alarmIdx=state.alarm==='RED'?2:state.alarm==='AMBER'?1:0;
   visual.bars.forEach(function(b,i){
    show(b,i===alarmIdx&&(state.alarm!=='RED'||Math.floor(time*5)%2===0));
   });
   var px=18+Math.sin(time*1.4)*3.6;
   state.scanX=Math.round(px*1000)/1000;
   move(visual.radar,px,1.3,2.79);show(visual.radar,true);
   var pulse=0.65+0.35*Math.sin(time*3.8);
   state.pulse=Math.round(pulse*1000)/1000;
   move(visual.anomaly,21.4+Math.sin(time*0.85)*2.9,
     1.67+Math.sin(time*1.9)*0.22,2.84);
   scale(visual.anomaly,0.72+pulse*0.6,1,0.72+pulse*0.6);
   show(visual.anomaly,true);
   CREW.forEach(function(c,i){
    var focus=STAGES[state.stage]===c.name,beat=Math.sin(time*3.2+i);
    var height=focus?0.11:0.018;
    var y=height*(0.65+0.35*beat);
    var live=visual.indicators[i];
    move(live,c.x,2.05+y,c.z);
    scale(live,focus?1.7:0.75,1,focus?1.7:0.75);
    show(live,true);
   });
   crew.forEach(function(c,i){
    var focus=STAGES[state.stage]===c.name;
    var sway=(focus?0.055+state.crewStress*0.014:0.012)*Math.sin(time*2.7+i*1.8);
    move(c.body,c.x,sway,c.z);
    move(c.head,c.x,1.25+sway,c.z);
   });
  }
  function frame(dt){
   if(!active)return inspect();
   if(typeof dt!=='number'||!isFinite(dt)||dt<0)
    throw Error('FX timestep must be finite nonnegative seconds');
   // Cap spikes, preserve deterministic simulated passage (no Date/random).
   var d=Math.min(dt,0.1);
   time+=d;age+=d;frames++;state.frames=frames;
   render();return inspect();
  }
  function stop(){
   active=false;time=0;age=0;frames=0;state={event:'STANDBY',stage:null,
    alarm:'OFF',message:'SHIP SYSTEMS STANDBY',crew:'CREW STANDBY',
    sensor:'NO ACTIVE SURVEY',pulse:0,scanX:18,frames:0};
   hide();return inspect();
  }
  function inspect(){
   return {mounted:mounted,active:active,objects:visual.bars.length+
      (visual.radar?1:0)+(visual.anomaly?1:0)+visual.indicators.length,
    event:state.event,stage:state.stage,alarm:state.alarm,
    message:state.message,crew:state.crew,sensor:state.sensor,
    pulse:state.pulse,scanX:state.scanX,crewStress:state.crewStress||0,frames:frames,
    sceneElapsed:Math.round(time*1000)/1000};
  }
  return Object.freeze({API_MAJOR:1,mount:mount,start:start,event:event,
   frame:frame,stop:stop,inspect:inspect});
 }
 return Object.freeze({API_MAJOR:1,create:create});
});
