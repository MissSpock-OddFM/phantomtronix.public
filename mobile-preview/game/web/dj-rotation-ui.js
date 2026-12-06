/* Native C.LINK footer: original Mixcloud widget remains the sole primary soundtrack. */
(function(win,doc){'use strict';
 const program=win.CONVEYOR_DJ_PROGRAM,core=win.ConveyorDjRotationCore;
 const dock=doc.getElementById('cc-dj-dock'),iframe=doc.getElementById('cc-dj-widget'),status=doc.getElementById('cc-dj-status'),permit=doc.getElementById('cc-dj-enable-audio');
 if(!program?.enabled||!core||!program.keys.length||!program.keys.every(core.validKey))return;
 let player=null,widget=null,volume=null,bridge=null,loading=false,failed=false,closed=false,busy=false,desired={boot:false,inside:false},restored=false,rawTried=false,mode='pending',reason='',playCode='IDLE',wrapperReason='',lastNotice='';
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 function deadline(p,ms=2500){let t;return Promise.race([Promise.resolve(p),new Promise((_,reject)=>{t=setTimeout(()=>reject(Error('DJ_TIMEOUT')),ms);})]).finally(()=>clearTimeout(t));}
 function world(){try{return core.readWorldVolume(win.localStorage.getItem(core.WORLD_VOLUME_KEY));}catch(_){return null;}}
 function announce(next=mode,why=reason){mode=next;reason=why;const v=volume?.snapshot()||{state:'unknown',reason:''},w=world();const detail={at:Date.now(),state:v.state,reason:why||v.reason||'',mode,playCode,wrapperReason,volumeTrace:v,bridge:bridge?.snapshot()||null,world:w?{gain:w.gain,outside:w.outside,sound:w.sound,radio:w.radio}:null,boot:desired.boot,inside:desired.inside};try{win.localStorage.setItem(core.VOLUME_STATUS_KEY,JSON.stringify(detail));}catch(_){}
   const notice=mode==='fallback'&&why==='VOLUME_UNAVAILABLE'?'MIX VOLUME UNAVAILABLE · '+(v.reason||wrapperReason||'NO READBACK')+' · SET '+String(v.requested??'?')+' / GOT '+(v.reads||[]).map(String).join(','):mode==='fallback'&&why?'MIX UNAVAILABLE · '+why:mode==='pending'&&why==='WORLD_STATE_UNAVAILABLE'?'MIX WAITING · WORLD STATE UNAVAILABLE':'';
   if(notice!==lastNotice){lastNotice=notice;status.textContent=notice||playCode.replace(/_/g,' ');status.className=notice?'cc-dj-diagnostic':'';}
 }
 function report(s){playCode=s.code;if(!lastNotice)status.textContent=s.code.replace(/_/g,' ');permit.hidden=s.code!=='AUDIO_GESTURE_REQUIRED';if(s.code==='PLAYING'){volume?.recheck();announce('mix','');}else if(['STARTING','LOADING','ADVANCING'].includes(s.code))announce('pending','');}
 async function init(){if(player||loading||failed||closed||!desired.boot)return;loading=true;try{
  dock.hidden=false;iframe.src='https://player-widget.mixcloud.com/?feed='+encodeURIComponent(program.keys[0])+'&mini=0&hide_cover=0&hide_tracklist=1';
  if(!win.Mixcloud?.PlayerWidget)await deadline(new Promise((resolve,reject)=>{const s=doc.createElement('script');s.src='https://widget.mixcloud.com/media/js/widgetApi.js';s.async=true;s.onload=resolve;s.onerror=reject;doc.head.appendChild(s);}),15000);
  widget=win.Mixcloud.PlayerWidget(iframe);await deadline(widget.ready,15000);if(closed)return;
  player=core.create({keys:program.keys,widget,report});volume=core.createVolumeControl(widget);
  if(typeof widget.setVolume!=='function'||typeof widget.getVolume!=='function')await useDirectVolume();
 }catch(_){failed=true;status.textContent='DJ BROADCAST UNAVAILABLE';iframe.removeAttribute('src');announce('fallback','WIDGET_INIT_FAILED');}finally{loading=false;}}
 async function useDirectVolume(){
   if(rawTried)return false;rawTried=true;wrapperReason=volume?.snapshot().reason||'';
   bridge=core.createWidgetVolumeBridge(win,iframe);await bridge.negotiate();volume=core.createVolumeControl(bridge);return true;
 }
 async function stageVolume(w){
   if(await volume.stage(w.gain,w.outside))return true;
   if(await useDirectVolume())return volume.stage(w.gain,w.outside);
   return false;
 }
 async function applyVolume(w){
   if(await volume.apply(w.gain,w.outside))return true;
   if(await useDirectVolume())return volume.apply(w.gain,w.outside);
   return false;
 }
 async function stopAndConfirm(next,why){
   if(player)await deadline(player.leaveClub()).catch(()=>{});
   if(!widget){announce(next,why);return;}
   // Only enable synthesized music when Mixcloud is known to be paused.
   try{if(await deadline(widget.getIsPaused())!==true){await deadline(widget.pause());if(await deadline(widget.getIsPaused())!==true)throw Error('PAUSE_UNCONFIRMED');}announce(next,why);}
   catch(_){announce('pending','PAUSE_UNCONFIRMED');}
 }
 async function startMix(){
   if(!player.snapshot().clubActive){const wasFallback=mode==='fallback';announce('pending','');if(wasFallback)await sleep(350);const latest=world();if(!desired.boot||(latest&&(!latest.sound||latest.radio||latest.gain<=0)))return;await deadline(player.enterClub(),12000);}
   const state=player.snapshot().state;
   if(state==='PLAYING'){announce('mix','');return;}
   if(['AUDIO_GESTURE_REQUIRED','PLAYBACK_UNCONFIRMED','ROTATION_UNAVAILABLE','SHOW_UNAVAILABLE','ERROR_WAIT'].includes(state)){
     try{if(await deadline(widget.getIsPaused())===true)announce('fallback',state);else announce('mix','');}catch(_){announce('pending',state);}
   }else if(state==='PAUSED_BY_WIDGET')announce('pending','PAUSED_BY_USER');
   else announce('pending','');
 }
 async function reconcile(){if(busy||closed)return;busy=true;try{
   if(!desired.boot){if(player)await stopAndConfirm('pending','INACTIVE');return;}
   await init();const w=world();
   if(w&&(!w.sound||w.radio||w.gain<=0)){await stopAndConfirm('pending','OUTSIDE_AUDIO_AREA_OR_MUTED');return;}
   if(failed){announce('fallback','WIDGET_INIT_FAILED');return;}
   if(!player||closed){announce('pending','WIDGET_LOADING');return;}
   if(w){
     // Do not require a paused media engine to prove volume before it can play.
     // Pre-stage attenuation, then verify the actual gain while playing.
     if(volume.snapshot().state!=='unavailable'){
       if(!player.snapshot().clubActive){
         await stageVolume(w);
         const latest=world();if(!desired.boot||!latest||!latest.sound||latest.radio||latest.gain<=0){await stopAndConfirm('pending','OUTSIDE_AUDIO_AREA_OR_MUTED');return;}
         await startMix();
       }else if(player.snapshot().state!=='PLAYING')await startMix();
       if(player.snapshot().state!=='PLAYING')return;
       const latest=world();if(!desired.boot||!latest||!latest.sound||latest.radio||latest.gain<=0){await stopAndConfirm('pending','OUTSIDE_AUDIO_AREA_OR_MUTED');return;}
       if(await applyVolume(latest)){const current=world();if(!desired.boot||!current||!current.sound||current.radio||current.gain<=0){await stopAndConfirm('pending','OUTSIDE_AUDIO_AREA_OR_MUTED');return;}if(!current.outside||volume.snapshot().value<=core.OUTSIDE_GAIN_MAX+1e-6||await applyVolume(current)){announce('mix','');return;}}
     }
     // A real, playing-engine calibration failed. Retain the original synth
     // outside, and keep the original Mixcloud mix inside. No repeated probes.
     if(!desired.inside||w.outside||w.gain<.99){await stopAndConfirm('fallback','VOLUME_UNAVAILABLE');return;}
     if(!restored){restored=true;await volume.restore();}
     await startMix();return;
   }
   // Old host signal only: do not infer outdoor volume without fresh coordinates.
   if(desired.inside)await startMix();else await stopAndConfirm('pending','WORLD_STATE_UNAVAILABLE');
 }catch(_){await stopAndConfirm('fallback','DJ_OPERATION_FAILED');}finally{busy=false;}}
 win.__CLINK_DJ_STATE__=function(s){if(!s||!['boot','inside'].every(k=>typeof s[k]==='boolean'))return false;desired={boot:s.boot,inside:s.inside};void reconcile();return true;};
 permit.addEventListener('click',()=>{const w=world();if(player&&desired.boot&&w?.sound&&!w.radio&&(volume.snapshot().state!=='unavailable'||desired.inside)){announce('pending','');void player.enableAudioFromUserGesture();}});
 const timer=win.setInterval(()=>void reconcile(),250);
 win.addEventListener('pagehide',()=>{closed=true;win.clearInterval(timer);bridge?.dispose();if(player){void player.leaveClub();player.dispose();}});
})(window,document);
