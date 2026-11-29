/* Conveyor Club module registry, API v1. Segment S01: additive, no jobs migrated yet.
 * Browser global: window.ConveyorModules. Node: require('./module-core.js').
 * Never load scripts or execute remote content. Modules are explicitly registered.
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.ConveyorModules = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  var API_MAJOR = 1;
  var ID = /^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)*$/;
  var has = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };

  function createRegistry() {
    var catalog = Object.create(null);
    var running = Object.create(null);
    var services = Object.create(null);
    var listeners = Object.create(null);

    function validateId(id) {
      if (typeof id !== 'string' || !ID.test(id)) throw new Error('Invalid module or service id: ' + id);
    }
    function register(spec) {
      if (!spec || typeof spec !== 'object') throw new Error('Module definition is required');
      validateId(spec.id);
      if (has(catalog, spec.id)) throw new Error('Module already registered: ' + spec.id);
      if (spec.api !== API_MAJOR) throw new Error('Incompatible module API: ' + spec.id);
      if (typeof spec.version !== 'string' || !/^\d+\.\d+\.\d+$/.test(spec.version)) throw new Error('Invalid version: ' + spec.id);
      if (typeof spec.start !== 'function') throw new Error('Missing start function: ' + spec.id);
      var deps = spec.dependencies == null ? [] : spec.dependencies;
      if (!Array.isArray(deps)) throw new Error('Invalid dependencies: ' + spec.id);
      var seen = Object.create(null);
      deps.forEach(function (dep) {
        validateId(dep);
        if (dep === spec.id || seen[dep]) throw new Error('Duplicate or self dependency: ' + spec.id);
        seen[dep] = true;
      });
      catalog[spec.id] = Object.freeze({
        id: spec.id, api: API_MAJOR, version: spec.version,
        dependencies: Object.freeze(deps.slice()), start: spec.start
      });
      return spec.id;
    }
    function provide(name, value) {
      validateId(name);
      if (has(services, name)) throw new Error('Service already provided: ' + name);
      services[name] = value;
    }
    function service(name) {
      validateId(name);
      if (!has(services, name)) throw new Error('Missing service: ' + name);
      return services[name];
    }
    function on(topic, handler) {
      validateId(topic);
      if (typeof handler !== 'function') throw new Error('Event handler required: ' + topic);
      if (!has(listeners, topic)) listeners[topic] = [];
      var arr = listeners[topic];
      arr.push(handler);
      var removed = false;
      return function unsubscribe() {
        if (removed) return;
        removed = true;
        var index = arr.indexOf(handler);
        if (index !== -1) arr.splice(index, 1);
      };
    }
    function emit(topic, payload) {
      validateId(topic);
      var arr = has(listeners, topic) ? listeners[topic].slice() : [];
      arr.forEach(function (handler) { handler(payload); });
      return arr.length;
    }
    function deactivate(id, rollback) {
      var state = running[id];
      if (!state) return false;
      if (!rollback) {
        Object.keys(running).forEach(function (other) {
          if (other !== id && catalog[other].dependencies.indexOf(id) !== -1) {
            throw new Error('Cannot stop ' + id + '; active dependent: ' + other);
          }
        });
      }
      try {
        if (state.stop) state.stop();
      } finally {
        state.unsubscribers.forEach(function (off) { off(); });
        delete running[id];
      }
      return true;
    }
    function activate(id, ancestry, activatedHere) {
      if (has(running, id)) return;
      if (!has(catalog, id)) throw new Error('Missing module: ' + id);
      if (ancestry.indexOf(id) !== -1) throw new Error('Dependency cycle: ' + ancestry.concat(id).join(' -> '));
      var def = catalog[id];
      var path = ancestry.concat(id);
      def.dependencies.forEach(function (dep) { activate(dep, path, activatedHere); });
      var unsubscribers = [];
      var context = Object.freeze({
        id: id,
        services: Object.freeze({ get: service }),
        events: Object.freeze({
          on: function (topic, handler) {
            var off = on(topic, handler);
            unsubscribers.push(off);
            return off;
          },
          emit: emit
        })
      });
      var result;
      try { result = def.start(context); }
      catch (e) {
        unsubscribers.forEach(function (off) { off(); });
        throw e;
      }
      if (result != null && (typeof result !== 'object' || (result.stop != null && typeof result.stop !== 'function'))) {
        unsubscribers.forEach(function (off) { off(); });
        throw new Error('Invalid module start result: ' + id);
      }
      running[id] = { stop: result && result.stop, unsubscribers: unsubscribers };
      activatedHere.push(id);
    }
    function start(id) {
      var activatedHere = [];
      try { activate(id, [], activatedHere); }
      catch (error) {
        activatedHere.reverse().forEach(function (name) {
          try { deactivate(name, true); } catch (_) { /* retain original failure */ }
        });
        throw error;
      }
      return true;
    }
    function stop(id) {
      validateId(id);
      return deactivate(id, false);
    }
    function status() {
      return Object.keys(catalog).sort().map(function (id) {
        return { id: id, version: catalog[id].version,
          dependencies: catalog[id].dependencies.slice(), active: has(running, id) };
      });
    }
    return Object.freeze({ register: register, provide: provide, service: service,
      on: on, emit: emit, start: start, stop: stop, status: status });
  }
  var defaultRegistry = createRegistry();
  return Object.freeze({ API_MAJOR: API_MAJOR, createRegistry: createRegistry,
    register: defaultRegistry.register, provide: defaultRegistry.provide,
    service: defaultRegistry.service, on: defaultRegistry.on, emit: defaultRegistry.emit,
    start: defaultRegistry.start, stop: defaultRegistry.stop, status: defaultRegistry.status });
});
