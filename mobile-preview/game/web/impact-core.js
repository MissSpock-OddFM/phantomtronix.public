/* Conveyor Club pedestrian impact core v1 (S09.4).
 * Cartoon knockback with a clear landing area; no player health or saved state.
 * Keeps the collision response independent of traffic/path physics and rendering.
 */
(function(root, factory){
  'use strict';
  var api = factory();
  if(typeof module === 'object' && module.exports) module.exports = api;
  if(root) root.ConveyorImpactCore = api;
})(typeof globalThis === 'object' ? globalThis : this, function(){
  'use strict';
  function create(host){
    if(!host || !host.player || !host.level || !host.inSolid || !host.carAt || !host.vehicleOn)
      throw new Error('Pedestrian impact needs player, world, and collision services');
    var flight = null, lastSafe = null, immunity = 0, impacts = 0;
    var DURATION = 0.78, LAND_RADIUS = 0.43;
    function free(x,z){
      if(!Number.isFinite(x) || !Number.isFinite(z)) return false;
      var lv = host.level();
      if(!lv || !lv.cars) return false;
      if(x < 0.55 || z < 0.55 || x > lv.W-0.55 || z > lv.D-0.55) return false;
      return !host.inSolid(x,z,LAND_RADIUS) && !host.carAt(x,z,LAND_RADIUS);
    }
    function safeHere(){
      if(flight || host.vehicleOn()) return;
      var p=host.player();
      if(free(p.x,p.z)) lastSafe={x:p.x,z:p.z,level:host.level()};
    }
    function hasClearPath(from, to){
      var d=Math.hypot(to.x-from.x,to.z-from.z);
      // A hit player's first position can be inside the CAR, but never a wall.
      for(var k=1, n=Math.max(1,Math.ceil(d/0.35)); k<=n; k++){
        var t=k/n;
        if(host.inSolid(from.x+(to.x-from.x)*t,from.z+(to.z-from.z)*t,0.31))return false;
      }
      return true;
    }
    function landing(hit){
      var p=host.player(), hx=Number(hit.hx)||0,hz=Number(hit.hz)||0;
      var len=Math.hypot(hx,hz)||1;hx/=len;hz/=len;
      var sideX=-hz,sideZ=hx, cx=Number(hit.x)||0,cz=Number(hit.z)||0;
      var sideSign=((p.x-cx)*sideX+(p.z-cz)*sideZ)>=0?1:-1;
      // Kick towards the nearest clear side of the road, slightly forward in
      // the direction of travel. Keep all landings outside car and building boxes.
      var sides=[sideSign,-sideSign], ds=[2.7,3.2,4.0,5.0,6.2];
      for(var i=0;i<sides.length;i++)for(var j=0;j<ds.length;j++){
        for(var forward of [0.6,1.5,-1.0]){
          var target={x:cx+sideX*sides[i]*ds[j]+hx*forward,z:cz+sideZ*sides[i]*ds[j]+hz*forward};
          if(free(target.x,target.z)&&hasClearPath(p,target)) return target;
        }
      }
      // An old safe on-foot position beats allowing a parked car to trap us.
      if(lastSafe && lastSafe.level===host.level() && free(lastSafe.x,lastSafe.z))
        return {x:lastSafe.x,z:lastSafe.z};
      // Bounded radial search if both sidewalk directions are obstructed.
      for(var radius=2.6;radius<=9.0;radius+=0.8)for(var a=0;a<16;a++){
        var ang=a*Math.PI/8, xx=p.x+Math.cos(ang)*radius, zz=p.z+Math.sin(ang)*radius;
        if(free(xx,zz)&&hasClearPath(p,{x:xx,z:zz}))return{x:xx,z:zz};
      }
      return null; // no safe destination, never teleport through a wall
    }
    function hit(car){
      if(flight||immunity>0||host.vehicleOn()||!host.level().cars)return false;
      var p=host.player(), destination=landing(car);
      if(!destination)return false;
      flight={x0:p.x,z0:p.z,x1:destination.x,z1:destination.z,car:car,elapsed:0,duration:DURATION,lift:0};
      impacts++;
      immunity=2.2; // lets the player regain control and leave the roadway
      return true;
    }
    function step(dt){
      dt=Math.max(0,Math.min(0.1,Number(dt)||0));
      if(immunity>0)immunity=Math.max(0,immunity-dt);
      if(!flight)return false;
      var a=flight,p=host.player();
      if(host.vehicleOn() || !host.level().cars){flight=null;return false;}
      a.elapsed+=dt;
      var t=Math.min(1,a.elapsed/a.duration), eased=t*t*(3-2*t);
      p.x=a.x0+(a.x1-a.x0)*eased;
      p.z=a.z0+(a.z1-a.z0)*eased;
      a.lift=Math.sin(Math.PI*t)*1.35;
      if(t>=1){
        // Cars continue moving while the player flies. Re-check the landing.
        if(!free(p.x,p.z)){
          var next=landing(a.car);
          if(next){p.x=next.x;p.z=next.z;}
          else if(lastSafe && lastSafe.level===host.level() && free(lastSafe.x,lastSafe.z)){
            p.x=lastSafe.x;p.z=lastSafe.z;
          }
        }
        if(free(p.x,p.z))lastSafe={x:p.x,z:p.z,level:host.level()};
        flight=null;
      }
      return true;
    }
    function reset(){ flight=null;immunity=0;lastSafe=null; }
    return Object.freeze({
      API_MAJOR:1, hit:hit, step:step, safeHere:safeHere, reset:reset,
      active:function(){return !!flight;},
      height:function(){return flight?flight.lift:0;},
      progress:function(){return flight?Math.min(1,flight.elapsed/flight.duration):0;},
      canHit:function(){return !flight && immunity<=0 && !host.vehicleOn();},
      inspect:function(){return {active:!!flight,immunity:immunity,impacts:impacts,
        landing:flight?{x:flight.x1,z:flight.z1}:null,
        lastSafe:lastSafe?{x:lastSafe.x,z:lastSafe.z}:null};}
    });
  }
  return Object.freeze({API_MAJOR:1,create:create});
});
