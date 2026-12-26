// Созвездие — sync with the student's own Google Sheet (its Apps Script web app).
// Sends the queued changes (outbox), then takes what changed on other devices.
// On a conflict the later edit (updatedAt) wins. Photos and PDFs travel in parts.
const Sync = (() => {
  const STORES = ['tasks', 'notes', 'sleep', 'water', 'meals', 'myfoods', 'goals', 'steps', 'balance', 'diary', 'books'];
  const FILES = ['images', 'bookfiles'];
  const PART = 4 * 1024 * 1024;     // 4 MB: a multiple of 256 KB, as Google Drive requires
  const BATCH = 150;

  let cfg = null;                   // { url, key }
  let running = false, again = false, timer = null;
  const status = { state: 'off', at: 0, msg: '', calendar: '', missing: [] };

  class SyncError extends Error { constructor(code, msg) { super(msg || code); this.code = code; } }

  function setStatus(state, msg) {
    status.state = state; status.msg = msg || '';
    if (state === 'ok') status.at = Date.now();
    window.dispatchEvent(new CustomEvent('sz-sync-status', { detail: Object.assign({}, status) }));
  }

  function explain(e) {
    switch (e && e.code) {
      case 'bad_key': return 'Ключ не подходит. Скопируйте его заново с листа «Подключение» в таблице.';
      case 'no_key': return 'В таблице ещё нет ключа. Откройте таблицу и выберите в меню «✦ Созвездие → Подключить приложение».';
      case 'offline': return 'Нет интернета. Всё сохранено на устройстве и отправится, когда связь появится.';
      case 'network': return 'Таблица не отвечает. Проверьте адрес: он берётся в Apps Script → «Управление развертываниями» → «URL веб-приложения». И что при развёртывании выбран доступ «Все».';
      case 'not_json': return 'Таблица ответила не так, как нужно. Проверьте, что при развёртывании выбран доступ «Все».';
      case 'server':
        // Google allowed only part of the access (the student left a checkbox empty)
        if (/DriveApp|auth\/drive|Google Диск/i.test(e.message || '')) return 'Таблице не хватает разрешения на Google Диск — фото и книги не сохраняются. Записи при этом сохраняются. Как исправить — в инструкции, раздел «Если что-то не получилось».';
        if (/разрешени|permission/i.test(e.message || '')) return 'Таблице не хватает разрешения Google. Как исправить — в инструкции, раздел «Если что-то не получилось».';
        return 'Ошибка в таблице: ' + (e.message || '');
      default: return 'Не получилось: ' + ((e && e.message) || 'неизвестная ошибка');
    }
  }

  async function call(q, c = cfg) {
    if (!navigator.onLine) throw new SyncError('offline');
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 90000);
    let res;
    try {
      // a plain-text body keeps this a "simple" request: Google answers it without a CORS preflight
      res = await fetch(c.url, { method: 'POST', body: JSON.stringify(Object.assign({ key: c.key }, q)), redirect: 'follow', signal: ctl.signal });
    } catch (e) { throw new SyncError('network', e.message); } finally { clearTimeout(t); }
    let data;
    try { data = JSON.parse(await res.text()); } catch (e) { throw new SyncError('not_json'); }
    if (!data.ok) throw new SyncError(data.error || 'server', data.message);
    return data;
  }

  /* ---------- sending ---------- */

  const strip = r => { const o = Object.assign({}, r); delete o.blob; return o; };

  // the device's time zone: the sheet's script needs it to put a 15:00 task at 15:00 in the student's calendar
  const zone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; } };
  async function sendRecords(list) {
    for (let i = 0; i < list.length; i += BATCH) {
      const r = await call({ action: 'push', records: list.slice(i, i + BATCH), tz: zone() });
      if (r.calendar) status.calendar = r.calendar;     // 'ok' | 'no_access' | 'error'
    }
  }

  const b64 = blob => new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(String(fr.result).split(',')[1] || '');
    fr.onerror = () => rej(fr.error);
    fr.readAsDataURL(blob);
  });

  async function upload(s, rec) {
    const blob = rec.blob, size = blob.size;
    if (!size) return;
    const big = size > PART;
    for (let attempt = 0; attempt < 2; attempt++) {
      let off = 0, restart = false;
      while (off < size) {
        if (big) setStatus('busy', 'Отправляю книгу в таблицу… ' + Math.round(off / size * 100) + '%');
        let r;
        try {
          r = await call({ action: 'upload', s, id: rec.id, type: blob.type || rec.type || 'application/octet-stream',
            name: rec.name || '', size, updatedAt: rec.updatedAt, offset: off, data: await b64(blob.slice(off, off + PART)) });
        } catch (e) { if (e.code === 'restart') { restart = true; break; } throw e; }
        if (r.done) return;
        off = r.next;
      }
      if (!restart) return;
    }
    throw new SyncError('server', 'файл не отправился');
  }

  // what is waiting in the outbox (or, on the first connection, everything on the device)
  async function push(full) {
    const queue = await DB.outboxAll();
    const upTo = queue.length ? queue[queue.length - 1].n : 0;
    const want = new Map();              // "store|id" -> [store, id]
    if (full) {
      for (const s of STORES.concat(FILES)) for (const r of await DB.allRaw(s)) want.set(s + '|' + r.id, [s, r.id]);
      for (const r of await DB.allRaw('kv')) if (!DB.localOnly(r.k)) want.set('kv|' + r.k, ['kv', r.k]);
    }
    for (const q of queue) want.set(q.store + '|' + q.id, [q.store, q.id]);
    if (!want.size) return;

    const recs = [], files = [];
    for (const [s, id] of want.values()) {
      if (s === 'kv') {
        const r = await DB.getSettingRec(id);
        if (r) recs.push({ s, r: { id, v: r.v, updatedAt: r.updatedAt || 1 } });
        continue;
      }
      const r = await DB.get(s, id);
      if (!r) continue;
      if (FILES.includes(s)) {
        if (r.deleted) recs.push({ s, r: { id, deleted: true, updatedAt: r.updatedAt } });
        else if (r.blob) files.push([s, r]);
      } else recs.push({ s, r: strip(r) });
    }
    if (recs.length) setStatus('busy', 'Сохраняю в таблицу…');
    await sendRecords(recs);
    for (const [s, r] of files) {
      if (!r.remote) await upload(s, r);
      // a file that came from the sheet does not need to go back
    }
    if (upTo) await DB.outboxClear(upTo);
  }

  /* ---------- receiving ---------- */

  async function pull() {
    let since = await DB.getSetting('syncSeq', 0), changed = false, kv = false;
    for (;;) {
      const r = await call({ action: 'pull', since, limit: 500 });
      for (const x of r.records) {
        const res = await apply(x.s, x.r);
        if (res) { changed = true; if (x.s === 'kv') kv = true; }
      }
      since = r.seq;
      await DB.setSetting('syncSeq', since);
      if (!r.more) break;
    }
    if (await fetchMissingImages()) changed = true;
    return { changed, kv };
  }

  async function apply(s, r) {
    if (!r || !r.id) return false;
    if (s === 'kv') {
      if (DB.localOnly(r.id)) return false;
      const loc = await DB.getSettingRec(r.id);
      if (loc && (loc.updatedAt || 0) > r.updatedAt) return false;
      if (loc && JSON.stringify(loc.v) === JSON.stringify(r.v)) return false;
      await DB.setSettingRaw(r.id, r.v, r.updatedAt);
      return true;
    }
    if (FILES.includes(s)) {
      const loc = await DB.get(s, r.id);
      if (r.deleted) {
        if (!loc || loc.deleted) return false;
        await DB.putRaw(s, { id: r.id, deleted: true, updatedAt: r.updatedAt });
        return true;
      }
      if (loc && loc.blob && !loc.deleted) return false;       // already here
      if (loc && loc.deleted && (loc.updatedAt || 0) > r.updatedAt) return false;
      // only a note "it is in the sheet": pictures are fetched right after, books when opened
      await DB.putRaw(s, { id: r.id, remote: true, type: r.type, name: r.name, size: r.size, updatedAt: r.updatedAt, deleted: false });
      return s === 'images';
    }
    if (!STORES.includes(s)) return false;
    const loc = await DB.get(s, r.id);
    if (loc && (loc.updatedAt || 0) > r.updatedAt) return false;   // the edit on this device is later
    if (loc && loc.updatedAt === r.updatedAt) return false;
    await DB.putRaw(s, r);
    return true;
  }

  async function download(s, id, onProgress) {
    const parts = []; let off = 0, size = 0, type = '';
    for (;;) {
      const r = await call({ action: 'download', s, id, offset: off });
      const bin = atob(r.data), bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      parts.push(bytes); size = r.size; type = r.type;
      off += bytes.length;
      if (onProgress) onProgress(size ? off / size : 1);
      if (r.next === null || r.next === undefined || !bytes.length) break;
    }
    return new Blob(parts, { type: type || 'application/octet-stream' });
  }

  async function fetchMissingImages() {
    let got = false;
    for (const r of await DB.allRaw('images')) {
      if (r.deleted || r.blob || !r.remote) continue;
      try {
        const blob = await download('images', r.id);
        await DB.putRaw('images', { id: r.id, blob, type: blob.type, updatedAt: r.updatedAt, deleted: false, remote: true });
        got = true;
      } catch (e) {
        if (e.code === 'not_found') await DB.putRaw('images', { id: r.id, deleted: true, updatedAt: r.updatedAt });
        else throw e;
      }
    }
    return got;
  }

  // a book that is in the sheet but not yet on this device
  async function fetchBook(id, onProgress) {
    if (!cfg) throw new SyncError('off', 'Таблица не подключена');
    const rec = await DB.get('bookfiles', id);
    const blob = await download('bookfiles', id, onProgress);
    await DB.putRaw('bookfiles', { id, blob, name: rec && rec.name, type: blob.type, updatedAt: rec ? rec.updatedAt : Date.now(), deleted: false, remote: true });
    return blob;
  }

  /* ---------- the cycle ---------- */

  async function run() {
    if (!cfg) return;
    if (running) { again = true; return; }
    running = true; again = false;
    setStatus('busy', 'Сохраняю в таблицу…');
    try {
      const full = !(await DB.getSetting('syncFull', false));
      await push(full);
      if (full) await DB.setSetting('syncFull', true);
      const res = await pull();
      await DB.setSetting('syncAt', Date.now());
      setStatus('ok');
      if (res.changed) window.dispatchEvent(new CustomEvent('sz-synced', { detail: res }));
    } catch (e) {
      console.warn('sync', e);
      setStatus(e.code === 'offline' ? 'offline' : 'error', explain(e));
    } finally {
      running = false;
      if (again) setTimeout(run, 500);
    }
  }

  function soon(ms = 4000) { if (!cfg) return; clearTimeout(timer); timer = setTimeout(run, ms); }

  // wait = true: return only after the first full exchange (used on a new device)
  async function connect(url, key, wait) {
    url = url.trim(); key = key.trim();
    if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(url)) throw new SyncError('url', 'Адрес должен начинаться с https://script.google.com/ и заканчиваться на /exec');
    if (!key) throw new SyncError('key', 'Вставьте ключ');
    const info = await call({ action: 'ping' }, { url, key });
    status.missing = info.missing || [];
    const prev = await DB.getSetting('syncUrl', '');
    if (prev !== url) { await DB.setSetting('syncSeq', 0); await DB.setSetting('syncFull', false); }
    await DB.setSetting('syncUrl', url); await DB.setSetting('syncKey', key); await DB.setSetting('syncTitle', info.title || '');
    cfg = { url, key };
    if (wait) await run(); else run();
    return info;
  }

  async function disconnect() {
    for (const k of ['syncUrl', 'syncKey', 'syncTitle', 'syncSeq', 'syncFull', 'syncAt']) await DB.setSetting(k, k === 'syncSeq' ? 0 : k === 'syncFull' ? false : '');
    cfg = null; setStatus('off');
  }

  async function init() {
    const [url, key, at] = await Promise.all([DB.getSetting('syncUrl', ''), DB.getSetting('syncKey', ''), DB.getSetting('syncAt', 0)]);
    status.at = at || 0;
    window.addEventListener('sz-change', () => soon());
    window.addEventListener('online', () => soon(500));
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && Date.now() - status.at > 60000) soon(500);
      if (document.visibilityState === 'hidden') soon(0);      // send what is left before the app goes to the background
    });
    setInterval(() => { if (document.visibilityState === 'visible') soon(0); }, 5 * 60000);
    if (!url || !key) { setStatus('off'); return; }
    cfg = { url, key };
    setStatus('ok');
    soon(1500);
  }

  return { init, run, connect, disconnect, fetchBook, explain, status, get on() { return !!cfg; } };
})();
