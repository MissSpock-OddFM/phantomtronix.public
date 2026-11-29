(function(root){'use strict';function bind(host){const {bx,cyl,sign,beam,crossing,plan,paintedRect,fence}=host;
  function buildTrain(){
    var t=plan.train,steel=0xb9f6ff,wood=0x8a5c4a;
    // Scenic perimeter tour route as two parallel rails and repeated ties;
    // NOT an animated train or an actual ride path controller.
    for(var z=t.z0;z<=t.z1;z+=2.6){
      bx(1.9,0.09,0.23,wood,t.x0,0.05,z);
      bx(1.9,0.09,0.23,wood,t.x1,0.05,z);
    }
    for(var x=t.x0;x<=t.x1;x+=3){
      bx(0.23,0.09,1.9,wood,x,0.05,t.z0);
      bx(0.23,0.09,1.9,wood,x,0.05,t.z1);
    }
    [t.x0-0.52,t.x0+0.52,t.x1-0.52,t.x1+0.52].forEach(function(x){
      crossing(x,t.z0,x,t.z1,steel);
    });
    [t.z0-0.52,t.z0+0.52,t.z1-0.52,t.z1+0.52].forEach(function(z){
      crossing(t.x0,z,t.x1,z,steel);
    });
    // Station, standing locomotive and cars; future train module animates.
    bx(15,0.22,6,0x714d3b,25,0.15,78);
    bx(12,3.2,2.7,0x3a2a78,25,0,81);
    sign('MIDNIGHT EXPRESS', '#ffe03a',11,0.85,25,3.8,83,true);
    bx(5,1.5,2.1,0xee4c78,24,0.4,76);
    cyl(0.65,2.2,0xffe03a,22.8,1.5,76);
    bx(3.6,1.3,2,0x2ee6d3,30,0.35,76);
    [22.5,24.5,29,31].forEach(function(x){
      cyl(0.55,0.28,0x202330,x,0.2,74.95);
      cyl(0.55,0.28,0x202330,x,0.2,77.05);
    });
  }
  function buildCoaster(){
    // Original compact ghost-rail silhouette. Double solid rails undulate
    // above a small haunted house; no cart, physics or ride experience yet.
    bx(16,6.5,12,0x30223b,36,0,43);
    bx(17,1.0,13,0x222031,36,6.5,43);
    sign('GHOST LOOP', '#ff7ac0',10,1.1,34,7.5,49.2,true);
    for(var i=0;i<22;i++){
      var a=i/22*Math.PI*2, b=(i+1)/22*Math.PI*2;
      var x0=33+13*Math.cos(a),z0=35+13*Math.sin(a),
          y0=7+4*Math.sin(a*2+0.5)+2*Math.cos(a*3),
          x1=33+13*Math.cos(b),z1=35+13*Math.sin(b),
          y1=7+4*Math.sin(b*2+0.5)+2*Math.cos(b*3);
      for(var rail=-1;rail<=1;rail+=2)
        beam(x0+rail*0.45,y0,z0,x1+rail*0.45,y1,z1,0xff4fa6,0.3);
      if(i%3===0)beam(x0,0.2,z0,x0,y0-0.1,z0,0xb9f6ff,0.23);
    }
    bx(9,0.35,3.5,0x8a5cf6,42,0.2,54.3);
    sign('HAUNTED COASTER', '#ff5b69',8,0.6,42,3.7,54.5,true);
  }
  function buildFerris(){
    var cx=98,cy=11,cz=34,R=9.2,n=24;
    bx(18,0.35,10,0x292847,98,0.18,34);
    beam(cx-8,0.4,cz-2,cx,cy,cz,0x8a5cf6,0.55);
    beam(cx+8,0.4,cz+2,cx,cy,cz,0x8a5cf6,0.55);
    for(var k=0;k<n;k++){
      var a=k/n*Math.PI*2,b=(k+1)/n*Math.PI*2,
          x0=cx+R*Math.cos(a),y0=cy+R*Math.sin(a),
          x1=cx+R*Math.cos(b),y1=cy+R*Math.sin(b);
      beam(x0,y0,cz,x1,y1,cz,0x2ee6d3,0.25);
      if(k%3===0){beam(cx,cy,cz,x0,y0,cz,0xffe03a,0.15);
        bx(2.0,1.4,1.3,[0xff4fa6,0xffe03a,0x4fc3f7][k%3],x0,y0-2,cz);
      }
    }
    cyl(1.1,1.5,0xffe03a,cx,cy-0.75,cz);
    sign('STARWHEEL', '#b9f6ff',8,0.8,97,2.0,48,true);
  }
  function buildGames(){
    var titles=['RING TOSS','BALL TOSS','DUCK POND'];
    for(var i=0;i<3;i++){
      var x=25+i*8,z=63,col=[0xff4fa6,0xffe03a,0x2ee6d3][i];
      bx(6.2,2.25,4,0x39264c,x,0,z);
      bx(6.4,0.45,4.4,col,x,2.25,z);
      bx(6.1,1.05,0.65,0xb88c53,x,0.6,z+2.18);
      sign(titles[i], '#ffffff',5.7,0.55,x,3.1,z+2.3,true);
      for(var q=-1;q<=1;q++)cyl(0.28,0.55,[0x4fc3f7,0xffe03a,0xff4fa6][q+1],
          x+q*1.2,1.22,z+2.05);
    }
    sign('CARNIVAL GAMES', '#ffe03a',13,0.75,34,4.5,69.2,true);
  }
  function buildSpaceExplorer(){
    var x=97,z=63;
    bx(22,7.7,15,0x465b6c,x,0,z);
    bx(23,0.65,16.0,0x2ee6d3,x,7.7,z);
    bx(18,2.8,11,0x1a253a,x,8.35,z);
    bx(3.2,4.8,0.45,0x2ee6d3,85.8,0.9,66);
    bx(3.2,4.8,0.45,0x2ee6d3,85.8,0.9,60);
    // Original retro spaceship simulator facade, no protected franchise marks.
    sign('SPACE EXPLORER', '#b9f6ff',14,1.0,96,9.4,71.3,true);
    sign('VIRTUAL SPACE ADVENTURE', '#ffe03a',13,0.52,95,6.8,71.4,true);
    for(var i=0;i<5;i++){
      cyl(0.22,3,0x4fc3f7,80.5,0.1,56+i*3.1);
      bx(3.1,0.15,0.15,0xffe03a,81.1,0.9,57.5+i*3.1);
    }
  }
function extra0(){
      bx(plan.width,0.06,plan.depth,0x194b37,plan.width/2,-0.08,plan.depth/2);
      bx(105,0.05,31,0x3d3d56,64,-0.04,100.1);
      bx(11,0.03,68,0xc8bca2,63,-0.01,48);
      bx(89,0.03,7,0xc8bca2,63,-0.01,54);
      bx(20,0.03,6,0xc8bca2,63,-0.01,78);
}
function extra1(){
      paintedRect(14,86,114,112,0xffe03a,0.07);
      // Vehicle lane and actual empty stalls: central pedestrian corridor free.
      plan.parking.stalls.forEach(function(p){
        var L=p.length/2,W=p.width/2;
        paintedRect(p.x-W,p.z-L,p.x+W,p.z+L,0xd7dcdf,0.085);
      });
      sign('PARKING · 24 SPACES', '#ffe03a',13,1.1,63,4.2,108,true);
}
function extra2(){
      fence(9,9,118,9);fence(9,9,9,82);fence(118,9,118,82);
      fence(9,82,55,82);fence(71,82,118,82);
}
function extra3(){
      bx(1.0,6,1.0,0x8a5cf6,55,0,82);bx(1.0,6,1.0,0x8a5cf6,71,0,82);
      beam(55,6,82,71,6,82,0xffe03a,0.35);
      sign('ODD FAIRGROUNDS', '#ff4fa6',16,1.4,63,7.1,82,true);
      sign('RIDES · GAMES · FOOD', '#b9f6ff',11,0.55,63,5.2,82,true);
}
function extra4(){
      bx(7,3.3,4,0x8a5cf6,72,0,75);
      sign('SNACKS', '#ffe03a',6,0.7,72,4.0,77,true);
}
function extra5(){
      bx(6,3,4,0x8a4e55,42,0,75);
      sign('SOUVENIRS', '#ffe03a',6,0.7,42,3.75,77,true);
}
function extra6(){
      bx(6,3,4,0x334c66,104,0,77);
      sign('RESTROOMS', '#b9f6ff',6,0.7,104,3.7,79,true);
}
function extra7(j){
        bx(3.5,0.4,1.8,0x8a5c4a,69+j*4,0.65,37);
        bx(0.35,0.65,0.35,0x8a5c4a,69+j*4-1.1,0.05,37);
        bx(0.35,0.65,0.35,0x8a5c4a,69+j*4+1.1,0.05,37);
}
const factories=Object.freeze({"fairgrounds-ground-and-paths":extra0,"fairgrounds-parking-markings":extra1,"fairgrounds-perimeter-fence":extra2,"fairgrounds-entrance-gate":extra3,"fairgrounds-snack-kiosk":extra4,"fairgrounds-souvenir-kiosk":extra5,"fairgrounds-restrooms":extra6,"fairgrounds-bench":extra7,"fairgrounds-midnight-express":buildTrain,"fairgrounds-ghost-loop":buildCoaster,"fairgrounds-starwheel":buildFerris,"fairgrounds-carnival-row":buildGames,"fairgrounds-space-explorer-exterior":buildSpaceExplorer});const placements=[];return Object.freeze({place(id,origin,args=[]){if(!Object.prototype.hasOwnProperty.call(factories,id))throw Error('unknown fairground model '+id);const result=factories[id](...args);placements.push({modelId:id,modelVersion:'0.1.0',scene:'fairgrounds',position:{x:origin[0],y:origin[1],z:origin[2]}});return result;},snapshot(){return placements.map(x=>({...x,position:{...x.position}}));}});}const api=Object.freeze({bind});if(typeof module==='object'&&module.exports)module.exports=api;root.ConveyorFairgroundModels=api;})(globalThis);
