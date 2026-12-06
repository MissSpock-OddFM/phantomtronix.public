/* Conveyor Club R430 — pure game-controlled Mixcloud DJ rotation.
   Never extracts or proxies streams. The only transport is Mixcloud's visible widget.
   Game auth/config controls show keys; players cannot change selection.
*/
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ConveyorDjRotationCore = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const KEY_RE = /^\/[A-Za-z0-9_-]{1,100}\/[A-Za-z0-9_-]{1,180}\/$/;
  function validKey(key) { return typeof key === 'string' && KEY_RE.test(key); }
  function create({ keys, widget, report = () => {}, setTimer = setTimeout, clearTimer = clearTimeout,
                    confirmDelayMs = 8000, errorDelayMs = 2500 }) {
    if (!Array.isArray(keys) || keys.length > 100 || !keys.every(validKey) || new Set(keys).size !== keys.length)
      throw Error('DJ_ROTATION_INVALID_CURATED_KEYS');
    if (!widget || !widget.events || typeof widget.load !== 'function' || typeof widget.play !== 'function'
      || typeof widget.getIsPaused !== 'function') throw Error('MIXCLOUD_OFFICIAL_WIDGET_REQUIRED');
    let index = -1, state = 'IDLE', busy = false, disposed = false, timer = null, confirm = null;
    let playsInRow = 0, failedLoads = 0, round = 0, clubActive = false;
    // One supported seek per cartridge session, on the initial actual play event.
    // Never retry a declined seek or change position on re-entry / FM resume.
    let initialSeekAttempted = false;
    async function initialSeek(seq) {
      if(initialSeekAttempted || disposed || !clubActive || index!==0) return;
      initialSeekAttempted=true;
      if(typeof widget.getDuration!=='function' || typeof widget.seek!=='function')return;
      try {
        const duration=await widget.getDuration();
        if(disposed || !clubActive || seq!==round || state!=='PLAYING' || !Number.isFinite(duration) || duration<60)return;
        const min=15,max=Math.min(duration*.85,duration-30);
        const offset=Math.floor(min+(max-min)*Math.random());
        await widget.seek(offset); // false means provider refused; no retry or workaround
      } catch (_) { /* continue normal playback if seek unavailable */ }
    }
    function status(code, reason='') { if (disposed) return; state = code; report({code, reason, index, key:keys[index]||null}); }
    function cancelTimer(){ if(timer!==null) clearTimer(timer);timer=null; }
    function cancelConfirm(){ if(confirm!==null) clearTimer(confirm);confirm=null; }
    function confirmPlayback(seq) {
      cancelConfirm();
      confirm = setTimer(async () => {
        confirm = null;
        if(disposed || seq!==round || state==='PLAYING') return;
        try {
          const paused=await widget.getIsPaused();
          if (!disposed && clubActive && seq===round && state!=='PLAYING') {
            if (paused === true) status('AUDIO_GESTURE_REQUIRED','Browser did not start audio automatically');
            else if (paused === false) { status('PLAYING','Official Mixcloud widget reports unpaused'); void initialSeek(seq); }
            else status('PLAYBACK_UNCONFIRMED','Mixcloud did not report a definite playback state');
          }
        } catch (_) { if(!disposed && seq===round) status('PLAYBACK_UNCONFIRMED','Widget state unavailable'); }
      }, confirmDelayMs);
    }
    async function loadAt(next, reason) {
      if(disposed || busy || keys.length===0) return false;
      busy = true;
      cancelConfirm(); cancelTimer();
      const seq = ++round;
      index = (next + keys.length) % keys.length;
      status('LOADING',reason);
      try {
        await widget.load(keys[index], true); // Mixcloud starts the show if browser permits
        if (disposed || seq!==round) return false;
        failedLoads = 0;
        // Player may have crossed the exit while the Mixcloud load was pending.
        // Cancel any audio that escaped after the area was left.
        if (!clubActive) {
          try { await widget.pause(); } catch (_) {}
          status('OUTSIDE_CLUB');
        } else if (state !== 'PLAYING') confirmPlayback(seq);
        return true;
      } catch (e) {
        if (disposed) return false;
        ++failedLoads;
        status('SHOW_UNAVAILABLE',String(e && e.message||'Mixcloud declined the show').slice(0,120));
        if (!clubActive) { status('OUTSIDE_CLUB'); return false; }
        if (failedLoads < keys.length) {
          timer = setTimer(() => { timer=null; void loadAt(index+1,'SKIP_UNAVAILABLE'); },errorDelayMs);
        } else status('ROTATION_UNAVAILABLE','Every configured show failed');
        return false;
      } finally { busy=false; }
    }
    function onPlay(){
      if(disposed)return;
      if(!clubActive) {void widget.pause().catch(()=>{});status('OUTSIDE_CLUB');return;}
      playsInRow++;failedLoads=0;cancelConfirm();status('PLAYING');void initialSeek(round);
    }
    function onPause(){ if(!disposed && state==='PLAYING') status('PAUSED_BY_WIDGET'); }
    function onEnded(){ if(disposed || !clubActive || busy || state==='LOADING' || index < 0) return;
      // Multiple ended events must not advance more than once before next load.
      if(state==='ADVANCING')return;
      status('ADVANCING','SHOW_ENDED');
      void loadAt(index+1,'SHOW_ENDED');
    }
    function onError(){ if(disposed || !clubActive || busy || index<0) return;
      if(state==='ERROR_WAIT' || state==='ROTATION_UNAVAILABLE')return;
      status('ERROR_WAIT','MIXCLOUD_PLAYER_ERROR');cancelTimer();
      timer=setTimer(()=>{timer=null; if(!disposed)void loadAt(index+1,'SKIP_ERROR');},errorDelayMs);
    }
    const listeners=[['play',onPlay],['pause',onPause],['ended',onEnded],['error',onError]];
    for(const [event,fn] of listeners){
      if(!widget.events[event] || typeof widget.events[event].on!=='function')throw Error('MIXCLOUD_WIDGET_MISSING_'+event);
      widget.events[event].on(fn);
    }
    async function start(){
      if(disposed)throw Error('DJ_ROTATION_DISPOSED');
      if(!clubActive)return false;
      if(index>=0)return false;
      if(keys.length===0){status('NO_CURATED_SHOWS');return false;}
      // R441: Official Mixcloud iframe already displays the approved FIRST
      // show from dj-rotation-ui.js. It is ready before this action.
      // Do exactly what the existing ENABLE CLUB AUDIO button does:
      // request play() immediately on entry; do NOT re-load the same show
      // and lose the possible activation window while waiting for its load.
      index=0;
      const seq=++round;
      status('STARTING','CLUB_ENTRY_DIRECT_PLAY');
      try{
        await widget.play();
        if(disposed)return false;
        if(!clubActive){
          try{await widget.pause();}catch(_){}
          status('OUTSIDE_CLUB');
          return false;
        }
        if(state!=='PLAYING')confirmPlayback(seq);
        return true;
      }catch(e){
        if(!disposed && clubActive)
          status('AUDIO_GESTURE_REQUIRED',String(e&&e.message||'Mixcloud rejected unprompted audio').slice(0,120));
        return false;
      }
    }
    async function enterClub(){
      if(disposed || clubActive)return false;
      clubActive = true;
      if(index<0)return start();
      // Returning indoors resumes the current show rather than skipping it.
      if(busy)return true; // loadAt will finish and check clubActive.
      try { await widget.play();confirmPlayback(round);return true; }
      catch(e){status('AUDIO_GESTURE_REQUIRED',String(e&&e.message||'Playback rejected'));return false;}
    }
    async function leaveClub(){
      if(disposed || !clubActive)return false;
      clubActive=false;round++;cancelConfirm();cancelTimer();
      try{await widget.pause();}catch(_){}
      status('OUTSIDE_CLUB');
      return true;
    }
    async function enableAudioFromUserGesture(){
      if(disposed || !clubActive || index<0)return false;
      // This gesture only permits audio. It never changes the game's curated show.
      try{ await widget.play(); confirmPlayback(round);return true; }
      catch(e){status('AUDIO_GESTURE_REQUIRED',String(e&&e.message||'Playback rejected'));return false;}
    }
    async function pauseForInvisibleWidget(){
      if(disposed)return;
      clubActive=false;cancelTimer();cancelConfirm();round++;
      try{await widget.pause();}catch(_){}
      status('PAUSED_FOR_VISIBILITY','Official widget cannot be hidden while playing');
    }
    function dispose(){disposed=true;round++;cancelTimer();cancelConfirm();for(const [event,fn] of listeners){
      widget.events[event]?.off?.(fn);}}
    return Object.freeze({start,enterClub,leaveClub,enableAudioFromUserGesture,pauseForInvisibleWidget,dispose,
      snapshot:()=>Object.freeze({index,key:keys[index]||null,state,loaded:keys.length,clubActive,
        playsObserved:playsInRow,disposed})});
  }
  // R191: volume only, through the existing official widget when it exposes
  // both volume methods. No alternate stream, EQ, or audio capture.
  const WORLD_VOLUME_KEY='ccv-dj-world-volume-r191';
  const VOLUME_STATUS_KEY='ccv-dj-volume-status-r193';
  const clamp=v=>Math.max(0,Math.min(1,v));
  const smooth=v=>{v=clamp(v);return v*v*(3-2*v);};
  // R195: keep the successful R194 widget transport; only retune the
  // spatial gain curve. Diner is a separate acoustic zone with one jukebox.
  const OUTSIDE_GAIN_MAX=.50;
  function zoneGain(area,x,z,diner=false,jukebox=null){
    if(!Number.isFinite(x)||!Number.isFinite(z))return 0;
    if(area==='club')return 1;
    if(area==='foyer'){
      const approach=smooth(1-Math.hypot(x-11.3,z-12.5)/7);
      const descent=x>9.22?smooth((12-z)/10):0;
      return .55+.08*approach+.31*descent;
    }
    if(area==='lot'){
      if(diner){
        if(!jukebox||!Number.isFinite(jukebox.x)||!Number.isFinite(jukebox.z))return .12;
        const distance=Math.hypot(x-jukebox.x,z-jukebox.z);
        return .12+.38*smooth(1-Math.max(0,distance-1)/9);
      }
      // Distance from the hotel frontage. Peak outside within six units;
      // the original bus spawn is 18.4 units from the front wall.
      const dx=Math.max(4-x,0,x-40),dz=Math.max(-10.8-z,0,z-3.2);
      const d=Math.hypot(dx,dz);
      if(d<=6)return OUTSIDE_GAIN_MAX;
      if(d<=18.4)return .03+.47*smooth((18.4-d)/12.4);
      return .03*smooth((60-d)/41.6);
    }
    return 0;
  }
  function readWorldVolume(raw,now=Date.now()){
    try{const a=JSON.parse(raw);if(!a||!Number.isFinite(a.at)||a.at>now+1000||now-a.at>4000||typeof a.sound!=='boolean'||typeof a.radio!=='boolean'||typeof a.outside!=='boolean'||!Number.isFinite(a.gain)||a.gain<0||a.gain>1)return null;
      return {sound:a.sound,radio:a.radio,outside:a.outside,gain:a.outside?Math.min(OUTSIDE_GAIN_MAX,a.gain):a.gain};
    }catch(_){return null;}
  }
  function nextVolume(current,target,outside){
    const cap=outside ? OUTSIDE_GAIN_MAX : 1;
    const wanted=Math.min(cap,clamp(target));
    if(!Number.isFinite(current))return wanted;
    const from=Math.min(cap,clamp(current));
    const delta=wanted-from;
    // Small steps on each 250ms polling cycle; enforce outdoor ceiling on exit.
    return Math.min(cap,Math.round((from+Math.max(-.10,Math.min(.07,delta)))*100)/100);
  }
  // The official wrapper may omit methods implemented by the widget itself.
  // Use only the two volume operations on the same iframe, never inspect its DOM.
  function createWidgetVolumeBridge(win,frame,timeout=1700){
    const origins=['https://player-widget.mixcloud.com','https://www.mixcloud.com'];
    let next=1000000000,closed=false,origin=null,apiSeen=false,apiResolve=null;
    const pending=new Map();
    function receive(e){
      if(closed||!origins.includes(e.origin)||e.source!==frame.contentWindow||typeof e.data!=='string')return;
      let m;try{m=JSON.parse(e.data);}catch(_){return;}
      if(m?.mixcloud!=='playerWidget')return;
      if(m.type==='api'){origin=e.origin;apiSeen=true;apiResolve?.();return;}
      if(m.type!=='methodResponse')return;
      const p=pending.get(m.data?.methodId);if(!p)return;
      origin=e.origin;pending.delete(m.data.methodId);clearTimeout(p.timer);p.resolve(m.data.value);
    }
    win.addEventListener('message',receive);
    function send(data){for(const target of origin?[origin]:origins)frame.contentWindow.postMessage(JSON.stringify(data),target);}
    async function negotiate(){if(apiSeen||closed)return;await new Promise(resolve=>{let timer;apiResolve=()=>{clearTimeout(timer);apiResolve=null;resolve();};timer=setTimeout(apiResolve,700);try{send({type:'getApi'});}catch(_){apiResolve?.();}});}
    function call(name,args){return new Promise((resolve,reject)=>{
      if(closed||!frame.contentWindow){reject(Error('VOLUME_BRIDGE_CLOSED'));return;}
      const id=next++,timer=setTimeout(()=>{pending.delete(id);reject(Error('VOLUME_PROTOCOL_TIMEOUT:'+name));},timeout);
      pending.set(id,{resolve,reject,timer});
      try{send({type:'method',data:{methodId:id,methodName:name,args}});}
      catch(e){clearTimeout(timer);pending.delete(id);reject(e);}
    });}
    return {negotiate,getVolume:()=>call('getVolume',[]),setVolume:v=>call('setVolume',[v]),snapshot:()=>({apiSeen,origin}),dispose(){closed=true;apiResolve?.();win.removeEventListener('message',receive);for(const p of pending.values()){clearTimeout(p.timer);p.reject(Error('VOLUME_BRIDGE_CLOSED'));}pending.clear();}};
  }
  // R194: a paused widget can acknowledge a write without having an active
  // media engine. Stage the gain before playback, then verify after playback.
  // Readbacks are sampled over a bounded settling window, not a single race.
  function createVolumeControl(widget,timeout=1800,wait=ms=>new Promise(r=>setTimeout(r,ms))){
    let state='unknown',value=null,original=null,reason='',staged=null,requested=null,reads=[],lastResponse=null,originalRead=false;
    const deadline=p=>{let t;return Promise.race([Promise.resolve(p),new Promise((_,reject)=>{t=setTimeout(()=>reject(Error('VOLUME_TIMEOUT')),timeout);})]).finally(()=>clearTimeout(t));};
    const safeValue=v=>typeof v==='number'&&Number.isFinite(v)?v:v===null?'null':typeof v==='undefined'?'undefined':typeof v==='boolean'?v:typeof v;
    async function read(){const v=await deadline(widget.getVolume());reads.push(safeValue(v));if(reads.length>5)reads.shift();if(typeof v!=='number'||!Number.isFinite(v)||v<0||v>1)throw Error('INVALID_VOLUME_READBACK');return v;}
    async function command(v){requested=v;const response=await deadline(widget.setVolume(v));lastResponse=safeValue(response);if(response===false)throw Error('VOLUME_REJECTED');}
    async function remember(){if(originalRead)return;originalRead=true;try{original=await read();}catch(_){original=null;}}
    function methods(){if(typeof widget.setVolume!=='function'||typeof widget.getVolume!=='function')throw Error('VOLUME_METHODS_NOT_EXPOSED');}
    function targetGain(target,outside){return Math.round(Math.min(outside?OUTSIDE_GAIN_MAX:1,clamp(target))*100)/100;}
    async function stage(target,outside=false){
      try{methods();await remember();const v=targetGain(target,outside);await command(v);staged=v;state='staged';reason='';return true;}
      catch(e){reason=String(e?.message||e).slice(0,90);return false;}
    }
    async function apply(target,outside=false){
      if(state==='unavailable')return false;
      try{
        methods();await remember();const v=state==='available'?nextVolume(value,target,outside):targetGain(target,outside);
        if(state==='available'&&Math.abs(v-value)<.004&&(!outside||value<=OUTSIDE_GAIN_MAX+1e-6))return true;
        await command(v);reads=[];
        for(const ms of [0,120,280,600]){
          if(ms)await wait(ms);
          let actual;try{actual=await read();}catch(e){if(String(e?.message)==='VOLUME_TIMEOUT')throw e;continue;}
          // Strict outdoor ceiling, with tolerance only for ordinary rounding.
          if(Math.abs(actual-v)<=.021&&(!outside||actual<=OUTSIDE_GAIN_MAX+1e-6)){value=actual;state='available';reason='';return true;}
        }
        throw Error('VOLUME_READBACK_MISMATCH');
      }catch(e){state='unavailable';reason=String(e?.message||e).slice(0,90);return false;}
    }
    async function restore(){if(typeof widget.setVolume!=='function')return;try{await deadline(widget.setVolume(original===null?1:original));}catch(_){}}
    return Object.freeze({stage,apply,restore,recheck:()=>{if(state==='available')state='staged';},snapshot:()=>({state,value,reason,staged,requested,reads:[...reads],lastResponse})});
  }
  return Object.freeze({create,validKey,zoneGain,readWorldVolume,nextVolume,createVolumeControl,createWidgetVolumeBridge,OUTSIDE_GAIN_MAX,WORLD_VOLUME_KEY,VOLUME_STATUS_KEY});
});
