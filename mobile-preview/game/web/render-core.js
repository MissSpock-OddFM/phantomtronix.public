/* Conveyor Club render-core v1 — renderer, camera, resize and pixel-look pipeline.
 * The game controls camera pose, world materials and scene composition.
 * This module owns the GPU renderer and its optional pixel postpass.
 * Browser global: ConveyorRenderCore, CommonJS export for isolated tests.
 */
(function(root, factory){
  'use strict';
  var api=factory();
  if(typeof module==='object' && module.exports) module.exports=api;
  if(root) root.ConveyorRenderCore=api;
})(typeof globalThis==='object'?globalThis:this,function(){
  'use strict';
  function create(host){
    if(!host || !host.THREE || !host.document || !host.document.body || !host.document.body.appendChild)
      throw new Error('Render core requires THREE and document');
    var THREE=host.THREE, document=host.document;
  // ---------- renderer ----------
  var camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.05, 120);
  camera.rotation.order = 'YXZ';
  var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setClearColor(0x000000, 1);
  function applySize() {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(innerWidth, innerHeight, false);
    renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  }
  applySize(); document.body.appendChild(renderer.domElement);
  var canvas = renderer.domElement;


  // ---------- 8-bit: the scene is drawn small, scaled up to hard pixels, snapped to a 5-level palette and ordered-dithered ----------
  var pixRT = null, pixScene = null, pixCam = null, pixMat = null, pixW = 0, pixH = 0;
  function pixBlock() { return Math.max(2, Math.min(5, Math.round(Math.min(innerWidth, innerHeight) / 200))); }
  function ensurePix() {
    var b = pixBlock(), w = Math.max(64, Math.ceil(innerWidth / b)), h = Math.max(64, Math.ceil(innerHeight / b));
    if (!pixRT) {
      pixRT = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true });
      pixCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      pixMat = new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: pixRT.texture }, uRes: { value: new THREE.Vector2(w, h) } }, depthTest: false, depthWrite: false,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: 'uniform sampler2D tDiffuse; uniform vec2 uRes; varying vec2 vUv;\n' +
          'float b2(vec2 a){ a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }\n' +
          'float b4(vec2 a){ return b2(0.5 * a) * 0.25 + b2(a); }\n' +
          'void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; float d = b4(vUv * uRes) - 0.47; c = clamp(c + d * 0.15, 0.0, 1.0); c = floor(c * 4.0 + 0.5) / 4.0; gl_FragColor = vec4(c, 1.0); }' });
      pixScene = new THREE.Scene(); pixScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), pixMat));
    }
    if (w !== pixW || h !== pixH) { pixW = w; pixH = h; pixRT.setSize(w, h); pixMat.uniforms.uRes.value.set(w, h); }
  }
  function draw(sc, pixel) {
    if (!pixel) { renderer.render(sc, camera); return; }
    ensurePix(); renderer.setRenderTarget(pixRT); renderer.render(sc, camera); renderer.setRenderTarget(null); renderer.render(pixScene, pixCam);
  }

    var disposed=false;
    function resize(){ if(disposed) return false; applySize(); return true; }
    function render(sc, pixel){
      if(disposed) throw new Error('Renderer disposed');
      if(!sc) throw new Error('Scene required');
      draw(sc, !!pixel);
    }
    function dispose(){
      if(disposed) return false;
      disposed=true;
      if(pixRT && pixRT.dispose) pixRT.dispose();
      if(pixMat && pixMat.dispose) pixMat.dispose();
      if(renderer && renderer.dispose) renderer.dispose();
      if(renderer && renderer.domElement && renderer.domElement.parentNode)
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      return true;
    }
    return Object.freeze({api:1,camera:camera,renderer:renderer,canvas:canvas,resize:resize,render:render,dispose:dispose,isDisposed:function(){return disposed;}});
  }
  return Object.freeze({API_MAJOR:1,create:create});
});
