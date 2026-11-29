(function(root){
  'use strict';
  function bind(host){
    const {bx,cyl,cone,circ,rect,PI,TAU}=host;
  function hydrant(B, x, z) {
    cyl(0.17, 0.19, 0.56, 8, 0xff2b2b, x, 0, z);
    cyl(0.22, 0.22, 0.10, 8, 0xd42030, x, 0.52, z);
    bx(0.58, 0.16, 0.18, 0xff2b2b, x, 0.34, z);
    cyl(0.13, 0.13, 0.10, 8, 0xffe03a, x, 0.60, z);
    var p = B.p(0xffe03a); circ(p, x, 0.69, z, 0.09, 8, 'xz');
  }
  function trashCan(B, x, z) {
    cyl(0.26, 0.23, 0.83, 10, 0x247a55, x, 0, z);
    cyl(0.31, 0.31, 0.10, 10, 0x55c25a, x, 0.82, z);
    var p = B.p(0xe8f0ff);
    for (var i = 0; i < 7; i++) { var a = i / 7 * TAU; p.push(x + Math.cos(a) * 0.265, 0.18, z + Math.sin(a) * 0.265, x + Math.cos(a) * 0.265, 0.72, z + Math.sin(a) * 0.265); }
  }
  function bench(B, x, z, ax) {
    // Two solid wooden slats, backrest and four dark metal legs.
    if (ax) {
      bx(1.85, 0.12, 0.52, 0xb07a4a, x, 0.47, z);
      bx(1.85, 0.55, 0.12, 0x8b5736, x, 0.59, z - 0.29);
      [-0.72, 0.72].forEach(function (o) { bx(0.10, 0.45, 0.10, 0x8a8aa6, x + o, 0.02, z - 0.19); bx(0.10, 0.45, 0.10, 0x8a8aa6, x + o, 0.02, z + 0.19); });
      var p = B.p(0xe8c08a); for (var i = -1; i <= 1; i++) p.push(x - 0.85, 0.60, z + i * 0.14, x + 0.85, 0.60, z + i * 0.14);
    } else {
      bx(0.52, 0.12, 1.85, 0xb07a4a, x, 0.47, z);
      bx(0.12, 0.55, 1.85, 0x8b5736, x - 0.29, 0.59, z);
      [-0.72, 0.72].forEach(function (o) { bx(0.10, 0.45, 0.10, 0x8a8aa6, x - 0.19, 0.02, z + o); bx(0.10, 0.45, 0.10, 0x8a8aa6, x + 0.19, 0.02, z + o); });
      var p = B.p(0xe8c08a); for (var i = -1; i <= 1; i++) p.push(x + i * 0.14, 0.60, z - 0.85, x + i * 0.14, 0.60, z + 0.85);
    }
  }
  function mailbox(B, x, z) {
    // US street mailbox with an arched top, front deposit slot, and narrow legs.
    bx(0.47, 0.57, 0.50, 0x2256bd, x, 0.37, z);
    bx(0.47, 0.13, 0.50, 0x3b6bff, x, 0.94, z);
    bx(0.34, 0.09, 0.11, 0x07152b, x, 0.80, z + 0.255);
    bx(0.09, 0.38, 0.09, 0x3a4a66, x - 0.14, 0, z);
    bx(0.09, 0.38, 0.09, 0x3a4a66, x + 0.14, 0, z);
    var p = B.p(0xb9f6ff);
    rect(p, x - 0.17, 0.63, x + 0.17, 0.82, z + 0.263);
    for (var i = 0; i < 6; i++) { var a = i / 6 * PI, b = (i + 1) / 6 * PI; p.push(x - Math.cos(a) * 0.23, 1.04 + Math.sin(a) * 0.10, z + 0.25, x - Math.cos(b) * 0.23, 1.04 + Math.sin(b) * 0.10, z + 0.25); }
  }
  function newsBox(B, x, z, col) {
    bx(0.52, 0.76, 0.46, col, x, 0.26, z);
    bx(0.53, 0.12, 0.48, col, x, 0.99, z);
    bx(0.09, 0.23, 0.09, 0x8a8aa6, x, 0.02, z);
    bx(0.35, 0.30, 0.025, 0x0b182a, x, 0.57, z + 0.242);
    var p = B.p(0xe8f0ff); rect(p, x - 0.18, 0.57, x + 0.18, 0.90, z + 0.258);
    p.push(x - 0.13, 0.78, z + 0.265, x + 0.12, 0.78, z + 0.265);
  }
  function meter(B, x, z) {
    cyl(0.045, 0.045, 1.15, 6, 0x8a8aa6, x, 0, z);
    bx(0.22, 0.30, 0.16, 0xb0b0d0, x, 1.11, z);
    bx(0.13, 0.11, 0.026, 0x0b182a, x, 1.22, z + 0.087);
    var p = B.p(0xffe03a); circ(p, x, 1.27, z + 0.10, 0.038, 8);
  }
  function bikeRack(B, x, z, n) {
    var p = B.p(0x2ee6d3);
    for (var k = 0; k < n; k++) for (var i = 0; i < 8; i++) { var a = i / 8 * PI, b = (i + 1) / 8 * PI, xx = x + k * 0.7; p.push(xx, Math.sin(a) * 0.8, z - Math.cos(a) * 0.4, xx, Math.sin(b) * 0.8, z - Math.cos(b) * 0.4); }
    // The hoops remain thin metal rails. They are not solid panels.
  }
  function cone3(B, x, z) {
    cone(0.20, 0.70, 0xff8a3d, x, 0, z);
    bx(0.55, 0.08, 0.55, 0xb0b0d0, x, 0, z);
    var p = B.p(0xfff4c0); circ(p, x, 0.40, z, 0.11, 8, 'xz');
  }
  function phoneBooth(B, x, z) {
    // Solid pillars, roof, side kickplates, dark handset; front left open.
    bx(1.05, 0.16, 1.05, 0x4fc3f7, x, 2.16, z);
    bx(1.05, 0.15, 1.05, 0x3a4a66, x, 0, z);
    [-0.45, 0.45].forEach(function (o) {
      [-0.45, 0.45].forEach(function (q) { bx(0.10, 2.12, 0.10, 0x4fc3f7, x + o, 0.08, z + q); });
    });
    bx(0.92, 0.67, 0.07, 0x274a77, x, 0.12, z - 0.47);
    bx(0.52, 0.42, 0.10, 0xffe03a, x, 1.26, z - 0.46);
    bx(0.18, 0.38, 0.12, 0x0b182a, x + 0.26, 0.93, z - 0.44);
    var p = B.p(0xe8f0ff); rect(p, x - 0.30, 1.95, x + 0.30, 2.2, z + 0.52);
  }
    const factories=Object.freeze({
    "city1-detail-hydrant": hydrant,
    "city1-detail-trash-can": trashCan,
    "city1-detail-bench-horizontal": bench,
    "city1-detail-bench-vertical": bench,
    "city1-detail-mailbox": mailbox,
    "city1-detail-newsbox": newsBox,
    "city1-detail-parking-meter": meter,
    "city1-detail-three-bike-rack": bikeRack,
    "city1-detail-traffic-cone": cone3,
    "city1-detail-phone-booth": phoneBooth
    });
    const instances=[];
    return Object.freeze({place(id,B,x,z,...params){
      if(!Object.prototype.hasOwnProperty.call(factories,id))throw Error('unknown street model '+id);
      const result=factories[id](B,x,z,...params);
      instances.push({modelId:id,modelVersion:'0.1.0',scene:host.sceneName(),position:{x,y:0,z},parameters:params.slice()});
      return result;
    },snapshot(){return instances.map(i=>({...i,position:{...i.position},parameters:i.parameters.slice()}));}});
  }
  const api=Object.freeze({bind});
  if(typeof module==='object'&&module.exports)module.exports=api;else root.ConveyorStreetModels=api;
})(typeof globalThis==='object'?globalThis:this);
