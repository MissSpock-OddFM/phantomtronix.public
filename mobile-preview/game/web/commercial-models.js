(function(root){'use strict';
function model0(ctx,W3,D3,p,q){const {rectXZ,lines}=ctx;var x,z,y;
      for (x = 0; x < W3; x += 0.7) for (z = 0; z < D3; z += 0.7) { if (((x / 0.7 + z / 0.7) | 0) % 2) rectXZ(p, x, z, x + 0.7, z + 0.7, 0.01); else rectXZ(q, x + 0.05, z + 0.05, x + 0.65, z + 0.65, 0.01); }
      lines(p, 0xff2b2b); lines(q, 0xe8e8f0);
      var w = []; for (y = 0.5; y <= 3.5; y += 1.0) w.push(0, y, 0, W3, y, 0, 0, y, D3, W3, y, D3, 0, y, 0, 0, y, D3, W3, y, 0, W3, y, D3);
      for (x = 0; x <= W3; x += 2) w.push(x, 0, 0, x, 3.5, 0, x, 0, D3, x, 3.5, D3); for (z = 0; z <= D3; z += 2) w.push(0, 0, z, 0, 3.5, z, W3, 0, z, W3, 3.5, z);
      lines(w, 0x6b3fd1);
}
function model1(ctx){const {boxLines,rect,lines}=ctx;
      var rg = []; boxLines(rg, 10.2, 1.13, 3.0, 0.55, 0.3, 0.45); rect(rg, 10.0, 1.45, 10.4, 1.65, 2.8); lines(rg, 0x4fc3f7);
}
function model2(ctx){const {boxLines,lines}=ctx;var i;
      var pb = []; for (i = 0; i < 6; i++) boxLines(pb, 3.6, 1.13 + i * 0.09, 3.0, 0.7, 0.08, 0.7); lines(pb, 0xe8e8f0);
}
function model3(ctx,ox){const {bx,lines,PI}=ctx;var i,y;
        bx(2.4, 1.0, 1.4, 0xb06a3a, ox, 0, 0.8); var ov = [];
        for (i = 0; i < 12; i++) { var a = i / 12 * PI, b2 = (i + 1) / 12 * PI; ov.push(ox + Math.cos(a) * 1.2, 1.0 + Math.sin(a) * 1.1, 1.52, ox + Math.cos(b2) * 1.2, 1.0 + Math.sin(b2) * 1.1, 1.52); ov.push(ox + Math.cos(a) * 0.6, 1.0 + Math.sin(a) * 0.55, 1.53, ox + Math.cos(b2) * 0.6, 1.0 + Math.sin(b2) * 0.55, 1.53); }
        for (y = 1.2; y < 2.0; y += 0.25) ov.push(ox - 1.1, y, 1.52, ox + 1.1, y, 1.52);
        ov.push(ox, 2.1, 1.2, ox, 3.5, 1.2, ox - 0.3, 2.1, 1.2, ox - 0.3, 3.5, 1.2, ox + 0.3, 2.1, 1.2, ox + 0.3, 3.5, 1.2); lines(ov, 0xb06a3a);
}
function model4(ctx){const {rect,lines}=ctx;var i;
      var mb = []; rect(mb, 5.4, 1.6, 8.6, 2.75, 0.05); for (i = 0; i < 5; i++) mb.push(5.6, 1.75 + i * 0.2, 0.06, 7.6, 1.75 + i * 0.2, 0.06, 8.0, 1.75 + i * 0.2, 0.06, 8.4, 1.75 + i * 0.2, 0.06); lines(mb, 0xe8e8f0);
}
function model5(ctx,t2){const {cyl,lines}=ctx;var i;
        cyl(0.08, 0.08, 0.72, 6, 0xb0b0d0, t2[0], 0, t2[1]); cyl(0.7, 0.7, 0.05, 14, 0xff2b2b, t2[0], 0.72, t2[1]);
        var ck = []; for (i = -2; i <= 2; i++) ck.push(t2[0] + i * 0.25, 0.78, t2[1] - 0.6, t2[0] + i * 0.25, 0.78, t2[1] + 0.6, t2[0] - 0.6, 0.78, t2[1] + i * 0.25, t2[0] + 0.6, 0.78, t2[1] + i * 0.25); lines(ck, 0xe8e8f0);
        [[1.0, 0], [-1.0, 0]].forEach(function (o) { cyl(0.22, 0.22, 0.05, 8, 0x39ff7a, t2[0] + o[0], 0.45, t2[1]); cyl(0.04, 0.04, 0.45, 4, 0xb0b0d0, t2[0] + o[0], 0, t2[1]); });
}
function model6(ctx){const {rectZ,lines}=ctx;var i;
      var db = []; rectZ(db, 13.95, 1.2, 2.2, 3.6, 5.6); for (i = 0; i < 4; i++) rectZ(db, 13.94, 1.35, 1.75 + (i % 2) * 0.2, 3.8 + i * 0.45, 4.15 + i * 0.45); lines(db, 0xffe03a);
}
function model7(ctx,b){const {rectXZ,lines}=ctx;
        var floor0=[], floor1=[], wall=[];
        for (var x=0;x<16;x++) for(var z=0;z<15;z++) rectXZ((x+z)%2 ? floor0 : floor1,x,z,x+1,z+1,0.012);
        lines(floor0, 0x352749); lines(floor1, parseInt(b.color.slice(1),16));
        for(var y=0.45;y<4;y+=0.65) wall.push(0,y,0,16,y,0,0,y,15,16,y,15,0,y,0,0,y,15,16,y,0,16,y,15);
        lines(wall, parseInt(b.color.slice(1),16));
}
function model8(ctx,sideX,zz,j){const {bx,label,PI}=ctx;
          bx(1.05,0.92,3.8, 0x734b56, sideX, 0, zz);
          label('LANE '+(j+1), '#ffffff', 1.4, 0.35, sideX, 1.74, zz, false, false).rotation.y = PI / 2;
}
function model9(ctx){const {bx}=ctx;
      bx(0.62, 1.25, 0.53, 0x2566ac, 94.5, 0, 112.6);
      bx(0.42, 0.07, 0.07, 0xffffff, 94.5, 1.04, 112.94);
}
function model10(ctx){const {rectXZ,lines}=ctx;
      var f=[],g=[],w=[];
      for (var xx=0;xx<14;xx+=1) for (var zz=0;zz<11;zz+=1) {
        rectXZ(((xx+zz)%2)?f:g,xx,zz,xx+1,zz+1,0.012);
      }
      lines(f,0xd8e5ff); lines(g,0x245d9a);
      for (var y=0.5;y<4;y+=0.7) {
        w.push(0,y,0,14,y,0,0,y,11,14,y,11,0,y,0,0,y,11,14,y,0,14,y,11);
      }
      lines(w,0x4fc3f7);
}
function model11(ctx){const {bx}=ctx;
      for (var x=2;x<=12;x+=2) for (var j=0;j<3;j++) {
        bx(1.3,0.9,0.4,0x32629b,x,0.7+j*0.96,0.62);
        bx(0.8,0.12,0.07,0xffe03a,x,1.0+j*0.96,0.83);
      }
}
function model12(ctx){const {bx,label}=ctx;
      bx(1.5,1.1,1.1,0x4fc3f7,2.0,0,7.4);
      label('MAIL SORTING', '#b9f6ff',4.0,0.48,3.4,2.15,8.0,true,false);
}
function model13(ctx){const {rect,lines,label}=ctx;
      var q=[];rect(q,6.0,0,8.0,2.3,10.88);lines(q,0xffffff);
      label('EXIT', '#ff5b69', 1.1,0.38,7,2.6,10.8,true,false);
}
const factories=Object.freeze({"pizza-interior-shell":model0,"pizza-register":model1,"pizza-box-stack":model2,"pizza-brick-oven":model3,"pizza-menu-board":model4,"pizza-table-and-stools":model5,"pizza-delivery-board":model6,"bar-interior-shell":model7,"bar-game-lane":model8,"postal-blue-letterbox":model9,"postal-interior-shell":model10,"postal-sorting-cubbies":model11,"postal-sorting-table":model12,"postal-exit-frame":model13});const counts=Object.create(null);const api=Object.freeze({create(id,ctx,args){if(!Object.prototype.hasOwnProperty.call(factories,id))throw Error('unknown commercial model '+id);const result=factories[id](ctx,...args);counts[id]=(counts[id]||0)+1;return result;},counts(){return {...counts};}});if(typeof module==='object'&&module.exports)module.exports=api;else root.ConveyorCommercialModels=api;})(globalThis);
