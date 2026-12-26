/**
 * Созвездие — скрипт личной Google Таблицы ученика.
 *
 * Приложение «Созвездие» присылает сюда свои записи и забирает их обратно,
 * так данные живут в таблице ученика и переходят между его устройствами.
 * Фото и книги (PDF) лежат на Google Диске ученика в папке «Созвездие».
 * Без секретного ключа скрипт ничего не отдаёт и не принимает.
 *
 * Ничего здесь менять не нужно.
 */

const VERSION = 1;
const CHUNK = 4 * 1024 * 1024;           // file part size in bytes (a multiple of 256 KB, as Drive requires)

const MEAL = { breakfast: 'Завтрак', lunch: 'Обед', dinner: 'Ужин', snack: 'Перекус' };
const MOOD = ['', 'Тяжело', 'Грустно', 'Ровно', 'Хорошо', 'Отлично'];
const SPHERES = ['health', 'family', 'friends', 'rest', 'creativity', 'growth', 'work', 'money'];
const SPHERE_NAMES = ['Здоровье', 'Семья', 'Друзья', 'Отдых', 'Творчество', 'Развитие', 'Работа', 'Финансы'];
const yes = v => v ? 'да' : '';

// One sheet per kind of record. "cols" are the readable columns the student sees.
// Hidden technical columns always follow: id, Изменено, Удалено, seq, updatedAt, data.
const SHEETS = {
  tasks:   { name: 'Дела', cols: [['Дата', r => r.date], ['Дело', r => r.text], ['Сделано', r => yes(r.done)]] },
  notes:   { name: 'Итоги дня', cols: [['Дата', r => r.date], ['Итог дня', r => r.text]] },
  sleep:   { name: 'Сон', cols: [['Дата', r => r.date], ['Подъём', r => r.wake], ['Отбой', r => r.bed]] },
  water:   { name: 'Вода', cols: [['Дата', r => r.date], ['Стаканов', r => r.glasses]] },
  meals:   { name: 'Питание', cols: [['Дата', r => r.date], ['Приём пищи', r => MEAL[r.meal] || r.meal], ['Что', r => r.name],
             ['Сколько', r => r.label || (r.grams ? r.grams + ' г' : '')], ['Ккал', r => r.kcal]] },
  myfoods: { name: 'Мои продукты и блюда', cols: [['Название', r => r.n], ['Ккал на 100 г', r => r.k], ['Порция, г', r => r.g], ['Блюдо', r => yes(r.dish)]] },
  goals:   { name: 'Цели', cols: [['Цель', r => r.title], ['Сбылась', r => yes(r.done)]] },
  steps:   { name: 'Шаги к целям', cols: [['Шаг', r => r.text], ['Сделан', r => yes(r.done)], ['id цели', r => r.goalId]] },
  balance: { name: 'Колесо баланса', cols: [['Месяц', r => r.month]].concat(
             SPHERES.map((k, i) => [SPHERE_NAMES[i], r => (r.scores || {})[k] || ''])) },
  diary:   { name: 'Дневник', cols: [['Дата', r => r.date], ['Настроение', r => MOOD[r.mood] || ''], ['Запись', r => r.text],
             ['Фото', r => (r.photos || []).length || '']] },
  books:   { name: 'Книги', cols: [['Название', r => r.title], ['Страниц', r => r.pages], ['Читаю стр.', r => r.page]] },
  kv:      { name: 'Настройки', cols: [['Настройка', r => r.id], ['Значение', r => typeof r.v === 'object' ? JSON.stringify(r.v) : r.v]] },
  files:   { name: 'Файлы', cols: [['Что', r => r.s === 'bookfiles' ? 'Книга' : 'Картинка'], ['Имя', r => r.name || r.id],
             ['Размер, КБ', r => r.size ? Math.round(r.size / 1024) : ''],
             ['На Диске', r => r.driveId ? 'https://drive.google.com/file/d/' + r.driveId + '/view' : '']] }
};
const FILE_STORES = { images: 1, bookfiles: 1 };
const TECH = ['id', 'Изменено', 'Удалено', 'seq', 'updatedAt', 'data'];

/* ================= menu in the sheet ================= */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('✦ Созвездие')
    .addItem('Подключить приложение', 'showConnect')
    .addItem('Сделать новый ключ', 'newKey')
    .addToUi();
}

function showConnect() {
  const key = ensureKey_();
  ensureSheets_();
  const missing = missingAccess_();
  if (missing.length) return showAccessHelp_(missing);
  // The web app address is taken from "Manage deployments": the address Apps Script reports by itself can be wrong.
  const WHERE = 'Расширения → Apps Script → Начать развертывание → Управление развертываниями → «URL веб-приложения» (заканчивается на /exec)';
  const page = sheet_('Подключение');
  page.clear();
  page.getRange('A1:B4').setValues([
    ['Ключ', key],
    ['Адрес', WHERE],
    ['', ''],
    ['Скопируйте адрес и ключ в приложение: Ещё → Настройки → Моя Google Таблица.', '']
  ]);
  page.setColumnWidth(1, 90); page.setColumnWidth(2, 640);
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const html = HtmlService.createHtmlOutput(
    '<div style="font:14px Arial;line-height:1.5">' +
    '<p>В приложении откройте <b>Ещё → Настройки → Моя Google Таблица</b> и вставьте две строки.</p>' +
    '<p><b>1. Адрес</b> возьмите здесь:<br>' + esc(WHERE) + '.</p>' +
    '<p><b>2. Ключ:</b><br><textarea readonly style="width:100%;height:40px" onclick="this.select()">' + esc(key) + '</textarea></p>' +
    '<p style="color:#777">Ключ — как пароль. Никому его не показывайте. Он также записан на листе «Подключение».</p></div>'
  ).setWidth(460).setHeight(380);
  SpreadsheetApp.getUi().showModalDialog(html, 'Подключение «Созвездия»');
}

// Google may let the student allow only part of the access (checkboxes). Find out what is missing.
function missingAccess_() {
  const miss = [];
  try { DriveApp.getRootFolder().getId(); } catch (e) { miss.push('Google Диск — без него не сохраняются фото и книги'); }
  try { CalendarApp.getDefaultCalendar().getId(); } catch (e) { miss.push('Google Календарь — без него не приходят напоминания'); }
  return miss;
}

function showAccessHelp_(missing) {
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const html = HtmlService.createHtmlOutput(
    '<div style="font:14px Arial;line-height:1.55">' +
    '<p><b>Таблице не хватает разрешения:</b></p><ul>' + missing.map(m => '<li>' + esc(m) + '</li>').join('') + '</ul>' +
    '<p>Скорее всего, при разрешении не все галочки были отмечены. Как исправить:</p><ol>' +
    '<li>Откройте <a href="https://myaccount.google.com/connections" target="_blank">myaccount.google.com/connections</a>, нажмите на «Созвездие» → внизу «Удалить все» → подтвердите.</li>' +
    '<li>Вернитесь в эту таблицу: верхнее меню «Расширения» → «Apps Script».</li>' +
    '<li>В открывшейся вкладке вверху, справа от кнопок «Выполнить» и «Отладка», выберите в списке <b>doGet</b> и нажмите «Выполнить».</li>' +
    '<li>В окне Google: «Дополнительные настройки» → «Перейти на страницу „Созвездие“» → отметьте <b>все</b> галочки → «Разрешить».</li>' +
    '<li>Вернитесь в таблицу и снова нажмите «✦ Созвездие» → «Подключить приложение».</li></ol></div>'
  ).setWidth(480).setHeight(430);
  SpreadsheetApp.getUi().showModalDialog(html, 'Не хватает разрешений');
}

function newKey() {
  const ui = SpreadsheetApp.getUi();
  if (ui.alert('Новый ключ', 'Старый ключ перестанет работать. Новый ключ придётся вставить в приложение на всех устройствах. Продолжить?', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  makeKey_();
  showConnect();
}

/* ================= web app ================= */

function doGet() {
  return HtmlService.createHtmlOutput('<p style="font:16px Arial">Это адрес вашей таблицы «Созвездие». Вставьте его в приложение: Ещё → Настройки → Моя Google Таблица.</p>');
}

function doPost(e) {
  let q;
  try { q = JSON.parse(e.postData.contents); } catch (err) { return out_({ ok: false, error: 'bad_request' }); }
  const key = props_().getProperty('key');
  if (!key || props_().getProperty('keyFor') !== SpreadsheetApp.getActive().getId()) return out_({ ok: false, error: 'no_key' });
  if (!q || q.key !== key) return out_({ ok: false, error: 'bad_key' });
  try {
    switch (q.action) {
      case 'ping':     return out_({ ok: true, version: VERSION, title: SpreadsheetApp.getActive().getName(), seq: seq_(), missing: missingAccess_() });
      case 'push':     return out_(locked_(() => push_(q.records || [], q.tz)));
      case 'pull':     return out_(locked_(() => pull_(+q.since || 0, Math.min(+q.limit || 500, 2000))));
      case 'upload':   return out_(upload_(q));
      case 'download': return out_(download_(q));
      default:         return out_({ ok: false, error: 'bad_action' });
    }
  } catch (err) {
    console.error(err && err.stack || err);
    return out_({ ok: false, error: 'server', message: String(err && err.message || err) });
  }
}

/* ================= records ================= */

// records: [{ s: store, r: record }]. A record is saved only if it is newer than the one in the sheet.
function push_(records, tz) {
  const bySheet = {};
  records.forEach(x => {
    if (!x || !x.r || !x.r.id) return;
    if (FILE_STORES[x.s]) { if (x.r.deleted) deleteFile_(x.s, x.r); return; }   // file content arrives by "upload"
    if (!SHEETS[x.s] || x.s === 'files') return;
    (bySheet[x.s] = bySheet[x.s] || []).push(x.r);
  });
  let saved = 0, skipped = 0, calendar = '';
  Object.keys(bySheet).forEach(s => {
    const res = writeRows_(s, bySheet[s]);
    saved += res.saved; skipped += res.skipped;
    if (s === 'tasks' && res.recs.length) calendar = calendarSync_(res.recs, tz);
  });
  return { ok: true, saved, skipped, seq: seq_(), calendar };
}

function writeRows_(s, recs) {
  const conf = SHEETS[s], sh = sheetFor_(s), n = conf.cols.length, w = n + TECH.length;
  const iId = n, iUpd = n + 4;
  const last = sh.getLastRow();
  const data = last > 1 ? sh.getRange(2, 1, last - 1, w).getValues() : [];
  const at = {};
  data.forEach((row, i) => { at[row[iId]] = i; });
  const tz = SpreadsheetApp.getActive().getSpreadsheetTimeZone();
  let saved = 0, skipped = 0, seq = seq_();
  const touched = [], savedRecs = [];
  recs.forEach(r => {
    const i = at[r.id];
    if (i !== undefined && +data[i][iUpd] > +r.updatedAt) { skipped++; return; }   // the sheet has a newer version
    const row = rowFor_(conf, r, ++seq, tz);
    if (i !== undefined) data[i] = row; else { at[r.id] = data.length; data.push(row); }
    touched.push(at[r.id]);
    savedRecs.push(r);
    saved++;
  });
  if (!saved) return { saved, skipped, recs: [] };
  if (data.length + 1 > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), data.length + 1 - sh.getMaxRows() + 200);
  sh.getRange(2, 1, data.length, w).setNumberFormat('@').setValues(data);   // '@' keeps dates like 2026-12-22 as text
  // deleted records stay in the sheet (other devices learn about the deletion from them) but are hidden
  touched.forEach(i => { if (data[i][n + 2] === 'да') sh.hideRows(i + 2); else sh.showRows(i + 2); });
  setSeq_(seq);
  return { saved, skipped, recs: savedRecs };
}

function rowFor_(conf, r, seq, tz) {
  const cells = conf.cols.map(c => { let v; try { v = c[1](r); } catch (e) { v = ''; } return v === undefined || v === null ? '' : v; });
  const json = JSON.stringify(r);
  if (json.length > 49000) throw new Error('Запись слишком большая: ' + r.id);
  return cells.concat([r.id, Utilities.formatDate(new Date(+r.updatedAt || Date.now()), tz, 'dd.MM.yyyy HH:mm'),
    yes(r.deleted), seq, +r.updatedAt || 0, json]);
}

// Everything that changed in the sheet after "since" (a seq number), oldest first.
function pull_(since, limit) {
  const found = [];
  Object.keys(SHEETS).forEach(s => {
    const sh = SpreadsheetApp.getActive().getSheetByName(SHEETS[s].name);
    if (!sh || sh.getLastRow() < 2) return;
    const n = SHEETS[s].cols.length;
    sh.getRange(2, n + 4, sh.getLastRow() - 1, 3).getValues().forEach(row => {   // seq, updatedAt, data
      if (+row[0] > since && row[2]) found.push({ seq: +row[0], s, json: row[2] });
    });
  });
  found.sort((a, b) => a.seq - b.seq);
  const part = found.slice(0, limit);
  return {
    ok: true,
    records: part.map(x => {
      const r = JSON.parse(x.json);
      return x.s === 'files' ? { s: r.s, r: { id: r.fid, type: r.type, name: r.name, size: r.size, updatedAt: r.updatedAt, deleted: r.deleted, remote: true }, seq: x.seq }
                             : { s: x.s, r, seq: x.seq };
    }),
    seq: part.length ? part[part.length - 1].seq : since,
    more: found.length > limit
  };
}

/* ================= reminders: tasks in the student's Google Calendar ================= */
// A task with a time and "напомнить" becomes an event in the student's own Google Calendar,
// and Google Calendar sends the reminder. Changing or deleting the task changes or removes the event.
// Which event belongs to which task is kept on a hidden service sheet.

const CAL_SHEET = 'служебный: календарь';

function calendarSync_(recs, tz) {
  try {
    const cal = CalendarApp.getDefaultCalendar();
    const zone = tz || SpreadsheetApp.getActive().getSpreadsheetTimeZone();
    const map = calMap_();
    recs.forEach(r => {
      const evId = map.get(r.id);
      let ev = null;
      if (evId) { try { ev = cal.getEventById(evId); } catch (e) { ev = null; } }
      const want = !r.deleted && r.from && +r.remind > 0 && r.date;
      if (!want) {
        if (ev) { try { ev.deleteEvent(); } catch (e) { /* already gone */ } }
        if (evId) map.del(r.id);
        return;
      }
      const start = Utilities.parseDate(r.date + ' ' + r.from, zone, 'yyyy-MM-dd HH:mm');
      const end = r.to ? Utilities.parseDate(r.date + ' ' + r.to, zone, 'yyyy-MM-dd HH:mm') : new Date(start.getTime() + 30 * 60000);
      const title = String(r.text || 'Дело');
      if (ev) { ev.setTitle(title); ev.setTime(start, end); }
      else { ev = cal.createEvent(title, start, end, { description: 'Из приложения «Созвездие»' }); map.set(r.id, ev.getId()); }
      ev.removeAllReminders();
      if (!r.done) ev.addPopupReminder(Math.min(+r.remind, 40320));
    });
    map.save();
    return 'ok';
  } catch (e) {
    console.error('calendar', e && e.stack || e);
    return /permission|разрешени|authoriz/i.test(String(e && e.message)) ? 'no_access' : 'error';
  }
}

function calMap_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(CAL_SHEET);
  if (!sh) { sh = ss.insertSheet(CAL_SHEET); sh.getRange(1, 1, 1, 2).setValues([['id дела', 'id события']]); sh.hideSheet(); }
  const last = sh.getLastRow();
  const m = {};
  if (last > 1) sh.getRange(2, 1, last - 1, 2).getValues().forEach(row => { if (row[0]) m[row[0]] = String(row[1]); });
  let dirty = false;
  return {
    get: id => m[id] || '',
    set: (id, ev) => { m[id] = ev; dirty = true; },
    del: id => { delete m[id]; dirty = true; },
    save: () => {
      if (!dirty) return;
      const rows = Object.keys(m).map(k => [k, m[k]]);
      if (last > 1) sh.getRange(2, 1, last - 1, 2).clearContent();
      if (rows.length) {
        if (rows.length + 1 > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), rows.length + 1 - sh.getMaxRows() + 100);
        sh.getRange(2, 1, rows.length, 2).setNumberFormat('@').setValues(rows);
      }
    }
  };
}

/* ================= files on Google Drive ================= */
// A file comes in parts of CHUNK bytes. Each part is kept as its own file in the "Созвездие" folder:
// a photo or a small book is one ordinary file, a big book is "Книга.pdf (часть 1 из 3)" and so on.

// { s, id, type, name, size, updatedAt, offset, data (base64) }. Parts must come in order.
function upload_(q) {
  if (!FILE_STORES[q.s] || !q.id) return { ok: false, error: 'bad_request' };
  const size = +q.size, offset = +q.offset || 0;
  if (offset % CHUNK) return { ok: false, error: 'bad_request' };
  const total = Math.max(1, Math.ceil(size / CHUNK)), index = offset / CHUNK;
  const cache = CacheService.getScriptCache(), ck = 'up:' + q.s + ':' + q.id;
  let ids = [];
  if (index > 0) {
    const saved = cache.get(ck);
    if (!saved) return { ok: false, error: 'restart' };     // too much time passed: send the file again from the start
    ids = JSON.parse(saved);
    if (ids.length !== index) return { ok: false, error: 'restart' };
  }
  const base = fileName_(q);
  const name = total === 1 ? base : base + ' (часть ' + (index + 1) + ' из ' + total + ')';
  const blob = Utilities.newBlob(Utilities.base64Decode(q.data || ''), q.type || 'application/octet-stream', name);
  ids.push(folder_().createFile(blob).getId());
  if (index + 1 < total) {
    cache.put(ck, JSON.stringify(ids), 21600);
    return { ok: true, done: false, next: offset + CHUNK };
  }
  cache.remove(ck);
  locked_(() => {
    const old = findFile_(q.s, q.id);
    if (old) trash_(fileIds_(old).filter(x => ids.indexOf(x) < 0));
    writeRows_('files', [{ id: q.s + ':' + q.id, s: q.s, fid: q.id, type: q.type, name: q.name || '', size,
      driveId: ids[0], driveIds: ids, updatedAt: +q.updatedAt || Date.now(), deleted: false }]);
  });
  return { ok: true, done: true, seq: seq_() };
}

// One part: { s, id, offset } → { data (base64), size, type, next }
function download_(q) {
  const f = findFile_(q.s, q.id);
  if (!f || f.deleted) return { ok: false, error: 'not_found' };
  const ids = fileIds_(f), offset = +q.offset || 0, index = Math.floor(offset / CHUNK);
  if (!ids[index]) return { ok: false, error: 'not_found' };
  let bytes;
  try {
    const file = DriveApp.getFileById(ids[index]);
    if (file.isTrashed()) return { ok: false, error: 'not_found' };
    bytes = file.getBlob().getBytes();
  } catch (e) { return { ok: false, error: 'not_found' }; }
  const next = offset + bytes.length < f.size ? offset + bytes.length : null;
  return { ok: true, data: Utilities.base64Encode(bytes), size: f.size, type: f.type, next };
}

// Called from push_, which already holds the lock.
function deleteFile_(s, r) {
  const f = findFile_(s, r.id);
  if (!f || f.deleted) return;
  trash_(fileIds_(f));
  f.deleted = true; f.updatedAt = +r.updatedAt || Date.now();
  writeRows_('files', [f]);
}

function fileIds_(f) { return f.driveIds || (f.driveId ? [f.driveId] : []); }

function findFile_(s, id) {
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.files.name);
  if (!sh || sh.getLastRow() < 2) return null;
  const n = SHEETS.files.cols.length, want = s + ':' + id;
  const rows = sh.getRange(2, n + 1, sh.getLastRow() - 1, TECH.length).getValues();
  for (const row of rows) if (row[0] === want) return JSON.parse(row[5]);
  return null;
}

function trash_(ids) {
  ids.forEach(id => { try { DriveApp.getFileById(id).setTrashed(true); } catch (e) { /* already gone */ } });
}

function fileName_(q) {
  if (q.s === 'bookfiles') return q.name || ('Книга ' + q.id + '.pdf');
  return q.id + '.jpg';
}

// The "Созвездие — фото и книги" folder on the student's Drive.
function folder_() {
  const p = props_(), sid = SpreadsheetApp.getActive().getId();
  const id = p.getProperty('folderFor') === sid ? p.getProperty('folder') : null;
  if (id) {
    try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) { /* removed: make a new one */ }
  }
  const f = DriveApp.createFolder('Созвездие — фото и книги');
  p.setProperties({ folder: f.getId(), folderFor: sid });
  return f;
}

/* ================= helpers ================= */

function props_() { return PropertiesService.getScriptProperties(); }

// The key belongs to one particular spreadsheet: a copy of the table never inherits someone else's key.
function ensureKey_() {
  const p = props_();
  if (p.getProperty('key') && p.getProperty('keyFor') === SpreadsheetApp.getActive().getId()) return p.getProperty('key');
  return makeKey_();
}
function makeKey_() {
  const key = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 32);
  props_().setProperties({ key, keyFor: SpreadsheetApp.getActive().getId() });
  return key;
}

function seq_() {
  const p = props_();
  return p.getProperty('seqFor') === SpreadsheetApp.getActive().getId() ? +p.getProperty('seq') || 0 : 0;
}
function setSeq_(n) {
  props_().setProperties({ seq: String(n), seqFor: SpreadsheetApp.getActive().getId() });
}

function locked_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try { return fn(); } finally { SpreadsheetApp.flush(); lock.releaseLock(); }
}

function sheet_(name) {
  const ss = SpreadsheetApp.getActive();
  return ss.getSheetByName(name) || ss.insertSheet(name);
}

function sheetFor_(s) {
  const conf = SHEETS[s], ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(conf.name);
  if (sh && sh.getLastRow() > 0) return sh;
  if (!sh) sh = ss.insertSheet(conf.name);
  const head = conf.cols.map(c => c[0]).concat(TECH), n = conf.cols.length;
  sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#e8e6f7');
  sh.setFrozenRows(1);
  sh.hideColumns(n + 1, TECH.length);
  return sh;
}

function ensureSheets_() {
  Object.keys(SHEETS).forEach(sheetFor_);
  const ss = SpreadsheetApp.getActive(), blank = ss.getSheetByName('Лист1') || ss.getSheetByName('Sheet1');
  if (blank && ss.getSheets().length > 1 && blank.getLastRow() === 0) ss.deleteSheet(blank);
}

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
