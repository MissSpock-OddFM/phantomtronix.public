(function(root){'use strict';
function model0(ctx,B,x,z,s,dead){const {rectXZ,cone}=ctx;
    var t = B.p(0xb07a4a); t.push(x - 0.07, 0, z, x - 0.07, 1.9 * s, z, x + 0.07, 0, z, x + 0.07, 1.9 * s, z);
    rectXZ(B.p(0x3a2a78), x - 0.5, z - 0.5, x + 0.5, z + 0.5, 0.03);
    if (dead) { t.push(x, 1.5 * s, z, x + 0.6, 2.3 * s, z + 0.2, x, 1.7 * s, z, x - 0.5, 2.5 * s, z - 0.1, x, 1.9 * s, z, x + 0.1, 2.8 * s, z + 0.5); return; }
    cone(1.05 * s, 2.1 * s, 0x39ff7a, x, 1.9 * s, z);
    cone(0.7 * s, 1.7 * s, 0x55c25a, x, 3.1 * s, z);
  }
function model1(ctx,B,x,z,col){const {circYZ,THREE,HIDE,PI,lineMat,styleMesh,scene,bx}=ctx;   // frame stays tubular; add physical wheels and seat.
    var p = B.p(col); circYZ(p, x, 0.33, z - 0.5, 0.33, 12); circYZ(p, x, 0.33, z + 0.5, 0.33, 12);
    p.push(x, 0.33, z - 0.5, x, 0.33, z, x, 0.33, z, x, 0.8, z - 0.15, x, 0.8, z - 0.15, x, 0.33, z - 0.5, x, 0.33, z, x, 0.78, z + 0.38, x, 0.78, z + 0.38, x, 0.33, z + 0.5,
      x, 0.8, z - 0.15, x, 0.78, z + 0.38, x, 0.78, z + 0.38, x, 0.98, z + 0.42, x - 0.22, 0.98, z + 0.42, x + 0.22, 0.98, z + 0.42, x - 0.1, 0.88, z - 0.2, x + 0.1, 0.88, z - 0.2);
    [-0.5, 0.5].forEach(function (dz) { var wheel = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.052, 5, 12), HIDE); wheel.position.set(x, 0.33, z + dz); wheel.rotation.y = PI / 2; var edges = new THREE.LineSegments(new THREE.EdgesGeometry(wheel.geometry), lineMat(0x3a3a46)); wheel.add(edges); styleMesh(wheel, edges, HIDE, 0x3a3a46, false); scene.add(wheel); });
    bx(0.12, 0.08, 0.24, 0x3a3a46, x, 0.84, z - 0.18);
  }
function model2(ctx,num,street){const {document,THREE}=ctx;
    // Physically larger AND higher contrast; 384x160 stays below the cost of
    // hundreds of 1024px dynamic labels when the player switches visual styles.
    var c=document.createElement('canvas');c.width=384;c.height=160;
    var g=c.getContext('2d');
    g.fillStyle='#08132a';g.fillRect(0,0,384,160);
    g.strokeStyle='#ffffff';g.lineWidth=8;g.strokeRect(6,6,372,148);
    g.textAlign='center';g.textBaseline='middle';
    g.fillStyle='#fff26d';g.font='bold 86px "Courier New", monospace';
    g.fillText(String(num),192,61,354);
    g.fillStyle='#d4f7ff';g.font='bold 28px "Courier New", monospace';
    g.fillText(street,192,125,350);
    var p=new THREE.Mesh(new THREE.PlaneGeometry(2.05,0.84),
      new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),side:THREE.DoubleSide}));
    p.userData.addressPlaque={number:num,street:street,width:2.05,height:0.84};
    return p;
  }
function model3(ctx,B){const {THREE,scene,bx,rect,lines,label,circ}=ctx;var p,x;
      var entranceRecess = new THREE.Mesh(new THREE.PlaneGeometry(2.48, 2.85),
        new THREE.MeshBasicMaterial({ color: 0x09070e, side: THREE.DoubleSide }));
      entranceRecess.position.set(30, 1.43, 3.405); scene.add(entranceRecess);
      // Bright structural jambs and header align with the existing collision-free portal.
      bx(0.34, 2.94, 0.36, 0xff4fa6, 28.66, 0, 3.64);
      bx(0.34, 2.94, 0.36, 0xff4fa6, 31.34, 0, 3.64);
      bx(3.05, 0.34, 0.42, 0xffe03a, 30, 2.70, 3.64);
      bx(2.7, 0.12, 0.66, 0xb9f6ff, 30, 0, 3.72);
      // Doorframe inner reveal, readable against the purple wall in neon/vector mode.
      var doorTrim = [];
      rect(doorTrim, 28.88, 0.14, 31.12, 2.63, 3.82);
      lines(doorTrim, 0xe8e8f0);
      label('ENTER', '#ffffff', 2.05, 0.55, 30, 2.38, 3.84, false, false);
      // An actual filled roof above the entrance, not the translucent line-only awning.
      var canopyFill = new THREE.Mesh(new THREE.BoxGeometry(4.55, 0.3, 2.2),
        new THREE.MeshBasicMaterial({ color: 0x24132f }));
      canopyFill.position.set(30, 3.17, 4.12); scene.add(canopyFill);
      bx(4.65, 0.36, 2.28, 0xff4fa6, 30, 2.99, 4.12);
      bx(4.68, 0.12, 0.22, 0xffe03a, 30, 2.90, 5.26);
      // High-contrast face sign and two downward lights show the way from the lot.
      label('CLUB ENTRANCE', '#ff7ac0', 3.75, 0.52, 30, 3.45, 5.29, false, false);
      bx(0.14, 0.10, 0.14, 0xfff4c0, 28.9, 2.76, 5.25);
      bx(0.14, 0.10, 0.14, 0xfff4c0, 31.1, 2.76, 5.25);
      p = B.p(0xff4fa6);
      p.push(28.2, 3.3, 3.25, 28.2, 3.0, 5.0, 31.8, 3.3, 3.25, 31.8, 3.0, 5.0, 28.2, 3.0, 5.0, 31.8, 3.0, 5.0, 28.2, 3.3, 3.25, 31.8, 3.3, 3.25);
      for (x = 28.6; x < 31.8; x += 0.4) p.push(x, 3.27, 3.3, x, 2.98, 4.98);
      p.push(28.25, 0, 4.95, 28.25, 3.0, 4.95, 31.75, 0, 4.95, 31.75, 3.0, 4.95);
      for (x = 28.6; x <= 31.4; x += 0.7) circ(B.p(0xfff4c0), x, 2.97, 4.6, 0.06, 6, 'xz');
}
function model4(ctx,B){const {circ,sag}=ctx;var p,x;
      for (x = 22.2; x <= 27.2; x += 1.25) { p = B.p(0xffe03a); p.push(x, 0, 5.45, x, 0.95, 5.45); circ(p, x, 0.02, 5.45, 0.18, 8, 'xz'); circ(p, x, 1.0, 5.45, 0.05, 6, 'xz'); if (x + 1.25 <= 27.3) sag(B.p(0xff2b2b), x, 0.9, 5.45, x + 1.25, 0.9, 5.45, 0.18, 8); }
}
function model5(ctx,B){const {rect,circ}=ctx;var p,k;
      /* R163A: the middle legacy poster occupied the diner doorway (x15.4..17). */
      [[18.1, 0xff7ac0], [21.6, 0xffe03a]].forEach(function (pp, j) {
        p = B.p(pp[1]); rect(p, pp[0], 0.8, pp[0] + 1.6, 2.9, 3.24); rect(p, pp[0] + 0.1, 0.9, pp[0] + 1.5, 2.8, 3.25);
        circ(p, pp[0] + 0.8, 2.25, 3.26, 0.35, 12); for (k = 0; k < 3; k++) p.push(pp[0] + 0.25, 1.1 + k * 0.22, 3.26, pp[0] + 1.35 - (k % 2) * 0.4, 1.1 + k * 0.22, 3.26);
      });
}
function model6(ctx,B){const {}=ctx;var p,k;
      p = B.p(0x39ff7a); var gx = 33.2;
      for (k = 0; k < 26; k++) { var g1 = gx + k * 0.24; p.push(g1, 0.35 + Math.sin(k * 1.7) * 0.35 + 0.4, 3.26, g1 + 0.24, 0.35 + Math.sin((k + 1) * 1.7) * 0.35 + 0.4, 3.26); }
      p = B.p(0xff4fa6); for (k = 0; k < 14; k++) { var g2 = 34 + k * 0.38; p.push(g2, 0.25, 3.27, g2 + 0.19, 1.25, 3.27, g2 + 0.19, 1.25, 3.27, g2 + 0.38, 0.3, 3.27); }
}
function model7(ctx,B){const {}=ctx;var p,yy;
      p = B.p(0x8a8aa6); [4.35, 39.65].forEach(function (dx) { p.push(dx, 0, 3.3, dx, 4.6, 3.3, dx - 0.12, 4.6, 3.3, dx + 0.12, 4.6, 3.3); for (yy = 0.8; yy < 4.6; yy += 1.2) p.push(dx - 0.1, yy, 3.3, dx + 0.1, yy, 3.3); });
}
function model8(ctx,B){const {rect,label}=ctx;var p;
      p = B.p(0xffe03a); rect(p, 11, 5.2, 19, 7.9, -2.0); rect(p, 11.15, 5.35, 18.85, 7.75, -1.99); [12, 18].forEach(function (lx2) { p.push(lx2, 4.6, -2.0, lx2, 5.2, -2.0, lx2, 4.6, -2.6, lx2, 5.2, -2.0); });
      label('LIVE TONIGHT', '#ff4fa6', 7.0, 1.2, 15, 6.85, -1.95, false, true); label('THE VECTRONICS', '#2ee6d3', 5.6, 0.6, 15, 5.8, -1.95, false, false);
}
function model9(ctx,B){const {boxLines,circ}=ctx;var p;
      p = B.p(0xb0b0d0); [[8, -1], [26, -2.5], [34, -6]].forEach(function (ac) { boxLines(p, ac[0], 4.6, ac[1], 1.4, 0.9, 1.0); circ(p, ac[0], 5.52, ac[1], 0.35, 10, 'xz'); });
}
function model10(ctx,B){const {boxLines,circ,block}=ctx;var p;
      p = B.p(0x55c25a); boxLines(p, 38.2, 0.15, 5.9, 1.9, 1.0, 1.0); p.push(37.25, 1.15, 5.4, 39.15, 1.35, 5.4, 37.25, 1.15, 6.4, 39.15, 1.35, 6.4);
      [37.4, 39.0].forEach(function (wx) { circ(p, wx, 0.08, 6.42, 0.08, 6); }); block(37.2, 39.2, 5.35, 6.45);
}
function model11(ctx,B){const {circ}=ctx;var p;
      p = B.p(0x3a3a46); [[36.6, 6.2, 0.3], [36.9, 5.6, 0.25]].forEach(function (bg) { circ(p, bg[0], bg[2], bg[1], bg[2], 10, 'xz'); circ(p, bg[0], bg[2], bg[1], bg[2], 10); p.push(bg[0], bg[2] * 2, bg[1], bg[0], bg[2] * 2 + 0.15, bg[1]); });
}
function model12(ctx,B){const {circ}=ctx;var p,x;
      p = B.p(0xff8a3d); for (x = 14; x < 100; x += 18) { circ(p, x, 0.65, 24.3, 0.3, 14); circ(p, x, 0.65, 24.3, 0.17, 10); }
}
function model13(ctx,B){const {rectXZ,label}=ctx;var p,z;
      p = B.p(0xb07a4a); rectXZ(p, 60, 24.4, 64, 32.4, -0.2); for (z = 24.6; z < 32.4; z += 0.4) p.push(60, -0.2, z, 64, -0.2, z);
      for (z = 24.4; z <= 32.4; z += 2) { [60, 64].forEach(function (px) { p.push(px, -0.2, z, px, -1.2, z, px, -0.2, z, px, 0.7, z); }); }
      p.push(60, 0.7, 24.4, 60, 0.7, 32.4, 64, 0.7, 24.4, 64, 0.7, 32.4);
      label('ROUTE 9 FERRY', '#4fc3f7', 3.0, 0.45, 62, 1.6, 24.5, false, false);
}
const factories=Object.freeze({"city1-street-tree":model0,"city1-bicycle":model1,"city1-address-plaque":model2,"city1-club-entrance-canopy":model3,"city1-club-queue-ropes":model4,"city1-club-exterior-posters":model5,"city1-club-exterior-graffiti":model6,"city1-club-downspouts":model7,"city1-club-rooftop-billboard":model8,"city1-club-rooftop-equipment":model9,"city1-club-dumpster":model10,"city1-club-trash-bags":model11,"city1-riverfront-life-rings":model12,"city1-ferry-pier":model13});const counts=Object.create(null);const api=Object.freeze({create(id,ctx,args){if(!Object.prototype.hasOwnProperty.call(factories,id))throw Error('unknown detail model '+id);const result=factories[id](ctx,...args);counts[id]=(counts[id]||0)+1;return result;},counts(){return {...counts};}});if(typeof module==='object'&&module.exports)module.exports=api;root.ConveyorDetailModels=api;})(globalThis);
