/* SPACE EXPLORER S10.2.1 — separate accessible mission console, no framework.
 * This module owns only the DOM presentation of ride.current() snapshots.
 * No game saves, world state, payment, source data or HTML injection.
 */
(function(root,factory){'use strict';var api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.ConveyorSpaceExplorerPanel=api;
})(typeof globalThis==='object'?globalThis:this,function(){'use strict';
 var CSS='\n#se-mission-panel{position:fixed;z-index:1100;top:12px;right:12px;width:min(370px,calc(100vw - 24px));max-height:78vh;box-sizing:border-box;display:flex;flex-direction:column;gap:8px;padding:12px;background:rgba(8,17,33,.95);border:2px solid #64cde6;border-radius:7px;color:#e7faff;font:12px/1.35 "Courier New",monospace;box-shadow:0 8px 30px rgba(0,0,0,.58)}'+
 '\n#se-mission-panel .se-body{min-height:0;overflow:hidden}'+
 '\n#se-mission-panel[data-challenging="yes"] .se-situation,#se-mission-panel[data-challenging="yes"] .se-page-nav,#se-mission-panel[data-challenging="yes"] .se-last,#se-mission-panel[data-challenging="yes"] .se-choice-wrap,#se-mission-panel[data-challenging="yes"] .se-ops{display:none!important}'+
 '\n#se-mission-panel[data-finished="yes"] .se-choice-wrap,#se-mission-panel[data-finished="yes"] .se-ops{display:none!important}'+
 '\n#se-mission-panel .se-ops[data-expanded="no"] .se-ops-buttons{display:none}'+
 '\n#se-mission-panel .se-ops-toggle{width:100%;min-height:30px;font-size:11px;text-align:left;color:#b2ffdf}'+
 '\n#se-mission-panel .se-guide{font-size:10px;color:#f1e2a0;white-space:normal;overflow-wrap:anywhere}'+
 '\n#se-mission-panel[data-challenging="yes"] .se-crew{display:none}'+
 '\n#se-mission-panel[data-finished="yes"] .se-crew,#se-mission-panel[data-finished="yes"] .se-guide{display:none}'+
 '\n#se-mission-panel .se-challenge-status{line-height:1.45;white-space:pre-line;font-size:12px}'+
 '\n#se-mission-panel .se-gauge{height:12px;background:#122a3d;border:1px solid #5ca4aa;position:relative;border-radius:3px;overflow:hidden}'+
 '\n#se-mission-panel .se-gauge .se-marker{position:absolute;top:0;bottom:0;width:6px;transform:translateX(-50%);background:#eaffb7}'+
 '\n#se-mission-panel .se-gauge .se-target{position:absolute;top:0;bottom:0;width:16px;transform:translateX(-50%);background:#4bd9ecaa}'+
 '\n#se-mission-panel[data-challenging="yes"] .se-ship-fx{max-height:42px;overflow:hidden}'+
 '\n#se-mission-panel[data-challenging="yes"] .se-crew{max-height:26px;overflow:hidden}'+
 '\n#se-mission-panel *{box-sizing:border-box}#se-mission-panel .se-head{display:flex;align-items:center;justify-content:space-between;gap:7px}'+
 '\n#se-mission-panel .se-title{font-size:14px;font-weight:900;color:#72e6e5}#se-mission-panel .se-step{color:#ffe58e;font-weight:bold}'+
 '\n#se-mission-panel .se-situation{white-space:normal;overflow-wrap:anywhere;min-height:36px}'+
 '\n#se-mission-panel .se-page-nav{display:flex;justify-content:space-between;align-items:center;gap:5px}.se-page-info{color:#ffe58e}#se-mission-panel .se-page-nav button{min-height:27px;padding:4px 8px}'+
 '\n#se-mission-panel .se-ops{display:none;flex-direction:column;gap:3px;border-top:1px solid #46647b;padding-top:5px}#se-mission-panel .se-ops[data-enabled="yes"]{display:flex}#se-mission-panel .se-ops-status{color:#96e6ce;font-size:11px}#se-mission-panel .se-ops-buttons{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}#se-mission-panel .se-ops-buttons button{min-height:31px;padding:4px;font-size:10px}#se-mission-panel .se-operation[data-selected="yes"]{border:2px solid #f9dd83;background:#415368}'+
 '\n#se-mission-panel .se-last{color:#bdd4e9;font-size:11px}'+
 '\n#se-mission-panel .se-crew{color:#b8cdea;font-size:10px;white-space:normal;overflow-wrap:anywhere;max-height:45px}'+
 '\n#se-mission-panel[data-challenging="yes"] .se-ops-buttons{display:none}'+
 '\n#se-mission-panel .se-challenge{display:none;border:1px solid #e6bd5b;padding:5px;color:#fff2cb}'+
 '\n#se-mission-panel .se-challenge[data-active="yes"]{display:block}#se-mission-panel .se-challenge-controls{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}#se-mission-panel .se-challenge-controls button{min-height:36px}#se-mission-panel[data-challenging="yes"] .se-situation,#se-mission-panel[data-challenging="yes"] .se-page-nav{display:none}'+
 '\n#se-mission-panel .se-ship-fx{color:#a0eec9;font-size:11px;white-space:normal;overflow-wrap:anywhere;border:1px solid #3c6273;padding:4px}'+
 '\n#se-mission-panel .se-buttons{display:grid;grid-template-columns:1fr 1fr;gap:7px}'+
 '\n#se-mission-panel button{background:#162e48;border:1px solid #6bbdd5;color:#ecf8fc;border-radius:5px;padding:9px 7px;min-height:38px;font:bold 12px "Courier New",monospace;cursor:pointer;text-align:center;white-space:normal}'+
 '\n#se-mission-panel button:focus-visible{outline:3px solid #ffe58e;outline-offset:1px}'+
 '\n#se-mission-panel button[disabled]{opacity:.4;cursor:default}#se-mission-panel .se-choice{border-color:#e6bd5b;color:#ffebbb}'+
 '\n#se-mission-panel[data-folded="yes"] .se-body{display:none}#se-mission-panel .se-body{display:flex;flex-direction:column;gap:8px}'+
 '\n@media(max-width:550px){#se-mission-panel{top:auto;bottom:10px;left:10px;right:10px;width:auto;max-height:90vh;padding:8px;gap:4px;font-size:11px}#se-mission-panel .se-body{gap:4px}#se-mission-panel button{padding:5px;min-height:31px;font-size:11px}#se-mission-panel .se-page-nav button{min-height:27px}#se-mission-panel .se-ops-buttons button{font-size:9px;min-height:32px}}';
 function paginate(text,max){
  var words=String(text||'').split(/\s+/).filter(Boolean),pages=[],line='';
  words.forEach(function(word){
   if(line&&(line.length+word.length+1>max)){pages.push(line);line='';}
   if(word.length>max){
    if(line){pages.push(line);line='';}
    while(word.length>max){pages.push(word.slice(0,max));word=word.slice(max);}
   }
   line+=(line?' ':'')+word;
  });
  if(line||!pages.length)pages.push(line);
  return pages;
 }
 function create(opts){
  opts=opts||{};
  var doc=opts.document;
  if(!doc||typeof doc.createElement!=='function'||!doc.body)
   throw Error('Space Explorer panel requires a document body');
  var host=null,style=null,current=null,folded=false,actions=opts;
  var storyPages=[],pageIndex=0,lastStory='';
  function el(tag,cls,txt){
   var x=doc.createElement(tag);
   if(cls)x.className=cls;
   if(txt!==undefined)x.textContent=txt;
   return x;
  }
  function btn(cls,txt,onClick){
   var b=el('button',cls,txt);b.type='button';
   b.addEventListener('click',onClick);return b;
  }
  function ensure(){
   if(host)return;
   style=doc.createElement('style');style.textContent=CSS;
   (doc.head||doc.body).appendChild(style);
   host=el('section','');host.id='se-mission-panel';
   host.setAttribute('aria-label','Space Explorer mission console');
   host.setAttribute('role','region');
   var head=el('div','se-head'),title=el('div','se-title','SPACE EXPLORER');
   var fold=btn('se-fold','HIDE',function(){folded=!folded;host.dataset.folded=folded?'yes':'no';fold.textContent=folded?'SHOW':'HIDE';});
   head.appendChild(title);head.appendChild(fold);
   var body=el('div','se-body'),step=el('div','se-step'),desc=el('div','se-situation');
   var pageNav=el('div','se-page-nav'),
     prevPage=btn('se-prev','PREVIOUS',function(){pageIndex=Math.max(0,pageIndex-1);paintPage();}),
     nextPage=btn('se-next','MORE',function(){pageIndex=Math.min(storyPages.length-1,pageIndex+1);paintPage();}),
     pageInfo=el('span','se-page-info','1/1');
   pageNav.appendChild(prevPage);pageNav.appendChild(pageInfo);pageNav.appendChild(nextPage);
   var choices=el('div','se-buttons se-choice-wrap'),choiceA=btn('se-choice','CHOICE 1',function(){choose(0);}),
       choiceB=btn('se-choice','CHOICE 2',function(){choose(1);});
   choices.appendChild(choiceA);choices.appendChild(choiceB);
   var last=el('div','se-last'),fxStatus=el('div','se-ship-fx');
   var crewStatus=el('div','se-crew');
   var task=el('div','se-challenge'),taskStatus=el('div','se-challenge-status');
   var taskControls=el('div','se-challenge-controls');
   var gauge=el('div','se-gauge'),target=el('div','se-target'),marker=el('div','se-marker');
   gauge.appendChild(target);gauge.appendChild(marker);
   task.appendChild(gauge);
   var taskBtns=['left','lock','right','retry','accept'].map(function(id){
    var b=btn('se-skill-'+id,id.toUpperCase(),function(){
     if(typeof actions.onChallenge==='function')actions.onChallenge(id);
    });taskControls.appendChild(b);return b;
   });
   task.appendChild(taskStatus);task.appendChild(taskControls);
   var guide=el('div','se-guide');
   var opsWrap=el('div','se-ops'),opsStatus=el('div','se-ops-status');
   var opsToggle=btn('se-ops-toggle','SYSTEMS ORDERS ▸',function(){
    var was=opsWrap.dataset.expanded==='yes';
    opsWrap.dataset.expanded=was?'no':'yes';
    opsToggle.textContent=was?'SYSTEMS ORDERS ▸':'SYSTEMS ORDERS ▾';
   });
   opsWrap.dataset.expanded='no';
   opsWrap.appendChild(opsToggle);
   var opsButtons=el('div','se-ops-buttons');
   var opsIds=['stabilize','analyze','synchronize'];
   var opsBtns=opsIds.map(function(id){
     var b=btn('se-operation',id.toUpperCase(),function(){
       if(typeof actions.onOperate==='function')actions.onOperate(id);
     });
     opsButtons.appendChild(b);return b;
   });
   opsWrap.appendChild(opsStatus);opsWrap.appendChild(opsButtons);
   var footer=el('div','se-buttons'),restart=btn('se-restart','RESTART',function(){if(typeof actions.onRestart==='function')actions.onRestart();}),
       exit=btn('se-exit','EXIT RIDE',function(){if(typeof actions.onExit==='function')actions.onExit();});
   footer.appendChild(restart);footer.appendChild(exit);
   for(var x of [step,desc,pageNav,guide,last,fxStatus,crewStatus,task,opsWrap,choices,footer])body.appendChild(x);
   host.appendChild(head);host.appendChild(body);doc.body.appendChild(host);
   host._elements={step,desc,prevPage,nextPage,pageInfo,choiceA,choiceB,last,fxStatus,crewStatus,task,taskStatus,taskBtns,gauge,target,marker,guide,opsWrap,opsStatus,opsBtns};
   host.dataset.folded='no';
  }
  function paintPage(){
   if(!host)return;
   var x=host._elements;
   x.desc.textContent=storyPages[pageIndex]||'';
   x.pageInfo.textContent=(pageIndex+1)+' / '+storyPages.length;
   x.prevPage.disabled=pageIndex===0;
   x.nextPage.disabled=pageIndex>=storyPages.length-1;
  }
  function choose(i){
   var stage=current&&current.stage;
   if(!stage||!stage.choices||!stage.choices[i])return false;
   if(typeof actions.onChoose!=='function')return false;
   return actions.onChoose(stage.choices[i].id);
  }
  function update(view){
   if(!view||typeof view!=='object')throw Error('Space Explorer panel state required');
   current=view;ensure();
   var x=host._elements,stage=view.stage,scene=view.scene||null;
   host.dataset.finished=view.finished?'yes':'no';
   x.step.textContent=view.finished?'MISSION COMPLETE':stage?
     'STAGE '+(view.step+1)+' / '+view.total+' · '+stage.speaker+' · '+stage.station:
     'MISSION READY';
   var description=view.finished&&view.outcome?
     (scene&&scene.debrief?scene.debrief:view.outcome.title+' — '+view.outcome.text):
     stage?((scene&&scene.lastEvent?scene.lastEvent+' ':'')+
       (scene&&scene.briefing?scene.briefing+' ':'')+stage.situation):
     'PREPARE FOR YOUR NEXT MISSION.';
   if(view.last&&!view.finished)description='LAST DECISION: '+view.last.summary+
     ' CURRENT SITUATION: '+description;
   if(stage&&scene&&scene.instructions)
    description+=' FULL STATION INSTRUCTIONS: '+scene.instructions;
   if(description!==lastStory){storyPages=paginate(description,115);pageIndex=0;lastStory=description;}
   paintPage();
   x.guide.textContent=stage?(stage.id==='navigation'?
     'HELM: SELECT ROUTE, THEN STEER AND LOCK TWO OPEN GATES.':
     stage.id==='science'?'SURVEY: CHOOSE METHOD, THEN TUNE AND LOCK TWO SIGNALS.':
     'SIGNAL: CHOOSE RESPONSE, THEN SEND SHORT/LONG PULSES WHEN LIT.') :'';
   x.last.textContent=view.last?'DECISION LOG: '+view.history.length+' COMPLETED':'';
   var fx=view.effects;
   x.fxStatus.textContent=fx&&fx.active?
     'ALERT '+fx.alarm+' · '+fx.crew+(view.challengePending?' · ACTIVE STATION':' · STANDING BY'):'';
   var crew=view.crew,leader=stage&&{navigation:'MIRA',science:'ILEX',communications:'VALE'}[stage.id];
   x.crewStatus.textContent=crew&&crew.people?(leader?
     crew.lines.filter(function(line){return line.indexOf(leader+' ·')===0;}).join(''):
     crew.lines.join(' | ')) : '';
   var opts=stage&&stage.choices||[];
   x.choiceA.textContent=opts[0]?'1 · '+opts[0].label:'NO ACTIVE CHOICE';
   x.choiceB.textContent=opts[1]?'2 · '+opts[1].label:'NO ACTIVE CHOICE';
   x.choiceA.disabled=!opts[0]||!!view.challengePending;
   x.choiceB.disabled=!opts[1]||!!view.challengePending;
   var task=view.challenge,playing=!!(task&&task.active);
   x.task.dataset.active=playing?'yes':'no';host.dataset.challenging=playing?'yes':'no';
   if(playing){
    var signal=task.stage==='communications';
    var norm=signal?0.5:task.stage==='navigation'?
      Math.max(0,Math.min(1,(task.dial+45)/90)):
      Math.max(0,Math.min(1,task.dial/100));
    var target=signal?(task.gateOpen?0.8:0.2):
      task.stage==='navigation'?Math.max(0,Math.min(1,(task.target+45)/90)):
      Math.max(0,Math.min(1,task.target/100));
    x.marker.style.left=(norm*100)+'%';x.target.style.left=(target*100)+'%';
    x.gauge.style.display=signal?'none':'block';
    x.taskStatus.textContent=signal?
      task.mode+' · PHRASE '+task.round+'/'+task.rounds+' · CODE '+task.signalPattern+
        ' · SYMBOL '+(task.signalProgress+1)+'/'+task.signalTotal+
        ' · TRANSMIT '+(task.gateOpen?'NOW':'WAIT')+
        ' · '+task.clock+'/'+task.limit+'s · '+task.message:
      task.mode+' · '+task.status.toUpperCase()+
        ' · GATE '+task.round+'/'+task.rounds+' · '+task.clock+'/'+task.limit+'s'+
        ' · DIAL '+task.dial+' / TARGET '+task.target+
        ' · GATE '+(task.gateOpen?'OPEN':'CLOSED')+' · '+task.message;
    x.taskBtns[0].textContent=signal?'SEND SHORT':'LEFT';
    x.taskBtns[1].textContent=signal?'WAIT':'LOCK';
    x.taskBtns[2].textContent=signal?'SEND LONG':'RIGHT';
    x.taskBtns.forEach(function(b,i){var rescue=task.status==='recoverable';
      b.style.display=(i<3?!rescue:rescue)?'':'none';
      b.disabled=(i<3?rescue:!rescue)||(signal&&i===1);
    });
   }
   var ops=view.operations;
   if(playing){x.guide.textContent=task.stage==='communications'?
     'SEND SHORT/LONG ONLY WHEN TRANSMIT NOW. DO NOT REPEAT A PULSE.':
     'ADJUST LEFT/RIGHT. LOCK ON THE TARGET; HELM ALSO NEEDS AN OPEN GATE.';}
   if(!playing)x.gauge.style.display='none';
   x.opsWrap.dataset.enabled=ops&&stage?'yes':'no';
   if(ops&&stage){
    x.opsStatus.textContent='REACTOR '+ops.energy+'/6 · HULL '+ops.integrity+
      ' · SCAN '+ops.scan+' · CONTACT '+ops.contact+
      (ops.selected?' · ORDER: '+ops.selected.toUpperCase():' · ORDER OPTIONAL');
    x.opsBtns.forEach(function(button,i){
      var order=ops.options[i];
      button.textContent=order.label+' ('+order.cost+')';
      button.disabled=!order.affordable||!!view.challengePending;
      button.dataset.selected=order.selected?'yes':'no';
    });
   }
   return view;
  }
  function close(){
   if(host&&typeof host.remove==='function')host.remove();
   if(style&&typeof style.remove==='function')style.remove();
   host=null;style=null;current=null;folded=false;
   storyPages=[];pageIndex=0;lastStory='';
  }
  function inspect(){return {mounted:!!host,folded:folded,step:current?current.step:null,
    finished:!!(current&&current.finished),choiceCount:current&&current.stage?current.stage.choices.length:0,
    textPage:storyPages.length?pageIndex+1:0,textPages:storyPages.length,
    engineering:!!(current&&current.operations&&current.stage)};}
  return Object.freeze({API_MAJOR:1,update:update,close:close,inspect:inspect});
 }
 return Object.freeze({API_MAJOR:1,create:create});
});
