/* Miss Spock R422: PANELS OS 02.83 game-entry adapter.
 * Visual source: original monicamidnight/C.LINK c-link-2.0 PANELS/shell
 * Original source archived separately; this adapter preserves the historic
 * 120..4480ms stages but gates fade on native-reported update readiness.
 * Presentation only: it does not authorize, fetch or install updates.
 */
(()=>{
 'use strict';
 const VERSION='02.83',root=document.getElementById('panelsBoot');
 if(!root){document.body.classList.remove('panels-booting');return;}
 const lines=[...root.querySelectorAll('.panels-line')];
 const fill=root.querySelector('.panels-progress>i');
 const percent=root.querySelector('[data-panels-percent]');
 const launch=root.querySelector('.panels-launch');
 const reduced=!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);
 const clock=()=>performance.now();
 const started=clock();
 const timing=window.__PANELS_BOOT_TIMING__={start:started,stages:{},version:VERSION,context:'conveyor-club'};
 const mark=name=>{timing.stages[name]=clock()-started;};
 const schedule=(fn,ms)=>setTimeout(fn,reduced?Math.min(ms,90):ms);
 const progress=value=>{
   const v=Math.max(0,Math.min(100,value));
   if(fill)fill.style.width=v+'%';
   if(percent)percent.textContent=v+'%';
 };
 const flag=(index,state)=>{
   const line=lines[index];if(!line)return;
   line.classList.remove('is-live','is-ok');
   if(state==='ok'){line.classList.add('is-ok');}
   else if(state==='live'){line.classList.add('is-live');}
   const span=line.querySelector('.flag');
   if(span)span.textContent=state==='ok'?'[ OK ]':state==='off'?'[ -- ]':'[ .. ]';
 };
 let phase='CHECKING', finished=false, ready=false, readyAt=0, exitStarted=false;
 const setLabel=(label)=>{if(launch){launch.textContent=label;}};
 const attemptFade=()=>{
   if(finished||exitStarted||!ready)return;
   const elapsed=clock()-started;
   if(elapsed < (reduced?90:3820))return;
   exitStarted=true;
   mark('exiting');root.classList.add('is-exiting');
   const left=Math.max(0,(reduced?100:4480)-elapsed);
   schedule(()=>{
     if(finished)return;
     finished=true;mark('complete');
     root.hidden=true;
     document.body.classList.remove('panels-booting');
     document.body.classList.add('panels-boot-complete');
     window.dispatchEvent(new CustomEvent('panels:boot-complete',
       {detail:{version:VERSION,context:'conveyor-club',updatePhase:phase}}));
   },Math.max(100,left));
 };
 const complete=(p)=>{
   if(ready)return;
   phase=p;ready=true;readyAt=clock();
   flag(2,p==='UP_TO_DATE'?'ok':'off');
   flag(3,p==='UP_TO_DATE'?'ok':'off');
   flag(4,'ok');progress(100);root.classList.add('is-launch');
   setLabel(p==='UP_TO_DATE'?'UP TO DATE · OPENING THE CONVEYOR CLUB':'OFFLINE · OPENING INSTALLED GAME');
   attemptFade();
 };
 const recovery=(msg)=>{
   if(finished)return;
   phase='RECOVERY_REQUIRED';ready=false;readyAt=0;
   flag(2,'off');flag(3,'off');flag(4,'off');
   root.classList.remove('is-launch');
   setLabel('UPDATE INCOMPLETE · RETURN TO C.LINK HOME TO RECOVER');
   root.classList.add('is-recovery');
   const note=root.querySelector('[data-panels-recovery]');
   if(note){note.hidden=false;note.textContent='NATIVE UPDATE NOT VERIFIED: '+String(msg||'RECOVERY_REQUIRED').slice(0,80);}
 };
 window.addEventListener('cc:update-phase',e=>{
   const d=e&&e.detail;if(!d||d.cartridgeId!=='conveyor-club'||typeof d.phase!=='string'||finished)return;
   if(phase==='RECOVERY_REQUIRED')return;
   switch(d.phase){
    case 'CHECKING':phase='CHECKING';setLabel('CHECKING SIGNED UPDATE · THE CONVEYOR CLUB');flag(2,'live');break;
    case 'INSTALLING':phase='INSTALLING';flag(2,'ok');flag(3,'live');setLabel('VERIFYING AND INSTALLING SIGNED UPDATE');break;
    case 'SCHEDULED':phase='PENDING_REOPEN';setLabel('UPDATE SCHEDULED · WAITING FOR NATIVE REOPEN');flag(3,'live');break;
    case 'UP_TO_DATE':complete('UP_TO_DATE');break;
    case 'OFFLINE':if(d.safeToPlay===true)complete('OFFLINE');else recovery('OFFLINE_NOT_CONFIRMED');break;
    case 'RECOVERY_REQUIRED':recovery(d.reason);break;
   }
 });
 // Bounded fail-open for a read-only check: no install was requested.
 // Once native install begins, timeout instead requires visible recovery.
 setTimeout(()=>{
  if(finished||ready||phase==='RECOVERY_REQUIRED')return;
  if(phase==='CHECKING'){complete('OFFLINE');setLabel('CHECK TIMED OUT · OPENING INSTALLED GAME');}
 },15000);
 setTimeout(()=>{
  if(finished||ready||phase==='RECOVERY_REQUIRED')return;
  if(phase==='INSTALLING'||phase==='PENDING_REOPEN')recovery('NATIVE_TRANSACTION_TIMEOUT');
 },120000);
 progress(0);mark('progress0');
 schedule(()=>{mark('awake');root.classList.add('is-awake');},120);
 schedule(()=>{mark('mark');root.classList.add('is-mark');},420);
 schedule(()=>{mark('panels');root.classList.add('is-panels');},620);
 schedule(()=>{mark('status12');root.classList.add('is-status');flag(0,'live');progress(12);},1250);
 schedule(()=>{mark('status31');flag(0,'ok');flag(1,'live');progress(31);},1620);
 schedule(()=>{mark('status54');flag(1,'ok');if(!ready)flag(2,'live');progress(54);},1980);
 schedule(()=>{mark('status76');if(!ready)flag(3,'live');progress(76);},2340);
 schedule(()=>{mark('status92');progress(ready?100:92);},2700);
 schedule(()=>{mark('launch100');if(ready){progress(100);root.classList.add('is-launch');}},3150);
 schedule(()=>{attemptFade();},3820);
 schedule(()=>{attemptFade();},4480);
})();
