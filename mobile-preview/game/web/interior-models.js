(function(root){'use strict';
function model0(host){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
    bx(12.3, 1.1, 0.8, 0xff4fa6, 9.1, 0, 5.4);
    bx(12.5, 0.08, 1.0, 0xffe03a, 9.1, 1.1, 5.4);
    var strip = []; strip.push(3, 0.4, 5.81, 15.2, 0.4, 5.81); lines(strip, 0x2ee6d3);
    block(3, 15.3, 0.4, 5.9);
}
function model1(host){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
    var sh = [], pk = [], tl = [], gd = [], i, y;
    [1.3, 1.95, 2.6].forEach(function (yy) { sh.push(3.1, yy, 0.7, 15.1, yy, 0.7); });
    for (y = 0; y < 3; y++) for (i = 0; i < 24; i++) {
      var tgt = (i + y) % 3 === 0 ? pk : ((i + y) % 3 === 1 ? tl : gd);
      boxLines(tgt, 3.4 + i * 0.5, [1.3, 1.95, 2.6][y], 0.8, 0.13, 0.38, 0.13);
    }
    lines(sh, 0x8a6bff); lines(pk, 0xff4fa6); lines(tl, 0x2ee6d3); lines(gd, 0xffe03a);
    bx(12.2, 3.2, 0.15, 0x6b3fd1, 9.1, 0, 0.5);
    bx(12.1, 0.45, 3.9, 0x8a6bff, 9.1, 0, 2.95);
    var ed = []; for (var ex2 = 3.4; ex2 < 15.1; ex2 += 0.6) ed.push(ex2, 0.45, 4.9, ex2 + 0.3, 0.45, 4.9); lines(ed, 0xffe03a);
}
function model2(host,x){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
      cyl(0.22, 0.22, 0.08, 10, 0xffe03a, x, 0.62, 6.5);
      cyl(0.06, 0.06, 0.62, 6, 0xb08bff, x, 0, 6.5);
}
function model3(host,x,body,screenCol){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
      bx(1.1, 1.8, 0.8, body, x, 0, 1.4);
      bx(1.1, 0.45, 0.75, body, x, 1.8, 1.45);
      bx(0.82, 0.55, 0.04, screenCol, x, 1.0, 1.82);
      bx(0.9, 0.12, 0.35, 0xffe03a, x, 0.82, 1.9);
      var q = []; circ(q, x - 0.2, 0.88, 2.1, 0.06, 6, 'xz'); circ(q, x + 0.2, 0.88, 2.1, 0.06, 6, 'xz'); lines(q, 0xffffff);
      block(x - 0.65, x + 0.65, 0.4, 2.25);
}
function model4(host){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
    bx(1.2, 1.5, 0.8, 0xffe03a, 19.6, 0, 1.4);
    var jp = []; circ(jp, 19.6, 1.5, 1.78, 0.6, 14, 'xy'); circ(jp, 19.6, 1.5, 1.78, 0.4, 12, 'xy'); lines(jp, 0xff4fa6);
    var jt = []; for (var i = 0; i < 5; i++) jt.push(19.15, 0.6 + i * 0.15, 1.82, 20.05, 0.6 + i * 0.15, 1.82); lines(jt, 0x2ee6d3);
    block(18.95, 20.25, 0.4, 2.25);
}
function model5(host,B){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
      p = B.p(0xb0b0d0);
      rectXZ(p, 19.5, 8.3, 31.5, 16.7, 3.75); rectXZ(p, 19.5, 8.3, 31.5, 16.7, 3.5);
      for (x = 19.5; x < 31.5; x += 0.6) { p.push(x, 3.5, 8.3, x + 0.6, 3.75, 8.3, x, 3.5, 16.7, x + 0.6, 3.75, 16.7); }
      for (z = 8.3; z < 16.7; z += 0.6) { p.push(19.5, 3.5, z, 19.5, 3.75, z + 0.6, 31.5, 3.5, z, 31.5, 3.75, z + 0.6); }
      [[19.5, 8.3], [31.5, 8.3], [19.5, 16.7], [31.5, 16.7]].forEach(function (c) { p.push(c[0], 3.75, c[1], c[0], 4.0, c[1]); });
}
function model6(host,p,zz){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
for (x = 0.4; x <= 33.6; x += 1.5) circYZ(p, x, 3.72, zz, 0.22, 10); [[0.22, 0], [-0.22, 0], [0, 0.22], [0, -0.22]].forEach(function (o) { p.push(0.4, 3.72 + o[0], zz + o[1], 33.6, 3.72 + o[0], zz + o[1]); });
}
function model7(host,B){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
      p = B.p(0xb08bff); boxLines(p, 27.1, 0.6, 4.55, 2.6, 0.9, 0.7);
      rect(p, 26.0, 0.7, 28.2, 1.4, 4.91);
}
function model8(host,B){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
      p = B.p(0xe8f0ff); [26.35, 27.85].forEach(function (tx) { circ(p, tx, 1.52, 4.55, 0.27, 16, 'xz'); circ(p, tx, 1.52, 4.55, 0.05, 6, 'xz'); p.push(tx + 0.3, 1.53, 4.3, tx + 0.12, 1.53, 4.55); });
      p = B.p(0xffe03a); rectXZ(p, 26.9, 4.35, 27.3, 4.75, 1.52); for (i = 0; i < 3; i++) p.push(26.95 + i * 0.15, 1.53, 4.4, 26.95 + i * 0.15, 1.53, 4.7);
}
function model9(host,B,mx){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
p = B.p(0xb0b0d0); p.push(mx, 0.6, 5.6, mx, 2.0, 5.6, mx, 2.0, 5.6, mx, 2.05, 5.45); for (i = 0; i < 3; i++) { var a = i / 3 * TAU; p.push(mx, 0.6, 5.6, mx + Math.cos(a) * 0.25, 0.6, 5.6 + Math.sin(a) * 0.25); } circ(B.p(0xff4fa6), mx, 2.1, 5.43, 0.05, 6);
}
function model10(host,p,x){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
p.push(x, 1.18, 5.25, x, 1.5, 5.25, x, 1.5, 5.25, x, 1.5, 5.45, x, 1.5, 5.45, x, 1.42, 5.45); p.push(x, 1.5, 5.25, x, 1.8, 5.2);
}
function model11(host,B){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
      p = B.p(0x4fc3f7); boxLines(p, 14.4, 1.18, 5.4, 0.55, 0.3, 0.45); rect(p, 14.2, 1.5, 14.6, 1.72, 5.2); p.push(14.4, 1.48, 5.2, 14.4, 1.5, 5.2);
}
function model12(host,B,zc,bi){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
        p = B.p(0xff4fa6); boxLines(p, 0.65, 0, zc, 0.45, 1.25, 2.9); boxLines(p, 1.25, 0, zc, 0.8, 0.45, 2.9);
        p = B.p(0xff7ac0); for (k = -1; k <= 1; k++) p.push(0.85, 0.46, zc + k * 0.95, 1.65, 0.46, zc + k * 0.95); p.push(0.9, 1.25, zc - 1.45, 0.9, 1.25, zc + 1.45);
        p = B.p(0xffe03a); circ(p, 2.45, 0.72, zc, 0.42, 14, 'xz'); p.push(2.45, 0, zc, 2.45, 0.72, zc); circ(p, 2.45, 0.02, zc, 0.22, 8, 'xz');
        block(0.4, 1.7, zc - 1.45, zc + 1.45); block(2.05, 2.85, zc - 0.4, zc + 0.4);
        p = B.p(0x2ee6d3); rectZ(p, 0.05, 1.6, 3.2, zc - 1.1, zc + 1.1); rectZ(p, 0.05, 1.68, 3.12, zc - 1.02, zc + 1.02);
        var q = B.p([0x39ff7a, 0xffe03a, 0xff4fa6][bi]), y0 = 1.8, zq = zc;
        if (bi === 0) { q.push(0.06, y0, zq + 0.2, 0.06, y0 + 0.9, zq + 0.05); for (k = 0; k < 5; k++) { var a2 = k / 5 * PI; q.push(0.06, y0 + 0.9, zq + 0.05, 0.06, y0 + 0.9 + Math.sin(a2) * 0.35 - 0.2, zq + 0.05 + Math.cos(a2) * 0.6); } circYZ(q, 0.06, y0 + 0.95, zq - 0.7, 0.18, 10); }
        else if (bi === 1) { q.push(0.06, y0 + 1.1, zq + 0.3, 0.06, y0 + 0.55, zq - 0.15, 0.06, y0 + 0.55, zq - 0.15, 0.06, y0 + 0.55, zq + 0.2, 0.06, y0 + 0.55, zq + 0.2, 0.06, y0, zq - 0.3); }
        else { rectZ(q, 0.06, y0 + 0.15, y0 + 0.95, zq - 0.65, zq + 0.65); circYZ(q, 0.06, y0 + 0.6, zq - 0.3, 0.14, 10); circYZ(q, 0.06, y0 + 0.6, zq + 0.3, 0.14, 10); q.push(0.06, y0 + 0.3, zq - 0.4, 0.06, y0 + 0.3, zq + 0.4); }
}
function model13(host,B,t2){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
        p = B.p(0xb0b0d0); p.push(t2[0], 4.0, t2[1], t2[0], 3.0, t2[1]);
        p = B.p(0xffe03a); circ(p, t2[0], 2.65, t2[1], 0.36, 12, 'xz'); circ(p, t2[0], 3.0, t2[1], 0.1, 8, 'xz');
        for (k = 0; k < 6; k++) { var a3 = k / 6 * TAU; p.push(t2[0] + Math.cos(a3) * 0.36, 2.65, t2[1] + Math.sin(a3) * 0.36, t2[0] + Math.cos(a3) * 0.1, 3.0, t2[1] + Math.sin(a3) * 0.1); }
        circ(B.p(0xfff4c0), t2[0], 2.6, t2[1], 0.06, 6, 'xz');
}
function model14(host,B,pz,pi){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
        p = B.p([0xff7ac0, 0x4fc3f7, 0xffe03a][pi]); rectZ(p, 33.95, 1.3, 3.0, pz - 0.9, pz + 0.9);
        for (k = 0; k < 4; k++) p.push(33.94, 1.55 + k * 0.18, pz - 0.6, 33.94, 1.55 + k * 0.18, pz + (k % 2 ? 0.3 : 0.6));
        circYZ(p, 33.94, 2.5, pz, 0.32, 10); p.push(33.94, 2.2, pz - 0.5, 33.94, 2.8, pz + 0.5);
}
function model15(host,B,pl){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
        p = B.p(0xb07a4a); cylL(p, pl[0], 0, pl[1], 0.3, 0.55, 10, 4);
        p = B.p(0x39ff7a); for (k = 0; k < 9; k++) { var a4 = k / 9 * TAU, rr = 0.55 + (k % 3) * 0.15; p.push(pl[0], 0.55, pl[1], pl[0] + Math.cos(a4) * rr * 0.6, 1.2 + (k % 3) * 0.3, pl[1] + Math.sin(a4) * rr * 0.6, pl[0] + Math.cos(a4) * rr * 0.6, 1.2 + (k % 3) * 0.3, pl[1] + Math.sin(a4) * rr * 0.6, pl[0] + Math.cos(a4) * rr, 0.9 + (k % 3) * 0.3, pl[1] + Math.sin(a4) * rr); }
        block(pl[0] - 0.35, pl[0] + 0.35, pl[1] - 0.35, pl[1] + 0.35);
}
function model16(host,B){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
      p = B.p(0xff2b2b); cylL(p, 30.5, 0.35, 20.8, 0.1, 0.5, 8, 3); p.push(30.5, 0.85, 20.8, 30.5, 0.95, 20.8, 30.5, 0.92, 20.8, 30.7, 0.75, 20.75);
      rect(p, 30.25, 1.2, 30.75, 1.5, 20.94);
}
function model17(host,B){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
      p = B.p(0x8a5cf6); rectXZ(p, 6.2, 15.3, 10.8, 19.9, 0.012); rectXZ(p, 6.45, 15.55, 10.55, 19.65, 0.012);
}
function model18(host,B){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
      p = B.p(0xffe03a); [4, 9, 14].forEach(function (sz) { circYZ(p, 0.06, 3.35, sz + 0.5, 0.14, 8); circYZ(p, 33.94, 3.35, sz + 0.5, 0.14, 8); });
}
function model19(host,p,FW,FD){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
      for (x = 0; x <= FW; x += 2) p.push(x, 0, 0, x, 0, FD);
      for (z = 0; z <= FD; z += 2) p.push(0, 0, z, FW, 0, z);
      lines(p, 0x6b3fd1);
}
function model20(host,w,h,d,x,z,edselWallMat){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
        var geo = new THREE.BoxGeometry(w,h,d);
        var mesh = new THREE.Mesh(geo,edselWallMat);
        mesh.position.set(x,h/2,z);
        mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo),lineMat(0x2ee6d3)));
        mesh.userData.edselOpaqueWall = true;
        scene.add(mesh);
        return mesh;
}
function model21(host,det,horiz,w,d,x0,x1,z0,z1){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
        [0.9, 1.8].forEach(function (y) { if (horiz) det.push(x0, y, z0 - 0.01, x1, y, z0 - 0.01, x0, y, z1 + 0.01, x1, y, z1 + 0.01); else det.push(x0 - 0.01, y, z0, x0 - 0.01, y, z1, x1 + 0.01, y, z0, x1 + 0.01, y, z1); });
        var len = horiz ? w : d;
        for (var t = 0.5; t < len; t += 1) { if (horiz) det.push(x0 + t, 0, z0 - 0.01, x0 + t, 1.8, z0 - 0.01, x0 + t, 0, z1 + 0.01, x0 + t, 1.8, z1 + 0.01); else det.push(x0 - 0.01, 0, z0 + t, x0 - 0.01, 1.8, z0 + t, x1 + 0.01, 0, z0 + t, x1 + 0.01, 1.8, z0 + t); }
}
function model22(host,sc,FD){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
          var dr = []; rect(dr, sc[0] - 1.0, 0, sc[0] + 1.0, 2.3, FD - 0.21); rect(dr, sc[0] - 0.8, 0, sc[0] + 0.8, 2.1, FD - 0.22); ulines(dr, 0xff2b2b);
          var bar2 = []; bar2.push(sc[0] - 0.7, 1.05, FD - 0.25, sc[0] + 0.7, 1.05, FD - 0.25); ulines(bar2, 0xffffff);
}
function model23(host,sc,FD){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
          var stp = [];
          for (var k = 0; k < 4; k++) boxLines(stp, sc[0], 0, FD - 1.55 + k * 0.35, 2.2, 0.25 * (k + 1), 0.35);
          ulines(stp, 0x2a7fa8);
}
function model24(host,ec){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
          var dn = []; rect(dn, -0.9, -1.3, 0.9, 1.3, 0); var dn3 = [];
          for (var k2 = 0; k2 < dn.length; k2 += 3) dn3.push(ec[0] + dn[k2], 0.02, ec[1] + dn[k2 + 1]);
          for (var s = 0; s < 6; s++) { var zz = ec[1] - 1.1 + s * 0.4, yy = -0.3 * s; dn3.push(ec[0] - 0.8, yy, zz, ec[0] + 0.8, yy, zz, ec[0] - 0.8, yy, zz, ec[0] - 0.8, yy - 0.3, zz); }
          ulines(dn3, 0x1fbf5a);
}
function model25(host,lx,lz){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
          var cord = [lx, 4.2, lz, lx, 2.75, lz]; ulines(cord, 0x555577);
          bx(0.14, 0.14, 0.14, 0xffe03a, lx, 2.5, lz);
          var sh = []; circ(sh, lx, 2.72, lz, 0.22, 10, 'xz'); sh.push(lx - 0.22, 2.72, lz, lx, 2.85, lz, lx + 0.22, 2.72, lz, lx, 2.85, lz); ulines(sh, 0x8a8aa6);
}
function model26(host,cv){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
    var p = [cv.x0, 0.03, cv.z0, cv.x1, 0.03, cv.z0, cv.x1, 0.03, cv.z0, cv.x1, 0.03, cv.z1, cv.x1, 0.03, cv.z1, cv.x0, 0.03, cv.z1, cv.x0, 0.03, cv.z1, cv.x0, 0.03, cv.z0];
    scene.add(new THREE.LineSegments(mk(p), litMat(0xff8a3d, 0.1)));
}
function model27(host,cv,g,hz){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
      var ch = new THREE.LineSegments(g, litMat(0xffe03a, 0.2));
      if (hz) { ch.scale.x = cv.dx; ch.position.z = (cv.z0 + cv.z1) / 2; } else { ch.scale.z = cv.dz; ch.position.x = (cv.x0 + cv.x1) / 2; }
      scene.add(ch); cv.chevs.push(ch);
}
function model28(host,p,FW,FD){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
      for (x = 0; x <= FW; x += 2) p.push(x, 0, 0, x, 0, FD);
      for (z = 0; z <= FD; z += 2) p.push(0, 0, z, FW, 0, z);
      lines(p, 0x1d5a33);
}
function model29(host,det,horiz,w,d,x0,x1,z0,z1,H,lv,cells){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
        bx(w, H, d, 0x1fbf5a, (x0 + x1) / 2, 0, (z0 + z1) / 2); block(x0, x1, z0, z1); lv.segs.push([x0, x1, z0, z1, cells]);
        var len = horiz ? w : d;
        for (var t = 0; t < len - 0.3; t += 0.6) {
          var y1 = H + 0.12 + 0.1 * Math.sin(t * 7.1 + x0), u0 = t, u1 = t + 0.3, u2 = Math.min(len, t + 0.6);
          if (horiz) det.push(x0 + u0, H, (z0 + z1) / 2, x0 + u1, y1, (z0 + z1) / 2, x0 + u1, y1, (z0 + z1) / 2, x0 + u2, H, (z0 + z1) / 2);
          else det.push((x0 + x1) / 2, H, z0 + u0, (x0 + x1) / 2, y1, z0 + u1, (x0 + x1) / 2, y1, z0 + u1, (x0 + x1) / 2, H, z0 + u2);
        }
        for (var t2 = 0.7; t2 < len; t2 += 1.3) { var yy = 0.4 + (t2 * 3.7 % 1.2);
          if (horiz) det.push(x0 + t2, yy, z0 - 0.01, x0 + t2 + 0.25, yy + 0.2, z0 - 0.01, x0 + t2, yy, z1 + 0.01, x0 + t2 + 0.25, yy + 0.2, z1 + 0.01);
          else det.push(x0 - 0.01, yy, z0 + t2, x0 - 0.01, yy + 0.2, z0 + t2 + 0.25, x1 + 0.01, yy, z0 + t2, x1 + 0.01, yy + 0.2, z0 + t2 + 0.25); }
}
function model30(host,x,z,rot){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
        var g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g);
        bx(0.55, 0.6, 0.14, 0x8a8aa6, 0, 0, 0, g);
        var s = []; for (var k2 = 0; k2 < 6; k2++) { var a0 = k2 / 6 * PI, a1 = (k2 + 1) / 6 * PI; s.push(Math.cos(a0) * 0.275, 0.6 + Math.sin(a0) * 0.2, 0, Math.cos(a1) * 0.275, 0.6 + Math.sin(a1) * 0.2, 0); }
        s.push(-0.15, 0.42, 0.072, 0.15, 0.42, 0.072, -0.12, 0.3, 0.072, 0.12, 0.3, 0.072);
        g.add(new THREE.LineSegments(mk(s), lineMat(0xb0b0d0))); block(x - 0.33, x + 0.33, z - 0.33, z + 0.33);
}
function model31(host,x,z){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
bx(0.1, 1.05, 0.1, 0xb0b0d0, x, 0, z); bx(0.5, 0.1, 0.1, 0xb0b0d0, x, 0.68, z); block(x - 0.2, x + 0.2, z - 0.2, z + 0.2);
}
function model32(host,x,z){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
        cyl(0.1, 0.2, 2.0, 6, 0xb07a4a, x, 0, z); block(x - 0.3, x + 0.3, z - 0.3, z + 0.3);
}
function model33(host,lx,lz){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
var lp = [lx, 0, lz, lx, 1.1, lz]; ulines(lp, 0x555577); bx(0.18, 0.24, 0.18, 0x9cff6a, lx, 1.1, lz);
}
function model34(host,bxp,bzp){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
          var po = []; po.push(bxp, 0, bzp, bxp, 2.3, bzp, bxp - 0.5, 2.3, bzp, bxp + 0.5, 2.3, bzp); ulines(po, 0xb07a4a);
}
function model35(host,sc,OZ,MD,FD){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
        var ep = []; for (z = OZ + MD; z <= FD; z += 0.8) ep.push(sc[0] - 1.2, 0.01, z, sc[0] + 1.2, 0.01, z);
        ep.push(sc[0] - 1.2, 0.01, OZ + MD, sc[0] - 1.2, 0.01, FD, sc[0] + 1.2, 0.01, OZ + MD, sc[0] + 1.2, 0.01, FD); ulines(ep, 0x555577);
}
function model36(host,sc,OZ,MD){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
        var ar = []; ar.push(sc[0] - 1.4, 0, OZ + MD + 0.6, sc[0] - 1.4, 3.0, OZ + MD + 0.6, sc[0] + 1.4, 0, OZ + MD + 0.6, sc[0] + 1.4, 3.0, OZ + MD + 0.6);
        for (var k5 = 0; k5 < 8; k5++) { var a0 = k5 / 8 * PI, a1 = (k5 + 1) / 8 * PI; ar.push(sc[0] + Math.cos(a0) * 1.4, 3.0 + Math.sin(a0) * 0.6, OZ + MD + 0.6, sc[0] + Math.cos(a1) * 1.4, 3.0 + Math.sin(a1) * 0.6, OZ + MD + 0.6); }
        ulines(ar, 0xb0b0d0);
}
function model37(host,FW){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
        var rd = []; rd.push(0, 0.01, 0.5, FW, 0.01, 0.5, 0, 0.01, 4.6, FW, 0.01, 4.6); for (x = 0; x < FW; x += 3) rd.push(x, 0.02, 2.55, x + 1.5, 0.02, 2.55); ulines(rd, 0xffe03a);
}
function model38(host,W,D){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
    var p = [], x, z, y;
    for (x = 0; x <= W; x++) p.push(x, 0, 0, x, 0, D);
    for (z = 0; z <= D; z++) p.push(0, 0, z, W, 0, z);
    lines(p, 0x3a1c78);
    var w = [];
    for (y = 0.5; y <= 4; y += y < 1 ? 0.5 : 1.5) {
      w.push(0, y, 0, W, y, 0,  0, y, D, W, y, D,  0, y, 0, 0, y, D,  W, y, 0, W, y, D);
    }
    for (x = 0; x <= W; x += 2) w.push(x, 0, 0, x, 4, 0, x, 0, D, x, 4, D);
    for (z = 0; z <= D; z += 3) w.push(0, 0, z, 0, 4, z, W, 0, z, W, 4, z);
    lines(w, 0x6b3fd1);
    var c = [];
    for (x = 0; x <= W; x += 4) c.push(x, 4, 0, x, 4, D);
    for (z = 0; z <= D; z += 4) c.push(0, 4, z, W, 4, z);
    lines(c, 0x2a1a55);
}
function model39(host){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
    bx(8, 0.6, 5.7, 0x4fc3f7, 27.1, 0, 3.75);
    var st = []; st.push(23.1, 0.62, 6.62, 31.1, 0.62, 6.62); lines(st, 0xb08bff);
    bx(8, 3.4, 0.15, 0x6b3fd1, 27.1, 0, 0.55);
    var top = []; top.push(23.1, 3.4, 0.64, 31.1, 3.4, 0.64); lines(top, 0x2ee6d3);
}
function model40(host,t){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
    cyl(0.12, 0.12, 0.7, 6, 0xb08bff, t[0], 0, t[1]);
    cyl(0.95, 0.95, 0.07, 18, 0xff7ac0, t[0], 0.7, t[1]);
    cyl(0.4, 0.4, 0.04, 12, 0xff7ac0, t[0], 0.0, t[1]);
    [[1.45, 0], [-1.45, 0], [0, 1.45], [0, -1.45]].forEach(function (o) {
      cyl(0.3, 0.3, 0.06, 8, 0xffe03a, t[0] + o[0], 0.45, t[1] + o[1]);
      cyl(0.05, 0.05, 0.45, 5, 0xb08bff, t[0] + o[0], 0, t[1] + o[1]);
    });
}
function model41(host){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
    cyl(1.5, 1.5, 0.35, 24, 0xffe03a, 8.5, 0, 17.6);
    var p = [], i;
    circ(p, 8.5, 0.36, 17.6, 1.15, 24, 'xz');
    for (i = 0; i < 6; i++) { var a = i / 6 * Math.PI * 2; circ(p, 8.5 + Math.cos(a) * 0.7, 0.36, 17.6 + Math.sin(a) * 0.7, 0.16, 8, 'xz'); }
    circ(p, 8.5, 0.36, 17.6, 0.2, 8, 'xz');
    lines(p, 0x2ee6d3);
}
function model42(host){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
    var RED = 0xff2b2b;
    bx(0.22, 2.4, 0.3, RED, 31.2, 0, 20.5); bx(0.22, 2.4, 0.3, RED, 33.0, 0, 20.5);
    bx(2.0, 0.18, 0.3, RED, 32.1, 2.4, 20.5);
    var fr = []; rect(fr, 31.3, 0.05, 32.9, 2.3, 20.36); lines(fr, 0xffffff);
}
function model43(host,x0,x1,z0,z1,tall,H){const {THREE,bx,cyl,lines,ulines,rect,rectZ,rectXZ,circ,circYZ,boxLines,cylL,block,mk,lineMat,litMat,scene,PI,TAU}=host;var p,i,k,x,z;
        var g = new THREE.Group(), gp = [], horiz = (x1 - x0) > (z1 - z0), len = horiz ? x1 - x0 : z1 - z0, h = tall ? 2.8 : H, mz = (z0 + z1) / 2, mx = (x0 + x1) / 2;
        for (var t = 0; t <= len + 0.01; t += 0.3) { if (horiz) gp.push(x0 + t, 0, mz, x0 + t, h, mz); else gp.push(mx, 0, z0 + t, mx, h, z0 + t); }
        [0.3, h * 0.55, h].forEach(function (yy) { if (horiz) gp.push(x0, yy, mz, x1, yy, mz); else gp.push(mx, yy, z0, mx, yy, z1); });
        for (var t3 = 0.15; t3 < len; t3 += 0.3) { if (horiz) gp.push(x0 + t3 - 0.08, h, mz, x0 + t3, h + 0.22, mz, x0 + t3, h + 0.22, mz, x0 + t3 + 0.08, h, mz); else gp.push(mx, h, z0 + t3 - 0.08, mx, h + 0.22, z0 + t3, mx, h + 0.22, z0 + t3, mx, h, z0 + t3 + 0.08); }
        var gl = new THREE.LineSegments(mk(gp), lineMat(0xb0b0d0)); g.add(gl); scene.add(g);
return g;
}
const factories=Object.freeze({"city-club-bar-counter":model0,"city-club-back-bar-display":model1,"city-club-bar-stool":model2,"city-club-arcade-cabinet":model3,"city-club-center-arcade-feature":model4,"club-detail-dance-truss":model5,"club-detail-ceiling-duct":model6,"club-detail-dj-desk":model7,"club-detail-turntables-mixer":model8,"club-detail-microphone-stand":model9,"club-detail-bar-tap":model10,"club-detail-register":model11,"club-detail-booth-01":model12,"club-detail-booth-02":model12,"club-detail-booth-03":model12,"club-detail-pendant-lamp":model13,"club-detail-gig-poster":model14,"club-detail-potted-plant":model15,"club-detail-fire-extinguisher":model16,"club-detail-hub-rug":model17,"club-detail-wall-sconces":model18,"edsel-maze-floor-grid":model19,"edsel-opaque-wall-panel":model20,"edsel-industrial-wall-trim":model21,"edsel-red-yard-exit-frame":model22,"edsel-upstairs-wireframe":model23,"edsel-downstairs-wireframe":model24,"edsel-hanging-lamp-hardware":model25,"edsel-conveyor-deck-outline":model26,"edsel-conveyor-chevron":model27,"oldtown-cemetery-floor-grid":model28,"oldtown-hedge-panel":model29,"city1-graveyard-headstone":model30,"city1-graveyard-cross":model31,"oldtown-dead-tree-trunk":model32,"oldtown-lantern-hardware":model33,"oldtown-bell-support":model34,"oldtown-entrance-path":model35,"oldtown-cemetery-entrance-arch":model36,"oldtown-north-road-lines":model37,"city-club-main-room-shell":model38,"city-club-stage-platform":model39,"city-club-table-four-stools":model40,"city-club-central-hub":model41,"city-club-exit-frame":model42,"oldtown-iron-gate-lattice":model43});function bind(){const placements=[];return Object.freeze({place(id,origin,args,host){if(!Object.prototype.hasOwnProperty.call(factories,id))throw Error('unknown interior model '+id);const result=factories[id](host,...args);placements.push({modelId:id,modelVersion:'0.1.0',scene:host.zone,position:{x:origin[0],y:origin[1],z:origin[2]}});return result;},snapshot(){return placements.map(i=>({...i,position:{...i.position}}));}});}const api=Object.freeze({bind});if(typeof module==='object'&&module.exports)module.exports=api;else root.ConveyorInteriorModels=api;})(globalThis);
