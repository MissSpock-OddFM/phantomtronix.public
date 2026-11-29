/* Conveyor Club S09.8 — existing-address business directory.
 * No new buildings, hiring, economic writes, schedules, world side effects or networking.
 * Preserve existing pizza, post office, four bars, street signs and all 24 homes.
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.ConveyorBusinessCore = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  var DEFINITIONS = {
  "124 OAK ST": [
    "NORTHSIDE CREDIT UNION",
    "bank"
  ],
  "224 OAK ST": [
    "OAK STREET INSURANCE",
    "insurance"
  ],
  "324 OAK ST": [
    "THE SKYLINE ROOM",
    "bar"
  ],
  "424 OAK ST": [
    "OAK STREET MEDICAL",
    "clinic"
  ],
  "124 BANK ST": [
    "METRO BANK",
    "bank"
  ],
  "125 MAIN ST": [
    "CITY LAW ASSOCIATES",
    "legal"
  ],
  "224 BANK ST": [
    "BLUE HOUR LOUNGE",
    "bar"
  ],
  "225 MAIN ST": [
    "FAMILY DENTAL",
    "dental"
  ],
  "324 BANK ST": [
    "CITY POST OFFICE",
    "postal"
  ],
  "325 MAIN ST": [
    "CITY LIBRARY",
    "library"
  ],
  "424 BANK ST": [
    "ACCOUNTING OFFICE",
    "accounting"
  ],
  "425 MAIN ST": [
    "CIVIC SERVICES",
    "municipal"
  ],
  "114 MAIN ST": [
    "LITTLE NAPOLEON'S",
    "restaurant"
  ],
  "115 MARKET ST": [
    "CORNER GROCERY",
    "grocery"
  ],
  "132 MAIN ST": [
    "FAMILY PHARMACY",
    "pharmacy"
  ],
  "133 MARKET ST": [
    "ARCADE",
    "arcade"
  ],
  "214 MAIN ST": [
    "HARDWARE STORE",
    "hardware"
  ],
  "215 MARKET ST": [
    "BOOKS",
    "bookstore"
  ],
  "232 MAIN ST": [
    "HOTEL",
    "hotel"
  ],
  "233 MARKET ST": [
    "BARBER SHOP",
    "barber"
  ],
  "314 MAIN ST": [
    "COFFEE",
    "cafe"
  ],
  "315 MARKET ST": [
    "DRY CLEANERS",
    "dry-cleaner"
  ],
  "332 MAIN ST": [
    "BAKERY",
    "bakery"
  ],
  "333 MARKET ST": [
    "TOYS",
    "toys"
  ],
  "414 MAIN ST": [
    "BIKE REPAIR",
    "bicycle-repair"
  ],
  "415 MARKET ST": [
    "NOODLES",
    "restaurant"
  ],
  "432 MAIN ST": [
    "THE ELECTRIC FOX",
    "bar"
  ],
  "433 MARKET ST": [
    "FLORIST",
    "florist"
  ],
  "114 MARKET ST": [
    "MINI MART",
    "convenience"
  ],
  "115 DOCK ST": [
    "THE RUSTY ANCHOR",
    "bar"
  ],
  "132 MARKET ST": [
    "SHOE REPAIR",
    "repair"
  ],
  "133 DOCK ST": [
    "PAWN",
    "pawn"
  ],
  "214 MARKET ST": [
    "FRESH PRODUCE",
    "produce"
  ],
  "215 DOCK ST": [
    "DINER",
    "diner"
  ],
  "232 MARKET ST": [
    "PET SUPPLIES",
    "pet"
  ],
  "233 DOCK ST": [
    "LOCKSMITH",
    "locksmith"
  ],
  "314 MARKET ST": [
    "TAILOR",
    "tailor"
  ],
  "315 DOCK ST": [
    "DONUT SHOP",
    "donuts"
  ],
  "332 MARKET ST": [
    "FISH MARKET",
    "seafood"
  ],
  "333 DOCK ST": [
    "LAUNDRY",
    "laundry"
  ],
  "414 MARKET ST": [
    "BAIL BONDS",
    "bail-bonds"
  ],
  "415 DOCK ST": [
    "RECORDS",
    "record-shop"
  ],
  "432 MARKET ST": [
    "VET CLINIC",
    "veterinary"
  ],
  "433 DOCK ST": [
    "AUTO REPAIR",
    "automotive"
  ]
};
  var LEGACY_SIGNS =   {
    "114 MAIN ST": "LITTLE NAPOLEON'S",
    "133 MARKET ST": "ARCADE",
    "215 MARKET ST": "BOOKS",
    "232 MAIN ST": "HOTEL",
    "314 MAIN ST": "COFFEE",
    "333 MARKET ST": "TOYS",
    "415 MARKET ST": "NOODLES",
    "432 MAIN ST": "RADIO",
    "133 DOCK ST": "PAWN",
    "215 DOCK ST": "DINER",
    "333 DOCK ST": "LAUNDRY",
    "415 DOCK ST": "RECORDS"
  };
  var PROTECTED = ["114 MAIN ST","115 DOCK ST","224 BANK ST","324 OAK ST","324 BANK ST","432 MAIN ST"];
  var has = function(o,k){return Object.prototype.hasOwnProperty.call(o,k);};
  function create() {
    var catalog = [], byAddress = Object.create(null), status = 'UNBOUND';
    function bind(cityAddresses) {
      if (!Array.isArray(cityAddresses) || cityAddresses.length !== 68) {
        status = 'CITY_ADDRESS_COUNT_MISMATCH'; return {ok:false,status:status};
      }
      var found = Object.create(null), next = [], homes = 0;
      for (var i = 0; i < cityAddresses.length; i++) {
        var a = cityAddresses[i];
        if (!a || typeof a.label !== 'string' || !a.label || has(found,a.label) ||
            !a.b || typeof a.b !== 'object' || !Array.isArray(a.door) || a.door.length !== 2 ||
            !a.door.every(function(n){return typeof n === 'number' && Number.isFinite(n);})) {
          status = 'INVALID_OR_DUPLICATE_ADDRESS'; return {ok:false,status:status};
        }
        found[a.label] = true;
        if (a.b.house === true) {
          if (has(DEFINITIONS,a.label)) {status='HOME_COMMERCIAL_COLLISION';return {ok:false,status:status};}
          homes++; continue;
        }
        if (!has(DEFINITIONS,a.label)) {status='UNKNOWN_COMMERCIAL_ADDRESS';return {ok:false,status:status};}
        var def=DEFINITIONS[a.label], orig=a.b.legacyShopSign || null;
        if (has(LEGACY_SIGNS,a.label) ? orig !== LEGACY_SIGNS[a.label] : orig!==null) {
          status = 'ORIGINAL_STOREFRONT_SIGN_MISMATCH'; return {ok:false,status:status};
        }
        var protectedVenue=PROTECTED.indexOf(a.label)>=0;
        next.push(Object.freeze({
          id: 'business-' + a.label.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,''),
          address:a.label, number:a.num, street:a.street, name:def[0], category:def[1],
          district: a.b.z < 110 ? 'UPTOWN' : a.b.z < 144 ? 'DOWNTOWN' : a.b.z < 178 ? 'MIDTOWN' : 'OLD TOWN',
          door:Object.freeze(a.door.slice()), existingSign:orig,
          protected:protectedVenue, addedSign:!protectedVenue && !orig,
          // Existing bar at 432 MAIN ST has a historical RADIO facade label.
          // Retain old graphics; future sign/layout review must resolve co-tenancy.
          legacyFacadeConflict:a.label==='432 MAIN ST' && orig==='RADIO',
          face:Math.abs(a.door[0]-a.b.x)>Math.abs(a.door[1]-a.b.z)?
            (a.door[0]>a.b.x?'east':'west'):(a.door[1]>a.b.z?'south':'north'),
          facade:Object.freeze([
            a.b.x,a.b.z,a.b.w,a.b.d,a.b.h
          ])
        }));
      }
      if (homes!==24 || next.length!==44 ||
          Object.keys(DEFINITIONS).some(function(label){return !has(found,label);})){
        status='COMMERCIAL_INVENTORY_INCOMPLETE';return {ok:false,status:status};
      }
      next.sort(function(a,b){return a.address.localeCompare(b.address);});
      catalog=next;
      byAddress=Object.create(null);
      catalog.forEach(function(e){byAddress[e.address]=e;});
      status='BOUND';
      return summary();
    }
    function copy(e){if(!e)return null;return Object.assign({},e,{door:e.door.slice(),facade:e.facade.slice()});}
    function list(){return catalog.map(copy);}
    function at(address){return copy(byAddress[address]);}
    function summary(){
      return {ok:status==='BOUND',status:status,commercial:catalog.length,residentialProtected:24,
        inheritedSigns:catalog.filter(function(e){return !!e.existingSign;}).length,
        protectedVenues:catalog.filter(function(e){return e.protected;}).length,
        newSigns:catalog.filter(function(e){return e.addedSign;}).length,
        legacyFacadeConflicts:catalog.filter(function(e){return e.legacyFacadeConflict;}).map(function(e){return e.address;})};
    }
    return Object.freeze({API_MAJOR:1,bind:bind,list:list,at:at,summary:summary});
  }
  return Object.freeze({API_MAJOR:1,create:create});
});
