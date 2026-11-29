/* R430 — minimal VISIBLE official Mixcloud widget, game-owned DJ rotation.
   No browser tab, user playlists, hidden iframe, stream extraction or audio proxy.
*/
(function (win, doc) {
  'use strict';
  const program = win.CONVEYOR_DJ_PROGRAM;
  if(!program || program.enabled !== true || !Array.isArray(program.keys) || program.keys.length===0) return;
  const core=win.ConveyorDjRotationCore, dock=doc.getElementById('cc-dj-dock');
  const iframe=doc.getElementById('cc-dj-widget');
  const state=doc.getElementById('cc-dj-status');
  const permit=doc.getElementById('cc-dj-enable-audio');
  if(!core || !dock || !iframe || !state || !permit) return;
  if(!program.keys.every(core.validKey)) {state.textContent='Invalid curated DJ schedule';return;}
  let player=null, started=false, loading=false;
  let insideClub=false;
  // Game-generated room transitions, not UI or player clicks, control music.
  win.addEventListener('cc:world-location',event=>{
    const area=event?.detail?.area;
    if(area!=='club' && area!=='other')return;
    insideClub=area==='club';
    if(player)void (insideClub ? player.enterClub() : player.leaveClub());
  });
  const MIN_WIDGET_WIDTH=560; // keep complete Mixcloud branding / links visibly accessible
  const setStatus=s=>{
    const code=s.code;state.textContent=code.replace(/_/g,' ');
    permit.hidden=code!=='AUDIO_GESTURE_REQUIRED';
    win.dispatchEvent(new CustomEvent('cc:dj-state',{detail:{code,key:s.key,index:s.index}}));
  };
  async function loadOfficialApi() {
    if(win.Mixcloud && typeof win.Mixcloud.PlayerWidget==='function')return;
    await new Promise((resolve,reject)=>{
      const s=doc.createElement('script');
      s.src='https://widget.mixcloud.com/media/js/widgetApi.js';s.async=true;
      s.onload=resolve;s.onerror=()=>reject(Error('MIXCLOUD_WIDGET_SCRIPT_UNAVAILABLE'));
      doc.head.appendChild(s);
    });
  }
  async function initAfterBoot() {
    if(started || loading)return;
    if(win.innerWidth < MIN_WIDGET_WIDTH) {state.textContent='DJ PLAYER NEEDS A WIDER WINDOW';return;}
    loading=true;
    try{
      // Do not create a hidden player. The game only starts the show after
      // the PANELS boot has revealed the game and the full widget is visible.
      dock.hidden=false;doc.body.classList.add('cc-dj-visible');
      iframe.setAttribute('allow','autoplay');
      iframe.src='https://www.mixcloud.com/widget/iframe/?feed='+encodeURIComponent(program.keys[0])+'&mini=1&hide_cover=1&hide_tracklist=1';
      iframe.setAttribute('title','Mixcloud — The Conveyor Club DJ broadcast');
      await loadOfficialApi();
      if(!win.Mixcloud || typeof win.Mixcloud.PlayerWidget!=='function'){
        state.textContent='MIXCLOUD WIDGET API UNAVAILABLE';return;
      }
      const widget=win.Mixcloud.PlayerWidget(iframe);
      await widget.ready;
      player=core.create({keys:program.keys,widget,report:setStatus});
      started=true;
      // The initial world location event occurs before the UI loads.
      if(win.CLUB && typeof win.CLUB.pos==='function')
        insideClub=win.CLUB.pos().level==='MAIN ROOM';
      if(insideClub)await player.enterClub();
      else setStatus({code:'WAITING_FOR_CLUB_ENTRY',index:-1,key:null});
    } catch(e){ state.textContent='DJ BROADCAST UNAVAILABLE';permit.hidden=true; }
    finally{loading=false;}
  }
  permit.addEventListener('click',()=>{if(player)void player.enableAudioFromUserGesture();});
  win.addEventListener('resize',()=>{
    if(win.innerWidth>=MIN_WIDGET_WIDTH && dock.hidden && started){
      dock.hidden=false;doc.body.classList.add('cc-dj-visible');
      if(insideClub && player)void player.enterClub();
    }
    if(win.innerWidth<MIN_WIDGET_WIDTH && !dock.hidden && player){
      void player.pauseForInvisibleWidget().then(()=>{
        dock.hidden=true;doc.body.classList.remove('cc-dj-visible');
      });
    }
  });
  // No initiation during PANELS overlay: the official widget must stay visible while playing.
  if(doc.body.classList.contains('panels-boot-complete'))void initAfterBoot();
  else win.addEventListener('panels:boot-complete',()=>void initAfterBoot(),{once:true});
})(window,document);
