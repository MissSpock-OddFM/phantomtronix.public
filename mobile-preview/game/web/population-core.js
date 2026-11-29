/* Conveyor Club: fixed persistent population registry, API major 1.
 * Identity and time/location policy only. Scene objects are owned by the game host.
 * No network, LLM calls, procedural named residents, or changes to old save keys.
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.ConveyorPopulationCore = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  var KEY = 'ccv-residents-v1';
  var COUNTS = Object.freeze({human:78,bot:58,service:2,monster:6,stranger:16});
  var KINDS = Object.keys(COUNTS);
  function hourOf(n) {
    if (typeof n !== 'number' || !Number.isFinite(n)) throw new Error('Finite game hour required');
    return ((n % 24) + 24) % 24;
  }
  function night(h) { h = hourOf(h); return h >= 19 || h < 6; }
  function create(options) {
    options = options || {};
    var store = options.storage || null;
    var all = [], byId = Object.create(null), memories = Object.create(null);
    KINDS.forEach(function(kind) {
      for (var i = 0; i < COUNTS[kind]; i++) {
        var id = kind + '-' + String(i + 1).padStart(3, '0');
        var r = Object.freeze({
          id:id, kind:kind, slot:i, persistent:kind !== 'stranger',
          home:kind === 'human' ? 'city-home' : kind === 'bot' || kind === 'service' ? 'edsel-plant' :
            kind === 'monster' ? 'monster-home' : 'offstage',
          displayName:null /* human-authored character names are assigned later */
        });
        all.push(r); byId[id] = r;
      }
    });
    function copy(r) { if (!r) return null; var o=Object.assign({},r);
      if (r.kind==='human') o.homeAddress=homeMap[r.id] || null;
      return o; }
    function get(id) { return copy(byId[id]); }
    function list(kind) {
      if (kind != null && KINDS.indexOf(kind) === -1) throw new Error('Unknown category');
      return all.filter(function(r) { return !kind || r.kind === kind; }).map(copy);
    }
    function location(id, h) {
      var r = byId[id];
      if (!r) throw new Error('Unknown resident ID');
      h = hourOf(h);
      if (r.kind === 'human') return h >= 6 && h < 23 ? 'city' : 'city-home';
      if (r.kind === 'stranger') return h >= 7 && h < 23 ? 'city' : 'offstage';
      if (r.kind === 'monster') return night(h) ? 'graveyard' : 'monster-home';
      if (r.kind === 'service') return h >= 8 && h < 20 ? 'edsel-yard' : 'edsel-plant';
      // Three staggered shifts. All ordinary bots stay within the club/Edsel district.
      var phase = (h + (r.slot % 3) * 8) % 24;
      return phase < 9 ? 'club' : phase < 13 ? 'club-lot' :
        phase < 18 ? 'edsel-yard' : 'edsel-plant';
    }
    function allowed(id, zone) {
      var r = byId[id];
      if (!r) throw new Error('Unknown resident ID');
      if (typeof zone !== 'string') return false;
      if (r.kind === 'bot') return ['club','club-lot','edsel-yard','edsel-plant'].indexOf(zone) !== -1;
      if (r.kind === 'service') return ['club','club-lot','edsel-yard','edsel-plant'].indexOf(zone) !== -1;
      if (r.kind === 'monster') return ['graveyard','monster-home'].indexOf(zone) !== -1;
      if (r.kind === 'human') return ['city','city-home'].indexOf(zone) !== -1;
      return ['city','offstage'].indexOf(zone) !== -1;
    }
    function select(zone, h, capacity, kind) {
      if (!Number.isInteger(capacity) || capacity < 0 || capacity > 160) throw new Error('Invalid capacity');
      h = hourOf(h);
      if (kind != null && KINDS.indexOf(kind) === -1) throw new Error('Unknown category');
      if (zone === 'club') capacity = Math.min(20, capacity);
      var candidates = all.filter(function(r) { return (!kind || r.kind === kind) && location(r.id,h) === zone; });
      if (!candidates.length) return [];
      // Rotate view windows by game hour without ever creating or deleting an identity.
      var start = Math.floor(h) % candidates.length, result = [];
      for (var i = 0; i < Math.min(capacity,candidates.length); i++) result.push(copy(candidates[(start + i) % candidates.length]));
      return result;
    }
    try {
      if (store && typeof store.getItem === 'function') {
        var saved = JSON.parse(store.getItem(KEY) || 'null');
        if (saved && saved.schema === 1 && saved.memories && typeof saved.memories === 'object') {
          Object.keys(saved.memories).forEach(function(id) {
            var r = byId[id], m = saved.memories[id];
            if (!r || !r.persistent || !m || !Number.isInteger(m.meets) || m.meets < 0 ||
              !Array.isArray(m.notes)) return;
            memories[id] = {meets:Math.min(m.meets,1000000),
              notes:m.notes.filter(function(n) {return typeof n === 'string';}).slice(-8).map(function(n){return n.slice(0,160);})};
          });
        }
      }
    } catch (ignored) { /* broken or unavailable storage cannot break game boot */ }
    function memory(id) {
      var r = byId[id]; if (!r) throw new Error('Unknown resident ID');
      var m = memories[id] || {meets:0,notes:[]};
      return {id:id, meets:m.meets, notes:m.notes.slice()};
    }
    function remember(id, note) {
      var r = byId[id];
      if (!r) throw new Error('Unknown resident ID');
      if (!r.persistent) return false; // generic stranger slots are not relationship dossiers
      if (note != null && typeof note !== 'string') throw new Error('Note must be text');
      var m = memories[id] || {meets:0,notes:[]};
      m.meets = Math.min(1000000,m.meets+1);
      if (note && note.trim()) m.notes.push(note.trim().slice(0,160));
      m.notes = m.notes.slice(-8);
      memories[id] = m;
      try { if (store && typeof store.setItem === 'function') store.setItem(KEY,JSON.stringify({schema:1,memories:memories})); }
      catch (ignored) { /* game remains usable with storage locked */ }
      return true;
    }

    // R029: Bind real city house addresses to human identities; houses are
    // selected from the existing numbered-address registry, never invented.
    // A distinct save namespace preserves those assignments across reloads.
    var homeMap = Object.create(null), homeRecords = [], homeStatus = 'UNASSIGNED';
    var HOME_KEY = 'ccv-resident-homes-v1';
    function homeCatalog(addresses) {
      if (!Array.isArray(addresses)) return null;
      var seen = Object.create(null), homes = [];
      for (var i = 0; i < addresses.length; i++) {
        var a = addresses[i];
        if (!a || !a.b || a.b.house !== true) continue;
        if (typeof a.label !== 'string' || !a.label || seen[a.label] ||
            typeof a.num !== 'number' || !Number.isFinite(a.num) ||
            typeof a.street !== 'string' || !a.street ||
            !Array.isArray(a.door) || a.door.length !== 2 ||
            !a.door.every(function(n){ return typeof n === 'number' && Number.isFinite(n); })) return null;
        seen[a.label] = true;
        homes.push({label:a.label,number:a.num,street:a.street,door:a.door.slice()});
      }
      // The current Big City contains 24 explicitly modelled houses and 44
      // other addressed properties. Fail closed on unforeseen geography changes.
      if (homes.length !== 24) return null;
      homes.sort(function(a,b){return a.street.localeCompare(b.street)||a.number-b.number||a.label.localeCompare(b.label);});
      return homes;
    }
    function validHouseMap(map, labels) {
      if (!map || typeof map !== 'object' || Array.isArray(map)) return false;
      var ids = Object.keys(map), occupation = Object.create(null), allowed = Object.create(null);
      labels.forEach(function(label){allowed[label]=true;occupation[label]=0;});
      if (ids.length !== COUNTS.human) return false;
      for (var i = 0; i < COUNTS.human; i++) {
        var id = 'human-' + String(i+1).padStart(3,'0'), label = map[id];
        if (typeof label !== 'string' || !Object.prototype.hasOwnProperty.call(allowed,label)) return false;
        occupation[label]++;
      }
      if (labels.some(function(label){return occupation[label] < 3 || occupation[label] > 4;})) return false;
      return labels.filter(function(label){return occupation[label]===4;}).length === 6;
    }
    function assignHomes(cityAddresses) {
      var catalog = homeCatalog(cityAddresses);
      if (!catalog) {homeStatus='INVALID_CITY_HOUSES';return {ok:false,status:homeStatus};}
      var labels=catalog.map(function(a){return a.label;});
      var map = Object.create(null), previous = null, raw = null, readError = false;
      if (store && typeof store.getItem==='function') {
        try {raw = store.getItem(HOME_KEY);} catch (ignored) {readError=true;}
      }
      if (raw !== null && raw !== undefined && raw !== '') {
        try {previous=JSON.parse(raw);} catch(ignored) {homeStatus='CORRUPT_HOUSING_SAVE';return {ok:false,status:homeStatus};}
        if (!previous || previous.schema !== 1 || !Array.isArray(previous.houseLabels) ||
            previous.houseLabels.length !== labels.length ||
            previous.houseLabels.some(function(label,i){return label!==labels[i];}) ||
            !validHouseMap(previous.homes,labels)) {
          homeStatus='HOUSING_MIGRATION_REQUIRED';
          return {ok:false,status:homeStatus};
        }
        for (var ri=0;ri<COUNTS.human;ri++) {
          var id0='human-'+String(ri+1).padStart(3,'0');map[id0]=previous.homes[id0];
        }
        homeStatus='RESTORED';
      } else {
        // 3 residents in each of 24 homes, plus 1 extra in every fourth home.
        // No household is implied to be related: relationships come later.
        var cursor=1;
        for (var i=0;i<labels.length;i++) for(var j=0;j<3;j++) {
          map['human-'+String(cursor++).padStart(3,'0')]=labels[i];
        }
        for (var extra=0;extra<6;extra++) {
          map['human-'+String(cursor++).padStart(3,'0')]=labels[extra*4];
        }
        if (!validHouseMap(map,labels)) throw new Error('Resident housing plan invariant failed');
        homeStatus=readError ? 'ASSIGNED_STORAGE_UNAVAILABLE' : 'ASSIGNED_EPHEMERAL';
        if (!readError && store && typeof store.setItem==='function') {
          var record={schema:1,houseLabels:labels,homes:Object.assign({},map)};
          try {store.setItem(HOME_KEY,JSON.stringify(record));homeStatus='ASSIGNED_AND_SAVED';}
          catch (ignored) {homeStatus='ASSIGNED_STORAGE_UNAVAILABLE';}
        }
      }
      homeMap=map;
      homeRecords=catalog;
      return {ok:true,status:homeStatus,humanResidents:COUNTS.human,homeAddresses:catalog.length,
        sharedHomes:catalog.length,occupied:COUNTS.human};
    }
    function homeFor(id) {
      var r=byId[id];
      if (!r) throw new Error('Unknown resident ID');
      if (r.kind!=='human' || !homeMap[id]) return null;
      var a=homeRecords.find(function(x){return x.label===homeMap[id];});
      if (!a) return null;
      return {residentId:id,address:a.label,number:a.number,street:a.street,
        door:a.door.slice(),household:homeResidents(a.label)};
    }
    function homeResidents(label) {
      if (typeof label !== 'string') return [];
      return Object.keys(homeMap).filter(function(id){return homeMap[id]===label;}).sort();
    }
    function housing() {
      return {status:homeStatus,assigned:homeRecords.length ? COUNTS.human : 0,
        addressCount:homeRecords.length,homes:homeRecords.map(function(a){
          return {address:a.label,number:a.number,street:a.street,door:a.door.slice(),
            residents:homeResidents(a.label)};
        })};
    }

    function stats(h) {
      var zones = Object.create(null);
      all.forEach(function(r){ var z=location(r.id,h);zones[z]=(zones[z]||0)+1; });
      return {total:all.length,named:all.length-COUNTS.stranger,generic:COUNTS.stranger,
        humanTotal:COUNTS.human+COUNTS.stranger,bots:COUNTS.bot+COUNTS.service,
        clubCapacity:20,zones:Object.assign({},zones),night:night(h)};
    }
    return Object.freeze({API_MAJOR:1,counts:COUNTS,key:KEY,get:get,list:list,location:location,
      allowed:allowed,select:select,isNight:night,memory:memory,remember:remember,stats:stats,
      homeKey:HOME_KEY,assignHomes:assignHomes,homeFor:homeFor,homeResidents:homeResidents,housing:housing});
  }
  return Object.freeze({API_MAJOR:1,COUNTS:COUNTS,create:create,isNight:night});
});
