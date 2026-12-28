// Созвездие — app: screens and navigation.
(() => {
const $ = s => document.querySelector(s);
const view = $('#view');
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- dates ---------- */
const DOW = ['Воскресенье','Понедельник','Вторник','Среда','Четверг','Пятница','Суббота'];
const DOW_S = ['Вс','Пн','Вт','Ср','Чт','Пт','Сб'];
const MON = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
const MON_N = ['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
const pad = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const todayIso = () => iso(new Date());
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const mondayOf = d => addDays(d, -((d.getDay() + 6) % 7));
const human = d => d.getDate() + ' ' + MON[d.getMonth()];

/* ---------- icons ---------- */
const STAR_PATH = 'M12 0l2.6 9.4L24 12l-9.4 2.6L12 24l-2.6-9.4L0 12l9.4-2.6z';
const I = {
  today: '<path d="M12 3l2 6.5L20.5 12 14 14l-2 7-2-7-6.5-2L10 9.5z"/>',
  care: '<path d="M12 3s6 6.4 6 11a6 6 0 0 1-12 0c0-4.6 6-11 6-11z"/>',
  goals: '<path d="M3 20l6-10 4 6 3-4 5 8z"/><path d="M9 10V4l5 2-5 2"/>',
  diary: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>',
  more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  month: '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  balance: '<path d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9L4.9 19.1"/>',
  library: '<path d="M4 4h5v16H4zM10 4h5v16h-5z"/><path d="M16 5l4-1 3 15-4 1z"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
  back: '<path d="M15 18l-6-6 6-6"/>',
  left: '<path d="M15 18l-6-6 6-6"/>',
  right: '<path d="M9 18l6-6-6-6"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'
};
const svg = (k, sw = 1.6) => `<svg viewBox="0 0 24 24" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${I[k]}</svg>`;
const CAM = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.6"/></svg>`;
const MIC = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>`;
const brand = `<div class="brand"><svg viewBox="0 0 24 24"><path d="${STAR_PATH}"/></svg>СОЗВЕЗДИЕ</div>`;
const CHECK_STAR = `<svg viewBox="0 0 24 24" fill="#1b1a2e"><path d="M12 1l2.8 8.2L23 12l-8.2 2.8L12 23l-2.8-8.2L1 12l8.2-2.8z"/></svg>`;

const TABS = [['today','Сегодня'],['month','Месяц'],['care','Забота'],['goals','Цели'],['diary','Дневник'],['more','Ещё']];

/* ---------- state ---------- */
let name = '';
let sel = todayIso();          // selected day
let installEvt = null;

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2200);
}

function nav(active) {
  const html = TABS.map(([k, l]) => `<button class="tab${k === active ? ' on' : ''}" data-href="#/${k}">${svg(k)}${l}</button>`).join('');
  $('#tabs').innerHTML = html;
  $('#side').innerHTML = brand + html + '<div class="ops-logo" role="img" aria-label="Organic People School"></div>';
  document.querySelectorAll('[data-href]').forEach(b => b.onclick = () => location.hash = b.dataset.href);
}
function chrome(show, active) {
  $('#tabs').classList.toggle('hidden', !show);
  $('#side').classList.toggle('hidden', !show);
  view.classList.toggle('solo', !show);
  if (show) nav(active);
}

/* ---------- tasks ---------- */
async function dayTasks(date) {
  const list = await DB.byIndex('tasks', 'date', date);
  // tasks with a time go first, by time; the rest keep the order they were added in
  return list.sort((a, b) => (a.from && b.from ? a.from.localeCompare(b.from) : a.from ? -1 : b.from ? 1 : 0)
    || (a.order - b.order) || (a.createdAt - b.createdAt));
}
const timeLabel = t => t.from ? t.from + (t.to ? '–' + t.to : '') : '';
const REMIND = [['', 'Нет'], ['10', 'За 10 мин'], ['30', 'За 30 мин'], ['60', 'За 1 час'], ['1440', 'За день']];
const BELL = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/></svg>`;
// big buttons instead of a drop-down: easy to notice and one tap to choose
const remindChips = (id, cur) => `<div class="rbox" id="${id}" data-v="${String(cur || '')}">
  <div class="rlab">${BELL}Напоминание</div>
  <div class="rchips">${REMIND.map(([v, l]) => `<button type="button" data-rv="${v}" class="${String(cur || '') === v ? 'on' : ''}">${l}</button>`).join('')}</div></div>`;
function bindChips(box, onPick) {
  box.querySelectorAll('[data-rv]').forEach(b => b.onclick = () => {
    box.dataset.v = b.dataset.rv;
    box.querySelectorAll('[data-rv]').forEach(x => x.classList.toggle('on', x === b));
    if (onPick) onPick(b.dataset.rv);
  });
}
const lastRemind = () => { try { return localStorage.getItem('sz-remind') || ''; } catch (e) { return ''; } };
const keepRemind = v => { try { localStorage.setItem('sz-remind', v); } catch (e) {} };
// reminders come from the student's Google Calendar, through their own sheet
function remindHint() {
  if (!Sync.on) return '<p class="hint thint">Напоминание пришлёт Google Календарь, когда подключена своя Google Таблица (Ещё → Настройки).</p>';
  if (Sync.status.calendar === 'no_access') return '<p class="hint thint sync-err">Нет доступа к Google Календарю — напоминания не придут. Как исправить — в инструкции, раздел «Если что-то не получилось».</p>';
  return '<p class="hint thint">Напоминание пришлёт Google Календарь на ваш телефон.</p>';
}
const CLOCK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>`;
// "до" earlier than "с": swap; only "до": treat as a start time
function cleanTimes(from, to) {
  if (!from && to) { from = to; to = ''; }
  if (from && to && to < from) [from, to] = [to, from];
  if (from && to === from) to = '';
  return { from: from || '', to: to || '' };
}
async function weekMarks(mon) {
  const marks = {};
  for (let i = 0; i < 7; i++) { const d = iso(addDays(mon, i)); marks[d] = (await DB.byIndex('tasks', 'date', d)).length > 0; }
  return marks;
}

async function weekBlock() {
  const mon = mondayOf(parse(sel));
  const marks = await weekMarks(mon);
  const sun = addDays(mon, 6);
  const label = mon.getMonth() === sun.getMonth() ? MON_N[mon.getMonth()] : MON_N[mon.getMonth()] + ' — ' + MON_N[sun.getMonth()].toLowerCase();
  let days = '';
  for (let i = 0; i < 7; i++) {
    const d = addDays(mon, i), k = iso(d);
    days += `<button class="day${k === todayIso() ? ' today' : ''}${k === sel ? ' sel' : ''}${marks[k] ? ' has' : ''}" data-day="${k}">
      <small>${DOW_S[d.getDay()]}</small><b>${d.getDate()}</b><span class="dot"></span></button>`;
  }
  return `<div class="week-head"><span>${label}</span><div>
    ${sel !== todayIso() ? '<button class="arrow" data-today title="К сегодняшнему дню" style="width:auto;padding:0 12px;font-size:12px;color:var(--gold)">Сегодня</button>' : ''}
    <button class="arrow" data-week="-7" title="Прошлая неделя">${svg('left', 2)}</button>
    <button class="arrow" data-week="7" title="Следующая неделя">${svg('right', 2)}</button></div></div>
    <div class="week">${days}</div>`;
}
function bindWeek(rerender) {
  view.querySelectorAll('[data-day]').forEach(b => b.onclick = () => { sel = b.dataset.day; rerender(); });
  view.querySelectorAll('[data-week]').forEach(b => b.onclick = () => { sel = iso(addDays(parse(sel), +b.dataset.week)); rerender(); });
  const t = view.querySelector('[data-today]'); if (t) t.onclick = () => { sel = todayIso(); rerender(); };
}

async function dayCard(full) {
  const list = await dayTasks(sel);
  const done = list.filter(x => x.done).length, n = list.length, pct = n ? Math.round(done / n * 100) : 0;
  const d = parse(sel);
  const title = full ? DOW[d.getDay()] : (sel === todayIso() ? 'Мой день' : DOW[d.getDay()]);
  return `<div class="card" id="day-card">
    <div class="card-h"><h2>${title}</h2><span class="date">${human(d)}</span></div>
    <div class="meta"><span>Готово ${done} из ${n}</span><b>${pct}%</b></div>
    <div class="bar"><i style="width:${pct}%"></i></div>
    ${n ? '<ul class="tasks">' + list.map(x => `<li class="task${x.done ? ' done' : ''}">
        <button class="chk" data-chk="${x.id}" aria-label="Отметить">${CHECK_STAR}</button>
        ${x.from ? `<button class="ttime" data-edit="${x.id}">${timeLabel(x)}${+x.remind ? BELL : ''}</button>` : ''}
        <span data-edit="${x.id}">${esc(x.text)}</span>
        <button class="del" data-del="${x.id}" aria-label="Удалить">${svg('x', 2)}</button></li>`).join('') + '</ul>'
      : '<p class="empty">На этот день пока нет дел ✦</p>'}
    <form class="add"><input placeholder="Новое дело…" maxlength="200" enterkeyhint="done">
      <button type="button" class="clock" aria-label="Указать время">${CLOCK}</button><button type="submit" aria-label="Добавить">+</button></form>
    <div class="tbox" hidden>
      <div class="trow"><label>с<input type="time" id="t-from" step="300"></label><label>до<input type="time" id="t-to" step="300"></label>
        <button type="button" class="tclear" aria-label="Без времени">${svg('x', 2)}</button></div>
      ${remindChips('t-rem', lastRemind())}${remindHint()}</div>
    ${full ? '' : '<button class="open" data-href="#/day">Открыть день →</button>'}
  </div>`;
}
function bindDayCard(rerender) {
  const card = view.querySelector('#day-card');
  card.querySelectorAll('[data-chk]').forEach(b => b.onclick = async () => {
    const t = await DB.get('tasks', b.dataset.chk); t.done = !t.done; await DB.put('tasks', t); rerender();
  });
  card.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
    await DB.remove('tasks', b.dataset.del); rerender(); toast('Дело удалено');
  });
  const row = card.querySelector('.tbox'), tf = card.querySelector('#t-from'), tt = card.querySelector('#t-to'), clk = card.querySelector('.clock'), trem = card.querySelector('#t-rem');
  bindChips(trem, keepRemind);
  const mark = () => clk.classList.toggle('on', !!(tf.value || tt.value));
  clk.onclick = () => { row.hidden = !row.hidden; if (!row.hidden && !tf.value) tf.focus(); };
  tf.onchange = tt.onchange = mark;
  card.querySelector('.tclear').onclick = () => { tf.value = ''; tt.value = ''; mark(); row.hidden = true; };
  card.querySelectorAll('[data-edit]').forEach(el => el.onclick = () => openTaskSheet(el.dataset.edit, rerender));
  card.querySelector('form').onsubmit = async e => {
    e.preventDefault();
    const v = e.target[0].value.trim(); if (!v) return;
    const list = await dayTasks(sel);
    const tm = cleanTimes(tf.value, tt.value);
    await DB.put('tasks', Object.assign({ date: sel, text: v, done: false, order: list.length, createdAt: Date.now(), remind: tm.from && trem.dataset.v ? +trem.dataset.v : '' }, tm));
    await rerender();
    view.querySelector('#day-card .add input').focus();
  };
  card.querySelectorAll('[data-href]').forEach(b => b.onclick = () => location.hash = b.dataset.href);
}

// edit one task: text and time
async function openTaskSheet(id, rerender) {
  const t = await DB.get('tasks', id); if (!t || t.deleted) return;
  const sheet = document.createElement('div');
  sheet.className = 'sheet';
  document.body.appendChild(sheet); document.body.classList.add('locked');
  const close = () => { sheet.remove(); document.body.classList.remove('locked'); };
  sheet.onclick = e => { if (e.target === sheet) close(); };
  sheet.innerHTML = `<div class="sheet-box">
    <div class="sheet-h"><h2>Дело</h2><button class="icon-btn" data-close aria-label="Закрыть">${svg('x', 2)}</button></div>
    <label class="lbl">Что сделать<input class="field" id="et" maxlength="200" value="${esc(t.text)}"></label>
    <div class="lbl">Время (можно не указывать)</div>
    <div class="trow sheet-trow"><label>с<input type="time" id="ef" step="300" value="${t.from || ''}"></label><label>до<input type="time" id="eto" step="300" value="${t.to || ''}"></label>
      <button type="button" class="tclear" aria-label="Без времени">${svg('x', 2)}</button></div>
    ${remindChips('erem', t.remind)}${remindHint()}
    <button class="btn wide" id="esave" style="margin-top:20px">Сохранить</button>
  </div>`;
  sheet.querySelector('[data-close]').onclick = close;
  bindChips(sheet.querySelector('#erem'));
  sheet.querySelector('.tclear').onclick = () => { sheet.querySelector('#ef').value = ''; sheet.querySelector('#eto').value = ''; };
  sheet.querySelector('#esave').onclick = async () => {
    const text = sheet.querySelector('#et').value.trim(); if (!text) return sheet.querySelector('#et').focus();
    const tm = cleanTimes(sheet.querySelector('#ef').value, sheet.querySelector('#eto').value), rv = sheet.querySelector('#erem').dataset.v;
    Object.assign(t, { text, remind: tm.from && rv ? +rv : '' }, tm);
    if (rv) keepRemind(rv);
    await DB.put('tasks', t); close(); rerender(); toast('Сохранено');
  };
}

/* ---------- care: sleep & water ---------- */
let goals = { sleep: 8, water: 8, glass: 250, kcal: 2000, quick: [300, 500, 800] };   // hours, glasses, ml per glass, kcal a day, quick marks
const toMin = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
function sleepMins(rec) {
  if (!rec || rec.deleted || !rec.bed || !rec.wake) return null;
  let d = toMin(rec.wake) - toMin(rec.bed);
  if (d <= 0) d += 1440;
  return d;
}
const fmtDur = m => Math.floor(m / 60) + ':' + pad(m % 60);
const fmtGap = m => (m >= 60 ? Math.floor(m / 60) + ' ч ' : '') + (m % 60 ? (m % 60) + ' мин' : '').trim();
const liters = n => (n * goals.glass / 1000).toLocaleString('ru-RU', { maximumFractionDigits: 2 }) + ' л';
const glassesWord = n => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? 'стакан' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'стакана' : 'стаканов'; };
const getSleep = d => DB.get('sleep', 'sleep-' + d);
const getWater = async d => { const r = await DB.get('water', 'water-' + d); return r && !r.deleted ? r.glasses : 0; };
const DROP = (on, w = 26, h = 33) => `<svg class="dr${on ? ' on' : ''}" viewBox="0 0 15 19" width="${w}" height="${h}"><path d="M7.5 1S1.5 7.6 1.5 12a6 6 0 0 0 12 0C13.5 7.6 7.5 1 7.5 1z" stroke-width="1.2"/></svg>`;

// Each day keeps its own wake-up (morning) and bedtime (evening): { wake, bed, v: 2 }.
// Sleep of the night before day D = bedtime of D-1 -> wake-up of D.
async function nightOf(d) {
  const cur = await getSleep(d), prev = await getSleep(iso(addDays(parse(d), -1)));
  const bed = prev && !prev.deleted ? prev.bed : '', wake = cur && !cur.deleted ? cur.wake : '';
  return { bed, wake, mins: sleepMins({ bed, wake }) };
}
// records from before 22.12.2026 kept "bed of the previous evening" in day D: move it to D-1 once
async function migrateSleep() {
  if (await DB.getSetting('sleepModel', 1) >= 2) return;
  const old = (await DB.all('sleep')).filter(r => !r.v).sort((a, b) => a.date < b.date ? -1 : 1);
  for (const r of old) {
    const pd = iso(addDays(parse(r.date), -1));
    const prev = (await getSleep(pd)) || { id: 'sleep-' + pd, date: pd, wake: '', bed: '' };
    if (r.bed && !(prev.v && prev.bed)) { prev.bed = r.bed; }
    prev.v = 2; prev.wake = prev.wake || '';
    await DB.put('sleep', prev);
    await DB.put('sleep', { id: r.id, date: r.date, wake: r.wake || '', bed: '', v: 2 });
  }
  await DB.setSetting('sleepModel', 2);
}

// half-circle gauge: thick band filled up to the hours slept, ticks on the band, knob at the end
function sleepArc(m, goal, n) {
  const W = 300, H = 178, cx = 150, cy = 158, r = 118, band = 26;
  const max = goal + 2 * 60;                       // the scale runs to goal + 2 h
  const frac = v => Math.min(1, Math.max(0, v / max));
  const pt = (f, rr) => { const a = Math.PI * (1 - f); return [cx + rr * Math.cos(a), cy - rr * Math.sin(a)]; };   // f: 0 = left, 1 = right
  const arc = (f0, f1, rr) => { const [x0, y0] = pt(f0, rr), [x1, y1] = pt(f1, rr); return `M${x0.toFixed(1)} ${y0.toFixed(1)} A${rr} ${rr} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`; };
  const fm = m == null ? 0 : frac(m);
  let ticks = '';
  for (let i = 0; i <= 50; i++) {
    const f = i / 50, big = i % 5 === 0, on = f <= fm;
    const [x0, y0] = pt(f, r - band / 2 + 2), [x1, y1] = pt(f, r - band / 2 + (big ? 11 : 7));
    ticks += `<line x1="${x0.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}" class="tk${on ? ' on' : ''}${big ? ' big' : ''}"/>`;
  }
  const fg = frac(goal), [gx0, gy0] = pt(fg, r + band / 2 + 3), [gx1, gy1] = pt(fg, r + band / 2 + 12);
  const reached = m != null && m >= goal;
  const [kx, ky] = pt(fm, r);
  return `<div class="gauge"><svg viewBox="0 0 ${W} ${H}">
      <path d="${arc(0, 1, r)}" class="arc-track" stroke-width="${band}"/>
      ${m == null ? '' : `<path d="${arc(0, fm, r)}" class="arc-fill" stroke-width="${band}"/>`}
      ${ticks}
      <line x1="${gx0.toFixed(1)}" y1="${gy0.toFixed(1)}" x2="${gx1.toFixed(1)}" y2="${gy1.toFixed(1)}" class="goal-mark"/>
      ${m == null ? '' : `<circle cx="${kx.toFixed(1)}" cy="${ky.toFixed(1)}" r="13" class="knob-ring"/><circle cx="${kx.toFixed(1)}" cy="${ky.toFixed(1)}" r="7" class="knob"/>`}
    </svg>
    <div class="gauge-c"><b>${m == null ? '—' : fmtDur(m)}</b></div>
    <div class="gauge-t">${n.bed && n.wake ? n.bed + ' – ' + n.wake : 'отметьте подъём и отбой'}</div>
  </div>`;
}

async function sleepCard() {
  const rec = await getSleep(sel);
  const n = await nightOf(sel), m = n.mins, goal = goals.sleep * 60;
  const pct = m == null ? 0 : Math.min(100, Math.round(m / goal * 100));
  let status = 'Отметьте подъём сегодня и отбой вчера вечером';
  if (m != null) status = m >= goal ? 'Цель выполнена ✦' : 'До цели не хватило ' + fmtGap(goal - m);
  else if (n.wake && !n.bed) status = 'Не отмечен отбой накануне — откройте вчерашний день';
  else if (n.bed && !n.wake) status = 'Отметьте, во сколько встали';
  // week: sleep of every night of the selected week
  const mon = mondayOf(parse(sel));
  let bars = '';
  for (let i = 0; i < 7; i++) {
    const d = addDays(mon, i), k = iso(d), nn = await nightOf(k);
    const h = nn.mins == null ? 0 : Math.min(100, Math.round(nn.mins / (12 * 60) * 100));
    bars += `<button class="sw-day${k === sel ? ' sel' : ''}${nn.mins != null && nn.mins >= goal ? ' ok' : ''}" data-day="${k}">
      <span class="sw-val">${nn.mins == null ? '' : fmtDur(nn.mins)}</span>
      <span class="sw-bar"><i style="height:${h}%"></i><em style="bottom:${Math.round(goal / 720 * 100)}%"></em></span>
      <small>${DOW_S[d.getDay()]}</small><b>${d.getDate()}</b></button>`;
  }
  return `<div class="card" id="sleep-card">
    <div class="card-h"><h2>Сон</h2><span class="date">Цель ${String(goals.sleep).replace('.', ',')} ч</span></div>
    <p class="hint" style="margin-top:2px">Ночь на ${human(parse(sel))}</p>
    ${sleepArc(m, goal, n)}
    <div class="times">
      <label>Подъём<input type="time" id="wake" value="${rec && !rec.deleted ? rec.wake || '' : ''}"></label>
      <label>Отбой вечером<input type="time" id="bed" value="${rec && !rec.deleted ? rec.bed || '' : ''}"></label>
    </div>
    <p class="hint">${status}</p>
    <div class="sw-title">Сон за неделю</div>
    <div class="sleep-week">${bars}</div>
  </div>`;
}
function bindSleep(rerender) {
  const bed = view.querySelector('#bed'), wake = view.querySelector('#wake');
  const save = async () => {
    await DB.put('sleep', { id: 'sleep-' + sel, date: sel, wake: wake.value, bed: bed.value, v: 2 });
    rerender();
  };
  bed.onchange = save; wake.onchange = save;
}

async function waterCard() {
  const n = await getWater(sel);
  const total = Math.max(goals.water, n);
  let drops = '';
  for (let i = 0; i < total; i++) drops += `<button class="drop" data-drop="${i}" aria-label="${i + 1} ${glassesWord(i + 1)}">${DROP(i < n, '100%', '100%')}</button>`;
  return `<div class="card" id="water-card">
    <div class="card-h"><h2>Вода</h2><span class="date">${liters(n)}</span></div>
    <div class="water-scale"><div class="wdrops">${drops}</div>
      <button class="round plus" data-water="1" aria-label="Плюс стакан">+</button></div>
    <p class="hint">${n} из ${goals.water} ${glassesWord(goals.water)}${n >= goals.water ? ' · цель выполнена ✦' : ' · стакан ' + goals.glass + ' мл'}</p>
  </div>`;
}
function bindWater(rerender) {
  const set = async v => {
    v = Math.max(0, Math.min(30, v));
    await DB.put('water', { id: 'water-' + sel, date: sel, glasses: v });
    rerender();
  };
  view.querySelectorAll('[data-drop]').forEach(b => b.onclick = async () => {
    const n = await getWater(sel), i = +b.dataset.drop;
    set(i + 1 === n ? i : i + 1);           // tap the last full drop to empty it
  });
  view.querySelectorAll('[data-water]').forEach(b => b.onclick = async () => set(await getWater(sel) + +b.dataset.water));
}

/* ---------- care: nutrition ---------- */
// Nobody weighs food at home: food is added in habitual measures (piece, slice, spoon, portion S/M/L),
// by one-tap quick marks, from "recent", or by repeating yesterday's meal. Grams are optional.
const MEALS = [['breakfast', 'Завтрак', 'завтрак'], ['lunch', 'Обед', 'обед'], ['dinner', 'Ужин', 'ужин'], ['snack', 'Перекус', 'перекус']];
const QUICK = [['Лёгкий', 0], ['Обычный', 1], ['Плотный', 2]];
const SIZES = [['Маленькая', 0.7], ['Обычная', 1], ['Большая', 1.4]];
const num = n => Math.round(n).toLocaleString('ru-RU');
const norm = s => s.toLowerCase().replace(/ё/g, 'е');
const fmtQty = q => String(q).replace('.', ',');
const dayMeals = async d => (await DB.byIndex('meals', 'date', d)).sort((a, b) => a.createdAt - b.createdAt);
const sumKcal = list => list.reduce((s, x) => s + (x.kcal || 0), 0);
const mealWord = (k, form) => { const m = MEALS.find(x => x[0] === k); return form ? m[2] : m[1]; };
const quickName = (qi, meal) => QUICK[qi][0] + ' ' + mealWord(meal, true);   // «Лёгкий завтрак»

async function foodCard() {
  const list = await dayMeals(sel);
  const total = sumKcal(list), pct = Math.min(100, Math.round(total / goals.kcal * 100));
  const rows = MEALS.map(([k, label]) => {
    const items = list.filter(x => x.meal === k);
    return `<div class="meal">
      <div class="meal-h"><b>${label}</b><span>${items.length ? '≈ ' + num(sumKcal(items)) + ' ккал' : ''}</span>
        <button class="meal-add" data-add="${k}" aria-label="Добавить: ${label.toLowerCase()}">+</button></div>
      ${items.map(x => `<div class="food"><span class="fn">${esc(x.name)}<small>${esc(x.label || num(x.grams) + ' г')}</small></span>
        <span class="fk">${x.approx ? '≈ ' : ''}${num(x.kcal)}</span>
        <button class="del" data-food-del="${x.id}" aria-label="Удалить">${svg('x', 2)}</button></div>`).join('')}
    </div>`;
  }).join('');
  return `<div class="card" id="food-card">
    <div class="card-h"><h2>Питание</h2><span class="date">Цель ${num(goals.kcal)} ккал</span></div>
    <div class="kcal-big">${list.length ? '≈ ' : ''}${num(total)} <small>ккал</small></div>
    <div class="bar"><i style="width:${pct}%"></i></div>
    <p class="hint" style="text-align:center">${total > goals.kcal ? 'Больше цели на ' + num(total - goals.kcal) + ' ккал' : 'Осталось ' + num(goals.kcal - total) + ' ккал'}</p>
    <div class="meals">${rows}</div>
  </div>`;
}
function bindFood(rerender) {
  view.querySelectorAll('[data-add]').forEach(b => b.onclick = () => openFoodSheet(b.dataset.add, rerender));
  view.querySelectorAll('[data-food-del]').forEach(b => b.onclick = async () => {
    await DB.remove('meals', b.dataset.foodDel); rerender(); toast('Удалено');
  });
}

/* ---------- voice: "два яйца, тарелка борща и кусок хлеба" -> items ---------- */
// Works offline: plain word matching against the reference. Speech-to-text itself is the browser's (needs internet).
const NUMW = { один: 1, одна: 1, одну: 1, одно: 1, два: 2, две: 2, три: 3, четыре: 4, пять: 5, шесть: 6, семь: 7, восемь: 8, девять: 9, десять: 10,
  пол: 0.5, половина: 0.5, половину: 0.5, половинка: 0.5, половинку: 0.5, полтора: 1.5, полторы: 1.5, пара: 2, пару: 2, парочку: 2 };
const MEASURE = /^(тарелк|миск|порци|кус|ломт|ломоч|ложк|ложеч|стакан|чашк|кружк|горст|штук|шт$|банк|баноч|бокал|пачк|дольк|долек|початок|полоск|филе$|шарик|батончик)/;
const STOP = new Set(['я', 'ел', 'ела', 'съел', 'съела', 'съели', 'выпил', 'выпила', 'попил', 'попила', 'поел', 'поела', 'кушала', 'кушал', 'на', 'в', 'с', 'со', 'и', 'а', 'еще', 'ещё',
  'немного', 'чуть', 'утром', 'вечером', 'днем', 'днём', 'был', 'была', 'было', 'это', 'завтрак', 'обед', 'ужин', 'перекус', 'сегодня', 'вчера', 'грамм', 'граммов', 'грамма', 'г', 'гр', 'штуки', 'целую', 'целый', 'целая']);
const SYN = [[/^картош|^картофан/, 'картофель'], [/^яичниц|^глазун/, 'яйцо жареное'], [/^овсянк|^геркулес|^овсян/, 'овсянка'], [/^чаю$|^чая$|^чаек|^чаёк/, 'чай'],
  [/^колбас/, 'колбаса'], [/^сосис/, 'сосиски'], [/^макарош|^спагет/, 'макароны'], [/^шоколадк/, 'шоколад молочный'], [/^морожен/, 'мороженое'],
  [/^курочк|^куриц/, 'курица'], [/^котлет/, 'котлета'], [/^блинч/, 'блины'], [/^кофе|^кофей/, 'кофе'], [/^творож/, 'творог'], [/^пицц/, 'пицца']];
const PREF = ['Гречка варёная', 'Рис белый варёный', 'Макароны варёные', 'Картофель варёный', 'Хлеб белый', 'Молоко 3,2%', 'Творог 5%', 'Сыр твёрдый (чеддер)',
  'Яйцо варёное', 'Курица гриль (грудка)', 'Чай без сахара', 'Кофе чёрный', 'Масло подсолнечное', 'Овсянка на молоке', 'Котлета / мясной рулет (говядина)', 'Шоколад молочный',
  'Овощной салат с маслом (помидоры, огурцы)', 'Картофельное пюре', 'Сосиски'];
const stem = w => w.slice(0, Math.max(3, Math.min(4, w.length - 1)));
const words = t => norm(t).replace(/[^a-zа-я0-9.,\s-]/g, ' ').split(/\s+/).filter(Boolean);
function parseFood(text, pool) {
  const parts = norm(text).split(/[,;.!?]|\s+и\s+|\s+плюс\s+|\s+ещ[её]\s+|\s+а также\s+|\s+потом\s+|\s+и ещ[её]\s+/).map(x => x.trim()).filter(Boolean);
  const found = [], missed = [];
  for (const part of parts) {
    let qty = null, size = null, grams = null; const toks = [];
    const ws = words(part);
    for (let i = 0; i < ws.length; i++) {
      let w = ws[i];
      const n = parseFloat(w.replace(',', '.'));
      if (!isNaN(n) && /^\d/.test(w)) {
        if (/^(г|гр|грамм)/.test(ws[i + 1] || '')) { grams = n; i++; } else qty = n;
        continue;
      }
      if (NUMW[w] != null) { qty = NUMW[w]; continue; }
      if (/^пол[а-я]{4,}/.test(w) && !/^полез|^полент|^полн/.test(w)) { qty = 0.5; w = w.slice(3); }
      if (/^маленьк|^небольш/.test(w)) { size = 0; continue; }
      if (/^больш|^огромн/.test(w)) { size = 2; continue; }
      if (MEASURE.test(w) || STOP.has(w)) continue;
      const syn = SYN.find(([re]) => re.test(w));
      if (syn) toks.push(...syn[1].split(' ')); else if (w.length >= 3) toks.push(w);
    }
    // one part may hold several foods ("гречка с котлетой", "кофе с молоком"): match, remove matched words, repeat
    let rest = toks.slice(), first = true, any = false;
    while (rest.length) {
      const st = rest.map(stem);
      let best = null, bestScore = 0, bestHit = [];
      for (const f of pool) {
        const fw = words(f.n).filter(x => x.length >= 3);
        const hitIdx = st.map((t, k) => fw.some(x => x.startsWith(t)) ? k : -1).filter(k => k >= 0);
        const hit = hitIdx.length; if (!hit) continue;
        const score = hit * 10 - (fw.length - hit) * 2 + (PREF.includes(f.n) ? 8 : 0) + (f.my ? 3 : 0) + (hitIdx[0] === 0 ? 1 : 0);
        if (score > bestScore) { best = f; bestScore = score; bestHit = hitIdx; }
      }
      if (!best || bestScore < 6) { if (!any) missed.push(part); else if (rest.some(w => w.length >= 4)) missed.push(rest.join(' ')); break; }
      rest = rest.filter((w, k) => !bestHit.includes(k));
      const f = best; any = true;
      let g, label, amount;
      if (!first && /^(Молоко|Сливки)/.test(f.n)) { g = 30; label = 'немного · 30 г'; amount = { grams: 30 }; }
      else if (first && grams) { g = grams; label = num(g) + ' г'; amount = { grams }; }
      else if (f.cnt) { const q = first && qty || 1; g = q * f.g; label = fmtQty(q) + ' ' + f.u + ' · ' + num(g) + ' г'; amount = { qty: q }; }
      else if (first && qty && qty !== 1) { g = qty * f.g; label = fmtQty(qty) + ' × ' + f.u + ' · ' + num(g) + ' г'; amount = { grams: g }; }
      else { const sz = first && size != null ? size : 1; g = SIZES[sz][1] * f.g; label = SIZES[sz][0].toLowerCase() + ' ' + f.u + ' · ' + num(g) + ' г'; amount = { size: sz }; }
      found.push({ f, said: part, grams: g, kcal: Math.round(g * f.k / 100), label, amount });
      first = false;
    }
  }
  return { found, missed };
}
// Opera exposes the API and turns the microphone on, but never returns any text: treat it as unsupported
const IS_OPERA = /OPR\/|Opera|OPX\//.test(navigator.userAgent);
const SpeechRec = IS_OPERA ? null : (window.SpeechRecognition || window.webkitSpeechRecognition);
const NO_VOICE = IS_OPERA ? 'В Opera голос не распознаётся. Откройте приложение в Chrome или Edge — или напишите фразу, можно микрофоном клавиатуры телефона.'
  : 'Голос не распознался. Проверьте интернет и что браузеру разрешён микрофон, и скажите ещё раз — или напишите фразу.';

const addMeal = (meal, rec) => DB.put('meals', Object.assign({ date: sel, meal, createdAt: Date.now() }, rec));

/* bottom sheet: quick marks, repeat yesterday, recent, search -> portion */
async function openFoodSheet(meal, done) {
  const mealLabel = mealWord(meal), mealAcc = mealWord(meal, true);
  const myList = async () => (await DB.all('myfoods')).map(f => ({ n: f.n, k: f.k, u: f.u || 'порция', g: f.g || 100, c: f.dish ? 'Мои блюда' : 'Мои продукты', my: f.id }));
  let mine = await myList();
  const gKey = await DB.getSetting('geminiKey', '');
  const sheet = document.createElement('div');
  sheet.className = 'sheet';
  document.body.appendChild(sheet); document.body.classList.add('locked');
  const close = () => { sheet.remove(); document.body.classList.remove('locked'); };
  const finish = msg => { close(); done(); toast(msg || 'Добавлено'); };
  // while a photo is being counted or checked, a tap beside the window must not throw the result away
  let keepOpen = false;
  sheet.onclick = e => { if (e.target === sheet && !keepOpen) close(); };
  // drag a photo of food from the computer straight into the window
  if (gKey) {
    let depth = 0;
    const isFile = e => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
    sheet.addEventListener('dragenter', e => { if (!isFile(e)) return; e.preventDefault(); depth++; sheet.classList.add('dropping'); });
    sheet.addEventListener('dragover', e => { if (isFile(e)) e.preventDefault(); });
    sheet.addEventListener('dragleave', () => { if (--depth <= 0) { depth = 0; sheet.classList.remove('dropping'); } });
    sheet.addEventListener('drop', e => {
      if (!isFile(e)) return;
      e.preventDefault(); depth = 0; sheet.classList.remove('dropping');
      const f = [...e.dataTransfer.files].find(x => /^image\//.test(x.type));
      if (f) photoView(f); else toast('Это не картинка — перетащите фото еды');
    });
  }
  const head = (title, back) => `<div class="sheet-h">${back ? `<button class="back" data-back>${svg('back', 2)}Назад</button>` : `<h2>${title}</h2>`}
    <button class="icon-btn" data-close aria-label="Закрыть">${svg('x', 2)}</button></div>${back && title ? `<h2 class="sheet-title">${title}</h2>` : ''}`;
  const wire = back => { sheet.querySelector('[data-close]').onclick = close; const b = sheet.querySelector('[data-back]'); if (b) b.onclick = back; };

  // what was eaten before: unique by name, newest first
  const all = (await DB.all('meals')).filter(x => !x.quick && x.ref).sort((a, b) => b.createdAt - a.createdAt);
  const recent = []; const seen = new Set();
  for (const x of all) { const k = norm(x.name); if (!seen.has(k)) { seen.add(k); recent.push(x); } if (recent.length >= 8) break; }
  const yd = iso(addDays(parse(sel), -1));
  const yItems = (await dayMeals(yd)).filter(x => x.meal === meal);

  /* --- main view --- */
  function mainView(q = '') {
    keepOpen = false;
    sheet.innerHTML = `<div class="sheet-box">${head(mealLabel)}
      <div class="search-row"><input class="field" id="fq" placeholder="Найти: гречка, салат, борщ…" value="${esc(q)}" autocomplete="off" enterkeyhint="search">
        <button class="mic" id="mic" aria-label="Сказать голосом">${MIC}</button>
        ${gKey ? `<label class="mic" id="cam" aria-label="Сфоткать еду">${CAM}<input type="file" accept="image/*" hidden id="camf"></label>` : ''}</div>
      ${gKey ? '<p class="hint drop-hint">На компьютере фото еды можно просто перетащить в это окно.</p>' : ''}
      <div id="fbody"></div>
    </div>`;
    wire();
    sheet.querySelector('#mic').onclick = () => listenView();
    const cf = sheet.querySelector('#camf');
    if (cf) cf.onchange = e => { const f = e.target.files[0]; if (f) photoView(f); };
    const inp = sheet.querySelector('#fq');
    inp.oninput = () => body(inp.value);   // only the lower part changes, so the keyboard stays open
    body(q);
  }
  function body(q) {
    const box = sheet.querySelector('#fbody'), nq = norm(q.trim());
    if (nq) {
      const starts = [], has = [];
      [...mine, ...FOODS].forEach(f => { const n = norm(f.n); if (n.startsWith(nq) || n.includes(' ' + nq)) starts.push(f); else if (n.includes(nq)) has.push(f); });
      const found = [...starts, ...has].slice(0, 40);
      box.innerHTML = `<div class="results">${found.map((f, i) => `<button class="res" data-i="${i}">
          <span>${esc(f.n)}<small>${esc(f.c)} · ${esc(f.u)} ≈ ${num(f.g)} г</small></span><b>${f.a ? '≈ ' : ''}${num(f.g * f.k / 100)}<small> ккал</small></b></button>`).join('')
        || '<p class="hint" style="text-align:center;padding:14px 0">Ничего не нашлось — соберите своё блюдо ниже</p>'}</div>
        ${ownButtons()}`;
      box.querySelectorAll('[data-i]').forEach(b => b.onclick = () => portionView(found[+b.dataset.i], { back: () => mainView(q) }));
      bindOwn(box, q);
      return;
    }
    const yk = sumKcal(yItems);
    box.innerHTML = `
      <div class="sec-t">Быстро, без подсчёта</div>
      <div class="quick">${QUICK.map(([l, qi]) => `<button class="qbtn" data-q="${qi}"><b>${l}</b><small>≈ ${num(goals.quick[qi])} ккал</small></button>`).join('')}</div>
      ${yItems.length ? `<button class="repeat" id="repeat">${svg('today')}<span>Повторить вчерашний ${mealAcc}<small>${yItems.map(x => esc(x.name)).join(', ')}</small></span><b>≈ ${num(yk)}</b></button>` : ''}
      ${recent.length ? `<div class="sec-t">Недавнее</div><div class="results">${recent.map((x, i) => `<button class="res" data-r="${i}">
          <span>${esc(x.name)}<small>${esc(x.label || '')}</small></span><b>${x.approx ? '≈ ' : ''}${num(x.kcal)}<small> ккал</small></b></button>`).join('')}</div>` : ''}
      ${ownButtons()}
      <p class="hint" style="margin-top:12px">Калорийность — по базе USDA FoodData Central. «≈» — примерно: рецепты и порции бывают разные.</p>`;
    box.querySelectorAll('[data-q]').forEach(b => b.onclick = async () => {
      const qi = +b.dataset.q;
      await addMeal(meal, { name: quickName(qi, meal), grams: 0, kcal: goals.quick[qi], approx: true, quick: true, label: 'быстрая отметка' });
      finish();
    });
    const rp = box.querySelector('#repeat');
    if (rp) rp.onclick = async () => {
      for (const x of yItems) await addMeal(meal, { name: x.name, grams: x.grams, kcal100: x.kcal100, kcal: x.kcal, approx: x.approx, quick: x.quick, label: x.label, ref: x.ref });
      finish('Повторили вчерашний ' + mealAcc);
    };
    box.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { const x = recent[+b.dataset.r]; portionView(x.ref, { back: () => mainView(), preset: x.amount }); });
    bindOwn(box, '');
  }
  const ownButtons = () => `<div class="own-btns">
      <button class="btn-ghost" data-dish>+ Моё блюдо<small>собрать из продуктов</small></button>
      <button class="btn-ghost" data-pack>+ С упаковки<small>ккал на 100 г</small></button></div>`;
  function bindOwn(box, q) {
    box.querySelector('[data-dish]').onclick = () => dishView({ n: '', items: [], serv: 1 }, () => mainView(q));
    box.querySelector('[data-pack]').onclick = () => packView(q, () => mainView(q));
  }

  /* --- portion: pieces (1, 2, 3…) or small / normal / large; grams optional --- */
  function portionView(f, { back, preset, pick }) {
    let qty = preset && preset.qty || 1, size = preset && preset.size != null ? preset.size : 1, grams = preset && preset.grams || null;
    const calc = () => {
      const g = grams != null ? grams : f.cnt ? qty * f.g : SIZES[size][1] * f.g;
      const label = grams != null ? num(g) + ' г' : f.cnt ? fmtQty(qty) + ' ' + f.u + ' · ' + num(g) + ' г' : SIZES[size][0].toLowerCase() + ' ' + f.u + ' · ' + num(g) + ' г';
      return { g, kcal: Math.round(g * f.k / 100), label, amount: grams != null ? { grams } : f.cnt ? { qty } : { size } };
    };
    function draw() {
      const r = calc();
      sheet.innerHTML = `<div class="sheet-box">${head(esc(f.n), back)}
        <p class="hint">${f.a ? '≈ ' : ''}${f.k} ккал на 100 г${f.my ? ' · ' + esc(f.c || 'моё') : ''}</p>
        ${grams != null ? `<label class="lbl">Граммы<input class="field" id="gr" type="number" inputmode="decimal" min="1" max="5000" value="${grams}"></label>
            <button class="link" id="to-por">Выбрать порцией</button>`
          : f.cnt ? `<div class="stepper"><button class="round" data-st="-1" aria-label="Меньше">−</button>
              <div><b>${fmtQty(qty)}</b><small>${esc(f.u)}</small></div>
              <button class="round plus" data-st="1" aria-label="Больше">+</button></div>
              <p class="hint" style="text-align:center">1 ${esc(f.u)} ≈ ${num(f.g)} г</p>`
          : `<div class="sizes">${SIZES.map(([l, m], i) => `<button class="size${i === size ? ' on' : ''}" data-sz="${i}"><b>${l}</b><small>${esc(f.u)} ≈ ${num(m * f.g)} г</small><span>${f.a ? '≈ ' : ''}${num(m * f.g * f.k / 100)} ккал</span></button>`).join('')}</div>`}
        ${grams == null ? '<button class="link" id="to-gr">Указать в граммах</button>' : ''}
        <div class="kcal-live">${f.a ? '≈ ' : ''}${num(r.kcal)} ккал</div>
        <button class="btn wide" id="ok">${pick ? 'Добавить в блюдо' : 'Добавить в «' + mealAcc + '»'}</button>
        ${f.my && !pick ? '<button class="link-del" id="forget">Убрать из моих</button>' : ''}
      </div>`;
      wire(back);
      sheet.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { qty = Math.max(0.5, qty + 0.5 * +b.dataset.st); draw(); });
      sheet.querySelectorAll('[data-sz]').forEach(b => b.onclick = () => { size = +b.dataset.sz; draw(); });
      const tg = sheet.querySelector('#to-gr'); if (tg) tg.onclick = () => { grams = Math.round(calc().g); draw(); sheet.querySelector('#gr').select(); };
      const tp = sheet.querySelector('#to-por'); if (tp) tp.onclick = () => { grams = null; draw(); };
      const gi = sheet.querySelector('#gr');
      if (gi) gi.oninput = () => { grams = parseFloat(gi.value.replace(',', '.')) || 0; sheet.querySelector('.kcal-live').textContent = (f.a ? '≈ ' : '') + num(grams * f.k / 100) + ' ккал'; };
      sheet.querySelector('#ok').onclick = async () => {
        const r2 = calc(); if (!(r2.g > 0)) return;
        const ref = { n: f.n, k: f.k, u: f.u, g: f.g, cnt: f.cnt, a: f.a, my: f.my, c: f.c };
        if (pick) return pick({ name: f.n, grams: r2.g, kcal: r2.kcal, kcal100: f.k, label: r2.label, approx: !!f.a, ref, amount: r2.amount, f });
        await addMeal(meal, { name: f.n, grams: r2.g, kcal100: f.k, kcal: r2.kcal, approx: !!f.a, label: r2.label, ref, amount: r2.amount });
        finish();
      };
      const fg = sheet.querySelector('#forget');
      if (fg) fg.onclick = async () => { await DB.remove('myfoods', f.my); mine = await myList(); toast('Убрано из моих'); back(); };
    }
    draw();
  }

  /* --- product from a package: kcal per 100 g and the usual portion --- */
  function packView(q, back) {
    sheet.innerHTML = `<div class="sheet-box">${head('С упаковки', back)}
      <label class="lbl">Название<input class="field" id="on" maxlength="60" value="${esc(q.trim())}" placeholder="Например, йогурт «Мой»"></label>
      <label class="lbl">Калорий на 100 г (на упаковке)<input class="field" id="ok100" type="number" inputmode="decimal" min="0" max="1000"></label>
      <label class="lbl">Обычная порция, г<input class="field" id="og" type="number" inputmode="decimal" min="1" max="5000" value="100"></label>
      <button class="btn wide" id="ok" style="margin-top:18px">Сохранить и выбрать порцию</button>
    </div>`;
    wire(back);
    const n = sheet.querySelector('#on'); n.focus();
    sheet.querySelector('#ok').onclick = async () => {
      const name = n.value.trim(), k = parseFloat(sheet.querySelector('#ok100').value.replace(',', '.')), g = parseFloat(sheet.querySelector('#og').value.replace(',', '.'));
      if (!name) return n.focus();
      if (!(k >= 0)) return sheet.querySelector('#ok100').focus();
      if (!(g > 0)) return sheet.querySelector('#og').focus();
      const rec = await DB.put('myfoods', { n: name, k: Math.round(k), u: 'порция', g: Math.round(g) });
      mine = await myList();
      portionView({ n: name, k: Math.round(k), u: 'порция', g: Math.round(g), c: 'Мои продукты', my: rec.id }, { back });
    };
  }

  /* --- my dish: built once from products, then chosen in one tap --- */
  function dishView(dish, back) {
    const tg = dish.items.reduce((s, x) => s + x.grams, 0), tk = dish.items.reduce((s, x) => s + x.kcal, 0);
    sheet.innerHTML = `<div class="sheet-box">${head('Моё блюдо', back)}
      <p class="hint">Соберите один раз — например, ваш салат или суп. Потом он будет в поиске и выбирается одним нажатием.</p>
      <label class="lbl">Название<input class="field" id="dn" maxlength="60" value="${esc(dish.n)}" placeholder="Например, винегрет"></label>
      <div class="sec-t">Из чего</div>
      ${dish.items.length ? `<div class="results">${dish.items.map((x, i) => `<div class="res"><span>${esc(x.name)}<small>${esc(x.label)}</small></span>
          <b>${x.approx ? '≈ ' : ''}${num(x.kcal)}</b><button class="del" data-di="${i}" aria-label="Убрать">${svg('x', 2)}</button></div>`).join('')}</div>`
        : '<p class="hint">Пока пусто. Добавьте продукты: помидоры, огурцы, ложку масла…</p>'}
      <button class="btn-ghost wide" id="dadd" style="margin-top:10px">+ Добавить продукт</button>
      ${dish.items.length ? `<div class="stepper small"><button class="round" data-sv="-1">−</button><div><b>${dish.serv}</b><small>${dish.serv === 1 ? 'порция' : dish.serv < 5 ? 'порции' : 'порций'} получилось</small></div><button class="round plus" data-sv="1">+</button></div>
        <p class="hint" style="text-align:center">Всего ≈ ${num(tg)} г · ≈ ${num(tk)} ккал. Одна порция ≈ ${num(tg / dish.serv)} г · ≈ ${num(tk / dish.serv)} ккал</p>` : ''}
      <button class="btn wide" id="dsave" style="margin-top:16px" ${dish.items.length ? '' : 'disabled'}>Сохранить и добавить в «${mealAcc}»</button>
    </div>`;
    wire(back);
    const dn = sheet.querySelector('#dn'); dn.oninput = () => dish.n = dn.value;
    if (!dish.n) dn.focus();
    sheet.querySelectorAll('[data-di]').forEach(b => b.onclick = () => { dish.items.splice(+b.dataset.di, 1); dishView(dish, back); });
    sheet.querySelectorAll('[data-sv]').forEach(b => b.onclick = () => { dish.serv = Math.max(1, dish.serv + +b.dataset.sv); dishView(dish, back); });
    sheet.querySelector('#dadd').onclick = () => pickProduct(dish, back);
    sheet.querySelector('#dsave').onclick = async () => {
      const name = dn.value.trim(); if (!name) return dn.focus();
      const g1 = Math.round(tg / dish.serv), k100 = Math.round(tk / tg * 100);
      const rec = await DB.put('myfoods', { n: name, k: k100, u: 'порция', g: g1, dish: true, items: dish.items });
      const ref = { n: name, k: k100, u: 'порция', g: g1, my: rec.id, c: 'Мои блюда' };
      await addMeal(meal, { name, grams: g1, kcal100: k100, kcal: Math.round(tk / dish.serv), approx: dish.items.some(x => x.approx), label: 'обычная порция · ' + num(g1) + ' г', ref, amount: { size: 1 } });
      finish('Блюдо сохранено и добавлено');
    };
  }
  function pickProduct(dish, back) {
    sheet.innerHTML = `<div class="sheet-box">${head('Добавить в блюдо', () => dishView(dish, back))}
      <input class="field" id="pq" placeholder="Найти продукт…" autocomplete="off"><div class="results" id="pres"></div></div>`;
    wire(() => dishView(dish, back));
    const inp = sheet.querySelector('#pq'); inp.focus();
    const list = () => {
      const nq = norm(inp.value.trim()); if (!nq) { sheet.querySelector('#pres').innerHTML = ''; return; }
      const found = FOODS.filter(f => norm(f.n).includes(nq)).slice(0, 30);
      const box = sheet.querySelector('#pres');
      box.innerHTML = found.map((f, i) => `<button class="res" data-i="${i}"><span>${esc(f.n)}<small>${esc(f.u)} ≈ ${num(f.g)} г</small></span><b>${f.k}<small> ккал/100 г</small></b></button>`).join('')
        || '<p class="hint" style="text-align:center;padding:14px 0">Ничего не нашлось</p>';
      box.querySelectorAll('[data-i]').forEach(b => b.onclick = () => portionView(found[+b.dataset.i], {
        back: () => pickProduct(dish, back), pick: item => { dish.items.push(item); dishView(dish, back); } }));
    };
    inp.oninput = list;
  }

  /* --- voice: listen, then confirm what was understood --- */
  function listenView() {
    if (!SpeechRec) return confirmView('', true, NO_VOICE);
    if (!navigator.onLine) { toast('Для голоса нужен интернет'); return; }
    let text = '', done = false;
    sheet.innerHTML = `<div class="sheet-box">${head('Скажите, что съели', () => { done = true; try { rec.abort(); } catch (e) {} mainView(); })}
      <button class="mic big on" id="stop" aria-label="Готово">${MIC}</button>
      <p class="said" id="said">Например: «два яйца, тарелка борща и кусок хлеба»</p>
      <button class="btn wide" id="stopb">Готово</button></div>`;
    const rec = new SpeechRec();
    rec.lang = 'ru-RU'; rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
    wire(() => { done = true; try { rec.abort(); } catch (e) {} mainView(); });
    const said = sheet.querySelector('#said');
    let heard = false;
    const silence = setTimeout(() => { if (!heard && !done) { done = true; try { rec.abort(); } catch (e) {} confirmView('', true, 'За 7 секунд не пришло ни одного слова. ' + NO_VOICE); } }, 7000);
    rec.onresult = e => { heard = true; clearTimeout(silence); text = [...e.results].map(r => r[0].transcript).join(' '); said.textContent = text; said.classList.add('live'); };
    rec.onerror = e => {
      done = true;
      const m = { 'not-allowed': 'Разрешите приложению доступ к микрофону', 'service-not-allowed': 'Разрешите приложению доступ к микрофону',
        network: 'Нет интернета — голос не распознать', 'no-speech': 'Ничего не услышала, попробуйте ещё раз', 'audio-capture': 'Микрофон не найден' }[e.error];
      clearTimeout(silence);
      if (e.error !== 'aborted') confirmView(text, true, m || NO_VOICE);
    };
    rec.onend = () => { clearTimeout(silence); if (!done) { done = true; confirmView(text, !text, text ? '' : 'Ничего не услышала. ' + NO_VOICE); } };
    const stop = () => { try { rec.stop(); } catch (e) {} };
    sheet.querySelector('#stop').onclick = stop; sheet.querySelector('#stopb').onclick = stop;
    try { rec.start(); } catch (e) { done = true; toast('Не получилось включить микрофон'); confirmView('', true); }
  }
  function confirmView(text, typing, why) {
    const { found, missed } = text ? parseFood(text, [...mine, ...FOODS]) : { found: [], missed: [] };
    const items = found.map(x => ({ name: x.f.n, grams: x.grams, kcal: x.kcal, kcal100: x.f.k, approx: !!x.f.a, label: x.label,
      ref: { n: x.f.n, k: x.f.k, u: x.f.u, g: x.f.g, cnt: x.f.cnt, a: x.f.a, my: x.f.my, c: x.f.c }, amount: x.amount, f: x.f, said: x.said }));
    const draw = () => {
      const tk = items.reduce((s, x) => s + x.kcal, 0);
      sheet.innerHTML = `<div class="sheet-box">${head(text ? 'Проверьте' : 'Напишите, что съели', () => mainView())}
        ${why ? `<p class="voice-why">${esc(why)}</p>` : ''}
        <label class="lbl">${text ? 'Я услышала' : 'Можно одной фразой'}<textarea class="note" id="vt" rows="2" placeholder="два яйца, тарелка борща и кусок хлеба">${esc(text)}</textarea></label>
        <div class="voice-btns"><button class="btn-ghost" id="reparse">Разобрать ${text ? 'заново' : ''}</button><button class="btn-ghost" id="again">${MIC} Сказать ещё раз</button></div>
        ${items.length ? `<div class="sec-t">Нашла</div><div class="results">${items.map((x, i) => `<div class="res"><button class="vitem" data-v="${i}"><span>${esc(x.name)}<small>${esc(x.label)}</small></span>
            <b>${x.approx ? '≈ ' : ''}${num(x.kcal)}<small> ккал</small></b></button><button class="del" data-vd="${i}" aria-label="Убрать">${svg('x', 2)}</button></div>`).join('')}</div>
            <p class="hint">Нажмите на строку, чтобы поправить порцию.</p>` : text ? '<p class="hint">Ничего из справочника не узнала.</p>' : ''}
        ${missed.length ? `<div class="sec-t">Не нашла</div>${missed.map((m, i) => `<button class="res" data-m="${i}"><span>«${esc(m)}»<small>найти вручную или собрать как своё</small></span><b>›</b></button>`).join('')}` : ''}
        ${items.length ? `<button class="btn wide" id="addall" style="margin-top:16px">Добавить всё в «${mealAcc}» · ≈ ${num(tk)} ккал</button>` : ''}
      </div>`;
      wire(() => mainView());
      sheet.querySelector('#reparse').onclick = () => confirmView(sheet.querySelector('#vt').value.trim(), true);
      if (!SpeechRec) sheet.querySelector('#again').hidden = true;
      sheet.querySelector('#again').onclick = () => listenView();
      sheet.querySelectorAll('[data-vd]').forEach(b => b.onclick = () => { items.splice(+b.dataset.vd, 1); draw(); });
      sheet.querySelectorAll('[data-v]').forEach(b => b.onclick = () => {
        const i = +b.dataset.v, x = items[i];
        portionView(x.f, { back: draw, preset: x.amount, pick: it => { items[i] = Object.assign({}, x, it); draw(); } });
      });
      sheet.querySelectorAll('[data-m]').forEach(b => b.onclick = () => mainView(missed[+b.dataset.m]));
      const aa = sheet.querySelector('#addall');
      if (aa) aa.onclick = async () => {
        for (const x of items) await addMeal(meal, { name: x.name, grams: x.grams, kcal100: x.kcal100, kcal: x.kcal, approx: x.approx, label: x.label, ref: x.ref, amount: x.amount });
        finish(items.length > 1 ? 'Добавлено: ' + items.length : 'Добавлено');
      };
      if (typing && !text) sheet.querySelector('#vt').focus();
    };
    draw();
  }

  /* --- photo: Gemini looks at the plate, the student checks --- */
  async function photoView(file) {
    keepOpen = true;
    const url = URL.createObjectURL(file);
    sheet.innerHTML = `<div class="sheet-box">${head('Смотрю на фото…', () => mainView())}
      <div class="photo-prev"><img src="${url}" alt=""></div>
      <p class="hint" style="text-align:center">Gemini считает калории, это займёт несколько секунд</p></div>`;
    let stop = false;
    wire(() => { stop = true; mainView(); });
    try {
      const got = await Gemini.analyze(file);
      if (!stop) photoConfirm(got, url);
    } catch (e) {
      if (stop) return;
      sheet.innerHTML = `<div class="sheet-box">${head('Фото', () => mainView())}
        <div class="photo-prev"><img src="${url}" alt=""></div>
        <p class="voice-why">${esc(Gemini.explain(e))}</p>
        <button class="btn wide" id="pback" style="margin-top:14px">Добавить вручную</button></div>`;
      wire(() => mainView());
      sheet.querySelector('#pback').onclick = () => mainView();
    }
  }
  function photoConfirm(got, url) {
    keepOpen = true;
    const items = got.map(x => ({ name: x.name, grams: x.grams, per: x.grams ? x.kcal / x.grams : 0 }));
    const kcalOf = x => Math.round(x.per * x.grams);
    const draw = () => {
      const tk = items.reduce((s, x) => s + kcalOf(x), 0);
      sheet.innerHTML = `<div class="sheet-box">${head('Проверьте', () => mainView())}
        <div class="photo-prev small"><img src="${url}" alt=""></div>
        ${items.length ? `<div class="results">${items.map((x, i) => `<div class="res pitem">
            <input class="field pname" data-pn="${i}" value="${esc(x.name)}" maxlength="60" aria-label="Что это">
            <label class="pgr"><input class="field" data-pg="${i}" type="number" inputmode="numeric" min="1" max="3000" value="${x.grams}" aria-label="Граммы"><span>г</span></label>
            <b data-pk="${i}">≈ ${num(kcalOf(x))}<small> ккал</small></b>
            <button class="del" data-pd="${i}" aria-label="Убрать">${svg('x', 2)}</button></div>`).join('')}</div>
          <p class="hint">Gemini оценивает на глаз — поправьте название или граммы, если видите неточность. Калории пересчитаются.</p>
          <button class="btn wide" id="addall" style="margin-top:14px">Добавить всё в «${mealAcc}» · ≈ ${num(tk)} ккал</button>`
        : '<p class="hint">Список пуст.</p>'}
        <button class="btn-ghost wide" id="pmore" style="margin-top:10px">+ Добавить вручную</button></div>`;
      wire(() => mainView());
      sheet.querySelectorAll('[data-pn]').forEach(inp => inp.oninput = () => { items[+inp.dataset.pn].name = inp.value; });
      sheet.querySelectorAll('[data-pg]').forEach(inp => inp.oninput = () => {
        const i = +inp.dataset.pg, g = Math.max(0, Math.round(+inp.value || 0)); items[i].grams = g;
        sheet.querySelector(`[data-pk="${i}"]`).innerHTML = `≈ ${num(kcalOf(items[i]))}<small> ккал</small>`;
        const tk2 = items.reduce((s, x) => s + kcalOf(x), 0), aa = sheet.querySelector('#addall');
        if (aa) aa.textContent = `Добавить всё в «${mealAcc}» · ≈ ${num(tk2)} ккал`;
      });
      sheet.querySelectorAll('[data-pd]').forEach(b => b.onclick = () => { items.splice(+b.dataset.pd, 1); draw(); });
      sheet.querySelector('#pmore').onclick = () => mainView();
      const aa = sheet.querySelector('#addall');
      if (aa) aa.onclick = async () => {
        const list = items.filter(x => x.name.trim() && x.grams > 0);
        for (const x of list) {
          const k100 = Math.round(x.per * 100);
          await addMeal(meal, { name: x.name.trim(), grams: x.grams, kcal100: k100, kcal: kcalOf(x), approx: true, label: x.grams + ' г · по фото',
            ref: { n: x.name.trim(), k: k100, u: 'порция', g: x.grams, a: 1, c: 'По фото' }, amount: 1 });
        }
        finish(list.length > 1 ? 'Добавлено: ' + list.length : 'Добавлено');
      };
    };
    draw();
  }

  mainView();
}

async function screenCare() {
  chrome(true, 'care');
  const d = parse(sel), y = window.scrollY;
  view.innerHTML = `<section class="narrow">
    <div class="top">${brand}</div>
    <h1>Забота</h1><p class="sub">${DOW[d.getDay()].toLowerCase()}, ${human(d)}</p>
    ${await weekBlock()}
    ${await sleepCard()}
    ${await waterCard()}
    ${await foodCard()}
  </section>`;
  bindWeek(screenCare); bindSleep(screenCare); bindWater(screenCare); bindFood(screenCare);
  window.scrollTo(0, y);   // stay in place after a change
}

/* ---------- screens ---------- */
async function screenHome() {
  chrome(true, 'today');
  const h = new Date().getHours();
  const g = h < 5 ? 'Доброй ночи' : h < 12 ? 'Доброе утро' : h < 18 ? 'Добрый день' : 'Добрый вечер';
  const t = new Date();
  const sn = await nightOf(sel), sm = sn.mins, sr = sn;
  const wn = await getWater(sel);
  let miniDrops = '';
  for (let i = 0; i < Math.min(goals.water, 10); i++) miniDrops += DROP(i < wn, 14, 18);
  const sleepMini = sm == null
    ? '<div class="big">—</div><div class="small">Отметить сон</div>'
    : `<div class="big">${fmtDur(sm)}</div>
       <div class="mini-night"><i style="width:${Math.min(100, Math.round(sm / (goals.sleep * 60) * 100))}%"></i></div>
       <div class="small">${sr.bed}–${sr.wake} · цель ${String(goals.sleep).replace('.', ',')} ч</div>`;
  const waterMini = `<div class="big">${wn ? liters(wn) : '—'}</div>
       <div class="mini-drops">${miniDrops}</div>
       <div class="small">${wn} из ${goals.water} ${glassesWord(goals.water)}</div>`;
  const bsc = await getScores(monthKey(new Date())), bavg = avgOf(bsc);
  const balMini = `<div class="bal-mini">${starSvg(bsc, false)}<div><div class="big">${bavg == null ? '—' : fmt1(bavg)}</div><div class="small">${bavg == null ? 'Оценить месяц' : 'из 10'}</div></div></div>`;
  const kc = sumKcal(await dayMeals(sel));
  const foodMini = `<div class="big">${kc ? num(kc) : '—'}</div>
       <div class="bar" style="margin:12px 0 0"><i style="width:${Math.min(100, Math.round(kc / goals.kcal * 100))}%"></i></div>
       <div class="small">из ${num(goals.kcal)} ккал</div>`;
  view.innerHTML = `<section class="home">
    <div class="top">${brand}<button class="icon-btn" data-href="#/settings" title="Настройки">${svg('settings')}</button></div>
    <h1>${g},<br><em>${esc(name)}</em></h1>
    <p class="sub">${DOW[t.getDay()].toLowerCase()}, ${human(t)}</p>
    ${await weekBlock()}
    <div class="home-grid">
      ${await dayCard(false)}
      <div class="minis">
        <button class="card mini" data-href="#/care"><h3>Сон</h3>${sleepMini}</button>
        <button class="card mini" data-href="#/care"><h3>Вода</h3>${waterMini}</button>
        <button class="card mini" data-href="#/care"><h3>Питание</h3>${foodMini}</button>
        <button class="card mini" data-href="#/balance"><h3>Баланс</h3>${balMini}</button>
      </div>
    </div></section>`;
  bindWeek(screenHome); bindDayCard(screenHome);
  view.querySelectorAll('.top [data-href], .minis [data-href]').forEach(b => b.onclick = () => location.hash = b.dataset.href);
}

async function screenDay() {
  chrome(true, 'today');
  const d = parse(sel);
  const note = await DB.get('notes', 'day-' + sel);
  view.innerHTML = `<section class="narrow">
    <button class="back" data-href="#/today">${svg('back', 2)}Назад</button>
    <h1>Мой день</h1><p class="sub">${DOW[d.getDay()].toLowerCase()}, ${human(d)}</p>
    ${await weekBlock()}
    ${await dayCard(true)}
    <div class="card"><div class="label">Итог дня</div>
      <textarea class="note" id="note" placeholder="Что сегодня получилось, за что себя похвалить…">${esc(note && !note.deleted ? note.text : '')}</textarea></div>
  </section>`;
  bindWeek(screenDay); bindDayCard(screenDay);
  view.querySelector('.back').onclick = () => location.hash = '#/today';
  const ta = view.querySelector('#note');
  let timer;
  const save = () => DB.put('notes', { id: 'day-' + sel, date: sel, text: ta.value });
  ta.oninput = () => { clearTimeout(timer); timer = setTimeout(save, 600); };
  ta.onblur = () => { clearTimeout(timer); save(); };
}

function screenStub(tab, title, text, back) {
  chrome(true, tab);
  view.innerHTML = `<section class="narrow">
    ${back ? `<button class="back" data-href="${back}">${svg('back', 2)}Назад</button>` : `<div class="top">${brand}</div>`}
    <div class="stub"><svg class="sparkle" viewBox="0 0 24 24"><path d="${STAR_PATH}"/></svg>
    <h1>${title}</h1><p class="sub">${text}</p></div></section>`;
  view.querySelectorAll('[data-href]').forEach(b => b.onclick = () => location.hash = b.dataset.href);
}

/* ---------- month planner ---------- */
let monthCur = null;   // 'YYYY-MM' shown on the month screen
async function screenMonth() {
  chrome(true, 'month');
  if (!monthCur) monthCur = monthKey(parse(sel));
  const first = monthOf(monthCur), start = mondayOf(first);
  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0), end = addDays(mondayOf(last), 6);
  const from = iso(start), to = iso(end);
  const byDay = {};
  (await DB.all('tasks')).filter(t => t.date >= from && t.date <= to).forEach(t => (byDay[t.date] = byDay[t.date] || []).push(t));
  for (const k in byDay) byDay[k].sort((a, b) => (a.from && b.from ? a.from.localeCompare(b.from) : a.from ? -1 : b.from ? 1 : 0) || (a.order - b.order));
  let cells = '';
  for (let d = start; d <= end; d = addDays(d, 1)) {
    const k = iso(d), list = byDay[k] || [], other = d.getMonth() !== first.getMonth();
    const allDone = list.length && list.every(t => t.done);
    const lines = list.slice(0, 3).map(t => `<i class="${t.done ? 'done' : ''}">${t.from ? `<em>${t.from}</em> ` : ''}${esc(t.text)}</i>`).join('')
      + (list.length > 3 ? `<i class="more">ещё ${list.length - 3}</i>` : '');
    const dots = list.slice(0, 4).map(t => `<u class="${t.done ? 'done' : ''}"></u>`).join('');
    cells += `<button class="mday${other ? ' other' : ''}${k === todayIso() ? ' today' : ''}${k === sel ? ' sel' : ''}${allDone ? ' alldone' : ''}" data-mday="${k}">
      <b>${d.getDate()}</b><span class="mlines">${lines}</span><span class="mdots">${dots}</span></button>`;
  }
  const inMonth = sel >= iso(first) && sel <= iso(last);
  view.innerHTML = `<section class="narrow wide-month">
    <div class="top">${brand}</div>
    <div class="month-h"><h1>${MON_N[first.getMonth()]} <span>${first.getFullYear()}</span></h1><div>
      ${monthCur !== monthKey(new Date()) ? '<button class="arrow" data-mnow style="width:auto;padding:0 12px;font-size:12px;color:var(--gold)">Сегодня</button>' : ''}
      <button class="arrow" data-mshift="-1" title="Прошлый месяц">${svg('left', 2)}</button>
      <button class="arrow" data-mshift="1" title="Следующий месяц">${svg('right', 2)}</button></div></div>
    <div class="card mcal">
      <div class="mgrid mhead">${['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map(x => `<span>${x}</span>`).join('')}</div>
      <div class="mgrid">${cells}</div>
    </div>
    ${inMonth ? await dayCard(false) : '<p class="hint" style="text-align:center">Выберите день, чтобы посмотреть и добавить дела</p>'}
  </section>`;
  view.querySelectorAll('[data-mday]').forEach(b => b.onclick = () => {
    sel = b.dataset.mday; const y = window.scrollY;
    screenMonth().then(() => { window.scrollTo(0, y); const c = view.querySelector('#day-card'); if (c && c.getBoundingClientRect().top > innerHeight - 120) c.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  });
  view.querySelectorAll('[data-mshift]').forEach(b => b.onclick = () => { monthCur = shiftMonth(monthCur, +b.dataset.mshift); screenMonth(); });
  const now = view.querySelector('[data-mnow]'); if (now) now.onclick = () => { monthCur = monthKey(new Date()); sel = todayIso(); screenMonth(); };
  if (inMonth) bindDayCard(() => { const y = window.scrollY; return screenMonth().then(() => window.scrollTo(0, y)); });
}

function screenMore() {
  chrome(true, 'more');
  view.innerHTML = `<section class="narrow"><div class="top">${brand}</div><h1>Ещё</h1>
    <div class="card" style="margin-top:18px"><ul class="menu">
      <li><button data-href="#/balance">${svg('balance')}Колесо баланса<span class="go">›</span></button></li>
      <li><button data-href="#/library">${svg('library')}Библиотека<span class="go">›</span></button></li>
      <li><button data-href="#/settings">${svg('settings')}Настройки<span class="go">›</span></button></li>
    </ul></div></section>`;
  view.querySelectorAll('[data-href]').forEach(b => b.onclick = () => location.hash = b.dataset.href);
}

function isStandalone() {
  return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
}
function installHint() {
  if (isStandalone()) return '<p class="hint">Приложение уже установлено на это устройство ✦</p>';
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua)) return '<p class="hint">На iPhone: откройте эту страницу в Safari, нажмите кнопку «Поделиться» (квадрат со стрелкой) и выберите «На экран „Домой“».</p>';
  if (installEvt) return '<button class="btn wide" id="install">Установить на это устройство</button>';
  if (/Android/.test(ua)) return '<p class="hint">На Android: откройте меню браузера (три точки) и выберите «Установить приложение» или «Добавить на главный экран».</p>';
  return '<p class="hint">На компьютере: в Chrome или Edge нажмите значок установки справа в адресной строке или откройте меню браузера → «Установить Созвездие».</p>';
}

/* ---------- big goals ---------- */
const imgUrls = {};   // image id -> object URL, so pictures are not re-decoded on every render
async function imgUrl(id) {
  if (imgUrls[id]) return imgUrls[id];
  const r = await DB.get('images', id);
  if (!r || r.deleted || !r.blob) return null;
  return (imgUrls[id] = URL.createObjectURL(r.blob));
}
async function saveImage(id, file) {
  // shrink to max 1200 px on the long side, JPEG ~80%: a phone photo of 4 MB becomes ~150 KB
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1200 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.8));
  await DB.put('images', { id, blob, type: 'image/jpeg' });
  if (imgUrls[id]) { URL.revokeObjectURL(imgUrls[id]); delete imgUrls[id]; }
}
// picture straight from the cover: tap «Добавить картинку», pick a photo, done
const PIC = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5-5-8 8"/></svg>`;
function bindPicChips(rerender) {
  view.querySelectorAll('[data-pic]').forEach(l => {
    l.onclick = e => e.stopPropagation();          // do not open the goal when the chip is tapped in the list
    l.querySelector('input').onchange = async e => {
      const file = e.target.files[0]; if (!file) return;
      l.classList.add('busy');
      try { await saveImage('goal-' + l.dataset.pic, file); toast('Картинка добавлена'); } catch (err) { toast('Не получилось загрузить картинку'); }
      rerender();
    };
  });
}
const COVER_STUB = `<div class="cover-stub"><svg viewBox="0 0 200 110" fill="none">
  <path d="M30 80 L62 52 L100 60 L128 30 L168 42" stroke="currentColor" stroke-width="1.2" opacity=".7"/>
  <path d="M100 60 L118 88" stroke="currentColor" stroke-width="1.2" opacity=".7"/>
  ${[[30, 80], [62, 52], [100, 60], [128, 30], [168, 42], [118, 88]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i === 3 ? 3.5 : 2.5}" fill="currentColor"/>`).join('')}
</svg></div>`;
async function coverHtml(g) {
  const u = await imgUrl('goal-' + g.id);
  return u ? `<img class="cover" src="${u}" alt="">` : COVER_STUB;
}
const goalSteps = async id => (await DB.byIndex('steps', 'goalId', id)).sort((a, b) => (a.order - b.order) || (a.createdAt - b.createdAt));
const allGoals = async () => (await DB.all('goals')).sort((a, b) => a.createdAt - b.createdAt);
const goalsWord = n => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? 'цель' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'цели' : 'целей'; };

async function goalCard(g) {
  const st = await goalSteps(g.id);
  const done = st.filter(s => s.done).length, n = st.length, pct = n ? Math.round(done / n * 100) : 0;
  const hasImg = !!(await imgUrl('goal-' + g.id));
  return `<div class="card goal${g.done ? ' achieved' : ''}" data-goal="${g.id}" role="button" tabindex="0">
    <div class="cover-box">${await coverHtml(g)}${g.done ? '<span class="badge">Сбылось ✦</span>' : ''}
      ${hasImg ? '' : `<label class="pic-chip" data-pic="${g.id}">${PIC} Добавить картинку<input type="file" accept="image/*" hidden></label>`}</div>
    <h2>${esc(g.title)}</h2>
    ${g.done ? `<p class="hint">${human(new Date(g.doneAt))} ${new Date(g.doneAt).getFullYear()}</p>`
      : `<div class="meta"><span>${n ? 'Готово ' + done + ' из ' + n : 'Добавьте шаги'}</span><b>${pct}%</b></div>
         <div class="bar"><i style="width:${pct}%"></i></div>`}
  </div>`;
}

async function screenGoals() {
  chrome(true, 'goals');
  const list = await allGoals();
  const active = list.filter(g => !g.done), achieved = list.filter(g => g.done);
  let html = '';
  for (const g of active) html += await goalCard(g);
  let doneHtml = '';
  for (const g of achieved.slice().reverse()) doneHtml += await goalCard(g);
  view.innerHTML = `<section class="narrow">
    <div class="top">${brand}</div>
    <h1>Большие дела</h1>
    <p class="sub">${active.length ? active.length + ' ' + goalsWord(active.length) + ' в пути' : 'Мечты, разбитые на шаги'}${achieved.length ? ' · сбылось: ' + achieved.length : ''}</p>
    <button class="btn wide" id="new-goal" style="margin:20px 0 16px">+ Новая цель</button>
    ${html ? `<div class="goals">${html}</div>` : `<div class="card"><p class="hint" style="text-align:center;margin:0">Здесь будут ваши большие цели: поездка, ремонт, новый навык. Разбейте мечту на шаги — и отмечайте звёздами.</p></div>`}
    ${doneHtml ? `<h3 class="section-t">Сбывшиеся ✦</h3><div class="goals small">${doneHtml}</div>` : ''}
  </section>`;
  view.querySelector('#new-goal').onclick = () => openGoalSheet(null);
  bindPicChips(screenGoals);
  view.querySelectorAll('[data-goal]').forEach(b => b.onclick = () => location.hash = '#/goal/' + b.dataset.goal);
}

async function screenGoal(id) {
  chrome(true, 'goals');
  const g = await DB.get('goals', id);
  if (!g || g.deleted) { location.hash = '#/goals'; return; }
  const y = window.scrollY;
  const st = await goalSteps(id);
  const done = st.filter(s => s.done).length, n = st.length, pct = n ? Math.round(done / n * 100) : 0;
  view.innerHTML = `<section class="narrow">
    <button class="back" data-href="#/goals">${svg('back', 2)}Все цели</button>
    <div class="card goal-page" id="day-card">
      <div class="cover-box big">${await coverHtml(g)}${g.done ? '<span class="badge">Сбылось ✦</span>' : ''}
        <label class="pic-chip" data-pic="${g.id}">${PIC} ${(await imgUrl('goal-' + g.id)) ? 'Сменить картинку' : 'Добавить картинку'}<input type="file" accept="image/*" hidden></label></div>
      <div class="card-h" style="margin-top:16px"><h2>${esc(g.title)}</h2></div>
      <div class="meta"><span>${n ? 'Готово ' + done + ' из ' + n : 'Пока нет шагов'}</span><b>${pct}%</b></div>
      <div class="bar"><i style="width:${pct}%"></i></div>
      ${n ? '<ul class="tasks">' + st.map(x => `<li class="task${x.done ? ' done' : ''}">
          <button class="chk" data-step="${x.id}" aria-label="Отметить">${CHECK_STAR}</button>
          <span>${esc(x.text)}</span>
          <button class="del" data-step-del="${x.id}" aria-label="Удалить">${svg('x', 2)}</button></li>`).join('') + '</ul>'
        : '<p class="empty">Разбейте цель на шаги — так её легче достичь ✦</p>'}
      <form class="add"><input placeholder="Новый шаг…" maxlength="200" enterkeyhint="done"><button type="submit" aria-label="Добавить">+</button></form>
    </div>
    <div class="goal-actions">
      <button class="btn-ghost" id="edit-goal">Изменить</button>
      <button class="btn-ghost" id="del-goal">Удалить цель</button>
    </div>
  </section>`;
  view.querySelector('.back').onclick = () => location.hash = '#/goals';
  const rerender = () => screenGoal(id);
  view.querySelectorAll('[data-step]').forEach(b => b.onclick = async () => {
    const s = await DB.get('steps', b.dataset.step); s.done = !s.done; await DB.put('steps', s);
    await checkGoalDone(id); rerender();
  });
  view.querySelectorAll('[data-step-del]').forEach(b => b.onclick = async () => {
    await DB.remove('steps', b.dataset.stepDel); await checkGoalDone(id); rerender(); toast('Шаг удалён');
  });
  view.querySelector('form.add').onsubmit = async e => {
    e.preventDefault();
    const v = e.target[0].value.trim(); if (!v) return;
    await DB.put('steps', { goalId: id, text: v, done: false, order: st.length, createdAt: Date.now() });
    await checkGoalDone(id); await rerender();
    view.querySelector('form.add input').focus();
  };
  view.querySelector('#edit-goal').onclick = () => openGoalSheet(g);
  bindPicChips(rerender);
  view.querySelector('#del-goal').onclick = async () => {
    if (!confirm('Удалить цель «' + g.title + '» со всеми шагами?')) return;
    for (const s of st) await DB.remove('steps', s.id);
    await DB.remove('images', 'goal-' + id);
    await DB.remove('goals', id);
    location.hash = '#/goals'; toast('Цель удалена');
  };
  window.scrollTo(0, y);
}

// all steps done -> the goal has come true (and back, if a step is unchecked or added)
async function checkGoalDone(id) {
  const g = await DB.get('goals', id), st = await goalSteps(id);
  const all = st.length > 0 && st.every(s => s.done);
  if (all && !g.done) { g.done = true; g.doneAt = Date.now(); await DB.put('goals', g); celebrate(g.title); }
  else if (!all && g.done) { g.done = false; g.doneAt = null; await DB.put('goals', g); }
}
function celebrate(title) {
  const o = document.createElement('div');
  o.className = 'sheet celebrate';
  let stars = '';
  for (let i = 0; i < 14; i++) stars += `<i style="left:${Math.random() * 100}%;top:${Math.random() * 100}%;animation-delay:${(Math.random() * 1.2).toFixed(2)}s"></i>`;
  o.innerHTML = `<div class="cele-box">${stars}
    <svg class="cele-star" viewBox="0 0 24 24"><path d="${STAR_PATH}"/></svg>
    <h2>Цель сбылась!</h2><p>«${esc(title)}»</p>
    <button class="btn wide">Ура ✦</button></div>`;
  document.body.appendChild(o);
  const close = () => o.remove();
  o.querySelector('button').onclick = close;
  o.onclick = e => { if (e.target === o) close(); };
}

async function openGoalSheet(g) {
  const sheet = document.createElement('div');
  sheet.className = 'sheet';
  document.body.appendChild(sheet); document.body.classList.add('locked');
  const close = () => { sheet.remove(); document.body.classList.remove('locked'); };
  sheet.onclick = e => { if (e.target === sheet) close(); };
  let file = null, removeImg = false;
  const hasImg = g ? !!(await imgUrl('goal-' + g.id)) : false;
  sheet.innerHTML = `<div class="sheet-box">
    <div class="sheet-h"><h2>${g ? 'Изменить цель' : 'Новая цель'}</h2><button class="icon-btn" data-close aria-label="Закрыть">${svg('x', 2)}</button></div>
    <label class="lbl">Название<input class="field" id="gt" maxlength="80" placeholder="Например, на лыжах в Альпы" value="${g ? esc(g.title) : ''}"></label>
    <div class="lbl">Картинка</div>
    <div class="pick">
      <div class="pick-prev" id="prev">${g && hasImg ? `<img src="${await imgUrl('goal-' + g.id)}" alt="">` : COVER_STUB}</div>
      <div class="pick-btns">
        <label class="btn-ghost">Выбрать фото<input type="file" accept="image/*" id="gf" hidden></label>
        <button class="link-del" id="gr" ${g && hasImg ? '' : 'hidden'}>Убрать картинку</button>
      </div>
    </div>
    <button class="btn wide" id="gsave" style="margin-top:20px">${g ? 'Сохранить' : 'Создать цель'}</button>
  </div>`;
  const t = sheet.querySelector('#gt'); if (!g) t.focus();
  sheet.querySelector('[data-close]').onclick = close;
  sheet.querySelector('#gf').onchange = e => {
    file = e.target.files[0]; if (!file) return; removeImg = false;
    sheet.querySelector('#prev').innerHTML = `<img src="${URL.createObjectURL(file)}" alt="">`;
    sheet.querySelector('#gr').hidden = false;
  };
  sheet.querySelector('#gr').onclick = () => {
    file = null; removeImg = true;
    sheet.querySelector('#prev').innerHTML = COVER_STUB; sheet.querySelector('#gr').hidden = true;
  };
  sheet.querySelector('#gsave').onclick = async () => {
    const title = t.value.trim(); if (!title) { t.focus(); return; }
    const btn = sheet.querySelector('#gsave'); btn.disabled = true; btn.textContent = 'Сохраняю…';
    const rec = g ? Object.assign(g, { title }) : { title, done: false, doneAt: null, createdAt: Date.now() };
    await DB.put('goals', rec);
    try {
      if (file) await saveImage('goal-' + rec.id, file);
      else if (removeImg) { await DB.remove('images', 'goal-' + rec.id); if (imgUrls['goal-' + rec.id]) { URL.revokeObjectURL(imgUrls['goal-' + rec.id]); delete imgUrls['goal-' + rec.id]; } }
    } catch (err) { toast('Не получилось загрузить картинку'); }
    close();
    if (g) route(); else location.hash = '#/goal/' + rec.id;
  };
}

/* ---------- wheel of life (balance) ---------- */
const SPHERE_KEYS = ['health', 'family', 'friends', 'rest', 'creativity', 'growth', 'work', 'money'];
const SPHERE_DEF = ['Здоровье', 'Семья', 'Друзья', 'Отдых', 'Творчество', 'Развитие', 'Работа', 'Финансы'];
let sphereNames = SPHERE_DEF.slice();
const MON_IN = ['январе', 'феврале', 'марте', 'апреле', 'мае', 'июне', 'июле', 'августе', 'сентябре', 'октябре', 'ноябре', 'декабре'];
const monthKey = d => d.getFullYear() + '-' + pad(d.getMonth() + 1);
const monthOf = k => { const [y, m] = k.split('-').map(Number); return new Date(y, m - 1, 1); };
const shiftMonth = (k, n) => { const d = monthOf(k); d.setMonth(d.getMonth() + n); return monthKey(d); };
let balMonth = monthKey(new Date());
async function getScores(k) { const r = await DB.get('balance', 'balance-' + k); return r && !r.deleted ? r.scores || {} : {}; }
function avgOf(sc) { const v = SPHERE_KEYS.map(k => sc[k]).filter(Boolean); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; }
const fmt1 = x => x.toFixed(1).replace('.', ',');

// wheel: 8 coloured sectors, each filled ring by ring up to the score; a badge with the score sits on the edge
const SPH_COL = ['#7fd6c4', '#f5b07a', '#f19bb0', '#c59bf0', '#8fb0f5', '#7cc8ef', '#c7d97a', '#f3c879'];
const SPH_TXT_DARK = ['#8fe0cf', '#f7bc8e', '#f4aabd', '#cfaaf3', '#a3bff7', '#93d2f1', '#d1e08f', '#f5d08f'];
const SPH_TXT_LIGHT = ['#2f8f7f', '#b8662a', '#b34766', '#7b48b5', '#3e62b8', '#2b7fae', '#6f8a1f', '#a87418'];
let balSel = null;
function starSvg(sc, big, selIdx) {
  const S = big ? 320 : 60, c = S / 2, r0 = big ? 52 : 10, r1 = big ? 128 : 29, step = (r1 - r0) / 10, gap = big ? 1.2 : 2;
  const P = (deg, rr) => { const a = (deg - 90) * Math.PI / 180; return [c + rr * Math.cos(a), c + rr * Math.sin(a)]; };
  const sector = (a0, a1, ra, rb) => {
    const [x0, y0] = P(a0, rb), [x1, y1] = P(a1, rb), [x2, y2] = P(a1, ra), [x3, y3] = P(a0, ra);
    return `M${x0.toFixed(1)} ${y0.toFixed(1)} A${rb} ${rb} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)} A${ra} ${ra} 0 0 0 ${x3.toFixed(1)} ${y3.toFixed(1)}Z`;
  };
  let s = '', badges = '';
  SPHERE_KEYS.forEach((k, i) => {
    const a0 = i * 45 - 22.5 + gap / 2, a1 = i * 45 + 22.5 - gap / 2, v = sc[k] || 0;
    s += `<path d="${sector(a0, a1, r0, r1)}" class="sec-bg"/>`;
    if (v) {
      s += `<path d="${sector(a0, a1, r0, r0 + v * step)}" fill="${SPH_COL[i]}" class="sec${i === selIdx ? ' sel' : ''}"/>`;
      if (big) for (let n = 1; n < v; n++) { const rr = r0 + n * step, [x0, y0] = P(a0 + 1, rr), [x1, y1] = P(a1 - 1, rr); s += `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)} A${rr} ${rr} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}" class="ring-line"/>`; }
      if (big) { const [bx, by] = P(i * 45, r0 + v * step - 1); badges += `<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="13" fill="${SPH_COL[i]}" class="badge-c"/><text x="${bx.toFixed(1)}" y="${(by + 4.5).toFixed(1)}" class="badge-t">${v}</text>`; }
    }
  });
  return `<svg viewBox="0 0 ${S} ${S}" class="${big ? 'wheel' : 'wheel-mini'}" ${big ? 'id="wheel"' : ''}>${s}<circle cx="${c}" cy="${c}" r="${r0 - (big ? 4 : 2)}" class="ray-core"/>${badges}</svg>`;
}

async function screenBalance() {
  chrome(true, 'more');
  const y = window.scrollY;
  const cur = monthKey(new Date());
  const sc = await getScores(balMonth), prev = await getScores(shiftMonth(balMonth, -1));
  const avg = avgOf(sc), pavg = avgOf(prev);
  const d = monthOf(balMonth), pd = monthOf(shiftMonth(balMonth, -1));
  let cmp = '';
  if (avg != null && pavg != null) {
    const diff = avg - pavg;
    cmp = Math.abs(diff) < 0.05 ? `Как в ${MON_IN[pd.getMonth()]}` : `В ${MON_IN[pd.getMonth()]} было ${fmt1(pavg)} ${diff > 0 ? '↑' : '↓'}`;
  }
  const rows = SPHERE_KEYS.map((k, i) => {
    const v = sc[k] || 0, pv = prev[k] || 0;
    const tr = v && pv && v !== pv ? `<span class="trend ${v > pv ? 'up' : 'down'}">${v > pv ? '↑' : '↓'}${Math.abs(v - pv)}</span>` : '';
    let dots = '';
    for (let n = 1; n <= 10; n++) dots += `<button class="sdot${n <= v ? ' on' : ''}" data-sp="${k}" data-v="${n}" aria-label="${esc(sphereNames[i])}: ${n}"></button>`;
    return `<div class="sphere"><div class="sphere-h"><span>${esc(sphereNames[i])}</span>${tr}<b>${v || '—'}</b></div><div class="sdots">${dots}</div></div>`;
  }).join('');
  view.innerHTML = `<section class="narrow">
    <button class="back" data-href="#/more">${svg('back', 2)}Назад</button>
    <h1>Колесо баланса</h1>
    <p class="sub">Оцените каждую сферу жизни от 1 до 10 — раз в месяц</p>
    <div class="month-nav">
      <button class="arrow" data-m="-1" aria-label="Прошлый месяц">${svg('left', 2)}</button>
      <span>${MON_N[d.getMonth()]} ${d.getFullYear()}</span>
      <button class="arrow" data-m="1" aria-label="Следующий месяц" ${balMonth >= cur ? 'disabled' : ''}>${svg('right', 2)}</button>
    </div>
    <div class="card wheel-card">
      <div class="wheel-wrap">${starSvg(sc, true, balSel)}
        <div class="wheel-avg"><b>${avg == null ? '—' : fmt1(avg)}</b><small>из 10</small></div>
        ${SPHERE_KEYS.map((k, i) => { const a = -Math.PI / 2 + i * Math.PI / 4; return `<span class="wl" style="left:${(50 + 46 * Math.cos(a)).toFixed(1)}%;top:${(50 + 46 * Math.sin(a)).toFixed(1)}%;color:${(document.body.classList.contains('light') ? SPH_TXT_LIGHT : SPH_TXT_DARK)[i]}">${esc(sphereNames[i])}</span>`; }).join('')}
      </div>
      <p class="wheel-sel">${balSel != null ? `<span style="color:${(document.body.classList.contains('light') ? SPH_TXT_LIGHT : SPH_TXT_DARK)[balSel]}">${esc(sphereNames[balSel])}</span> ${sc[SPHERE_KEYS[balSel]] || '—'} / 10` : 'Нажмите на кольцо в секторе, чтобы поставить оценку'}</p>
      ${cmp ? `<p class="hint" style="text-align:center">${cmp}</p>` : ''}
    </div>
    <div class="card">${rows}</div>
    <div class="goal-actions"><button class="btn-ghost" id="rename">Переименовать сферы</button></div>
  </section>`;
  view.querySelector('.back').onclick = () => location.hash = '#/more';
  view.querySelectorAll('[data-m]').forEach(b => b.onclick = () => {
    const n = shiftMonth(balMonth, +b.dataset.m); if (n > cur) return; balMonth = n; screenBalance();
  });
  view.querySelectorAll('[data-sp]').forEach(b => b.onclick = async () => {
    const s2 = await getScores(balMonth), k = b.dataset.sp, v = +b.dataset.v;
    if (s2[k] === v) delete s2[k]; else s2[k] = v;     // tap the current score again to clear it
    balSel = SPHERE_KEYS.indexOf(k);
    await DB.put('balance', { id: 'balance-' + balMonth, month: balMonth, scores: s2 });
    screenBalance();
  });
  const wheel = view.querySelector('#wheel');
  wheel.onclick = async e => {
    const b = wheel.getBoundingClientRect(), k = 320 / b.width;
    const x = (e.clientX - b.left) * k - 160, y = (e.clientY - b.top) * k - 160, rr = Math.hypot(x, y);
    if (rr < 52 || rr > 142) return;
    const deg = (Math.atan2(y, x) * 180 / Math.PI + 90 + 360 + 22.5) % 360, idx = Math.floor(deg / 45);
    const v = Math.max(1, Math.min(10, Math.ceil((rr - 52) / 7.6)));
    const s2 = await getScores(balMonth); s2[SPHERE_KEYS[idx]] = v; balSel = idx;
    await DB.put('balance', { id: 'balance-' + balMonth, month: balMonth, scores: s2 });
    screenBalance();
  };
  view.querySelector('#rename').onclick = openRenameSheet;
  window.scrollTo(0, y);
}

function openRenameSheet() {
  const sheet = document.createElement('div');
  sheet.className = 'sheet';
  document.body.appendChild(sheet); document.body.classList.add('locked');
  const close = () => { sheet.remove(); document.body.classList.remove('locked'); };
  sheet.onclick = e => { if (e.target === sheet) close(); };
  sheet.innerHTML = `<div class="sheet-box">
    <div class="sheet-h"><h2>Сферы жизни</h2><button class="icon-btn" data-close aria-label="Закрыть">${svg('x', 2)}</button></div>
    ${sphereNames.map((n, i) => `<label class="lbl" style="margin-top:10px">${SPHERE_DEF[i]}<input class="field" data-ren="${i}" maxlength="20" value="${esc(n)}"></label>`).join('')}
    <button class="btn wide" id="rsave" style="margin-top:18px">Сохранить</button>
    <button class="link-del" id="rreset">Вернуть исходные названия</button>
  </div>`;
  sheet.querySelector('[data-close]').onclick = close;
  sheet.querySelector('#rsave').onclick = async () => {
    sphereNames = [...sheet.querySelectorAll('[data-ren]')].map((x, i) => x.value.trim() || SPHERE_DEF[i]);
    await DB.setSetting('spheres', sphereNames); close(); screenBalance(); toast('Сохранено');
  };
  sheet.querySelector('#rreset').onclick = async () => {
    sphereNames = SPHERE_DEF.slice(); await DB.setSetting('spheres', sphereNames); close(); screenBalance();
  };
}

/* ---------- diary ---------- */
// faces for the mood of the day, 1 = sad … 5 = happy
const MOOD_MOUTH = ['M8 16.5c1.2-1.6 2.5-2.3 4-2.3s2.8.7 4 2.3', 'M8.5 16c1-.8 2.2-1.1 3.5-1.1s2.5.3 3.5 1.1', 'M8.5 15.5h7', 'M8.5 14.8c1 .9 2.2 1.3 3.5 1.3s2.5-.4 3.5-1.3', 'M7.8 14c1.1 1.8 2.5 2.7 4.2 2.7s3.1-.9 4.2-2.7'];
const MOOD_NAME = ['Грустно', 'Так себе', 'Нормально', 'Хорошо', 'Отлично'];
const moodSvg = m => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="9.2"/><circle cx="9" cy="10" r=".9" fill="currentColor"/><circle cx="15" cy="10" r=".9" fill="currentColor"/><path d="${MOOD_MOUTH[m - 1]}"/></svg>`;
const fullDate = d => human(d) + (d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : '') + ', ' + DOW[d.getDay()].toLowerCase();

async function photosHtml(ids, big) {
  const urls = (await Promise.all((ids || []).map(imgUrl))).filter(Boolean);
  if (!urls.length) return '';
  return `<div class="ph ph${Math.min(urls.length, 4)}${big ? ' big' : ''}">${urls.map(u => `<img src="${u}" alt="" loading="lazy">`).join('')}</div>`;
}

async function screenDiary() {
  chrome(true, 'diary');
  const notes = await DB.all('diary');
  const sums = (await DB.all('notes')).filter(n => n.text && n.text.trim() && n.date);
  const byDate = {};
  notes.forEach(n => (byDate[n.date] = byDate[n.date] || { notes: [], sum: null }).notes.push(n));
  sums.forEach(n => (byDate[n.date] = byDate[n.date] || { notes: [], sum: null }).sum = n);
  const dates = Object.keys(byDate).sort().reverse();
  let feed = '';
  for (const d of dates) {
    const g = byDate[d];
    g.notes.sort((a, b) => b.createdAt - a.createdAt);
    let cards = '';
    for (const n of g.notes) cards += `<div class="card note-card" data-note="${n.id}" role="button" tabindex="0">
        ${await photosHtml(n.photos)}
        ${n.text ? `<p class="nt">${esc(n.text)}</p>` : ''}
        <div class="nmeta">${n.mood ? `<span class="mood m${n.mood}">${moodSvg(n.mood)}${MOOD_NAME[n.mood - 1]}</span>` : ''}<span>${new Date(n.createdAt).toTimeString().slice(0, 5)}</span></div>
      </div>`;
    if (g.sum) cards += `<div class="card note-card sum" data-sum="${d}" role="button" tabindex="0"><div class="sum-t">Итог дня</div><p class="nt">${esc(g.sum.text)}</p></div>`;
    feed += `<div class="day-group"><div class="dg-h">${fullDate(parse(d))}</div>${cards}</div>`;
  }
  view.innerHTML = `<section class="narrow">
    <div class="top">${brand}</div>
    <h1>Дневник</h1>
    <p class="sub">Заметки, фото и итоги дней</p>
    <button class="btn wide" id="new-note" style="margin:20px 0 6px">+ Новая заметка</button>
    ${feed || `<div class="card" style="margin-top:14px"><p class="hint" style="text-align:center;margin:0">Здесь будет ваша история: моменты дня, фото, мысли и настроение. Итоги дня из «Моего дня» тоже появятся здесь.</p></div>`}
  </section>`;
  view.querySelector('#new-note').onclick = () => openNoteSheet(null);
  view.querySelectorAll('[data-note]').forEach(b => b.onclick = () => location.hash = '#/note/' + b.dataset.note);
  view.querySelectorAll('[data-sum]').forEach(b => b.onclick = () => { sel = b.dataset.sum; location.hash = '#/day'; });
}

async function screenNote(id) {
  chrome(true, 'diary');
  const n = await DB.get('diary', id);
  if (!n || n.deleted) { location.hash = '#/diary'; return; }
  view.innerHTML = `<section class="narrow">
    <button class="back" data-href="#/diary">${svg('back', 2)}Дневник</button>
    <h1 style="font-size:32px">${fullDate(parse(n.date))}</h1>
    ${n.mood ? `<p class="mood big m${n.mood}">${moodSvg(n.mood)}${MOOD_NAME[n.mood - 1]}</p>` : ''}
    <div class="card note-full">
      ${await photosHtml(n.photos, true)}
      ${n.text ? `<p class="nt full">${esc(n.text)}</p>` : ''}
    </div>
    <div class="goal-actions"><button class="btn-ghost" id="edit-note">Изменить</button><button class="btn-ghost" id="del-note">Удалить</button></div>
  </section>`;
  view.querySelector('.back').onclick = () => location.hash = '#/diary';
  view.querySelector('#edit-note').onclick = () => openNoteSheet(n);
  view.querySelector('#del-note').onclick = async () => {
    if (!confirm('Удалить эту заметку?')) return;
    for (const pid of n.photos || []) await DB.remove('images', pid);
    await DB.remove('diary', id); location.hash = '#/diary'; toast('Заметка удалена');
  };
  view.querySelectorAll('.note-full img').forEach(im => im.onclick = () => window.open(im.src, '_blank'));
}

// dictation into a text field: tap the mic, speak, the words are added to the text
function dictateInto(ta, btn) {
  if (!SpeechRec) { toast(IS_OPERA ? 'В Opera голос не работает — откройте в Chrome или Edge' : 'Здесь голос не работает — нажмите микрофон на клавиатуре'); ta.focus(); return null; }
  if (!navigator.onLine) { toast('Для голоса нужен интернет'); return null; }
  const rec = new SpeechRec(); rec.lang = 'ru-RU'; rec.interimResults = true; rec.continuous = true;
  const base = ta.value ? ta.value.replace(/\s*$/, ' ') : '';
  let heard = false;
  const silence = setTimeout(() => { if (!heard) { try { rec.abort(); } catch (e) {} toast('Голос не распознался — проверьте интернет и доступ к микрофону'); } }, 7000);
  rec.onresult = e => {
    heard = true; clearTimeout(silence);
    const t = [...e.results].map(r => r[0].transcript).join(' ').trim();
    ta.value = base + (t ? t.charAt(0).toUpperCase() + t.slice(1) : '');
  };
  const stop = () => { btn.classList.remove('on'); btn.onclick = () => { const r2 = dictateInto(ta, btn); }; };
  rec.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') toast('Разрешите приложению доступ к микрофону'); else if (e.error === 'network') toast('Нет интернета — голос не распознать'); stop(); };
  rec.onend = () => { clearTimeout(silence); stop(); };
  try { rec.start(); btn.classList.add('on'); btn.onclick = () => { try { rec.stop(); } catch (e) {} }; } catch (e) { toast('Не получилось включить микрофон'); return null; }
  return rec;
}

async function openNoteSheet(n) {
  const sheet = document.createElement('div');
  sheet.className = 'sheet';
  document.body.appendChild(sheet); document.body.classList.add('locked');
  let rec = null;
  const close = () => { try { rec && rec.stop(); } catch (e) {} sheet.remove(); document.body.classList.remove('locked'); };
  sheet.onclick = e => { if (e.target === sheet) close(); };
  const keep = (n && n.photos ? n.photos.slice() : []);   // existing photo ids
  const added = [];                                          // new File objects
  let mood = n ? n.mood || null : null;
  const draw = async () => {
    const keepUrls = await Promise.all(keep.map(imgUrl));
    const thumbs = keep.map((id, i) => `<div class="thumb"><img src="${keepUrls[i]}" alt=""><button data-rk="${i}" aria-label="Убрать">${svg('x', 2)}</button></div>`).join('')
      + added.map((f, i) => `<div class="thumb"><img src="${URL.createObjectURL(f)}" alt=""><button data-ra="${i}" aria-label="Убрать">${svg('x', 2)}</button></div>`).join('');
    const box = sheet.querySelector('.sheet-box');
    const text = box ? box.querySelector('#nt').value : (n ? n.text || '' : '');
    const date = box ? box.querySelector('#nd').value : (n ? n.date : todayIso());
    sheet.innerHTML = `<div class="sheet-box">
      <div class="sheet-h"><h2>${n ? 'Заметка' : 'Новая заметка'}</h2><button class="icon-btn" data-close aria-label="Закрыть">${svg('x', 2)}</button></div>
      <label class="lbl">Дата<input class="field" id="nd" type="date" value="${date}" max="${todayIso()}"></label>
      <div class="lbl" style="margin-bottom:-6px">Текст</div>
      <div class="ta-wrap"><textarea class="note" id="nt" rows="5" placeholder="Что было сегодня? Что запомнилось, что порадовало…">${esc(text)}</textarea>
        <button class="mic small" id="nmic" aria-label="Надиктовать">${MIC}</button></div>
      <div class="lbl">Фото</div>
      <div class="thumbs">${thumbs}${keep.length + added.length < 4 ? `<label class="thumb add">${PIC}<span>Добавить</span><input type="file" accept="image/*" multiple hidden id="nf"></label>` : ''}</div>
      <div class="lbl">Настроение</div>
      <div class="moods">${[1, 2, 3, 4, 5].map(m => `<button class="mood-b m${m}${mood === m ? ' on' : ''}" data-mood="${m}" aria-label="${MOOD_NAME[m - 1]}">${moodSvg(m)}<small>${MOOD_NAME[m - 1]}</small></button>`).join('')}</div>
      <button class="btn wide" id="nsave" style="margin-top:20px">Сохранить</button>
    </div>`;
    sheet.querySelector('[data-close]').onclick = close;
    sheet.querySelector('#nmic').onclick = () => { rec = dictateInto(sheet.querySelector('#nt'), sheet.querySelector('#nmic')); };
    const nf = sheet.querySelector('#nf');
    if (nf) nf.onchange = e => { [...e.target.files].slice(0, 4 - keep.length - added.length).forEach(f => added.push(f)); draw(); };
    sheet.querySelectorAll('[data-rk]').forEach(b => b.onclick = () => { keep.splice(+b.dataset.rk, 1); draw(); });
    sheet.querySelectorAll('[data-ra]').forEach(b => b.onclick = () => { added.splice(+b.dataset.ra, 1); draw(); });
    sheet.querySelectorAll('[data-mood]').forEach(b => b.onclick = () => { mood = mood === +b.dataset.mood ? null : +b.dataset.mood; sheet.querySelectorAll('[data-mood]').forEach(x => x.classList.toggle('on', +x.dataset.mood === mood)); });
    sheet.querySelector('#nsave').onclick = async () => {
      const t = sheet.querySelector('#nt').value.trim(), d = sheet.querySelector('#nd').value || todayIso();
      if (!t && !keep.length && !added.length) { sheet.querySelector('#nt').focus(); return; }
      const btn = sheet.querySelector('#nsave'); btn.disabled = true; btn.textContent = 'Сохраняю…';
      const rec2 = n || { createdAt: Date.now(), photos: [] };
      if (!rec2.id) rec2.id = DB.uid();
      for (const old of (rec2.photos || []).filter(x => !keep.includes(x))) await DB.remove('images', old);
      const ids = keep.slice();
      for (const f of added) { const pid = 'diary-' + rec2.id + '-' + DB.uid().slice(0, 8); try { await saveImage(pid, f); ids.push(pid); } catch (e) { toast('Одно фото не загрузилось'); } }
      Object.assign(rec2, { date: d, text: t, mood, photos: ids });
      await DB.put('diary', rec2);
      close(); toast('Сохранено');
      if (location.hash.startsWith('#/note/')) route(); else if (location.hash === '#/diary') screenDiary(); else location.hash = '#/diary';
    };
  };
  await draw();
  if (!n) sheet.querySelector('#nt').focus();
}

/* ---------- library: PDF books ---------- */
// PDF.js (Mozilla, Apache-2.0) lives in lib/pdfjs and is loaded only when a book is opened or added
let pdfjsP = null;
const libUrl = f => new URL('lib/pdfjs/' + f, location.href.split('#')[0]).href;
function loadPdfjs() {
  if (!pdfjsP) pdfjsP = import(libUrl('pdf.min.mjs')).then(m => { m.GlobalWorkerOptions.workerSrc = libUrl('pdf.worker.min.mjs'); return m; })
    .catch(e => { pdfjsP = null; throw e; });
  return pdfjsP;
}
async function openPdf(blob) {
  const m = await loadPdfjs();
  return m.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), standardFontDataUrl: libUrl('standard_fonts/') }).promise;
}
const BOOK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h10l3 3v15H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M8 8h7M8 12h7M8 16h4"/></svg>`;
const BMARK = on => `<svg viewBox="0 0 24 24" fill="${on ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M6 3h12v18l-6-4-6 4z"/></svg>`;
const pagesWord = n => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? 'страница' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'страницы' : 'страниц'; };

async function addBook(file) {
  if (!file) return;
  if (!/pdf$/i.test(file.type) && !/\.pdf$/i.test(file.name)) { toast('Нужен файл PDF'); return; }
  toast('Добавляю книгу…');
  try {
    const doc = await openPdf(file);
    const id = DB.uid();
    // cover: the first page, small
    const pg = await doc.getPage(1), vp0 = pg.getViewport({ scale: 1 }), vp = pg.getViewport({ scale: 360 / vp0.width });
    const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
    await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
    const cover = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.8));
    await DB.put('images', { id: 'book-' + id, blob: cover, type: 'image/jpeg' });
    await DB.put('bookfiles', { id, blob: file, name: file.name });
    const title = file.name.replace(/\.pdf$/i, '').replace(/[_]+/g, ' ').trim() || 'Книга';
    await DB.put('books', { id, title, pages: doc.numPages, page: 1, bookmarks: [], addedAt: Date.now(), lastOpened: 0, size: file.size });
    doc.destroy();
    toast('Книга добавлена');
  } catch (e) {
    console.warn(e);
    toast(e && e.name === 'PasswordException' ? 'Книга защищена паролем — открыть нельзя' : 'Не получилось открыть этот PDF');
  }
}

async function screenLibrary() {
  chrome(true, 'more');
  const books = (await DB.all('books')).sort((a, b) => (b.lastOpened || b.addedAt) - (a.lastOpened || a.addedAt));
  let cards = '';
  for (const b of books) {
    const u = await imgUrl('book-' + b.id), pct = Math.round(b.page / b.pages * 100);
    cards += `<div class="book" data-book="${b.id}" role="button" tabindex="0">
      <div class="book-cover">${u ? `<img src="${u}" alt="">` : BOOK}<button class="book-more" data-bmenu="${b.id}" aria-label="Меню книги">${svg('more')}</button></div>
      <b>${esc(b.title)}</b>
      <div class="bar"><i style="width:${pct}%"></i></div>
      <small>стр. ${b.page} из ${b.pages} · ${pct}%</small></div>`;
  }
  view.innerHTML = `<section class="narrow">
    <button class="back" data-href="#/more">${svg('back', 2)}Назад</button>
    <h1>Библиотека</h1>
    <p class="sub">Книги в PDF — читаются и без интернета</p>
    <label class="btn wide add-book" style="margin:20px 0 16px">+ Добавить книгу (PDF)<input type="file" accept="application/pdf,.pdf" hidden id="bf"></label>
    ${cards ? `<div class="shelf">${cards}</div>` : `<div class="card"><p class="hint" style="text-align:center;margin:0">Добавьте свою первую книгу в формате PDF — с телефона или компьютера. Приложение запомнит, где вы остановились.</p></div>`}
  </section>`;
  view.querySelector('.back').onclick = () => location.hash = '#/more';
  view.querySelector('#bf').onchange = async e => { const lbl = view.querySelector('.add-book'); lbl.classList.add('busy'); await addBook(e.target.files[0]); screenLibrary(); };
  view.querySelectorAll('[data-book]').forEach(b => b.onclick = () => location.hash = '#/book/' + b.dataset.book);
  view.querySelectorAll('[data-bmenu]').forEach(btn => btn.onclick = e => {
    e.stopPropagation();
    const book = books.find(x => x.id === btn.dataset.bmenu); if (!book) return;
    bookMenu(book, async n => { book.page = n; await DB.put('books', book); location.hash = '#/book/' + book.id; }, screenLibrary);
  });
}

let readNight = false;
async function screenBook(id) {
  chrome(false);
  const book = await DB.get('books', id), file = await DB.get('bookfiles', id);
  if (!book || book.deleted || !file || file.deleted) { location.hash = '#/library'; return; }
  if (!file.blob) {
    // the book was added on another device: fetch it from the sheet once
    chrome(true, 'more');
    view.innerHTML = `<section class="narrow"><button class="back">${svg('back', 2)}К полке</button>
      <h1>${esc(book.title)}</h1><p class="sub" id="dl">${Sync.on ? 'Загружаю книгу из таблицы…' : 'Эта книга добавлена на другом устройстве. Подключите свою таблицу в Настройках, чтобы загрузить её.'}</p></section>`;
    view.querySelector('.back').onclick = () => location.hash = '#/library';
    if (!Sync.on) return;
    try {
      file.blob = await Sync.fetchBook(id, p => { const el = document.getElementById('dl'); if (el) el.textContent = 'Загружаю книгу из таблицы… ' + Math.round(p * 100) + '%'; });
    } catch (e) {
      const el = document.getElementById('dl'); if (el) el.textContent = 'Не получилось загрузить. ' + Sync.explain(e);
      return;
    }
    if (location.hash !== '#/book/' + id) return;
    chrome(false);
  }
  view.innerHTML = `<section class="reader">
    <div class="rbar">
      <button class="icon-btn" id="rback" aria-label="К полке">${svg('back', 2)}</button>
      <span class="rtitle">${esc(book.title)}</span>
      <button class="icon-btn" id="rbm" aria-label="Закладка"></button>
      <button class="icon-btn" id="rnight" aria-label="Ночное чтение">${svg('moon')}</button>
      <button class="icon-btn" id="rmenu" aria-label="Меню">${svg('more')}</button>
    </div>
    <div class="rpage${readNight ? ' night-read' : ''}" id="rpage"><canvas id="cv"></canvas><p class="hint rload" id="rload">Открываю книгу…</p></div>
    <div class="rnav">
      <button class="round" id="prev" aria-label="Назад">‹</button>
      <span class="pg">стр. <input id="pgi" type="number" inputmode="numeric" min="1" max="${book.pages}" value="${book.page}"> из ${book.pages}</span>
      <button class="round plus" id="next" aria-label="Дальше">›</button>
      <span class="zoom"><button class="zb" id="zout" aria-label="Мельче">−</button><button class="zb" id="zfit">по ширине</button><button class="zb" id="zin" aria-label="Крупнее">+</button></span>
    </div>
  </section>`;
  let doc;
  try { doc = await openPdf(file.blob); }
  catch (e) { view.querySelector('#rload').textContent = navigator.onLine ? 'Не получилось открыть книгу' : 'Читалка ещё не скачана — откройте библиотеку один раз с интернетом'; return; }
  const cv = view.querySelector('#cv'), box = view.querySelector('#rpage'), pgi = view.querySelector('#pgi');
  let page = Math.min(Math.max(1, book.page || 1), doc.numPages), zoom = 1, task = null, saveT;
  const drawBm = () => { view.querySelector('#rbm').innerHTML = BMARK((book.bookmarks || []).includes(page)); view.querySelector('#rbm').classList.toggle('on', (book.bookmarks || []).includes(page)); };
  async function render() {
    view.querySelector('#rload').hidden = true;
    const pg = await doc.getPage(page);
    const base = pg.getViewport({ scale: 1 }), dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const fit = (box.clientWidth - 2) / base.width, vp = pg.getViewport({ scale: fit * zoom * dpr });
    if (task) { try { task.cancel(); } catch (e) {} }
    cv.width = vp.width; cv.height = vp.height; cv.style.width = (vp.width / dpr) + 'px';
    task = pg.render({ canvasContext: cv.getContext('2d'), viewport: vp });
    try { await task.promise; } catch (e) { /* cancelled by a newer render */ }
    pgi.value = page; drawBm();
    clearTimeout(saveT);
    saveT = setTimeout(() => { book.page = page; book.lastOpened = Date.now(); DB.put('books', book); }, 600);
  }
  const go = n => { n = Math.min(Math.max(1, n), doc.numPages); if (n === page) return; page = n; box.scrollTo(0, 0); render(); };
  view.querySelector('#prev').onclick = () => go(page - 1);
  view.querySelector('#next').onclick = () => go(page + 1);
  pgi.onchange = () => go(parseInt(pgi.value, 10) || page);
  view.querySelector('#zin').onclick = () => { zoom = Math.min(3, +(zoom + 0.25).toFixed(2)); render(); };
  view.querySelector('#zout').onclick = () => { zoom = Math.max(0.5, +(zoom - 0.25).toFixed(2)); render(); };
  view.querySelector('#zfit').onclick = () => { zoom = 1; render(); };
  view.querySelector('#rback').onclick = () => { book.page = page; book.lastOpened = Date.now(); DB.put('books', book); doc.destroy(); location.hash = '#/library'; };
  view.querySelector('#rnight').onclick = async () => { readNight = !readNight; box.classList.toggle('night-read', readNight); await DB.setSetting('readNight', readNight); };
  view.querySelector('#rbm').onclick = async () => {
    const bm = book.bookmarks || (book.bookmarks = []), i = bm.indexOf(page);
    if (i >= 0) bm.splice(i, 1); else { bm.push(page); bm.sort((a, b) => a - b); }
    await DB.put('books', book); drawBm(); toast(i >= 0 ? 'Закладка убрана' : 'Закладка на стр. ' + page);
  };
  view.querySelector('#rmenu').onclick = () => bookMenu(book, go);
  // swipe to turn pages when the page is not zoomed in
  let sx = null, sy = null;
  box.ontouchstart = e => { if (e.touches.length === 1) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; } };
  box.ontouchend = e => {
    if (sx == null || zoom > 1) { sx = null; return; }
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(page + (dx < 0 ? 1 : -1));
  };
  const onKey = e => { if (!location.hash.startsWith('#/book/')) { document.removeEventListener('keydown', onKey); return; } if (e.target.tagName === 'INPUT') return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') go(page + 1); if (e.key === 'ArrowLeft' || e.key === 'PageUp') go(page - 1); };
  document.addEventListener('keydown', onKey);
  let rt; window.onresize = () => { if (!location.hash.startsWith('#/book/')) { window.onresize = null; return; } clearTimeout(rt); rt = setTimeout(render, 200); };
  render();
}

function bookMenu(book, go, onShelf) {
  const sheet = document.createElement('div');
  sheet.className = 'sheet';
  document.body.appendChild(sheet); document.body.classList.add('locked');
  const close = () => { sheet.remove(); document.body.classList.remove('locked'); };
  sheet.onclick = e => { if (e.target === sheet) close(); };
  const bm = book.bookmarks || [];
  sheet.innerHTML = `<div class="sheet-box">
    <div class="sheet-h"><h2>Книга</h2><button class="icon-btn" data-close aria-label="Закрыть">${svg('x', 2)}</button></div>
    <div class="sec-t" style="margin-top:0">Закладки</div>
    ${bm.length ? `<div class="results">${bm.map(n => `<button class="res" data-go="${n}"><span>Страница ${n}</span><b>›</b></button>`).join('')}</div>`
      : `<p class="hint">Пока нет. ${onShelf ? 'Откройте книгу и нажмите' : 'Нажмите'} на значок закладки вверху, чтобы отметить страницу.</p>`}
    <label class="lbl">Название<input class="field" id="btitle" maxlength="80" value="${esc(book.title)}"></label>
    <button class="btn wide" id="bsave" style="margin-top:12px">Сохранить название</button>
    <p class="hint" style="margin-top:14px">${book.pages} ${pagesWord(book.pages)} · ${(book.size / 1048576).toFixed(1).replace('.', ',')} МБ на устройстве</p>
    <button class="link-del" id="bdel">Удалить книгу</button>
  </div>`;
  sheet.querySelector('[data-close]').onclick = close;
  sheet.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { close(); go(+b.dataset.go); });
  sheet.querySelector('#bsave').onclick = async () => {
    const t = sheet.querySelector('#btitle').value.trim(); if (!t) return;
    book.title = t; await DB.put('books', book); close(); toast('Сохранено');
    if (onShelf) return onShelf();
    const el = view.querySelector('.rtitle'); if (el) el.textContent = t;
  };
  sheet.querySelector('#bdel').onclick = async () => {
    if (!confirm('Удалить книгу «' + book.title + '» с этого устройства?')) return;
    await DB.remove('bookfiles', book.id); await DB.remove('images', 'book-' + book.id); await DB.remove('books', book.id);
    close(); toast('Книга удалена');
    if (onShelf) onShelf(); else location.hash = '#/library';
  };
}

/* ---------- backgrounds ---------- */
const BGS = [
  ['night', 'Горы ночью', false],
  ['sea', 'Море на рассвете', true],
  ['dunes', 'Дюны', true],
  ['aurora', 'Северное сияние', true],
  ['nebula', 'Туманность', true]
];
let accent = 'indigo';   // colour theme for the light backgrounds: 'indigo' | 'plum'
function applyAccent(a) {
  accent = a === 'plum' ? 'plum' : 'indigo';
  document.body.classList.toggle('plum', accent === 'plum');
  try { localStorage.setItem('sz-accent', accent); } catch (e) {}
}
function applyBg(k) {
  const bg = BGS.find(b => b[0] === k) || BGS[0];
  document.body.dataset.bg = bg[0];
  document.body.classList.toggle('light', bg[2]);
  document.querySelector('meta[name=theme-color]').content = bg[2] ? '#eeeaf8' : '#0d1430';
  try { localStorage.setItem('sz-bg', bg[0]); } catch (e) {}   // read before first paint, see index.html
}

const opts = (list, cur, label = v => v) => list.map(v => `<option value="${v}"${v === cur ? ' selected' : ''}>${label(v)}</option>`).join('');

function screenSettings() {
  chrome(true, 'more');
  view.innerHTML = `<section class="narrow">
    <button class="back" data-href="#/more">${svg('back', 2)}Назад</button>
    <h1>Настройки</h1>
    <div class="card" style="margin-top:18px"><div class="label">Как к вам обращаться</div>
      <form id="name-form" style="display:flex;gap:10px;margin-top:12px">
        <input class="field" id="name" value="${esc(name)}" maxlength="40">
        <button class="btn" type="submit">Сохранить</button></form></div>
    <div class="card"><div class="label">Фон</div>
      <div class="bgs">${BGS.map(([k, l]) => `<button class="${document.body.dataset.bg === k ? 'on' : ''}" data-bgk="${k}">
        <img src="img/bg-${k}-thumb.jpg" alt="" loading="lazy">${l}</button>`).join('')}</div>
      <p class="hint" style="margin-top:14px">Цвета для светлых фонов:</p>
      <div class="accents"><button data-acc="indigo" class="${accent === 'indigo' ? 'on' : ''}"><i style="background:linear-gradient(160deg,#c8bcf6,#f3c6dc)"></i>Индиго</button>
        <button data-acc="plum" class="${accent === 'plum' ? 'on' : ''}"><i style="background:linear-gradient(160deg,#f6c1b0,#eaa9cb)"></i>Слива</button></div></div>
    <div class="card"><div class="label">Цели</div>
      <label class="row">Сон, часов<select id="g-sleep">${opts([6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10], goals.sleep, v => String(v).replace('.', ','))}</select></label>
      <label class="row">Вода, стаканов в день<select id="g-water">${opts([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16], goals.water)}</select></label>
      <label class="row">Объём стакана<select id="g-glass">${opts([150, 200, 250, 300, 330, 400, 500], goals.glass, v => v + ' мл')}</select></label>
      <label class="row">Быстрая отметка «Лёгкий», ккал<select id="q0">${opts([150, 200, 250, 300, 350, 400], goals.quick[0])}</select></label>
      <label class="row">«Обычный», ккал<select id="q1">${opts([300, 400, 450, 500, 550, 600, 700], goals.quick[1])}</select></label>
      <label class="row">«Плотный», ккал<select id="q2">${opts([600, 700, 800, 900, 1000, 1200], goals.quick[2])}</select></label>
      <label class="row">Калорий в день<select id="g-kcal">${opts([1200, 1300, 1400, 1500, 1600, 1700, 1800, 1900, 2000, 2100, 2200, 2300, 2400, 2500, 2700, 3000, 3500], goals.kcal, v => num(v))}</select></label>
    </div>
    <div class="card"><div class="label">Установка</div>${installHint()}</div>
    <div class="card" id="sync-card"></div>
    <div class="card" id="gem-card"></div>
  </section>`;
  drawSync(view.querySelector('#sync-card'));
  drawGemini(view.querySelector('#gem-card'));
  view.querySelector('.back').onclick = () => location.hash = '#/more';
  view.querySelector('#name-form').onsubmit = async e => {
    e.preventDefault();
    const v = view.querySelector('#name').value.trim(); if (!v) return;
    name = v; await DB.setSetting('name', v); toast('Сохранено');
  };
  [0, 1, 2].forEach(i => view.querySelector('#q' + i).onchange = async e => {
    goals.quick = goals.quick.slice(); goals.quick[i] = +e.target.value; await DB.setSetting('goals', goals); toast('Сохранено');
  });
  view.querySelectorAll('[data-acc]').forEach(b => b.onclick = async () => {
    applyAccent(b.dataset.acc); await DB.setSetting('accent', accent);
    view.querySelectorAll('[data-acc]').forEach(x => x.classList.toggle('on', x === b));
    if (!document.body.classList.contains('light')) toast('Будет видно на светлом фоне');
  });
  view.querySelectorAll('[data-bgk]').forEach(b => b.onclick = async () => {
    applyBg(b.dataset.bgk); await DB.setSetting('bg', b.dataset.bgk);
    view.querySelectorAll('[data-bgk]').forEach(x => x.classList.toggle('on', x === b));
  });
  [['g-sleep', 'sleep'], ['g-water', 'water'], ['g-glass', 'glass'], ['g-kcal', 'kcal']].forEach(([id, k]) => {
    view.querySelector('#' + id).onchange = async e => {
      goals[k] = +e.target.value; await DB.setSetting('goals', goals); toast('Сохранено');
    };
  });
  const ib = view.querySelector('#install');
  if (ib) ib.onclick = async () => { installEvt.prompt(); await installEvt.userChoice; installEvt = null; screenSettings(); };
}

/* ---------- calories from a photo (Gemini key) ---------- */
async function drawGemini(box) {
  if (!box) return;
  const key = await DB.getSetting('geminiKey', '');
  const about = `<p class="hint">На бесплатном тарифе Google может использовать присланные фото для улучшения своих продуктов. Gemini не работает в России, Беларуси и на Кубе. Калории по фото — примерные.</p>`;
  if (key) {
    box.innerHTML = `<div class="label">Калории по фото</div>
      <p class="sync-st">Ключ Gemini сохранён ✓</p>
      <p class="hint">В окне «Завтрак», «Обед»… рядом с микрофоном есть кнопка с камерой: сфотографируйте тарелку — приложение предложит блюда и калории, вы проверите.</p>
      ${about}
      <div class="goal-actions"><button class="btn-ghost" id="gk-del">Удалить ключ</button></div>`;
    box.querySelector('#gk-del').onclick = async () => {
      if (!confirm('Удалить ключ Gemini с этого устройства? Кнопка с камерой пропадёт.')) return;
      await DB.setSetting('geminiKey', ''); drawGemini(box);
    };
    return;
  }
  box.innerHTML = `<div class="label">Калории по фото</div>
    <p class="hint">Приложение может прикинуть калории по фото тарелки с помощью Gemini — искусственного интеллекта Google. Нужен ваш личный бесплатный ключ:</p>
    <ol class="hint steps"><li>Откройте <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> и войдите в свой Google-аккаунт.</li>
      <li>Нажмите «Create API key» (Создать ключ).</li><li>Скопируйте ключ и вставьте сюда.</li></ol>
    <p class="hint">Если у вас уже есть старый ключ с пометкой «Без ограничений» (Unrestricted, Uneingeschränkt), он не работает — Google отключил такие ключи в июне 2026. Создайте новый.</p>
    <p class="hint"><a class="help-link" href="help.html#photo">Подробнее в инструкции</a></p>
    <label class="lbl">Ключ Gemini<input class="field" id="gk" autocomplete="off" spellcheck="false" placeholder="Вставьте ключ — длинная строка из букв и цифр"></label>
    <button class="btn wide" id="gk-go" style="margin-top:14px">Сохранить и проверить</button>
    <p class="hint sync-err" id="gk-err" hidden></p>
    ${about}`;
  box.querySelector('#gk-go').onclick = async () => {
    const v = box.querySelector('#gk').value.trim(), btn = box.querySelector('#gk-go'), err = box.querySelector('#gk-err');
    if (!v) return box.querySelector('#gk').focus();
    err.hidden = true; btn.disabled = true; btn.textContent = 'Проверяю…';
    try { await Gemini.check(v); await DB.setSetting('geminiKey', v); toast('Ключ работает'); drawGemini(box); }
    catch (e) { err.textContent = Gemini.explain(e); err.hidden = false; btn.disabled = false; btn.textContent = 'Сохранить и проверить'; }
  };
}

/* ---------- my Google Sheet (sync) ---------- */
function syncStatusText(st) {
  if (st.state === 'busy') return st.msg || 'Сохраняю в таблицу…';
  if (st.state === 'error' || st.state === 'offline') return st.msg;
  if (!st.at) return 'Ещё не сохранялось';
  const d = new Date(st.at), t = pad(d.getHours()) + ':' + pad(d.getMinutes());
  return 'Всё сохранено в таблице · ' + (iso(d) === todayIso() ? 'сегодня в ' + t : d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }) + ' в ' + t);
}
function connectForm(btnText) {
  return `<label class="lbl">Адрес таблицы<input class="field" id="s-url" placeholder="https://script.google.com/macros/s/…/exec" autocomplete="off" spellcheck="false"></label>
    <label class="lbl">Ключ<input class="field" id="s-key" autocomplete="off" spellcheck="false"></label>
    <button class="btn wide" id="s-go" style="margin-top:14px">${btnText}</button>
    <p class="hint sync-err" id="s-err" hidden></p>`;
}
async function tryConnect(box, wait) {
  const btn = box.querySelector('#s-go'), err = box.querySelector('#s-err'), txt = btn.textContent;
  err.hidden = true; btn.disabled = true; btn.textContent = 'Проверяю…';
  try {
    await Sync.connect(box.querySelector('#s-url').value, box.querySelector('#s-key').value, wait);
    return true;
  } catch (e) {
    err.textContent = (e.code === 'url' || e.code === 'key') ? e.message : Sync.explain(e); err.hidden = false;
    return false;
  } finally { btn.disabled = false; btn.textContent = txt; }
}
async function drawSync(box) {
  if (!box) return;
  if (Sync.on) {
    const title = await DB.getSetting('syncTitle', '');
    box.innerHTML = `<div class="label">Моя Google Таблица</div>
      <p class="hint">Записи сохраняются на устройстве и в вашей таблице${title ? ' «' + esc(title) + '»' : ''}. На другом устройстве вставьте тот же адрес и ключ — и всё появится там.</p>
      <p class="sync-st" id="sync-st"></p>
      ${(Sync.status.missing || []).length || Sync.status.calendar === 'no_access' ? `<p class="hint sync-err">Таблице не хватает разрешения Google: ${esc((Sync.status.missing || []).join('; ') || 'Google Календарь — без него не приходят напоминания')}. <a class="help-link" href="help.html#problems">Как исправить</a></p>` : ''}
      <div class="goal-actions"><button class="btn" id="sync-now">Сохранить сейчас</button><button class="btn-ghost" id="sync-off">Отключить</button></div>`;
    paintSyncStatus(Sync.status);
    box.querySelector('#sync-now').onclick = () => Sync.run();
    box.querySelector('#sync-off').onclick = async () => {
      if (!confirm('Отключить таблицу? Записи останутся и на устройстве, и в таблице, но перестанут сохраняться туда.')) return;
      await Sync.disconnect(); drawSync(box);
    };
  } else {
    box.innerHTML = `<div class="label">Моя Google Таблица</div>
      <p class="hint">Сейчас записи хранятся только на этом устройстве. Подключите свою Google Таблицу — тогда они сохранятся в ней и появятся на других ваших устройствах.</p>
      <p class="hint"><a class="help-link" href="help.html#table">Как подключить — пошаговая инструкция</a></p>
      ${connectForm('Подключить')}`;
    box.querySelector('#s-go').onclick = async () => { if (await tryConnect(box, false)) { toast('Таблица подключена'); drawSync(box); } };
  }
}
function paintSyncStatus(st) {
  const el = document.getElementById('sync-st'); if (!el) return;
  el.textContent = syncStatusText(st);
  el.classList.toggle('warn', st.state === 'error' || st.state === 'offline');
}
window.addEventListener('sz-sync-status', e => paintSyncStatus(e.detail));

// data came from the sheet: take the new settings and redraw, unless the student is in the middle of something
let redrawLater = false;
window.addEventListener('sz-synced', async () => {
  const hadName = !!name;
  await loadSettings();
  for (const k in imgUrls) { URL.revokeObjectURL(imgUrls[k]); delete imgUrls[k]; }
  const busy = location.hash.startsWith('#/book/') || location.hash.startsWith('#/settings') || document.querySelector('.sheet')
    || (document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName));
  if (!hadName && name) return route();
  if (busy) { redrawLater = true; return; }
  route();
});

function screenWelcome() {
  chrome(false);
  view.innerHTML = `<section class="welcome">
    <img src="icons/icon-192.png" alt="">
    <h1>Созвездие</h1>
    <p class="sub">Дела, забота о себе, цели и дневник. Каждый отмеченный шаг загорается звездой.</p>
    <div class="card"><div class="label">Как к вам обращаться?</div>
      <form id="welcome-form" style="margin-top:12px">
        <input class="field" id="wname" placeholder="Ваше имя" maxlength="40" autocomplete="given-name">
        <button class="btn wide" type="submit" style="margin-top:12px">Начать</button></form></div>
    <button class="link-btn" id="w-have">Я уже пользуюсь «Созвездием» на другом устройстве</button>
    <div class="card" id="w-sync" hidden><div class="label">Моя Google Таблица</div>
      <p class="hint">Вставьте адрес и ключ своей таблицы — записи загрузятся из неё.</p>${connectForm('Подключить и загрузить')}</div>
  </section>`;
  view.querySelector('#w-have').onclick = () => { const c = view.querySelector('#w-sync'); c.hidden = false; c.querySelector('#s-url').focus(); };
  view.querySelector('#w-sync #s-go').onclick = async () => {
    const box = view.querySelector('#w-sync');
    if (!(await tryConnect(box, true))) return;
    await loadSettings();
    if (name) { location.hash = '#/today'; route(); }
    else { toast('Таблица подключена'); box.hidden = true; inp.focus(); }
  };
  const inp = view.querySelector('#wname'); inp.focus();
  view.querySelector('#welcome-form').onsubmit = async e => {
    e.preventDefault();
    const v = inp.value.trim(); if (!v) { inp.focus(); return; }
    name = v; await DB.setSetting('name', v);
    location.hash = '#/today'; route();
  };
}

/* ---------- router ---------- */
async function route() {
  redrawLater = false;
  if (!name) return screenWelcome();
  const parts = (location.hash.replace(/^#\/?/, '') || 'today').split('/'), r = parts[0];
  window.scrollTo(0, 0);
  switch (r) {
    case 'today': return screenHome();
    case 'day': return screenDay();
    case 'care': return screenCare();
    case 'goals': return screenGoals();
    case 'goal': return screenGoal(parts[1]);
    case 'diary': return screenDiary();
    case 'note': return screenNote(parts[1]);
    case 'more': return screenMore();
    case 'month': monthCur = monthKey(parse(sel)); return screenMonth();
    case 'balance': balMonth = monthKey(new Date()); return screenBalance();
    case 'library': return screenLibrary();
    case 'book': return screenBook(parts[1]);
    case 'settings': return screenSettings();
    default: location.hash = '#/today';
  }
}

window.addEventListener('hashchange', route);
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; });

// a new day: if the app stays open past midnight, move "today" forward
let lastDay = todayIso();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && todayIso() !== lastDay) { if (sel === lastDay) sel = todayIso(); lastDay = todayIso(); route(); }
});

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  // reload once when an updated version takes over (not on the very first install)
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js');
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloaded || !hadController) return; reloaded = true; location.reload();
  });
}
if (navigator.storage && navigator.storage.persist) navigator.storage.persist();

async function loadSettings() {
  const [n, g, bg, sp, ac, rn] = await Promise.all([DB.getSetting('name', ''), DB.getSetting('goals', null), DB.getSetting('bg', 'night'),
    DB.getSetting('spheres', null), DB.getSetting('accent', 'indigo'), DB.getSetting('readNight', false)]);
  readNight = !!rn;
  applyAccent(ac);
  if (sp && sp.length === 8) sphereNames = sp;
  name = n; if (g) goals = Object.assign(goals, g); if (!Array.isArray(goals.quick)) goals.quick = [300, 500, 800]; applyBg(bg);
}
migrateSleep().catch(() => {}).then(loadSettings).then(() => { route(); Sync.init(); });
})();
