/* Conveyor Club world-site registry, contract v1 (Segment 03).
 * Plugin scripts register sites before or after the city is first built.
 * Only explicit local scripts are loaded; this module never evaluates external code.
 * Legacy builders are adapter-only and will be extracted during S04–S07.
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.ConveyorWorldContent = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  var SITE_ID = /^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)*$/;
  var semver = /^\d+\.\d+\.\d+$/;
  function finite(n) { return typeof n === 'number' && Number.isFinite(n); }
  function rect(value) {
    if (!value || !['x0', 'x1', 'z0', 'z1'].every(function (k) { return finite(value[k]); }) ||
      value.x0 >= value.x1 || value.z0 >= value.z1) throw new Error('Invalid world rectangle');
  }
  function remove(arr, value) { var n = arr.indexOf(value); if (n !== -1) arr.splice(n, 1); }
  function createRegistry() {
    var entries = Object.create(null);
    var active = Object.create(null);
    var city = null, host = null, mounting = false;
    function checkId(id) { if (typeof id !== 'string' || !SITE_ID.test(id)) throw new Error('Invalid site ID: ' + id); }
    function siteEntries() { return Object.keys(entries).map(function (k) { return entries[k]; }).sort(function (a, b) {
      return a.order - b.order || a.id.localeCompare(b.id);
    }); }
    function scopeFor(spec) {
      var undo = [], alive = true;
      function track(arr, value) { arr.push(value); undo.push(function () { remove(arr, value); }); return value; }
      var world = Object.freeze({
        addInteraction: function (value) {
          rect(value);
          if (typeof value.act !== 'function' || typeof value.text !== 'string') throw new Error('Interaction requires text and action');
          // Do not mutate caller's object. Each site owns its own world records.
          return track(city.interacts, { x0: value.x0, x1: value.x1, z0: value.z0, z1: value.z1, text: value.text,
            act: function () { if (alive) return value.act(); } });
        },
        addTrigger: function (value) {
          rect(value);
          if (typeof value.go !== 'function') throw new Error('Trigger requires go()');
          return track(city.triggers, { x0: value.x0, x1: value.x1, z0: value.z0, z1: value.z1,
            go: function () { if (alive) return value.go(); } });
        },
        addCollision: function (value) {
          rect(value);
          return track(city.solids, [value.x0, value.x1, value.z0, value.z1]);
        },
        addObject: function (obj) {
          if (!obj || typeof city.scene.add !== 'function' || typeof city.scene.remove !== 'function' || obj.parent) throw new Error('Invalid or already attached scene object');
          city.scene.add(obj); undo.push(function () { city.scene.remove(obj); }); return obj;
        },
        notify: function (message, seconds) {
          if (host && typeof host.notify === 'function') host.notify(String(message), seconds);
        }
      });
      var ctx = Object.freeze({ id: spec.id, world: world,
        // Adapter escape hatch only for legacy sites. Not available to new plugins.
        legacyCity: spec.legacy ? city : undefined });
      function cleanup() { alive = false; for (var i = undo.length - 1; i >= 0; i--) undo[i](); undo.length = 0; }
      return { context: ctx, cleanup: cleanup };
    }
    function mount(spec) {
      if (active[spec.id]) return;
      if (!city) throw new Error('City is not attached');
      var scope = scopeFor(spec), teardown;
      try {
        var result = spec.mount(scope.context);
        if (result != null && (typeof result !== 'object' || (result.stop != null && typeof result.stop !== 'function'))) throw new Error('Invalid site mount result');
        teardown = result && result.stop;
      } catch (e) { scope.cleanup(); throw e; }
      active[spec.id] = { cleanup: scope.cleanup, stop: teardown, legacy: !!spec.legacy };
    }
    function register(site) {
      if (!site || typeof site !== 'object') throw new Error('Site definition required');
      checkId(site.id);
      if (entries[site.id]) throw new Error('Site already registered: ' + site.id);
      if (!semver.test(site.version) || typeof site.mount !== 'function') throw new Error('Site version and mount() required');
      var order = site.order == null ? 50 : site.order;
      if (!finite(order) || order < -100 || order > 100) throw new Error('Invalid site order');
      var spec = Object.freeze({id: site.id, version: site.version, order: order, mount: site.mount, legacy: false});
      entries[spec.id] = spec;
      if (city) { try { mount(spec); } catch(e) { delete entries[spec.id]; throw e; } }
      return spec.id;
    }
    function registerLegacy(id, order, builder) {
      checkId(id);
      if (entries[id]) throw new Error('Site already registered: ' + id);
      if (typeof builder !== 'function' || !finite(order)) throw new Error('Invalid legacy adapter');
      entries[id] = Object.freeze({id: id, version: '0.0.0', order: order,
        legacy: true, mount: function (ctx) { builder(ctx.legacyCity); }});
      // Existing builder may mutate city directly and is not reversible.
      if (city) { try { mount(entries[id]); } catch(e) { delete entries[id]; throw e; } }
      return id;
    }
    function attach(level, callbacks) {
      if (mounting) throw new Error('Reentrant world attach');
      if (city && city !== level) throw new Error('World registry already attached to another city');
      if (city === level) return status();
      if (!level || !Array.isArray(level.interacts) || !Array.isArray(level.triggers) ||
        !Array.isArray(level.solids) || !level.scene || typeof level.scene.add !== 'function') throw new Error('Invalid city host');
      city = level; host = callbacks || null; mounting = true;
      try { siteEntries().forEach(mount); }
      catch (e) {
        // Native sites are reversibly rolled back. Legacy builders may leave
        // world geometry behind and require a fresh scene before retrying.
        Object.keys(active).reverse().forEach(function (id) { if (!active[id].legacy) unload(id); });
        city = null; host = null;
        throw e;
      } finally { mounting = false; }
      return status();
    }
    function unload(id) {
      checkId(id);
      if (!active[id]) return false;
      var state = active[id];
      if (state.legacy) throw new Error('Legacy world site cannot be unloaded independently: ' + id);
      try { if (state.stop) state.stop(); }
      finally { state.cleanup(); delete active[id]; }
      return true;
    }
    function unregister(id) {
      checkId(id);
      if (!entries[id]) return false;
      if (entries[id].legacy) throw new Error('Legacy world site cannot be removed independently: ' + id);
      unload(id); delete entries[id]; return true;
    }
    function status() {
      return siteEntries().map(function(s) {return {id:s.id,version:s.version,order:s.order,active:!!active[s.id],legacy:s.legacy};});
    }
    return Object.freeze({ register:register, registerLegacy:registerLegacy, attach:attach,
      unload:unload, unregister:unregister, status:status });
  }
  var current = createRegistry();
  return Object.freeze({ API_MAJOR:1,createRegistry:createRegistry,
    register:current.register,registerLegacy:current.registerLegacy,attach:current.attach,
    unload:current.unload,unregister:current.unregister,status:current.status });
});
