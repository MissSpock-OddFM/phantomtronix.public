/* Miss Spock R422 — automatic, native-authorized updates for ONE conveyor-club
 * cartridge. This script requests no arbitrary network access, files, keys,
 * publisher or credentials. Native C.Link MUST independently check Ed25519,
 * publisher, signed archive, manifest, staged asset hashes and rollback.
 * "scheduled" is NOT installed; new frame + manifest health decides success.
 */
(function(root,doc){
 'use strict';
 const ID='conveyor-club';
 const status=doc.getElementById('onecart-status');
 // Legacy manual-update control is disabled: updates are mandatory and automatic.
 const button=doc.getElementById('onecart-check');
 if(button){button.hidden=true;button.style.display='none';button.disabled=true;}
 // Status is optional; native update still runs if UI text is absent.
 const api=root.clinkCartridgeSelfUpdate;
 let busy=false,pending=false,autoAttempted=false,installStarted=false;
 function phase(p,extra={}){
   try{if(typeof root.dispatchEvent==='function' && typeof root.CustomEvent==='function')
     root.dispatchEvent(new root.CustomEvent('cc:update-phase',
       {detail:{cartridgeId:ID,phase:p,...extra}}));}catch(_){}
 }

 function note(message){if(status)status.textContent='UPDATES · '+String(message).slice(0,175);}
 function approved(s){return !!(s && s.ok===true && s.approved===true &&
    s.cartridgeId===ID && s.channel==='stable');}
 function offline(){note('NO APPROVED NATIVE CHANNEL · CURRENT GAME PLAYS OFFLINE');phase('OFFLINE',{safeToPlay:true});}
 function safeVersion(v){return typeof v==='string' && /^\d{1,6}\.\d{1,6}\.\d{1,6}$/.test(v)?v:'NEW';}
 if(!api||typeof api.status!=='function'||typeof api.check!=='function'||
    typeof api.install!=='function'){
   offline();return;
 }
 if(typeof api.onProgress==='function'){
   try{api.onProgress(p=>{
     if(p && typeof p.stage==='string' && /^[A-Z_]{1,40}$/.test(p.stage))
       note((pending?'PENDING · ':'NATIVE · ')+p.stage.replace(/_/g,' '));
   });}catch(_){}
 }
 async function checkAndInstall(){
   if(busy||pending)return;
   busy=true;phase('CHECKING');
   try{
     const s=await api.status();
     if(!approved(s)){offline();return;}
     note('CHECKING APPROVED SIGNED RELEASE');
     const u=await api.check();
     if(!u||u.ok!==true||u.cartridgeId!==ID||
        u.approved!==true || u.channel!=='stable'){
       note('SIGNED UPDATE CHECK UNAVAILABLE · PLAY OFFLINE');phase('OFFLINE',{safeToPlay:true});return;
     }
     if(u.updateAvailable!==true){
       note('UP TO DATE · PLAY OFFLINE');phase('UP_TO_DATE');return;
     }
     const version=safeVersion(u.version);
     note('SIGNED UPDATE '+version+' AVAILABLE · VERIFYING IN C.LINK');phase('INSTALLING');
     // No arbitrary URL, ID, key, or path args. This re-fetches and validates
     // the release independently in the authenticated C.Link main process.
     installStarted=true;
     const receipt=await api.install();
     if(receipt && receipt.ok===true && receipt.scheduled===true &&
        receipt.installed===false && receipt.cartridgeId===ID){
       pending=true;
       note('UPDATE '+version+' SCHEDULED · AWAITING NATIVE REOPEN AND HEALTH');phase('SCHEDULED');
     }else if(receipt&&receipt.ok===true){
       note('UPDATE REQUEST NOT YET VERIFIED · PLAY CURRENT VERSION');phase('RECOVERY_REQUIRED',{reason:'NATIVE_RESULT_NOT_VERIFIED'});
     }else{
       note('UPDATE NOT INSTALLED · PLAY CURRENT VERSION');phase('RECOVERY_REQUIRED',{reason:'NATIVE_INSTALL_NOT_VERIFIED'});
     }
   }catch(_){note('UPDATE OFFLINE OR REJECTED · PLAY CURRENT VERSION');
     phase(installStarted?'RECOVERY_REQUIRED':'OFFLINE',installStarted?{reason:'NATIVE_INSTALL_ERROR'}:{safeToPlay:true});}
   finally{
     busy=false;
   }
 }
 // Auto-check on EACH game entry. The installed native publisher approval is
 // the ONLY authorization; without it, the game stays fully offline/playable.
 // Never poll or interrupt an already-playing game in the background.
 Promise.resolve().then(()=>{
   if(autoAttempted)return;
   autoAttempted=true;
   return checkAndInstall();
 });
})(window,document);
