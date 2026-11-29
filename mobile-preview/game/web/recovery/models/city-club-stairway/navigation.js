'use strict';
// Original R500 local stair height, without rendering or world ownership.
// Safe as either a Node CommonJS dependency or a deferred browser script.
(function(scope){
 function groundHeight(x,z){
  if(!Number.isFinite(x)||!Number.isFinite(z))
   throw Error('invalid stair-local coordinates');
  return x>9.22&&z<12 ? Math.max(-4.6,Math.min(0,(z-12)*.46)) : 0;
 }
 const api=Object.freeze({
  id:'city-club-stairway-navigation',version:'1.0.0',
  groundHeight,
  upper:Object.freeze({x:11.3,y:0,z:12.5}),
  lower:Object.freeze({x:11.3,y:-4.6,z:1.85})
 });
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(scope){scope.ConveyorModels=scope.ConveyorModels||{};scope.ConveyorModels.cityClubStairwayNavigation=api;}
})(typeof globalThis==='object'?globalThis:this);
