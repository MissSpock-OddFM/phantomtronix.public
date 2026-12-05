/* Native C.LINK footer, single official Mixcloud widget. No stream extraction. */
(function(win,doc){'use strict';
 const program=win.CONVEYOR_DJ_PROGRAM,core=win.ConveyorDjRotationCore;
 const dock=doc.getElementById('cc-dj-dock'),iframe=doc.getElementById('cc-dj-widget'),status=doc.getElementById('cc-dj-status'),permit=doc.getElementById('cc-dj-enable-audio');
 if(!program?.enabled||!core||!program.keys.length||!program.keys.every(core.validKey))return;
 let player=null,loading=false,failed=false,desired={boot:false,inside:false},queue=Promise.resolve();
 function report(s){status.textContent=s.code.replace(/_/g,' ');permit.hidden=s.code!=='AUDIO_GESTURE_REQUIRED';}
 async function init(){if(player||loading||failed||!desired.boot)return;loading=true;try{
  dock.hidden=false;iframe.src='https://www.mixcloud.com/widget/iframe/?feed='+encodeURIComponent(program.keys[0])+'&mini=0&hide_cover=0&hide_tracklist=1';
  if(!win.Mixcloud?.PlayerWidget)await new Promise((resolve,reject)=>{const s=doc.createElement('script');s.src='https://widget.mixcloud.com/media/js/widgetApi.js';s.async=true;s.onload=resolve;s.onerror=reject;doc.head.appendChild(s);});
  const widget=win.Mixcloud.PlayerWidget(iframe);await widget.ready;player=core.create({keys:program.keys,widget,report});
 }catch(_){failed=true;status.textContent='DJ BROADCAST UNAVAILABLE';}finally{loading=false;}}
 async function reconcile(){await init();if(!player)return;if(desired.boot&&desired.inside)await player.enterClub();else await player.leaveClub();}
 win.__CLINK_DJ_STATE__=function(s){if(!s||!['boot','inside'].every(k=>typeof s[k]==='boolean'))return false;desired={boot:s.boot,inside:s.inside};queue=queue.then(reconcile,reconcile);return true;};
 permit.addEventListener('click',()=>{if(player&&desired.boot&&desired.inside)void player.enableAudioFromUserGesture();});
 win.addEventListener('pagehide',()=>{if(player){void player.leaveClub();player.dispose();}});
})(window,document);
