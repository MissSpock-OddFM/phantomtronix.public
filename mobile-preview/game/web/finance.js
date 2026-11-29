/* Conveyor Club Finance/Employment Service v1 — offline, additive migration.
 * Owns CASH and employer status; jobs never modify another employer's save.
 * A whole wallet balance + receipt ledger are committed together in one key.
 * localStorage is not a multi-tab/server transaction store: coordinate future multiplayer via server.
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.ConveyorFinance = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  var WALLET = 'ccv-wallet-v1', EMPLOY = 'ccv-employment-v1', LEGACY = 'ccv-job';
  var SAVES = Object.freeze({ postal: 'ccv-postal-v1', bar: 'ccv-bartender' });
  var own = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  function amount(n) { return typeof n === 'number' && isFinite(n) && n >= 0 && Number.isSafeInteger(n) ? n : 0; }
  function parse(value) { try { var v = JSON.parse(value || 'null'); return v && typeof v === 'object' && !Array.isArray(v) ? v : null; } catch (_) { return null; } }
  function create(options) {
    options = options || {};
    var db = options.storage;
    if (!db) { try { db = globalThis.localStorage; } catch (_) { /* unavailable */ } }
    var durable = !!(db && typeof db.getItem === 'function' && typeof db.setItem === 'function');
    function raw(key) { try { return db && db.getItem(key); } catch (_) { durable = false; return null; } }
    function write(key, value) {
      try { if (!db) throw new Error('No localStorage'); db.setItem(key, JSON.stringify(value)); return true; }
      catch (_) { durable = false; return false; }
    }
    var legacy = parse(raw(LEGACY)) || {};
    var oldBar = parse(raw(SAVES.bar)) || {};
    var saved = parse(raw(WALLET));
    var wallet = saved && saved.schema === 1 && Number.isSafeInteger(saved.balance) && saved.balance >= 0 ?
      { schema: 1, balance: saved.balance, legacyMirror: amount(saved.legacyMirror), receipts: Object.assign(Object.create(null), saved.receipts || {}) } :
      { schema: 1, balance: amount(legacy.money), legacyMirror: amount(legacy.money), receipts: Object.create(null) };
    // Old post-office code stored only the *last* paid shift. Import its receipt
    // to prevent a resumed settlement from being paid a second time.
    if (legacy.postalPaidId) wallet.receipts['postal:' + String(legacy.postalPaidId)] = 0;
    // Returning to an older cartridge can grow ccv-job money. Absorb only the
    // unmirrored difference once, never replace wallet history with the old key.
    var unmirrored = Math.max(0, amount(legacy.money) - wallet.legacyMirror);
    if (saved && unmirrored) {
      wallet.balance += unmirrored;
      wallet.legacyMirror = wallet.balance;
    }
    var storedEmp = parse(raw(EMPLOY));
    var employment = storedEmp && storedEmp.schema === 1 ? storedEmp : {
      schema: 1,
      pizza: { fired: legacy.fired === true, count: amount(legacy.count), best: amount(legacy.best) },
      postal: { lastPaidId: String(legacy.postalPaidId || '') },
      bar: { completed: amount(oldBar.completed), earned: amount(oldBar.earned), last: oldBar.last || null }
    };
    // Defensive old-save normalization; never allow an unrelated employer's
    // state to overwrite pizza firing or the wallet's balance.
    employment.pizza = employment.pizza || { fired: false, count: 0, best: 0 };
    employment.postal = employment.postal || { lastPaidId: '' };
    employment.bar = employment.bar || { completed: 0, earned: 0, last: null };
    // A player may have opened an older cartridge after this service was first
    // installed. Only import monotonically increasing legacy achievements and
    // irreversible firing, never silently reactivate a fired pizza employee.
    employment.pizza.fired = employment.pizza.fired === true || legacy.fired === true;
    employment.pizza.count = Math.max(amount(employment.pizza.count), amount(legacy.count));
    employment.pizza.best = Math.max(amount(employment.pizza.best), amount(legacy.best));
    employment.bar.completed = Math.max(amount(employment.bar.completed), amount(oldBar.completed));
    employment.bar.earned = Math.max(amount(employment.bar.earned), amount(oldBar.earned));
    if (!employment.bar.last && oldBar.last) employment.bar.last = oldBar.last;
    if (!employment.postal.lastPaidId && legacy.postalPaidId) employment.postal.lastPaidId = String(legacy.postalPaidId);
    function mirror() {
      var old = parse(raw(LEGACY)) || {};
      old.money = wallet.balance;
      old.count = amount(employment.pizza.count);
      old.best = amount(employment.pizza.best);
      old.fired = employment.pizza.fired === true;
      old.postalPaidId = String(employment.postal.lastPaidId || legacy.postalPaidId || '');
      write(LEGACY, old);
    }
    function snapshot() { return JSON.parse(JSON.stringify(employment)); }
    function syncWallet() { write(WALLET, wallet); mirror(); }
    write(WALLET, wallet); write(EMPLOY, employment);
    if (saved && unmirrored) mirror();
    var walletService = Object.freeze({
      balance: function () { return wallet.balance; },
      persisted: function () { return durable; },
      credit: function (id, cents, source) {
        if (typeof id !== 'string' || !/^[a-z][a-zA-Z0-9._:-]{1,130}$/.test(id)) throw Error('Invalid transaction id');
        if (!Number.isSafeInteger(cents) || cents < 0) throw Error('Invalid payment amount');
        if (typeof source !== 'string' || !/^(pizza|postal|bar)$/.test(source)) throw Error('Unknown employer');
        if (own(wallet.receipts, id)) return { credited: false, duplicate: true, balance: wallet.balance, persisted: durable };
        if (!Number.isSafeInteger(wallet.balance + cents)) throw Error('Wallet overflow');
        // One serialized value contains BOTH cash and all receipt ids.
        wallet.balance += cents;
        wallet.legacyMirror = wallet.balance;
        wallet.receipts[id] = cents;
        syncWallet();
        return { credited: true, duplicate: false, balance: wallet.balance, persisted: durable };
      },
      hasReceipt: function (id) { return own(wallet.receipts, id); }
    });
    var employerService = Object.freeze({
      state: function (name) {
        if (!own(SAVES, name) && name !== 'pizza') throw Error('Unknown employer');
        return JSON.parse(JSON.stringify(employment[name]));
      },
      update: function (name, values) {
        if (!own(SAVES, name) && name !== 'pizza') throw Error('Unknown employer');
        if (!values || typeof values !== 'object') throw Error('Employer state required');
        var current = employment[name], next = Object.assign({}, current);
        if (name === 'pizza') {
          if (own(values, 'fired')) next.fired = values.fired === true;
          if (own(values, 'count')) next.count = amount(values.count);
          if (own(values, 'best')) next.best = amount(values.best);
        } else if (name === 'postal') {
          if (own(values, 'lastPaidId')) next.lastPaidId = String(values.lastPaidId);
        } else {
          if (own(values, 'completed')) next.completed = amount(values.completed);
          if (own(values, 'earned')) next.earned = amount(values.earned);
          if (own(values, 'last')) next.last = values.last == null ? null : JSON.parse(JSON.stringify(values.last));
        }
        employment[name] = next;
        write(EMPLOY, employment);
        if (name === 'pizza' || name === 'postal') mirror();
        return JSON.parse(JSON.stringify(next));
      },
      eligible: function (name) {
        if (!own(SAVES, name) && name !== 'pizza') throw Error('Unknown employer');
        return name !== 'pizza' || employment.pizza.fired !== true;
      },
      snapshot: snapshot
    });
    var saveService = Object.freeze({
      read: function (name) { if (!own(SAVES, name)) throw Error('Unknown save namespace'); return parse(raw(SAVES[name])); },
      write: function (name, value) {
        if (!own(SAVES, name)) throw Error('Unknown save namespace');
        if (!value || typeof value !== 'object') throw Error('Invalid save value');
        return write(SAVES[name], value);
      }
    });
    return Object.freeze({ wallet: walletService, employment: employerService, saves: saveService });
  }
  return Object.freeze({ version: '1.0.0', create: create });
});
