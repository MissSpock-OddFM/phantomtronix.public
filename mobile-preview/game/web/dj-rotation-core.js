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
  return Object.freeze({create,validKey});
});
