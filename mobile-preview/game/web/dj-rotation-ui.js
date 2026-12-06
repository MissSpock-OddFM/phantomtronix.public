/* Native C.LINK footer, single official Mixcloud widget. No stream extraction. */
(function(win,doc){'use strict';
 const program=win.CONVEYOR_DJ_PROGRAM,core=win.ConveyorDjRotationCore;
 const dock=doc.getElementById('cc-dj-dock'),iframe=doc.getElementById('cc-dj-widget'),status=doc.getElementById('cc-dj-status'),permit=doc.getElementById('cc-dj-enable-audio');
 if(!program?.enabled||!core||!program.keys.length||!program.keys.every(core.validKey))return;
 let player=null,volume=null,loading=false,failed=false,closed=false,busy=false,desired={boot:false,inside:false},restored=false;
 function report(s){status.textContent=s.code.replace(/_/g,' ');permit.hidden=s.code!=='AUDIO_GESTURE_REQUIRED';}
 function world(){try{return core.readWorldVolume(win.localStorage.getItem(core.WORLD_VOLUME_KEY));}catch(_){return null;}}
 function announce(){if(!volume||!desired.boot)return;try{const s=volume.snapshot();win.localStorage.setItem(core.VOLUME_STATUS_KEY,JSON.stringify({at:Date.now(),state:s.state,reason:s.reason}));}catch(_){}}
 async function init(){if(player||loading||failed||closed||!desired.boot)return;loading=true;try{
  dock.hidden=false;iframe.src='https://www.mixcloud.com/widget/iframe/?feed='+encodeURIComponent(program.keys[0])+'&mini=0&hide_cover=0&hide_tracklist=1';
  if(!win.Mixcloud?.PlayerWidget)await new Promise((resolve,reject)=>{const s=doc.createElement('script');s.src='https://widget.mixcloud.com/media/js/widgetApi.js';s.async=true;s.onload=resolve;s.onerror=reject;doc.head.appendChild(s);});
  const widget=win.Mixcloud.PlayerWidget(iframe);await widget.ready;if(closed)return;
  player=core.create({keys:program.keys,widget,report});volume=core.createVolumeControl(widget);
 }catch(_){failed=true;status.textContent='DJ BROADCAST UNAVAILABLE';}finally{loading=false;}}
 async function reconcile(){if(busy||closed)return;busy=true;try{
   await init();if(!player||closed)return;
   const w=world();
   if(!desired.boot){await player.leaveClub();return;}
   if(w&&w.sound&&!w.radio){
     if(await volume.apply(w.gain,w.outside)){
       announce();
       // Recheck the latest state after asynchronous volume confirmation.
       const latest=world();if(!desired.boot||!latest||!latest.sound||latest.radio){await player.leaveClub();return;}
       if(latest.outside&&volume.snapshot().value>.14){
         if(!await volume.apply(latest.gain,true)){announce();await player.leaveClub();if(!restored){restored=true;await volume.restore();}return;}
       }
       await player.enterClub();return;
     }
     announce();
     // Failed volume control: stop any new outdoor playback before restoring
     // the original widget setting. Do not substitute any other audio source.
     if(!restored){restored=true;await player.leaveClub();await volume.restore();}
   }
   announce();
   // Only the pre-existing indoor behavior remains if volume is unsupported.
   if(desired.inside&&((w&&w.sound&&!w.radio&&volume.snapshot().state==='unavailable')||(!w&&volume.snapshot().state!=='available')))await player.enterClub();
   else await player.leaveClub();
 }catch(_){if(player)await player.leaveClub().catch(()=>{});}finally{busy=false;}}
 win.__CLINK_DJ_STATE__=function(s){if(!s||!['boot','inside'].every(k=>typeof s[k]==='boolean'))return false;desired={boot:s.boot,inside:s.inside};void reconcile();return true;};
 permit.addEventListener('click',()=>{const w=world();if(player&&desired.boot&&w?.sound&&!w.radio&&(volume.snapshot().state==='available'||desired.inside))void player.enableAudioFromUserGesture();});
 const timer=win.setInterval(()=>void reconcile(),250);
 win.addEventListener('pagehide',()=>{closed=true;win.clearInterval(timer);if(player){void player.leaveClub();player.dispose();}});
})(window,document);
