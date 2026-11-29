(function(root){'use strict';
function model0(host,x,z,color){const {THREE,scene,HIDE2,bx,cyl,cone,circ,lines,mk,lineMat,styleMesh,rectZ,rect,solidBox,block}=host;
var g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    bx(1.6, 0.55, 3.0, color, 0, 0.2, 0, g);
    bx(1.3, 0.45, 1.5, 0xffffff, 0, 0.75, -0.15, g);
    [[-0.8, 1.0], [0.8, 1.0], [-0.8, -1.0], [0.8, -1.0]].forEach(function (w) { bx(0.22, 0.25, 0.4, 0xffffff, w[0], 0, w[1], g); });
}
function model1(host,x,z){const {THREE,scene,HIDE2,bx,cyl,cone,circ,lines,mk,lineMat,styleMesh,rectZ,rect,solidBox,block}=host;
cyl(0.08, 0.08, 4.6, 6, 0xb08bff, x, 0, z);
    var q = []; circ(q, x, 4.6, z, 0.3, 10, 'xz'); circ(q, x, 4.5, z, 0.18, 8, 'xz'); lines(q, 0xffe03a);
}
function model2(host,x,y,z,w,d,rh,color){const {THREE,scene,HIDE2,bx,cyl,cone,circ,lines,mk,lineMat,styleMesh,rectZ,rect,solidBox,block}=host;
var a = [-w / 2, 0, -d / 2], b = [w / 2, 0, -d / 2], c = [w / 2, 0, d / 2], e = [-w / 2, 0, d / 2], r1 = [-w / 2, rh, 0], r2 = [w / 2, rh, 0];
    var pos = []; [a, b, r2, a, r2, r1, e, r1, r2, e, r2, c, a, r1, e, b, c, r2].forEach(function (v) { pos.push(v[0], v[1], v[2]); });
    var geo = mk(pos), m = new THREE.Mesh(geo, HIDE2); geo.computeVertexNormals(); m.position.set(x, y, z);
    var ed = new THREE.LineSegments(new THREE.EdgesGeometry(geo), lineMat(color)); m.add(ed); styleMesh(m, ed, HIDE2, color); scene.add(m);
}
function model3(host,fx,sp,z,d,side,color){const {THREE,scene,HIDE2,bx,cyl,cone,circ,lines,mk,lineMat,styleMesh,rectZ,rect,solidBox,block}=host;
rectZ(sp, fx, 0.3, 2.4, z - d / 2 + 0.8, z + 0.4); rectZ(sp, fx, 0, 2.2, z + 1.0, z + 2.0);
        for (var q = z - d / 2 + 0.6; q < z + d / 2 - 0.4; q += 0.6) sp.push(fx, 2.9, q, fx + side * 1.2, 2.45, q);
        sp.push(fx, 2.9, z - d / 2 + 0.6, fx, 2.9, z + d / 2 - 0.6, fx + side * 1.2, 2.45, z - d / 2 + 0.6, fx + side * 1.2, 2.45, z + d / 2 - 0.6);
        lines(sp, color);
}
function model4(host,x,z,color){const {THREE,scene,HIDE2,bx,cyl,cone,circ,lines,mk,lineMat,styleMesh,rectZ,rect,solidBox,block}=host;
bx(5.6, 2.8, 4.6, color, x, 0, z);
}
function model5(host,x,fz,hp){const {THREE,scene,HIDE2,bx,cyl,cone,circ,lines,mk,lineMat,styleMesh,rectZ,rect,solidBox,block}=host;
rect(hp, x - 0.45, 0, x + 0.45, 2.0, fz); rect(hp, x - 2.2, 1.0, x - 1.1, 2.0, fz); rect(hp, x + 1.1, 1.0, x + 2.2, 2.0, fz);
        hp.push(x - 1.65, 1.0, fz, x - 1.65, 2.0, fz, x + 1.65, 1.0, fz, x + 1.65, 2.0, fz);
        lines(hp, 0xffe03a);
}
function model6(host,x,z,faceZ){const {THREE,scene,HIDE2,bx,cyl,cone,circ,lines,mk,lineMat,styleMesh,rectZ,rect,solidBox,block}=host;
cone(1.1, 2.4, 0x39ff7a, x + 3.1, 1.0, z - faceZ * 1.6); cyl(0.12, 0.16, 1.0, 6, 0xb07a4a, x + 3.1, 0, z - faceZ * 1.6);
}
function model7(host,x,fzz,fe2){const {THREE,scene,HIDE2,bx,cyl,cone,circ,lines,mk,lineMat,styleMesh,rectZ,rect,solidBox,block}=host;
for (var q = x - 3.8; q <= x + 3.8; q += 0.4) { if (Math.abs(q - x) < 0.7) continue; fe2.push(q, 0, fzz, q, 0.8, fzz); }
        fe2.push(x - 3.8, 0.55, fzz, x - 0.7, 0.55, fzz, x + 0.7, 0.55, fzz, x + 3.8, 0.55, fzz); lines(fe2, 0xffffff);
}
function model8(host,x,fz,fzz){const {THREE,scene,HIDE2,bx,cyl,cone,circ,lines,mk,lineMat,styleMesh,rectZ,rect,solidBox,block}=host;
var wk = []; wk.push(x - 0.5, 0.01, fz, x - 0.5, 0.01, fzz, x + 0.5, 0.01, fz, x + 0.5, 0.01, fzz); lines(wk, 0x8a8aa6);
}
function model9(host,cx,cz,w,h,d,col){const {THREE,scene,HIDE2,bx,cyl,cone,circ,lines,mk,lineMat,styleMesh,rectZ,rect,solidBox,block}=host;
solidBox(cx, 0, cz, w, h, d, col);
}
function model10(host,cx,cz,w,h,d){const {THREE,scene,HIDE2,bx,cyl,cone,circ,lines,mk,lineMat,styleMesh,rectZ,rect,solidBox,block}=host;
solidBox(cx, 0, cz, w, h, d, 0x4fc3f7);
}
function model11(host,cx,cz,w){const {THREE,scene,HIDE2,bx,cyl,cone,circ,lines,mk,lineMat,styleMesh,rectZ,rect,solidBox,block}=host;
var lb = []; rectZ(lb, cx - w / 2 - 0.04, 0, 2.8, cz - 2, cz + 2); rectZ(lb, cx + w / 2 + 0.04, 0, 2.8, cz - 2, cz + 2); lines(lb, 0xb9f6ff);
}
function model12(host,cx3,cz3,h1,h2,h3){const {THREE,scene,HIDE2,bx,cyl,cone,circ,lines,mk,lineMat,styleMesh,rectZ,rect,solidBox,block}=host;
solidBox(cx3, 0, cz3, 15, h1, 15, 0xffe03a); block(cx3 - 7.5, cx3 + 7.5, cz3 - 7.5, cz3 + 7.5);
          solidBox(cx3, h1, cz3, 11, h2 - h1, 11, 0xffe03a); solidBox(cx3, h2, cz3, 7, h3 - h2, 7, 0xffe03a);
}
function model13(host,cx3,cz3){const {THREE,scene,HIDE2,bx,cyl,cone,circ,lines,mk,lineMat,styleMesh,rectZ,rect,solidBox,block}=host;
var lb2 = []; rect(lb2, cx3 - 2.5, 0, cx3 + 2.5, 3.2, cz3 + 7.54); rect(lb2, cx3 - 2.5, 0, cx3 + 2.5, 3.2, cz3 - 7.54); lines(lb2, 0xfff4c0);
}
function model14(host,mx,mz){const {THREE,scene,HIDE2,bx,cyl,cone,circ,lines,mk,lineMat,styleMesh,rectZ,rect,solidBox,block}=host;
solidBox(mx, 0, mz, 17, 8.5, 14, 0xff4fa6); block(mx - 8.5, mx + 8.5, mz - 7, mz + 7);
          solidBox(mx, 8.5, mz, 9, 2.5, 7, 0xff7ac0);
}
const factories=Object.freeze({"city1-parked-car":model0,"city1-street-lamp-pole":model1,"city1-house-pitched-roof":model2,"city1-shopfront-west-decor":model3,"city1-shopfront-east-decor":model3,"city1-house-body":model4,"city1-house-front-entry":model5,"city1-house-yard-tree":model6,"city1-house-yard-fence":model7,"city1-house-yard-path":model8,"city1-shabby-shell":model9,"city1-shop-shell":model9,"city1-office-shell":model10,"city1-office-entry-frames":model11,"city1-tiered-tower-shell":model12,"city1-tower-entrance-panels":model13,"city1-vector-mall-shell":model14});function bind(){const placements=[];return Object.freeze({place(id,origin,args,host){if(!Object.prototype.hasOwnProperty.call(factories,id))throw Error('unknown building model '+id);const result=factories[id](host,...args);placements.push({modelId:id,modelVersion:'0.1.0',scene:host.sceneName,position:{x:origin[0],y:origin[1],z:origin[2]}});return result;},snapshot(){return placements.map(i=>({...i,position:{...i.position}}));}});}const api=Object.freeze({bind});if(typeof module==='object'&&module.exports)module.exports=api;else root.ConveyorBuildingModels=api;})(globalThis);
