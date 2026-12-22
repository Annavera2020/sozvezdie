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
      case 'ping':     return out_({ ok: true, version: VERSION, title: SpreadsheetApp.getActive().getName(), seq: seq_() });
      case 'push':     return out_(locked_(() => push_(q.records || [])));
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
function push_(records) {
  const bySheet = {};
  records.forEach(x => {
    if (!x || !x.r || !x.r.id) return;
    if (FILE_STORES[x.s]) { if (x.r.deleted) deleteFile_(x.s, x.r); return; }   // file content arrives by "upload"
    if (!SHEETS[x.s] || x.s === 'files') return;
    (bySheet[x.s] = bySheet[x.s] || []).push(x.r);
  });
  let saved = 0, skipped = 0;
  Object.keys(bySheet).forEach(s => {
    const res = writeRows_(s, bySheet[s]);
    saved += res.saved; skipped += res.skipped;
  });
  return { ok: true, saved, skipped, seq: seq_() };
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
  const touched = [];
  recs.forEach(r => {
    const i = at[r.id];
    if (i !== undefined && +data[i][iUpd] > +r.updatedAt) { skipped++; return; }   // the sheet has a newer version
    const row = rowFor_(conf, r, ++seq, tz);
    if (i !== undefined) data[i] = row; else { at[r.id] = data.length; data.push(row); }
    touched.push(at[r.id]);
    saved++;
  });
  if (!saved) return { saved, skipped };
  if (data.length + 1 > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), data.length + 1 - sh.getMaxRows() + 200);
  sh.getRange(2, 1, data.length, w).setNumberFormat('@').setValues(data);   // '@' keeps dates like 2026-12-22 as text
  // deleted records stay in the sheet (other devices learn about the deletion from them) but are hidden
  touched.forEach(i => { if (data[i][n + 2] === 'да') sh.hideRows(i + 2); else sh.showRows(i + 2); });
  setSeq_(seq);
  return { saved, skipped };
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

/* ================= files on Google Drive ================= */

// Upload in parts: { s, id, type, name, size, updatedAt, offset, data (base64) }. Parts must come in order.
function upload_(q) {
  if (!FILE_STORES[q.s] || !q.id) return { ok: false, error: 'bad_request' };
  const size = +q.size, offset = +q.offset || 0;
  const bytes = Utilities.base64Decode(q.data || '');
  const cache = CacheService.getScriptCache(), ck = 'up:' + q.s + ':' + q.id;
  let session = offset === 0 ? null : cache.get(ck);
  if (offset === 0) {
    const res = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id', {
      method: 'post', contentType: 'application/json; charset=UTF-8', muteHttpExceptions: true,
      headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'X-Upload-Content-Type': q.type || 'application/octet-stream', 'X-Upload-Content-Length': String(size) },
      payload: JSON.stringify({ name: fileName_(q), parents: [folder_()], mimeType: q.type || 'application/octet-stream' })
    });
    session = res.getHeaders().Location || res.getHeaders().location;
    if (!session) throw new Error('Drive не начал загрузку: ' + res.getResponseCode() + ' ' + res.getContentText().slice(0, 200));
    cache.put(ck, session, 21600);
  }
  if (!session) return { ok: false, error: 'restart' };    // the session expired: send the file again from the start
  const end = offset + bytes.length - 1;
  const res = UrlFetchApp.fetch(session, {
    method: 'put', payload: bytes, contentType: q.type || 'application/octet-stream', muteHttpExceptions: true, followRedirects: false,
    headers: { 'Content-Range': 'bytes ' + offset + '-' + end + '/' + size }
  });
  const code = res.getResponseCode();
  if (code === 308) return { ok: true, done: false, next: end + 1 };
  if (code !== 200 && code !== 201) { cache.remove(ck); throw new Error('Drive: ' + code + ' ' + res.getContentText().slice(0, 200)); }
  cache.remove(ck);
  const driveId = JSON.parse(res.getContentText()).id;
  locked_(() => {
    const old = findFile_(q.s, q.id);
    if (old && old.driveId && old.driveId !== driveId) trash_(old.driveId);
    writeRows_('files', [{ id: q.s + ':' + q.id, s: q.s, fid: q.id, type: q.type, name: q.name || '', size, driveId,
      updatedAt: +q.updatedAt || Date.now(), deleted: false }]);
  });
  return { ok: true, done: true, seq: seq_() };
}

// Download one part: { s, id, offset } → { data (base64), size, type, next }
function download_(q) {
  const f = findFile_(q.s, q.id);
  if (!f || f.deleted || !f.driveId) return { ok: false, error: 'not_found' };
  const offset = +q.offset || 0, end = Math.min(offset + CHUNK, f.size) - 1;
  const res = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + f.driveId + '?alt=media', {
    muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), Range: 'bytes=' + offset + '-' + end }
  });
  const code = res.getResponseCode();
  if (code !== 200 && code !== 206) return { ok: false, error: code === 404 ? 'not_found' : 'drive', message: String(code) };
  return { ok: true, data: Utilities.base64Encode(res.getContent()), size: f.size, type: f.type, next: end + 1 < f.size ? end + 1 : null };
}

// Called from push_, which already holds the lock.
function deleteFile_(s, r) {
  const f = findFile_(s, r.id);
  if (!f || f.deleted) return;
  if (f.driveId) trash_(f.driveId);
  f.deleted = true; f.updatedAt = +r.updatedAt || Date.now();
  writeRows_('files', [f]);
}

function findFile_(s, id) {
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.files.name);
  if (!sh || sh.getLastRow() < 2) return null;
  const n = SHEETS.files.cols.length, want = s + ':' + id;
  const rows = sh.getRange(2, n + 1, sh.getLastRow() - 1, TECH.length).getValues();
  for (const row of rows) if (row[0] === want) return JSON.parse(row[5]);
  return null;
}

function trash_(driveId) {
  UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + driveId, {
    method: 'patch', contentType: 'application/json', payload: JSON.stringify({ trashed: true }), muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }
  });
}

function fileName_(q) {
  if (q.s === 'bookfiles') return q.name || ('Книга ' + q.id + '.pdf');
  return q.id + '.jpg';
}

// The "Созвездие" folder on the student's Drive (created by this script, so the script may use it).
function folder_() {
  const p = props_(), sid = SpreadsheetApp.getActive().getId();
  let id = p.getProperty('folderFor') === sid ? p.getProperty('folder') : null;
  if (id) {
    const chk = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + id + '?fields=trashed', {
      muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() } });
    if (chk.getResponseCode() !== 200 || JSON.parse(chk.getContentText()).trashed) id = null;
  }
  if (!id) {
    const res = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files?fields=id', {
      method: 'post', contentType: 'application/json; charset=UTF-8', muteHttpExceptions: true,
      headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
      payload: JSON.stringify({ name: 'Созвездие — фото и книги', mimeType: 'application/vnd.google-apps.folder' })
    });
    if (res.getResponseCode() !== 200) throw new Error('Не получилось создать папку: ' + res.getContentText().slice(0, 200));
    id = JSON.parse(res.getContentText()).id;
    p.setProperties({ folder: id, folderFor: sid });
  }
  return id;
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
