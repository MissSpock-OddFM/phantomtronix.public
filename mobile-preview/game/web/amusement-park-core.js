/* Conveyor Club S10.0 — portable, independent compact amusement park registry.
 * Original oddball amusement ground. No attractions are playable this segment.
 */
(function(root,factory){'use strict';var api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.ConveyorAmusementParkCore=api;
})(typeof globalThis==='object'?globalThis:this,function(){'use strict';
 var clone=function(v){return JSON.parse(JSON.stringify(v));};
 var attractions=[
  {id:'ghost-loop',name:'GHOST LOOP',type:'haunted-coaster',bounds:[17,50,18,53],entry:[48,57],status:'exterior-only',height:15},
  {id:'starwheel',name:'STARWHEEL',type:'ferris-wheel',bounds:[86,112,19,47],entry:[86,50],status:'exterior-only',height:21},
  {id:'carnival-row',name:'CARNIVAL ROW',type:'game-booths',bounds:[20,46,57,69],entry:[48,65],status:'exterior-only',height:4},
  {id:'midnight-express',name:'MIDNIGHT EXPRESS',type:'park-train',bounds:[15,115,13,77],entry:[29,77],status:'track-and-station-only',height:3,scenicLoop:true},
  {id:'space-explorer',name:'SPACE EXPLORER',type:'space-simulator',bounds:[83,111,53,73],entry:[83,66],status:'interactive-prototype',height:9}
 ];
 var stalls=[];
 for(var row=0;row<2;row++)for(var i=0;i<12;i++)
   stalls.push({id:'odd-fair-stall-'+(row+1)+'-'+String(i+1).padStart(2,'0'),
     x:(i<6?19+i*6:78+(i-6)*6),z:row?106:94,yaw:0,width:2.8,length:5.9});
 var MAP={
  schema:'CONVEYOR_ODD_FAIR_V1',id:'odd-fairgrounds',name:'ODD FAIRGROUNDS',
  width:128,depth:118,fenced:[9,118,9,82],gate:{x:63,z:82,width:15},
  arrival:{x:63,z:112,yaw:0},parking:{id:'odd-fairgrounds-lot',bounds:[14,114,86,112],stalls:stalls},
  mainPath:{x0:58,x1:68,z0:19,z1:83},
  cityPortal:{x:99,z:29,returnX:97,returnZ:30,yaw:0,kind:'walk-in-transfer'},
  train:{x0:14,x1:116,z0:13,z1:76,station:{x:24,z:74},active:false},
  attractions:attractions,
  extras:[
   {id:'tickets',name:'TICKETS · COMING SOON',at:[56,86]},
   {id:'snacks',name:'SNACKS',at:[71,76]},
   {id:'souvenirs',name:'SOUVENIRS',at:[42,76]},
   {id:'restrooms',name:'RESTROOMS',at:[105,78]},
   {id:'rest-area',name:'PICNIC TABLES',at:[71,38]}
  ]
 };
 function intersects(a,b,clearance){return a[0]<b[1]+clearance&&a[1]>b[0]-clearance&&a[2]<b[3]+clearance&&a[3]>b[2]-clearance;}
 function valid(){
  var d=MAP,ids=Object.create(null),fixed=attractions.filter(function(a){return a.type!=='park-train';});
  if(d.width<120||d.depth<110||d.parking.stalls.length!==24)return false;
  for(var i=0;i<fixed.length;i++){
   var x=fixed[i];if(ids[x.id])return false;ids[x.id]=true;
   if(x.bounds[0]<13||x.bounds[1]>114||x.bounds[2]<15||x.bounds[3]>74)return false;
   for(var j=i+1;j<fixed.length;j++)if(intersects(x.bounds,fixed[j].bounds,1))return false;
  }
  if(d.parking.bounds[2]<d.fenced[3]||d.arrival.z<d.parking.bounds[2]||
    d.gate.x-d.gate.width/2>d.mainPath.x0||d.gate.x+d.gate.width/2<d.mainPath.x1)return false;
  var used=Object.create(null);return d.parking.stalls.every(function(s){
   if(used[s.id])return false;used[s.id]=true;
   return s.x>15&&s.x<113&&s.z>85&&s.z<112;
  });
 }
 if(!valid())throw Error('Park footprint overlaps or breaks gate/parking contract');
 function create(){
  return Object.freeze({API_MAJOR:1,
   layout:function(){return clone(MAP);},
   attraction:function(id){var a=attractions.find(function(v){return v.id===id;});return a?clone(a):null;},
   list:function(){return clone(attractions);},
   summary:function(){return {ok:true,id:MAP.id,name:MAP.name,attractions:attractions.length,
      activeRides:1,parkingStalls:stalls.length,addressBuildingsRemoved:0,footprint:[MAP.width,MAP.depth]};}
  });
 }
 return Object.freeze({API_MAJOR:1,create:create});
});
