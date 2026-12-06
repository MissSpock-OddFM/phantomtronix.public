/* Conveyor Club S10.0 — separate, lazy-built ODD FAIRGROUNDS exterior scene.
 * Rendering adapter ONLY: layout from amusement-park-core, street entrance
 * registered through reversible world-content API. No ride gameplay engines.
 */
(function(root,factory){'use strict';var api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.ConveyorAmusementParkHost=api;
})(typeof globalThis==='object'?globalThis:this,function(){'use strict';
 function create(host){
  if(!host||!host.park||!host.parking||!host.worldSites||!host.THREE||
     typeof host.newLevel!=='function'||typeof host.withLevel!=='function'||
     typeof host.enter!=='function')throw Error('Amusement park host missing required scene services');
  var T=host.THREE,plan=host.park.layout(),park=null,registered=false;
  // Existing low-poly compatible primitives; all geometry and interactive
  // handles are owned by the park scene and disposed with that level.
  function bx(w,h,d,c,x,y,z){return host.box(w,h,d,c,x,y,z);}
  function cyl(r,h,c,x,y,z){return host.cylinder(r,r,h,10,c,x,y,z);}
  function sign(t,c,w,h,x,y,z,sprite){return host.label(t,c,w,h,x,y,z,sprite===true,false);}
  function beam(ax,ay,az,bx0,by,bz,color,width){
    var dx=bx0-ax,dy=by-ay,dz=bz-az,len=Math.hypot(dx,dy,dz);
    if(len<0.001)return;
    var obj=bx(width||0.2,len,width||0.2,color,0,0,0);
    obj.position.set((ax+bx0)/2,(ay+by)/2,(az+bz)/2);
    obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(dx/len,dy/len,dz/len));
    return obj;
  }
  function paintedRect(x0,z0,x1,z1,color,y){
    var p=[];
    p.push(x0,y,z0,x1,y,z0,x1,y,z0,x1,y,z1,x1,y,z1,x0,y,z1,x0,y,z1,x0,y,z0);
    host.lines(p,color);
  }
  function fence(x0,z0,x1,z1){
    beam(x0,1.3,z0,x1,1.3,z1,0xffe03a,0.14);
    beam(x0,0.6,z0,x1,0.6,z1,0x4fc3f7,0.10);
    var l=Math.hypot(x1-x0,z1-z0),n=Math.ceil(l/4.5);
    for(var i=0;i<=n;i++){var t=i/n;
      bx(0.18,1.75,0.18,0xb9f6ff,x0+(x1-x0)*t,0,z0+(z1-z0)*t);
    }
  }
  function crossing(x0,z0,x1,z1,col){
    beam(x0,0.15,z0,x1,0.15,z1,col,0.16);
  }
  var fairgroundModels=globalThis.ConveyorFairgroundModels.bind({bx,cyl,sign,beam,crossing,plan,paintedRect,fence});
  function buildTrain(){return fairgroundModels.place("fairgrounds-midnight-express",[25, 0, 78]);}
  function buildCoaster(){return fairgroundModels.place("fairgrounds-ghost-loop",[36, 0, 43]);}
  function buildFerris(){return fairgroundModels.place("fairgrounds-starwheel",[98, 0, 34]);}
  function buildGames(){return fairgroundModels.place("fairgrounds-carnival-row",[34, 0, 63]);}
  function buildSpaceExplorer(){return fairgroundModels.place("fairgrounds-space-explorer-exterior",[97, 0, 63]);}
  function registerInteract(lv,at,msg){
    lv.interacts.push({x0:at[0]-1.4,x1:at[0]+1.4,z0:at[1]-1.4,z1:at[1]+1.4,aim:[[at[0],1.5,at[1]]],
      text:'F · '+msg,act:function(){
       if(msg==='SPACE EXPLORER'&&typeof host.rideEnter==='function')
         return host.rideEnter('space-explorer');
       host.toast('THE '+msg+' EXPERIENCE IS STILL UNDER CONSTRUCTION. ENJOY THE FAIRGROUNDS!',4);
     }});
  }
  function renderPark(lv){
    host.withLevel(lv,function(){
      fairgroundModels.place("fairgrounds-ground-and-paths",[64, 0, 58],[]);
      fairgroundModels.place("fairgrounds-parking-markings",[63, 0, 100],[]);
      fairgroundModels.place("fairgrounds-perimeter-fence",[63, 0, 45],[]);
      fairgroundModels.place("fairgrounds-entrance-gate",[63, 0, 82],[]);
      // Train crosses central walkway at a clearly marked static pedestrian crossing.
      buildTrain();buildCoaster();buildFerris();buildGames();buildSpaceExplorer();
      fairgroundModels.place("fairgrounds-snack-kiosk",[72, 0, 75],[]);
      fairgroundModels.place("fairgrounds-souvenir-kiosk",[42, 0, 75],[]);
      fairgroundModels.place("fairgrounds-restrooms",[104, 0, 77],[]);
      for(var j=0;j<3;j++){
      fairgroundModels.place("fairgrounds-bench",[69+j*4,0,37],[j]);
      }
      // Collision footprints protect solid ride pieces but never the midway.
      host.block(26,45,37,49);  // haunted house underneath coaster
      host.block(90,105,28,40); // wheel supports / platform
      host.block(86,109,55,70); // simulator building, not queue
      for(var q=0;q<3;q++)host.block(22+8*q,28+8*q,61,65);
      host.block(68.5,75.5,73,77);host.block(39,45,73,77);
      // Perimeter pedestrian fence, with deliberate 16m entry gate.
      host.block(8.7,9.3,8.7,82.3);host.block(117.7,118.3,8.7,82.3);
      host.block(8.7,118.3,8.7,9.3);
      host.block(8.7,55,81.7,82.3);host.block(71,118.3,81.7,82.3);
      registerInteract(lv,[48,57],'GHOST LOOP');
      registerInteract(lv,[86,50],'STARWHEEL');
      registerInteract(lv,[48,65],'CARNIVAL GAMES');
      registerInteract(lv,[29,77],'MIDNIGHT EXPRESS');
      registerInteract(lv,[82,66],'SPACE EXPLORER');
      lv.interacts.push({x0:59,x1:67,z0:112.2,z1:117,aim:[[63,2.6,116]],
       text:'F · RETURN TO THE BIG CITY',act:function(){
        host.enter(host.city(),plan.cityPortal.returnX,plan.cityPortal.returnZ,plan.cityPortal.yaw,
          'BACK AT THE BIG CITY · MALL PARKING.');
       }});
      sign('EXIT TO CITY', '#b9f6ff',9,0.8,63,2.6,116,true);
    });
  }
  function getPark(){
    if(!park){
      park=host.newLevel({name:'ODD FAIRGROUNDS · AMUSEMENT PARK',W:plan.width,D:plan.depth,
        fogNear:28,fogFar:110,bounds:{x0:10,x1:117,z0:10,z1:116}});
      park.isAmusementPark=true;
      renderPark(park);
    }
    return park;
  }
  function enterPark(){
    if(host.vehicleOn()){host.toast('PARK YOUR VEHICLE BEFORE ENTERING ODD FAIRGROUNDS.',5);return false;}
    host.enter(getPark(),plan.arrival.x,plan.arrival.z,plan.arrival.yaw,
      'ODD FAIRGROUNDS · A SMALL PARK WITH BIG NIGHTTIME PERSONALITY. RIDES ARE COMING SOON.');
    return true;
  }
  function registerWorld(){
    if(registered)throw Error('Amusement park gateway already registered');
    host.parking.registerLot(plan.parking);
    host.worldSites.register({id:'leisure.odd-fairgrounds',version:'1.0.0',order:70,mount:function(ctx){
      var portal=plan.cityPortal,objects=[];
      // Physically present, but no new occupied address and no extra collision.
      var city=host.city();
      // R046 wayfinding: an unmistakable destination landmark at the existing
      // portal, NOT a teleport, quest arrow or stored route. Visitors still
      // discover the city and must approach the real F interaction.
      host.withLevel(city,function(){
        objects.push(sign('ODD FAIRGROUNDS','#ffe03a',12,1.1,
          portal.x,6.2,portal.z,true));
        objects.push(sign('AMUSEMENT PARK · F TO ENTER','#b9f6ff',11,0.68,
          portal.x,4.7,portal.z,true));
      });
      ctx.world.addInteraction({x0:portal.x-2.3,x1:portal.x+2.3,
        z0:portal.z-2.2,z1:portal.z+2.2,
        text:'F · VISIT ODD FAIRGROUNDS',act:enterPark});
      return {stop:function(){objects.forEach(function(o){if(o&&o.parent)o.parent.remove(o);});}};
    }});
    registered=true;
  }
  function summary(){return {registered:registered,built:!!park,
    parkId:plan.id,attractions:plan.attractions.length,parkingStalls:plan.parking.stalls.length,
    rideEnginesActive:typeof host.rideStatus==='function' && host.rideStatus().playablePrototype?1:0,cityAddressChanges:0};}
  return Object.freeze({API_MAJOR:1,registerWorld:registerWorld,level:getPark,modelPlacements:function(){return fairgroundModels.snapshot();},
    enter:enterPark,summary:summary,layout:function(){return host.park.layout();}});
 }
 return Object.freeze({API_MAJOR:1,create:create});
});
