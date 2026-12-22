// Созвездие — local storage on the device (IndexedDB).
// Every record carries id, updatedAt and deleted, so it can later be synced to the student's Google Sheet.
// Every change is also written to "outbox": the queue the sync step will send.
const DB = (() => {
  const NAME = 'sozvezdie', VER = 7;
  let dbp;

  function open() {
    if (dbp) return dbp;
    dbp = new Promise((resolve, reject) => {
      const r = indexedDB.open(NAME, VER);
      r.onupgradeneeded = e => {
        const db = r.result, old = e.oldVersion;
        if (old < 1) {
          const t = db.createObjectStore('tasks', { keyPath: 'id' });
          t.createIndex('date', 'date');
          db.createObjectStore('notes', { keyPath: 'id' });
          db.createObjectStore('kv', { keyPath: 'k' });
          db.createObjectStore('outbox', { keyPath: 'n', autoIncrement: true });
        }
        if (old < 2) {
          // one record per day: id = 'sleep-YYYY-MM-DD' / 'water-YYYY-MM-DD'
          db.createObjectStore('sleep', { keyPath: 'id' });
          db.createObjectStore('water', { keyPath: 'id' });
        }
        if (old < 3) {
          const m = db.createObjectStore('meals', { keyPath: 'id' });   // one record per eaten item
          m.createIndex('date', 'date');
          db.createObjectStore('myfoods', { keyPath: 'id' });           // student's own products
        }
        if (old < 4) {
          db.createObjectStore('goals', { keyPath: 'id' });             // big goals
          const st = db.createObjectStore('steps', { keyPath: 'id' });  // steps of a goal
          st.createIndex('goalId', 'goalId');
          db.createObjectStore('images', { keyPath: 'id' });            // pictures as Blob: id = 'goal-<goalId>'
        }
        if (old < 5) {
          db.createObjectStore('balance', { keyPath: 'id' });           // wheel of life: id = 'balance-YYYY-MM', scores {sphere: 1..10}
        }
        if (old < 6) {
          const d = db.createObjectStore('diary', { keyPath: 'id' });   // diary notes: date, text, mood 1..5, photos [image ids]
          d.createIndex('date', 'date');
        }
        if (old < 7) {
          db.createObjectStore('books', { keyPath: 'id' });             // library: title, pages, page, bookmarks
          db.createObjectStore('bookfiles', { keyPath: 'id' });         // the PDF itself as Blob (same id as the book)
        }
      };
      r.onsuccess = () => {
        // an updated app opened in another tab: let it upgrade, then reload this one
        r.result.onversionchange = () => { r.result.close(); location.reload(); };
        resolve(r.result);
      };
      r.onerror = () => reject(r.error);
    });
    return dbp;
  }

  function req(r) {
    return new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  }
  function done(tx) {
    return new Promise((res, rej) => { tx.oncomplete = () => res(); tx.onerror = tx.onabort = () => rej(tx.error); });
  }

  const uid = () => (crypto.randomUUID ? crypto.randomUUID()
    : Date.now().toString(36) + Math.random().toString(36).slice(2));

  async function put(store, rec) {
    const db = await open();
    rec.updatedAt = Date.now();
    if (!rec.id) rec.id = uid();
    if (rec.deleted === undefined) rec.deleted = false;
    const tx = db.transaction([store, 'outbox'], 'readwrite');
    tx.objectStore(store).put(rec);
    tx.objectStore('outbox').add({ store, id: rec.id, at: rec.updatedAt });
    await done(tx);
    changed();
    return rec;
  }

  // a record that came from the Google Sheet: saved as is, not queued for sending back
  async function putRaw(store, rec) {
    const db = await open();
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).put(rec);
    await done(tx);
  }

  // every record, deleted ones too (the sync sends deletions)
  async function allRaw(store) {
    const db = await open();
    return req(db.transaction(store).objectStore(store).getAll());
  }

  async function outboxAll() {
    const db = await open();
    return req(db.transaction('outbox').objectStore('outbox').getAll());
  }
  // drop queue entries up to number n (the ones that have been sent)
  async function outboxClear(n) {
    const db = await open();
    const tx = db.transaction('outbox', 'readwrite');
    tx.objectStore('outbox').delete(IDBKeyRange.upperBound(n));
    await done(tx);
  }

  let changeTimer;
  function changed() {
    clearTimeout(changeTimer);
    changeTimer = setTimeout(() => window.dispatchEvent(new Event('sz-change')), 50);
  }

  async function get(store, id) {
    const db = await open();
    return req(db.transaction(store).objectStore(store).get(id));
  }

  async function byIndex(store, index, value) {
    const db = await open();
    const all = await req(db.transaction(store).objectStore(store).index(index).getAll(value));
    return all.filter(r => !r.deleted);
  }

  async function all(store) {
    const db = await open();
    const list = await req(db.transaction(store).objectStore(store).getAll());
    return list.filter(r => !r.deleted);
  }

  async function remove(store, id) {
    const rec = await get(store, id);
    if (rec) { rec.deleted = true; delete rec.blob; await put(store, rec); }   // blobs (photos, PDFs) are freed right away
  }

  async function getSetting(k, def) {
    const db = await open();
    const r = await req(db.transaction('kv').objectStore('kv').get(k));
    return r ? r.v : def;
  }
  // settings whose name starts with "sync" or "gemini" belong to this device only and are not sent to the sheet
  const localOnly = k => k.startsWith('sync') || k.startsWith('gemini');   // the Gemini key stays on the device too
  async function setSetting(k, v) {
    const db = await open();
    const at = Date.now();
    const tx = db.transaction(['kv', 'outbox'], 'readwrite');
    tx.objectStore('kv').put({ k, v, updatedAt: at });
    if (!localOnly(k)) tx.objectStore('outbox').add({ store: 'kv', id: k, at });
    await done(tx);
    if (!localOnly(k)) changed();
  }
  async function getSettingRec(k) {
    const db = await open();
    return req(db.transaction('kv').objectStore('kv').get(k));
  }
  async function setSettingRaw(k, v, updatedAt) {
    const db = await open();
    const tx = db.transaction('kv', 'readwrite');
    tx.objectStore('kv').put({ k, v, updatedAt });
    await done(tx);
  }

  return { put, get, byIndex, all, remove, getSetting, setSetting, uid,
    putRaw, allRaw, outboxAll, outboxClear, getSettingRec, setSettingRaw, localOnly };
})();
