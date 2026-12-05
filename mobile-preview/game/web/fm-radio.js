/* Portable radio controls. Native C.LINK owns the two exclusive audio routes. */
(function(win,doc){'use strict';
 const power=doc.getElementById('cc-fm-power'),tune=doc.getElementById('cc-fm-tune'),status=doc.getElementById('cc-fm-status');
 const clink=win.location.protocol==='quinplugin:'&&win.location.hostname==='conveyor-club';
 let capable=false,on=false,panel=false;
 // B.Link native host explicitly confirms its live tuner capability. No popup or live iframe fallback.
 win.__CC_BLINK_RADIO_READY__=function(value){if(win.location.protocol!=='blink-cart:'||win.location.hostname!=='conveyor-club'||typeof value!=='boolean')return false;capable=value;if(!capable){on=false;panel=false;}paint();return true;};
 function paint(){power.disabled=!capable;power.title=capable?'Portable Odd FM radio':'Live FM requires native terminal support';power.textContent=on?'FM RADIO · ON':'FM RADIO · OFF';power.setAttribute('aria-pressed',String(on));tune.hidden=!on;tune.textContent=panel?'CLOSE TUNER':'OPEN TUNER';tune.setAttribute('aria-expanded',String(panel));if(!capable)status.textContent='LIVE FM REQUIRES NATIVE TERMINAL SUPPORT';else if(!on)status.textContent='';}
 power.addEventListener('click',()=>{if(!capable)return;on=!on;panel=on;status.textContent=on?'TUNING ODD FM…':'';paint();power.blur();});
 tune.addEventListener('click',()=>{if(on){panel=!panel;paint();}tune.blur();});
 win.__CC_FM_ACTIVE__=()=>on;
 win.__CC_NATIVE_DJ__=()=>clink&&capable;
 win.__CLINK_FM_STATE__=()=>{if(clink&&!capable){capable=true;paint();win.dispatchEvent(new Event('cc-native-dj-ready'));}return {on,panel};};
 win.__CLINK_FM_STATUS__=s=>{if(on&&['TUNING ODD FM…','ODD FM STATION · PRESS PLAY IF LIVE','ODD FM UNAVAILABLE · RADIO STILL ON'].includes(s))status.textContent=s;};
 paint();
})(window,document);
