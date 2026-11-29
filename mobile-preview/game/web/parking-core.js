/* Conveyor Club S10.0 — independent parking geometry and legality rules.
 * Pure logic; no scene rendering, traffic mutation, tickets, towing or wallets.
 * Browser: ConveyorParkingCore / Node: require('./parking-core.js').
 */
(function(root,factory){'use strict';var api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.ConveyorParkingCore=api;
})(typeof globalThis==='object'?globalThis:this,function(){'use strict';
  var CA=[6,40,74,108,142],CS=[6,40,74,108,142,176,210];
  var round=function(n){return Math.round(n*100)/100;};
  var isFinitePoint=function(p){return p&&typeof p.x==='number'&&Number.isFinite(p.x)&&
    typeof p.z==='number'&&Number.isFinite(p.z);};
  var norm=function(a){return Math.atan2(Math.sin(a),Math.cos(a));};
  var copy=function(s){return Object.assign({},s,{allowed:s.allowed.slice()});};
  function create(){
    var city=[],lots=[],doors=[],status='UNBOUND',ids=Object.create(null);
    function protectedDoor(x,z,label,radius){
      if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(radius)||radius<=0)throw Error('Bad protected door');
      return {x:x,z:z,label:String(label||'door'),radius:radius};
    }
    function doorBlocked(x,z,margin){
      return doors.find(function(d){return Math.hypot(x-d.x,z-d.z)<d.radius+margin;})||null;
    }
    function add(s){
      if(ids[s.id])throw Error('Duplicate parking slot '+s.id);
      ids[s.id]=true;city.push(Object.freeze(s));
    }
    function configureCity(addresses,specialDoors){
      if(!Array.isArray(addresses)||addresses.length!==68) {status='INVALID_CITY_ADDRESSES';return {ok:false,status:status};}
      var seen=Object.create(null),next=[];
      for(var i=0;i<addresses.length;i++){
        var a=addresses[i];if(!a||typeof a.label!=='string'||seen[a.label]||
            !Array.isArray(a.door)||a.door.length!==2||a.door.some(function(n){return !Number.isFinite(n);}))
          {status='INVALID_CITY_DOOR';return {ok:false,status:status};}
        seen[a.label]=true;next.push(protectedDoor(a.door[0],a.door[1],a.label,4.6));
      }
      if(!Array.isArray(specialDoors))specialDoors=[];
      for(var j=0;j<specialDoors.length;j++){
        var d=specialDoors[j];if(!d||!Number.isFinite(d.x)||!Number.isFinite(d.z))
          {status='INVALID_SPECIAL_DOOR';return {ok:false,status:status};}
        next.push(protectedDoor(d.x,d.z,d.label||'venue',d.radius||5.5));
      }
      // Atomic rebuild; never expose incomplete or prior-city parking layouts.
      doors=next;city=[];ids=Object.create(null);
      function street(id,x,z,yaw){
        // Respect the existing playable world bounds, including outer ring roads.
        if(x<3||x>145||z<3||z>213||doorBlocked(x,z,2.1))return;
        add({id:'street-'+id,kind:'street',x:round(x),z:round(z),yaw:yaw,
          length:5.8,width:2.25,allowed:['postal','moped','car'],reserved:false});
      }
      // Dedicated curbside lane positions well clear of signalized intersections.
      // 5 avenues × 6 segments × 2 curbs × 2 slots; 7 streets × 4 segments × 2 curbs × 2 slots.
      for(var ai=0;ai<CA.length;ai++)for(var r=0;r<CS.length-1;r++)
        for(var side=-1;side<=1;side+=2)for(var n=0;n<2;n++)
          street('a'+ai+'-r'+r+'-s'+side+'-n'+n, CA[ai]+side*4.7, CS[r]+13+n*8,0);
      for(var si=0;si<CS.length;si++)for(var col=0;col<CA.length-1;col++)
        for(var sn=-1;sn<=1;sn+=2)for(var u=0;u<2;u++)
          street('s'+si+'-c'+col+'-s'+sn+'-n'+u,CA[col]+13+u*8,CS[si]+sn*4.7,Math.PI/2);
      // Authorized employee depot stall, never a generic public curb spot.
      city.push(Object.freeze({id:'depot-post-office',kind:'depot',x:93,z:110.7,yaw:0,
        length:5.8,width:2.3,allowed:['postal'],reserved:true}));
      status='READY';
      return summary();
    }
    function registerLot(layout){
      if(!layout||!Array.isArray(layout.stalls))throw Error('Lot requires stalls');
      var next=[],seen=Object.create(null);
      for(var i=0;i<layout.stalls.length;i++){
        var a=layout.stalls[i];
        if(!a||typeof a.id!=='string'||seen[a.id]||!isFinitePoint(a)||
           !Number.isFinite(a.yaw)||a.width<1.2||a.length<2.0)
          throw Error('Invalid lot parking geometry');
        seen[a.id]=true;next.push(Object.freeze({id:a.id,kind:'lot',x:a.x,z:a.z,yaw:a.yaw,
          width:a.width,length:a.length,allowed:['car','moped','postal'],reserved:false}));
      }
      lots=next;return {registered:true,stalls:lots.length};
    }
    function all(area){
      var arr=area==='park'?lots:area==='city'?city:city.concat(lots);
      return arr.map(copy);
    }
    function classify(vehicle,x,z,yaw,area){
      if(status!=='READY')return {legal:false,reason:'PARKING_NOT_READY',slot:null};
      if(!['postal','moped','car'].includes(vehicle)||![x,z,yaw].every(Number.isFinite))
        return {legal:false,reason:'INVALID_VEHICLE_POSITION',slot:null};
      var inPark=area==='park',candidate=inPark?lots:city;
      // Existing post-office depot van is a specifically reserved exception:
      // keep the legacy saved start position valid without opening door parking.
      if(!inPark && vehicle==='postal' &&
         Math.hypot(x-93,z-110.7)<=1.0 && Math.abs(norm(yaw))<Math.PI/5)
        return {legal:true,reason:'AUTHORIZED_POSTAL_DEPOT',slot:copy(city.find(function(s){return s.id==='depot-post-office';})),distance:round(Math.hypot(x-93,z-110.7))};
      // Always prohibit blocking real existing residential/business/venue doors.
      if(!inPark){var d=doorBlocked(x,z,1.1);
        if(d)return {legal:false,reason:'BLOCKS_DOORWAY',door:d.label,slot:null};
      }
      var close=null,best=Infinity;
      candidate.forEach(function(s){
        if(s.allowed.indexOf(vehicle)<0)return;
        var dist=Math.hypot(x-s.x,z-s.z);
        if(dist<best){best=dist;close=s;}
      });
      if(!close || best>2.6)return {legal:false,reason:'OUTSIDE_MARKED_SPACE',slot:null,distance:round(best)};
      var angle=Math.abs(norm(yaw-close.yaw));
      angle=Math.min(angle,Math.abs(Math.PI-angle));
      if(angle>Math.PI/5)return {legal:false,reason:'WRONG_PARKING_ALIGNMENT',slot:copy(close),distance:round(best)};
      return {legal:true,reason:'MARKED_PARKING',slot:copy(close),distance:round(best)};
    }
    function nearestLegal(vehicle,x,z,opts){
      opts=opts||{};
      if(status!=='READY'||![x,z].every(Number.isFinite))return null;
      var pool=opts.area==='park'?lots:city;
      var stage=opts.stage,limit=Number.isFinite(opts.maxDist)?opts.maxDist:Infinity;
      var ranked=pool.filter(function(s){
        if(s.allowed.indexOf(vehicle)<0)return false;
        if(opts.area!=='park'&&s.id!=='depot-post-office'&&doorBlocked(s.x,s.z,1.1))return false;
        if(stage && Array.isArray(stage) && Number.isFinite(stage[0]) && Number.isFinite(stage[1]) &&
          Math.hypot(s.x-stage[0],s.z-stage[1])>17)return false;
        return Math.hypot(s.x-x,s.z-z)<=limit;
      }).sort(function(a,b){return Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z)||a.id.localeCompare(b.id);});
      return ranked.length?copy(ranked[0]):null;
    }
    function summary(){return {ok:status==='READY',status:status,cityParking:city.length,
      streetParking:city.filter(function(s){return s.kind==='street';}).length,
      reservedDepot:city.filter(function(s){return s.kind==='depot';}).length,
      parkParking:lots.length,protectedDoors:doors.length,parkingEnforcementActive:false};}
    return Object.freeze({API_MAJOR:1,configureCity:configureCity,registerLot:registerLot,
      classify:classify,nearestLegal:nearestLegal,all:all,summary:summary});
  }
  return Object.freeze({API_MAJOR:1,create:create});
});
