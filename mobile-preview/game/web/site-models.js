(function(root){'use strict';
function model0(host,cr,cx){const {THREE,bx,cyl,lines,rect,rectZ,solidBox,block,label,PI}=host;var x,z,k;
    cr.push(cx, -0.5, 46, cx, 12, 46, cx - 2, 12, 46, cx + 7, 12, 46, cx, 11, 46, cx + 6, 12, 46, cx + 5, 12, 46, cx + 5, 7, 46);
    lines(cr, 0xff8a3d);
}
function model1(host,x,z,route){const {THREE,bx,cyl,lines,rect,rectZ,solidBox,block,label,PI}=host;var x,z,k;
    bx(4.0, 0.12, 1.6, 0x4fc3f7, x, 2.45, z);
    bx(4.0, 2.2, 0.08, 0x4fc3f7, x, 0.25, z - 0.76); block(x - 2.0, x + 2.0, z - 0.85, z - 0.68);
    [-1, 1].forEach(function (sd) { bx(0.08, 2.2, 1.3, 0x2ee6d3, x + sd * 1.96, 0.25, z - 0.1); block(x + sd * 1.96 - 0.08, x + sd * 1.96 + 0.08, z - 0.8, z + 0.6); });
    [[-1.96, -0.74], [1.96, -0.74], [-1.96, 0.56], [1.96, 0.56]].forEach(function (p) { bx(0.1, 2.45, 0.1, 0xb08bff, x + p[0], 0, z + p[1]); });
    bx(2.6, 0.08, 0.45, 0xffe03a, x, 0.48, z - 0.45); bx(0.08, 0.48, 0.08, 0xb08bff, x - 1.1, 0, z - 0.45); bx(0.08, 0.48, 0.08, 0xb08bff, x + 1.1, 0, z - 0.45);
    var ad = []; rect(ad, x - 1.3, 0.8, x + 1.3, 2.1, z - 0.7); lines(ad, 0xff7ac0);
    label('CHANGE HERE', '#ff7ac0', 2.2, 0.4, x, 1.65, z - 0.69, false, false);
    label('ANY TIME', '#ff7ac0', 1.4, 0.3, x, 1.2, z - 0.69, false, false);
    cyl(0.05, 0.05, 2.9, 6, 0xb08bff, x + 2.6, 0, z + 0.6); block(x + 2.5, x + 2.7, z + 0.5, z + 0.7);
    bx(0.7, 0.7, 0.05, 0xffe03a, x + 2.6, 2.5, z + 0.6);
    label('BUS', '#ffe03a', 0.9, 0.4, x + 2.6, 3.6, z + 0.6, true, false);
    label(route, '#4fc3f7', 3.6, 0.34, x, 2.75, z + 0.82, false, false);
}
function model2(host,r,x0,x1){const {THREE,bx,cyl,lines,rect,rectZ,solidBox,block,label,PI}=host;var x,z,k;
    for (x = x0; x <= x1; x += 1.2) r.push(x, 0, 24.4, x, 0.9, 24.4);
    r.push(x0, 0.9, 24.4, x1, 0.9, 24.4, x0, 0.5, 24.4, x1, 0.5, 24.4); lines(r, 0x8a8aa6);
    var bank = []; bank.push(x0 - 10, -0.4, 24.7, x1 + 10, -0.4, 24.7); lines(bank, 0x4fc3f7);
}
function model3(host,wr){const {THREE,bx,cyl,lines,rect,rectZ,solidBox,block,label,PI}=host;var x,z,k;
    for (z = 3.2; z <= 24.4; z += 1.2) wr.push(4, 0, z, 4, 0.9, z);
    wr.push(4, 0.9, 3.2, 4, 0.9, 24.4, 4, 0.5, 3.2, 4, 0.5, 24.4); lines(wr, 0x8a8aa6);
    var wb = []; wb.push(3.7, -0.4, -12, 3.7, -0.4, 24.7); lines(wb, 0x4fc3f7);
}
function model4(host,p){const {THREE,bx,cyl,lines,rect,rectZ,solidBox,block,label,PI}=host;var x,z,k;
    for (x = 4; x <= 40; x += 2) p.push(x, 0, 3.2, x, 0, 19.9);
    for (z = 3.2; z <= 19.9; z += 2) p.push(4, 0, z, 40, 0, z);
    lines(p, 0x3a1c78);
}
function model5(host,f){const {THREE,bx,cyl,lines,rect,rectZ,solidBox,block,label,PI}=host;var x,z,k;
    // R163H: clip legacy facade strokes around the real window and door.
    const openings=[{a:4.9,b:14.1,lo:1.05,hi:3.05},{a:14.65,b:17.35,lo:0,hi:2.95}];
    for(x=4;x<=40;x+=2){
      let y=0;
      for(const o of openings)if(x>o.a&&x<o.b){if(o.lo>y)f.push(x,y,3.2,x,o.lo,3.2);y=o.hi;}
      if(y<4.6)f.push(x,y,3.2,x,4.6,3.2);
    }
    [0,1.2,2.4,3.6,4.6].forEach(function(y){
      let left=4;
      for(const o of openings)if(y>=o.lo&&y<o.hi){if(left<o.a)f.push(left,y,3.2,o.a,y,3.2);left=o.b;}
      if(left<40)f.push(left,y,3.2,40,y,3.2);
    });
    lines(f, 0x6b3fd1);
    solidBox(22, 0, -3.8, 36, 4.6, 14, 0x6b3fd1); // the club building itself, so nothing shows through
    var wn = []; [34, 38].forEach(function (cx) { rect(wn, cx - 1.4, 1.6, cx + 1.4, 2.9, 3.25); }); lines(wn, 0x2ee6d3);
    var df = []; rect(df, 28.6, 0, 31.4, 3.3, 3.28); rect(df, 29.0, 0, 31.0, 3.0, 3.3); lines(df, 0xff4fa6);
    label('THE CONVEYOR CLUB', '#ff7ac0', 6.5, 1.3, 30, 3.75, 3.4, false, true);
}
function model6(host){const {THREE,bx,cyl,lines,rect,rectZ,solidBox,block,label,PI}=host;var x,z,k;
    var sw = []; sw.push(4, 0.12, 19.9, 40, 0.12, 19.9); for (x = 4; x <= 40; x += 1.5) sw.push(x, 0.01, 19.9, x, 0.01, 21.9); lines(sw, 0xb08bff);
}
function model7(host){const {THREE,bx,cyl,lines,rect,rectZ,solidBox,block,label,PI}=host;var x,z,k;
    var rd = []; rd.push(4, 0, 21.9, 40, 0, 21.9, 4, 0, 24, 40, 0, 24);
    for (x = 4; x < 40; x += 3) rd.push(x, 0.02, 22.95, x + 1.5, 0.02, 22.95);
    lines(rd, 0xffe03a);
}
function model8(host){const {THREE,bx,cyl,lines,rect,rectZ,solidBox,block,label,PI}=host;var x,z,k;
    var pk = [];
    [7, 11, 15, 19, 23, 27, 31].forEach(function (x) { pk.push(x, 0, 6.4, x, 0, 9.6); pk.push(x, 0, 13.4, x, 0, 16.6); });
    pk.push(7, 0, 6.4, 31, 0, 6.4, 7, 0, 9.6, 31, 0, 9.6, 7, 0, 13.4, 31, 0, 13.4, 7, 0, 16.6, 31, 0, 16.6);
    lines(pk, 0x4fc3f7);
}
function model9(host,b){const {THREE,bx,cyl,lines,rect,rectZ,solidBox,block,label,PI}=host;var x,z,k;
bx(1.8, 0.45, 0.5, 0xb08bff, b[0], 0, b[1]); block(b[0] - 0.9, b[0] + 0.9, b[1] - 0.25, b[1] + 0.25);
}
function model10(host){const {THREE,bx,cyl,lines,rect,rectZ,solidBox,block,label,PI}=host;var x,z,k;
    cyl(0.18, 0.12, 0.7, 8, 0xff8a3d, 24.1, 0, 4.9);
}
function model11(host){const {THREE,bx,cyl,lines,rect,rectZ,solidBox,block,label,PI}=host;var x,z,k;
    cyl(0.3, 0.3, 0.9, 8, 0x8a5cf6, 20.5, 0, 5.7); block(20.1, 20.9, 5.3, 6.1);
}
function model12(host){const {THREE,bx,cyl,lines,rect,rectZ,solidBox,block,label,PI}=host;var x,z,k;
    bx(1.6, 1.2, 1.0, 0x55c25a, 8, 0, 18.6); block(7.2, 8.8, 18.1, 19.1);
}
function model13(host,p){const {THREE,bx,cyl,lines,rect,rectZ,solidBox,block,label,PI}=host;var x,z,k;
    for (x = 0; x <= 36; x += 2) p.push(x, 0, 3.2, x, 0, 19.9);
    for (z = 3.2; z <= 19.9; z += 2) p.push(0, 0, z, 36, 0, z);
    lines(p, 0x2a1a55);
}
function model14(host){const {THREE,bx,cyl,lines,rect,rectZ,solidBox,block,label,PI}=host;var x,z,k;
    var f = [];
    for (x = 0; x <= 36; x += 1.5) f.push(x, 0, 3.2, x, 5, 3.2);
    [0, 1, 2, 3, 4, 5].forEach(function (y) { f.push(0, y, 3.2, 36, y, 3.2); });
    lines(f, 0x8a3b5b);
    solidBox(18, 0, -3.8, 36, 5.2, 14, 0x8a3b5b); // the plant building
    var cr = [0, 5.2, 3.2, 36, 5.2, 3.2, 0, 5.2, 2.6, 36, 5.2, 2.6]; lines(cr, 0xb08bff);
    var wn = [], ck = [];
    [5, 9, 13, 23, 27, 31].forEach(function (cx) {
      rect(wn, cx - 1.2, 2.6, cx + 1.2, 4.2, 3.25); wn.push(cx, 2.6, 3.25, cx, 4.2, 3.25);
      ck.push(cx - 0.9, 4.0, 3.26, cx - 0.4, 3.3, 3.26, cx - 0.4, 3.3, 3.26, cx - 0.7, 2.8, 3.26, cx + 0.3, 4.1, 3.26, cx + 0.8, 3.5, 3.26);
    });
    lines(wn, 0x4fc3f7); lines(ck, 0xffffff);
    var sh = [];
    [7, 29].forEach(function (cx) { rect(sh, cx - 2, 0, cx + 2, 2.1, 3.25); for (var y = 0.25; y < 2.1; y += 0.25) sh.push(cx - 2, y, 3.25, cx + 2, y, 3.25); });
    lines(sh, 0x8a8aa6);
    var dr = []; rect(dr, 16.9, 0, 19.1, 2.5, 3.27); rect(dr, 17.2, 0, 18.8, 2.25, 3.28); lines(dr, 0xffe03a);
    label('EDSEL', '#ff7ac0', 5.5, 1.3, 18, 4.35, 3.35, false, true);
    label('MOTOR WORKS', '#ffe03a', 3.6, 0.55, 18, 3.05, 3.35, false, false);
    var st = []; [3.6, 4.0, 4.4].forEach(function (zz, k) { st.push(16.6 - k * 0.4, 0.02, zz, 19.4 + k * 0.4, 0.02, zz); }); lines(st, 0x8a8aa6);
}
function model15(host,fe){const {THREE,bx,cyl,lines,rect,rectZ,solidBox,block,label,PI}=host;var x,z,k;
for (z = 3.2; z <= 19.9; z += 1) { fe.push(0.2, 0, z, 0.2, 1.4, z); if (z < 4.4 || z > 6.4) fe.push(35.8, 0, z, 35.8, 1.4, z); }
    fe.push(0.2, 1.4, 3.2, 0.2, 1.4, 19.9, 35.8, 1.4, 3.2, 35.8, 1.4, 4.4, 35.8, 1.4, 6.4, 35.8, 1.4, 19.9, 0.2, 0.7, 3.2, 0.2, 0.7, 19.9, 35.8, 0.7, 3.2, 35.8, 0.7, 4.4, 35.8, 0.7, 6.4, 35.8, 0.7, 19.9);
}
function model16(host){const {THREE,bx,cyl,lines,rect,rectZ,solidBox,block,label,PI}=host;var x,z,k;
    var sw = []; sw.push(0, 0.12, 19.9, 36, 0.12, 19.9); for (x = 0; x <= 36; x += 1.5) sw.push(x, 0.01, 19.9, x, 0.01, 21.9); lines(sw, 0xb08bff);
}
function model17(host){const {THREE,bx,cyl,lines,rect,rectZ,solidBox,block,label,PI}=host;var x,z,k;
    var rd = []; rd.push(0, 0, 21.9, 36, 0, 21.9, 0, 0, 24, 36, 0, 24); for (x = 0; x < 36; x += 3) rd.push(x, 0.02, 22.95, x + 1.5, 0.02, 22.95); lines(rd, 0xffe03a);
}
function model18(host){const {THREE,bx,cyl,lines,rect,rectZ,solidBox,block,label,PI}=host;var x,z,k;
    var pk = [];
    [8, 11, 14, 22, 25, 28].forEach(function (xx) { pk.push(xx, 0, 11.5, xx, 0, 16.5); });
    pk.push(8, 0, 11.5, 14, 0, 11.5, 22, 0, 11.5, 28, 0, 11.5); lines(pk, 0x6b8cff);
}
function model19(host,b){const {THREE,bx,cyl,lines,rect,rectZ,solidBox,block,label,PI}=host;var x,z,k;
cyl(0.3, 0.3, 0.9, 10, 0xff8a3d, b[0], 0, b[1]); block(b[0] - 0.3, b[0] + 0.3, b[1] - 0.3, b[1] + 0.3);
}
function model20(host,sw){const {THREE,bx,cyl,lines,rect,rectZ,solidBox,block,label,PI}=host;var x,z,k;
    sw.push(76, 0.12, 19.9, 86, 0.12, 19.9); for (x = 76; x <= 88; x += 1.5) sw.push(x, 0.01, 19.9, x, 0.01, 21.9);
    sw.push(86, 0.12, 19.9, 86, 0.12, -30, 88, 0.12, 21.9, 88, 0.12, -30); for (z = 19.9; z >= -30; z -= 1.5) sw.push(86, 0.01, z, 88, 0.01, z);
    sw.push(98, 0.12, 24, 98, 0.12, -30, 100, 0.12, 24.4, 100, 0.12, -30); for (z = 24; z >= -30; z -= 1.5) sw.push(98, 0.01, z, 100, 0.01, z);
    lines(sw, 0xb08bff);
}
function model21(host,rd){const {THREE,bx,cyl,lines,rect,rectZ,solidBox,block,label,PI}=host;var x,z,k;
    rd.push(76, 0, 21.9, 88, 0, 21.9, 76, 0, 24, 98, 0, 24);
    for (x = 76; x < 88; x += 3) rd.push(x, 0.02, 22.95, x + 1.5, 0.02, 22.95);
    for (var k = 0; k < 6; k++) { var a0 = k / 6 * PI / 2, a1 = (k + 1) / 6 * PI / 2; rd.push(88 + Math.sin(a0) * 5, 0.02, 17.95 + Math.cos(a0) * 5, 88 + Math.sin(a1) * 5, 0.02, 17.95 + Math.cos(a1) * 5); }
    for (z = 16; z > -30; z -= 3) rd.push(93, 0.02, z, 93, 0.02, z - 1.5);
    lines(rd, 0xffe03a);
}
function model22(host){const {THREE,bx,cyl,lines,rect,rectZ,solidBox,block,label,PI}=host;var x,z,k;
    solidBox(82, 0, 14.2, 8, 7, 10.4, 0x8a3b5b); block(78, 86, 9, 19.4);
    var dw = []; for (var y = 1; y < 6.5; y += 2.2) { for (x = 79; x < 85.5; x += 1.6) rect(dw, x, y, x + 1.0, y + 1.3, 19.43); for (z = 10; z < 18.6; z += 1.6) rectZ(dw, 86.03, y, y + 1.3, z, z + 1.0); }
    lines(dw, 0x3a4a7a);
    label('EDSEL PARTS DEPOT', '#ff8a3d', 6.6, 0.6, 82, 6.2, 19.45, false, false);
}
function model23(host,b){const {THREE,bx,cyl,lines,rect,rectZ,solidBox,block,label,PI}=host;var x,z,k;
solidBox(81.5, 0, b[0], 9, b[2], b[1], 0x6b5a8a); var ww = []; for (var yy = 1.2; yy < b[2] - 1; yy += 2.4) for (var zz = b[0] - b[1] / 2 + 0.8; zz < b[0] + b[1] / 2 - 1; zz += 1.8) rectZ(ww, 86.03, yy, yy + 1.2, zz, zz + 1.0); lines(ww, 0x3a4a7a);
}
function model24(host,road,CA,CS){const {THREE,bx,cyl,lines,rect,rectZ,solidBox,block,label,PI}=host;var x,z,k;
      CA.forEach(function (A) { for (var r = 0; r < CS.length - 1; r++) { var z0 = CS[r] + 6, z1 = CS[r + 1] - 6; road.push(A - 0.12, 0.02, z0, A - 0.12, 0.02, z1, A + 0.12, 0.02, z0, A + 0.12, 0.02, z1); } });
      CS.forEach(function (S) { for (var c = 0; c < CA.length - 1; c++) { var x0 = CA[c] + 6, x1 = CA[c + 1] - 6; road.push(x0, 0.02, S - 0.12, x1, 0.02, S - 0.12, x0, 0.02, S + 0.12, x1, 0.02, S + 0.12); } });
}
function model25(host,zebra,CA,CS){const {THREE,bx,cyl,lines,rect,rectZ,solidBox,block,label,PI}=host;var x,z,k;
      CA.forEach(function (A) { CS.forEach(function (S) {
        for (var q = -5.2; q <= 5.2; q += 0.8) {
          zebra.push(A + q, 0.02, S - 8.2, A + q, 0.02, S - 6.4, A + q, 0.02, S + 6.4, A + q, 0.02, S + 8.2);
          zebra.push(A - 8.2, 0.02, S + q, A - 6.4, 0.02, S + q, A + 6.4, 0.02, S + q, A + 8.2, 0.02, S + q);
        }
      }); });
}
function model26(host,b0x,b1x,b0z,b1z){const {THREE,bx,cyl,lines,rect,rectZ,solidBox,block,label,PI}=host;var x,z,k;
          var pk = [];
          for (x = b0x + 4; x <= b1x - 4; x += 2.8) pk.push(x, 0.02, b0z + 4, x, 0.02, b0z + 9.5, x, 0.02, b1z - 9.5, x, 0.02, b1z - 4);
          lines(pk, 0x4fc3f7);
}
function model27(host){const {THREE,bx,cyl,lines,rect,rectZ,solidBox,block,label,PI}=host;var x,z,k;
      var ea = []; ea.push(136, 0.12, 216, 136, 0.12, 232, 147.6, 0.12, 216, 147.6, 0.12, 232); for (z = 217; z < 232; z += 3) ea.push(142, 0.02, z, 142, 0.02, z + 1.5); lines(ea, 0xffe03a);
}
function model28(host){const {THREE,bx,cyl,lines,rect,rectZ,solidBox,block,label,PI}=host;var x,z,k;
      var arch = []; arch.push(67.6, 0, 221, 67.6, 4.2, 221, 80.4, 0, 221, 80.4, 4.2, 221);
      for (k = 0; k < 12; k++) { var a0 = k / 12 * PI, a1 = (k + 1) / 12 * PI; arch.push(74 + Math.cos(a0) * 6.4, 4.2 + Math.sin(a0) * 1.4, 221, 74 + Math.cos(a1) * 6.4, 4.2 + Math.sin(a1) * 1.4, 221); }
      lines(arch, 0xb0b0d0);
}
function model29(host,B,P){const {THREE,bx,cyl,lines,rect,rectZ,solidBox,block,label,PI}=host;var x,z,k;
var bpz = B.p(0x6b6b80); for (k = 0; k < 4; k++) P(bpz, -0.45, 0.45 - k * 0.22, 0.45, 0.45 - k * 0.22);
}
function model30(host,B,P,lit){const {THREE,bx,cyl,lines,rect,rectZ,solidBox,block,label,PI}=host;var x,z,k;
var cp = B.p(lit ? 0xff7ac0 : 0x8a5cf6); P(cp, -0.48, 0.6, -0.25, -0.55); P(cp, -0.25, -0.55, -0.4, -0.6); P(cp, 0.48, 0.6, 0.25, -0.55); P(cp, 0.25, -0.55, 0.4, -0.6); P(cp, -0.48, 0.58, 0.48, 0.58);
}
function model31(host,B,P){const {THREE,bx,cyl,lines,rect,rectZ,solidBox,block,label,PI}=host;var x,z,k;
var pp = B.p(0x39ff7a); P(B.p(0xb07a4a), -0.18, -0.6, 0.18, -0.6); P(B.p(0xb07a4a), -0.15, -0.45, 0.15, -0.45); for (k = 0; k < 5; k++) P(pp, 0, -0.45, -0.3 + k * 0.15, -0.1 - (k % 2) * 0.15);
}
function model32(host,P,tvA){const {THREE,bx,cyl,lines,rect,rectZ,solidBox,block,label,PI}=host;var x,z,k;
P(tvA, -0.3, -0.05, 0.3, -0.05); P(tvA, 0.3, -0.05, 0.3, -0.42); P(tvA, 0.3, -0.42, -0.3, -0.42); P(tvA, -0.3, -0.42, -0.3, -0.05); P(tvA, -0.2, -0.15, 0.2, -0.32);
}
const factories=Object.freeze({"city1-riverfront-distant-crane":model0,"city1-bus-shelter-frame":model1,"city1-riverfront-rail":model2,"city1-lot-west-rail":model3,"city1-lot-floor-grid":model4,"city1-club-exterior-facade":model5,"city1-lot-sidewalk":model6,"city1-lot-road-lines":model7,"city1-lot-parking-markings":model8,"city1-lot-purple-bench":model9,"city1-lot-orange-marker":model10,"city1-lot-violet-marker":model11,"city1-lot-green-container":model12,"city1-edsel-yard-grid":model13,"city1-edsel-plant-facade":model14,"city1-edsel-yard-fences":model15,"city1-edsel-sidewalk":model16,"city1-edsel-road-lines":model17,"city1-edsel-parking-markings":model18,"city1-edsel-orange-barrel":model19,"city1-riverroad-sidewalk":model20,"city1-riverroad-lane-markings":model21,"city1-parts-depot-exterior":model22,"city1-warehouse-west-north":model23,"city1-warehouse-west-center":model23,"city1-warehouse-west-south":model23,"city1-bigcity-road-centerlines":model24,"city1-bigcity-crosswalks":model25,"city1-vector-mall-parking-lines":model26,"city1-bigcity-edsel-ave-lines":model27,"city1-bigcity-cemetery-arch":model28,"city1-window-blinds":model29,"city1-window-curtains":model30,"city1-window-potted-plant":model31,"city1-window-television-outline":model32});function bind(){const placements=[];return Object.freeze({place(id,origin,args,host){if(!Object.prototype.hasOwnProperty.call(factories,id))throw Error('unknown site model '+id);const result=factories[id](host,...args);placements.push({modelId:id,modelVersion:'0.1.0',scene:host.sceneName,position:{x:origin[0]+host.offset,y:origin[1],z:origin[2]}});return result;},snapshot(){return placements.map(i=>({...i,position:{...i.position}}));}});}const api=Object.freeze({bind});if(typeof module==='object'&&module.exports)module.exports=api;else root.ConveyorSiteModels=api;})(globalThis);
