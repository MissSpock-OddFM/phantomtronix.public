/* Portable presentation of the same curated DJ rotation. Native C.LINK owns its footer;
   other hosts use the official widget in the game. No live stream embedding. */
(function(win,doc){'use strict';
 const native=win.location.protocol==='quinplugin:'&&win.location.hostname==='conveyor-club';
 if(native&&win.__CC_NATIVE_DJ__?.())return;
 const program=win.CONVEYOR_DJ_PROGRAM,core=win.ConveyorDjRotationCore;
 if(!program?.enabled||!core||!program.keys.length||!program.keys.every(core.validKey))return;
 const dock=doc.createElement('section'),frame=doc.createElement('iframe'),status=doc.createElement('span'),permit=doc.createElement('button');
 dock.id='cc-portable-dj';dock.hidden=true;dock.setAttribute('aria-label','Conveyor Club DJ broadcast');
 frame.title='Mixcloud — Conveyor Club DJ broadcast';frame.allow='autoplay';frame.referrerPolicy='strict-origin-when-cross-origin';
 status.setAttribute('role','status');permit.type='button';permit.textContent='ENABLE CLUB AUDIO';permit.hidden=true;
 dock.append(frame,status,permit);doc.body.append(dock);
 let player=null,loading=false,failed=false,closed=false,desired=false,last=null,busy=false;
 function paint(){dock.hidden=!desired;doc.body.classList.toggle('cc-portable-dj-visible',desired);}
 function report(s){status.textContent=s.code.replace(/_/g,' ');permit.hidden=s.code!=='AUDIO_GESTURE_REQUIRED';}
 function withTimeout(p,ms){let timer;return Promise.race([p,new Promise((_,reject)=>{timer=win.setTimeout(()=>reject(Error('DJ_TIMEOUT')),ms);})]).finally(()=>win.clearTimeout(timer));}
 async function init(){if(player||loading||failed||closed||!desired)return;loading=true;try{
  frame.src='https://www.mixcloud.com/widget/iframe/?feed='+encodeURIComponent(program.keys[0])+'&mini=0&hide_cover=0&hide_tracklist=1';
  if(!win.Mixcloud?.PlayerWidget)await withTimeout(new Promise((resolve,reject)=>{const s=doc.createElement('script');s.src='https://widget.mixcloud.com/media/js/widgetApi.js';s.async=true;s.onload=resolve;s.onerror=reject;doc.head.append(s);}),15000);
  if(closed)return;const widget=win.Mixcloud.PlayerWidget(frame);await withTimeout(widget.ready,15000);if(closed)return;
  player=core.create({keys:program.keys,widget,report});
 }catch(_){failed=true;status.textContent='DJ PLAYER UNAVAILABLE';frame.removeAttribute('src');}finally{loading=false;}}
 async function reconcile(){if(busy||closed)return;busy=true;try{await init();if(!player||closed)return;const next=desired;if(last===next)return;last=next;if(next)await player.enterClub();else await player.leaveClub();}catch(_){status.textContent='DJ PLAYER UNAVAILABLE';}finally{busy=false;}}
 function tick(){if(closed)return;if(native&&win.__CC_NATIVE_DJ__?.()){dispose();return;}if(native&&Date.now()<earliest)return;const next=doc.body.classList.contains('panels-boot-complete')&&win.CLUB?.pos?.().level==='MAIN ROOM'&&!win.__CC_FM_ACTIVE__?.();
  if(next!==desired){desired=next;paint();}void reconcile();}
 permit.addEventListener('click',()=>{if(player&&desired)void player.enableAudioFromUserGesture();});
 const earliest=Date.now()+3000;const timer=win.setInterval(tick,250);function dispose(){if(closed)return;closed=true;win.clearInterval(timer);if(player){void player.leaveClub();player.dispose();}frame.removeAttribute('src');dock.remove();doc.body.classList.remove('cc-portable-dj-visible');}win.addEventListener('pagehide',dispose,{once:true});if(native)win.addEventListener('cc-native-dj-ready',dispose,{once:true});tick();
})(window,document);
