(function(root){'use strict';function bind(host){const {rectXZ,rectZ,rect,boxLines,circ,cylL,TAU}=host;
function model0(p,b,x0,x1,z0,z1,top,e){var y,k;
for (y = b.y0 + 3.0; y < top - 0.6; y += 3.0) rectXZ(p, x0 - e, z0 - e, x1 + e, z1 + e, y);
        if (b.w >= 11 || b.d >= 11) {
          for (var u = x0 + 2.2; u < x1 - 1; u += 4.4) p.push(u, b.y0, z0 - e, u, top, z0 - e, u, b.y0, z1 + e, u, top, z1 + e);
          for (u = z0 + 2.2; u < z1 - 1; u += 4.4) p.push(x0 - e, b.y0, u, x0 - e, top, u, x1 + e, b.y0, u, x1 + e, top, u);
        }
}
function model1(p,b,x0,x1,z0,z1,top){var y,k;
rectXZ(p, x0 - 0.2, z0 - 0.2, x1 + 0.2, z1 + 0.2, top - 0.3); rectXZ(p, x0 - 0.2, z0 - 0.2, x1 + 0.2, z1 + 0.2, top);
        [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].forEach(function (c) { p.push(c[0] + (c[0] < b.x ? -0.2 : 0.2), top - 0.3, c[1] + (c[1] < b.z ? -0.2 : 0.2), c[0] + (c[0] < b.x ? -0.2 : 0.2), top + 0.4, c[1] + (c[1] < b.z ? -0.2 : 0.2)); });
        rectXZ(p, x0 - 0.12, z0 - 0.12, x1 + 0.12, z1 + 0.12, top + 0.4);
}
function model2(B,b,x1){var y,k;
var fp = B.p(0x8a8aa6), fx = x1 + 0.06, zc = b.z, dir = 1;
          for (y = 3.0; y < b.h - 1.2; y += 3.0) {
            rectXZ(fp, fx, zc - 1.4, fx + 0.9, zc + 1.4, y); rectXZ(fp, fx, zc - 1.4, fx + 0.9, zc + 1.4, y + 0.9);
            fp.push(fx + 0.9, y, zc - 1.4, fx + 0.9, y + 0.9, zc - 1.4, fx + 0.9, y, zc + 1.4, fx + 0.9, y + 0.9, zc + 1.4);
            if (y + 3.0 < b.h - 1.2) { fp.push(fx + 0.45, y, zc - 1.2 * dir, fx + 0.45, y + 3.0, zc + 1.2 * dir); for (k = 1; k < 8; k++) { var f = k / 8; fp.push(fx + 0.2, y + 3.0 * f, zc - 1.2 * dir + 2.4 * dir * f, fx + 0.7, y + 3.0 * f, zc - 1.2 * dir + 2.4 * dir * f); } }
            dir = -dir;
          }
          fp.push(fx + 0.45, 3.0, zc + 1.2, fx + 0.45, 1.2, zc + 1.2);
}
function model3(rp,ax,top,az){var y,k;
boxLines(rp, ax, top, az, 1.2, 0.8, 0.9); circ(rp, ax, top + 0.82, az, 0.3, 10, 'xz'); rp.push(ax - 0.3, top + 0.82, az, ax + 0.3, top + 0.82, az);
}
function model4(rp,ax,top,az){var y,k;
cylL(rp, ax, top, az, 0.14, 0.9, 6, 3); circ(rp, ax, top + 1.0, az, 0.24, 8, 'xz'); rp.push(ax, top + 0.9, az, ax, top + 1.0, az);
}
function model5(B,ax,top,az){var y,k;
rectXZ(B.p(0x4fc3f7), ax - 0.7, az - 0.5, ax + 0.7, az + 0.5, top + 0.25); B.p(0x4fc3f7).push(ax - 0.7, top + 0.25, az, ax + 0.7, top + 0.25, az, ax - 0.7, top, az - 0.5, ax - 0.7, top + 0.25, az - 0.5, ax + 0.7, top, az + 0.5, ax + 0.7, top + 0.25, az + 0.5);
}
function model6(rp,ax,top,az){var y,k;
boxLines(rp, ax, top, az, 2.0, 2.4, 2.0); rectZ(rp, ax + 1.01, top, top + 2.0, az - 0.4, az + 0.4);
}
function model7(tp,tx,top,tz){var y,k;
[[0.8, 0.8], [-0.8, 0.8], [0.8, -0.8], [-0.8, -0.8]].forEach(function (o) { tp.push(tx + o[0], top, tz + o[1], tx + o[0] * 0.9, top + 1.8, tz + o[1] * 0.9); });
          tp.push(tx + 0.8, top + 0.9, tz + 0.8, tx - 0.8, top + 0.9, tz - 0.8, tx - 0.8, top + 0.9, tz + 0.8, tx + 0.8, top + 0.9, tz - 0.8);
          cylL(tp, tx, top + 1.8, tz, 1.1, 2.0, 14, 10); circ(tp, tx, top + 2.4, tz, 1.12, 14, 'xz'); circ(tp, tx, top + 3.2, tz, 1.12, 14, 'xz');
          for (k = 0; k < 8; k++) { var a = k / 8 * TAU; tp.push(tx + Math.cos(a) * 1.1, top + 3.8, tz + Math.sin(a) * 1.1, tx, top + 4.5, tz); }
}
function model8(dp,dx,top,dz){var y,k;
for (k = 0; k < 12; k++) { var a1 = k / 12 * TAU, a2 = (k + 1) / 12 * TAU; dp.push(dx + Math.cos(a1) * 0.5 * 0.7, top + 1.0 + Math.sin(a1) * 0.5, dz + Math.cos(a1) * 0.5 * 0.7, dx + Math.cos(a2) * 0.5 * 0.7, top + 1.0 + Math.sin(a2) * 0.5, dz + Math.cos(a2) * 0.5 * 0.7); }
          dp.push(dx, top, dz, dx, top + 0.7, dz, dx, top + 1.0, dz, dx + 0.45, top + 1.1, dz + 0.45);
}
function model9(rp,mx,top,mz,mh){var y,k;
rp.push(mx, top, mz, mx, top + mh, mz);
          for (y = top + 1; y < top + mh; y += 1.2) rp.push(mx - 0.4, y, mz, mx + 0.4, y, mz);
          rp.push(mx, top + mh, mz, mx - 1.2, top, mz - 0.8, mx, top + mh, mz, mx + 1.2, top, mz + 0.8);
}
function model10(bp,bxp,top,bz,face,w2){var y,k;
rect(bp, bxp - w2 / 2, top + 1.2, bxp + w2 / 2, top + 3.6, bz + face * 0.2);
          [-w2 / 2 + 0.4, w2 / 2 - 0.4].forEach(function (o) { bp.push(bxp + o, top, bz + face * 0.2, bxp + o, top + 1.2, bz + face * 0.2, bxp + o, top, bz - face * 0.6, bxp + o, top + 1.2, bz + face * 0.2); });
}
const factories=Object.freeze({"city1-story-ledge-lines":model0,"city1-roof-cornice-parapet":model1,"city1-roof-fire-escape":model2,"city1-roof-ac-unit":model3,"city1-roof-vent":model4,"city1-roof-skylight":model5,"city1-roof-stair-hut":model6,"city1-roof-water-tank":model7,"city1-roof-satellite-dish":model8,"city1-roof-antenna-mast":model9,"city1-roof-billboard-frame":model10});const placements=[];return Object.freeze({place(id,origin,args){if(!Object.prototype.hasOwnProperty.call(factories,id))throw Error('unknown architecture model '+id);const result=factories[id](...args);placements.push({modelId:id,modelVersion:'0.1.0',scene:'city',position:{x:origin[0],y:origin[1],z:origin[2]}});return result;},snapshot(){return placements.map(i=>({...i,position:{...i.position}}));}});}const api=Object.freeze({bind});if(typeof module==='object'&&module.exports)module.exports=api;else root.ConveyorRoofModels=api;})(globalThis);
