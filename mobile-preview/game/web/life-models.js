(function(root){'use strict';
function model0(ctx){const {THREE,mk,BMAT,scene}=ctx;
    var g = new THREE.Group();
    g.add(new THREE.LineSegments(mk([0, 0, -0.18, 0, 0, 0.22]), BMAT));
    var wl = new THREE.LineSegments(mk([0, 0, 0, -0.42, 0, 0.02]), BMAT), wr = new THREE.LineSegments(mk([0, 0, 0, 0.42, 0, 0.02]), BMAT);
    g.add(wl); g.add(wr); g.userData = { wl: wl, wr: wr }; scene.add(g); return g;
  }
function model1(ctx){const {asPeople,THREE,bx,scene}=ctx;
    return asPeople(function () {
      var g = new THREE.Group(), c = [0x9aa3b8, 0x7d86a0, 0xb8b0c8][(Math.random() * 3) | 0];
      bx(0.16, 0.12, 0.26, c, 0, 0.05, 0, g);
      var head = new THREE.Group(); head.position.set(0, 0.15, 0.12); g.add(head);
      bx(0.09, 0.09, 0.09, 0x5d6688, 0, 0, 0, head); bx(0.03, 0.025, 0.06, 0xffb347, 0, 0.03, 0.07, head);
      bx(0.02, 0.05, 0.02, 0xff8a3d, -0.04, 0, 0, g); bx(0.02, 0.05, 0.02, 0xff8a3d, 0.04, 0, 0, g);
      g.userData.head = head; scene.add(g); return g;
    });
  }
function model2(ctx,c){const {asPeople,THREE,bx,cone,unlit,scene}=ctx;
    return asPeople(function () {
      var g = new THREE.Group();
      bx(0.18, 0.18, 0.46, c, 0, 0.16, 0, g);
      [[-0.06, 0.16], [0.06, 0.16], [-0.06, -0.16], [0.06, -0.16]].forEach(function (l) { bx(0.05, 0.16, 0.05, c, l[0], 0, l[1], g); });
      var head = new THREE.Group(); head.position.set(0, 0.36, 0.27); g.add(head);
      bx(0.17, 0.15, 0.15, c, 0, -0.07, 0, head);
      cone(0.035, 0.07, c, -0.05, 0.08, 0, head); cone(0.035, 0.07, c, 0.05, 0.08, 0, head);
      unlit(function () { bx(0.03, 0.022, 0.01, 0xc6ff3a, -0.04, -0.01, 0.075, head); bx(0.03, 0.022, 0.01, 0xc6ff3a, 0.04, -0.01, 0.075, head); });
      var tail = new THREE.Group(); tail.position.set(0, 0.3, -0.22); g.add(tail); bx(0.035, 0.035, 0.32, c, 0, -0.017, -0.16, tail);
      g.userData = { head: head, tail: tail }; scene.add(g); return g;
    });
  }
function model3(ctx,c){const {asPeople,THREE,bx,scene}=ctx;
    return asPeople(function () {
      var g = new THREE.Group();
      bx(0.22, 0.2, 0.5, c, 0, 0.2, 0, g);
      [[-0.07, 0.17], [0.07, 0.17], [-0.07, -0.17], [0.07, -0.17]].forEach(function (l) { bx(0.06, 0.2, 0.06, c, l[0], 0, l[1], g); });
      var head = new THREE.Group(); head.position.set(0, 0.42, 0.3); g.add(head);
      bx(0.18, 0.17, 0.2, c, 0, -0.06, 0, head); bx(0.1, 0.08, 0.1, 0x3a2a20, 0, -0.08, 0.13, head);
      bx(0.04, 0.09, 0.06, 0x3a2a20, -0.08, 0.05, -0.02, head); bx(0.04, 0.09, 0.06, 0x3a2a20, 0.08, 0.05, -0.02, head);
      var tail = new THREE.Group(); tail.position.set(0, 0.36, -0.25); g.add(tail); bx(0.04, 0.2, 0.04, c, 0, 0, 0, tail); tail.rotation.x = -0.5;
      g.userData = { head: head, tail: tail }; scene.add(g); return g;
    });
  }
function model4(ctx){const {THREE,bx,cyl,unlit,rect,mk,circ,scene}=ctx;
    var g = new THREE.Group();
    bx(7, 0.9, 2.6, 0xe8ecff, 0, -0.5, 0, g);
    bx(7.2, 0.2, 2.8, 0x2ee6d3, 0, 0.35, 0, g);
    bx(3.6, 1.1, 2.1, 0x4fc3f7, -0.4, 0.55, 0, g);
    bx(1.6, 0.7, 1.6, 0xffe03a, -0.6, 1.65, 0, g);
    cyl(0.22, 0.28, 1.2, 8, 0xff4fa6, 1.6, 0.55, 0, g);
    cyl(0.03, 0.03, 1.6, 4, 0xdddddd, -0.6, 2.35, 0, g);
    unlit(function () { bx(0.12, 0.12, 0.12, 0xff2b2b, 3.3, 0.5, 1.32, g); bx(0.12, 0.12, 0.12, 0x39ff7a, 3.3, 0.5, -1.32, g); bx(0.12, 0.12, 0.12, 0xffffff, -0.6, 3.95, 0, g); });
    var win = []; for (var k = 0; k < 5; k++) { rect(win, -2.0 + k * 0.7, 0.85, -1.6 + k * 0.7, 1.3, 1.07); rect(win, -2.0 + k * 0.7, 0.85, -1.6 + k * 0.7, 1.3, -1.07); }
    g.add(new THREE.LineSegments(mk(win), new THREE.LineBasicMaterial({ color: 0xffe03a })));
    var wake = new THREE.LineSegments(mk([-3.6, -0.05, 0.4, -10, -0.05, 2.8, -3.6, -0.05, -0.4, -10, -0.05, -2.8, -4.6, -0.05, 0.9, -7, -0.05, 1.6, -4.6, -0.05, -0.9, -7, -0.05, -1.6]),
      new THREE.LineBasicMaterial({ color: 0xb9f6ff, transparent: true, opacity: 0.5 }));
    g.add(wake); g.userData.wake = wake;
    var puffs = [];
    for (var q = 0; q < 3; q++) { var pr = []; circ(pr, 0, 0, 0, 0.18, 10, 'xz'); var pf = new THREE.LineSegments(mk(pr), new THREE.LineBasicMaterial({ color: 0xc8cde0, transparent: true, opacity: 0 })); g.add(pf); puffs.push(pf); }
    g.userData.puffs = puffs;
    scene.add(g); return g;
  }
function model5(ctx){const {THREE,mk,scene}=ctx;
    var g = new THREE.Group();
    g.add(new THREE.LineSegments(mk([0, 0, -1.6, 0, 0, 1.6, -2.2, 0, 0.1, 2.2, 0, 0.1, -0.8, 0, -1.4, 0.8, 0, -1.4, 0, 0, -1.4, 0, 0.6, -1.6]), new THREE.LineBasicMaterial({ color: 0x9aa3c8, fog: false })));
    var lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute([-2.2, 0, 0.1, 2.2, 0, 0.1, 0, 0.6, -1.6], 3));
    lg.setAttribute('color', new THREE.Float32BufferAttribute([1, 0.15, 0.15, 0.2, 1, 0.3, 1, 1, 1], 3));
    var lights = new THREE.Points(lg, new THREE.PointsMaterial({ size: 4, sizeAttenuation: false, vertexColors: true, fog: false, transparent: true }));
    g.add(lights); g.userData.lights = lights; scene.add(g); return g;
  }
const factories=Object.freeze({"city1-flying-bird":model0,"city1-pigeon":model1,"city1-cat":model2,"city1-dog":model3,"city1-ferry":model4,"city1-aircraft":model5});const counts=Object.create(null);const api=Object.freeze({create(id,ctx,args){if(!Object.prototype.hasOwnProperty.call(factories,id))throw Error('unknown life model '+id);const r=factories[id](ctx,...args);counts[id]=(counts[id]||0)+1;return r;},counts(){return {...counts};}});if(typeof module==='object'&&module.exports)module.exports=api;root.ConveyorLifeModels=api;})(globalThis);
