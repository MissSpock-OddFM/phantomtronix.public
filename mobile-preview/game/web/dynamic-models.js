(function(root){'use strict';
function factory0(ctx,color, prop){const {THREE,bx,unlit,circ,mk,smokers,cyl,scene}=ctx;

    var g = new THREE.Group();
    bx(0.14, 0.5, 0.14, 0xb08bff, -0.12, 0, 0, g); bx(0.14, 0.5, 0.14, 0xb08bff, 0.12, 0, 0, g);
    bx(0.5, 0.55, 0.32, color, 0, 0.5, 0, g);
    bx(0.1, 0.4, 0.1, 0xffffff, -0.32, 0.55, 0, g); bx(0.1, 0.4, 0.1, 0xffffff, 0.32, 0.55, 0, g);
    bx(0.42, 0.3, 0.32, 0xffffff, 0, 1.08, 0, g);
    bx(0.07, 0.07, 0.03, 0xffe03a, -0.1, 1.2, 0.17, g); bx(0.07, 0.07, 0.03, 0xffe03a, 0.1, 1.2, 0.17, g);
    bx(0.04, 0.2, 0.04, color, 0, 1.38, 0, g); bx(0.1, 0.1, 0.1, color, 0, 1.58, 0, g);
    if (prop === 'cig') {
      bx(0.03, 0.03, 0.16, 0xffffff, 0.08, 1.11, 0.24, g);
      var tip; unlit(function () { tip = bx(0.035, 0.035, 0.03, 0xff5a1f, 0.08, 1.11, 0.33, g); });
      var pr = []; circ(pr, 0, 0, 0, 0.05, 8, 'xz');
      var puff = new THREE.LineSegments(mk(pr), new THREE.LineBasicMaterial({ color: 0xb9c4d8, transparent: true, opacity: 0 }));
      puff.position.set(0.08, 1.14, 0.34); g.add(puff);
      smokers.push({ tip: tip, puff: puff, ph: Math.random() * 3 });
    } else if (prop === 'broom') {
      bx(0.03, 1.1, 0.03, 0xb07a4a, 0.38, 0.0, 0.22, g); bx(0.34, 0.12, 0.1, 0xffe03a, 0.38, 0.0, 0.3, g);
    } else if (prop === 'drink') {
      cyl(0.045, 0.035, 0.13, 8, 0x2ee6d3, 0.32, 0.5, 0.1, g);
    }
    scene.add(g); return g;
  
}
function factory1(ctx){const {THREE,bx,unlit,mk,lineMat,scene}=ctx;

    var g = new THREE.Group(), skin = 0x9cff6a;
    bx(0.15, 0.78, 0.16, 0x6b8cff, -0.12, 0, 0, g); bx(0.15, 0.78, 0.16, 0x6b8cff, 0.12, 0, 0.06, g);
    var tor = bx(0.5, 0.62, 0.28, 0x8a5cf6, 0, 0.76, 0, g); tor.rotation.x = 0.15;
    var arms = [];
    [-1, 1].forEach(function (sd) { var a = new THREE.Group(); a.position.set(sd * 0.32, 1.3, 0.02); g.add(a); bx(0.11, 0.62, 0.11, skin, 0, -0.62, 0, a); a.rotation.x = -1.35; a.userData.sd = sd; arms.push(a); });
    var head = bx(0.32, 0.34, 0.3, skin, 0, 1.44, 0.06, g); head.rotation.z = 0.2;
    var eyes = [];
    unlit(function () { eyes.push(bx(0.06, 0.035, 0.02, 0xff2020, -0.07, 0.02, 0.155, head)); eyes.push(bx(0.06, 0.035, 0.02, 0xff2020, 0.07, 0.02, 0.155, head)); });
    var tear = []; tear.push(-0.25, 0.78, 0.15, -0.15, 0.88, 0.16, -0.15, 0.88, 0.16, -0.05, 0.78, 0.16, 0.05, 0.8, 0.16, 0.15, 0.9, 0.16, 0.15, 0.9, 0.16, 0.25, 0.79, 0.15);
    var tl = new THREE.LineSegments(mk(tear), lineMat(0x8a5cf6)); g.add(tl);
    g.userData = { arms: arms, eyes: eyes }; scene.add(g); return g;
  
}
function factory2(ctx,color){const {THREE,scene,bx,matBox,mk}=ctx;

    var g = new THREE.Group(); scene.add(g);
    bx(1.7, 0.55, 3.4, color, 0, 0.22, 0, g); bx(1.4, 0.46, 1.7, 0xffffff, 0, 0.77, -0.2, g);
    [[-0.86, 1.1], [0.86, 1.1], [-0.86, -1.1], [0.86, -1.1]].forEach(function (w) { bx(0.2, 0.3, 0.5, 0xb0b0d0, w[0], 0, w[1], g); });
    bx(0.32, 0.14, 0.04, 0xfff4c0, -0.45, 0.45, 1.71, g); bx(0.32, 0.14, 0.04, 0xfff4c0, 0.45, 0.45, 1.71, g);
    var tail = new THREE.LineBasicMaterial({ color: 0x6a1010 }), bl = new THREE.LineBasicMaterial({ color: 0x3a2a08 }), br = new THREE.LineBasicMaterial({ color: 0x3a2a08 });
    matBox(0.3, 0.12, 0.04, tail, -0.45, 0.5, -1.72, g); matBox(0.3, 0.12, 0.04, tail, 0.45, 0.5, -1.72, g);
    // the car faces +z, so its left side is +x
    matBox(0.14, 0.12, 0.05, bl, 0.78, 0.45, 1.71, g); matBox(0.14, 0.12, 0.05, bl, 0.78, 0.5, -1.72, g);
    matBox(0.14, 0.12, 0.05, br, -0.78, 0.45, 1.71, g); matBox(0.14, 0.12, 0.05, br, -0.78, 0.5, -1.72, g);
    g.userData.lights = { tail: tail, bl: bl, br: br };
    var bm = []; bm.push(-0.55, 0.5, 1.72, -1.5, 0.02, 7.5, 0.55, 0.5, 1.72, 1.5, 0.02, 7.5, -1.5, 0.02, 7.5, 1.5, 0.02, 7.5);
    g.add(new THREE.LineSegments(mk(bm), new THREE.LineBasicMaterial({ color: 0xfff4c0, transparent: true, opacity: 0.22 })));
    return g;
  
}
function factory3(ctx){const {THREE,bx,cyl,PI}=ctx;

    var g = new THREE.Group();
    bx(2.15, 1.5, 3.3, 0xf4f6ff, 0, 0.38, -0.05, g);
    bx(2.1, 0.16, 3.3, 0x1262a4, 0, 0.70, -0.05, g);
    bx(1.95, 0.9, 1.05, 0x4fc3f7, 0, 1.8, 0.65, g);
    bx(1.9, 0.18, 3.2, 0xffffff, 0, 2.5, 0, g);
    [[-1.12,-1.15],[1.12,-1.15],[-1.12,1.05],[1.12,1.05]].forEach(function (w) {
      var wh = cyl(0.42, 0.42, 0.22, 12, 0x2d3144, w[0], 0.18, w[1], g); wh.rotation.z = PI/2;
    });
    bx(0.48, 0.25, 0.10, 0xff3535, -0.65, 0.84, -1.73, g);
    bx(0.48, 0.25, 0.10, 0xff3535, 0.65, 0.84, -1.73, g);
    bx(0.45, 0.22, 0.10, 0xfff8ba, -0.65, 0.93, 1.63, g);
    bx(0.45, 0.22, 0.10, 0xfff8ba, 0.65, 0.93, 1.63, g);
    bx(1.1, 0.45, 0.08, 0x1262a4, 0, 1.4, -1.71, g);
    return g;
  
}
function factory4(ctx,g){const {host,PI}=ctx;

      var cyl = host.cylinder, bx = host.box;
    [-0.62, 0.62].forEach(function (zw) { var wh = cyl(0.3, 0.3, 0.14, 12, 0x3a3a46, 0, 0.3, zw, g); wh.rotation.z = PI / 2; wh.position.set(0, 0.3, zw); });
    bx(0.36, 0.32, 1.0, 0xff2b2b, 0, 0.34, -0.05, g);
    bx(0.34, 0.12, 0.62, 0x3a3a46, 0, 0.66, -0.2, g);
    bx(0.2, 0.62, 0.14, 0xff2b2b, 0, 0.36, 0.52, g);
    bx(0.62, 0.05, 0.05, 0xb0b0d0, 0, 1.0, 0.68, g);
    bx(0.5, 0.42, 0.5, 0xffe03a, 0, 0.74, -0.58, g);
    return g;
  
}
function factory5(ctx,g){const {bx,cyl,unlit,PI}=ctx;
      [[-0.62], [0.62]].forEach(function (w) { var wh = cyl(0.3, 0.3, 0.14, 12, 0x3a3a46, 0, -0.07, 0, g); wh.rotation.z = PI / 2; wh.position.set(0, 0.3, w[0]); });
      bx(0.36, 0.32, 1.0, 0xff2b2b, 0, 0.34, -0.05, g);
      bx(0.34, 0.12, 0.62, 0x3a3a46, 0, 0.66, -0.2, g);
      bx(0.2, 0.62, 0.14, 0xff2b2b, 0, 0.36, 0.52, g);
      var fk = cyl(0.03, 0.03, 0.75, 4, 0xb0b0d0, 0, 0, 0, g); fk.position.set(0, 0.6, 0.6); fk.rotation.x = -0.25;
      bx(0.62, 0.05, 0.05, 0xb0b0d0, 0, 1.0, 0.68, g);
      unlit(function () { bx(0.14, 0.12, 0.06, 0xfff4c0, 0, 0.88, 0.75, g); bx(0.1, 0.06, 0.04, 0xff2b2b, 0, 0.56, -0.6, g); });
      bx(0.5, 0.42, 0.5, 0xffe03a, 0, 0.74, -0.58, g);
return g;
}
const factories=Object.freeze({"city1-npc-robot":factory0,"edsel-zombie":factory1,"city1-moving-car":factory2,"city1-postal-van":factory3,"city1-parked-moped":factory4,"city1-riding-moped-body":factory5});const counts=Object.create(null);const api=Object.freeze({create(id,ctx,args){if(!Object.prototype.hasOwnProperty.call(factories,id))throw Error('unknown dynamic model '+id);const result=factories[id](ctx,...args);counts[id]=(counts[id]||0)+1;return result;},counts(){return {...counts};}});if(typeof module==='object'&&module.exports)module.exports=api;root.ConveyorDynamicModels=api;})(globalThis);
