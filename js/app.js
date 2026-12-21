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
const brand = `<div class="brand"><svg viewBox="0 0 24 24" fill="#e3c27f"><path d="${STAR_PATH}"/></svg>СОЗВЕЗДИЕ</div>`;
const CHECK_STAR = `<svg viewBox="0 0 24 24" fill="#1b1a2e"><path d="M12 1l2.8 8.2L23 12l-8.2 2.8L12 23l-2.8-8.2L1 12l8.2-2.8z"/></svg>`;

const TABS = [['today','Сегодня'],['care','Забота'],['goals','Цели'],['diary','Дневник'],['more','Ещё']];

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
  $('#side').innerHTML = brand + html;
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
  return list.sort((a, b) => (a.order - b.order) || (a.createdAt - b.createdAt));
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
        <span>${esc(x.text)}</span>
        <button class="del" data-del="${x.id}" aria-label="Удалить">${svg('x', 2)}</button></li>`).join('') + '</ul>'
      : '<p class="empty">На этот день пока нет дел ✦</p>'}
    <form class="add"><input placeholder="Новое дело…" maxlength="200" enterkeyhint="done"><button type="submit" aria-label="Добавить">+</button></form>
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
  card.querySelector('form').onsubmit = async e => {
    e.preventDefault();
    const v = e.target[0].value.trim(); if (!v) return;
    const list = await dayTasks(sel);
    await DB.put('tasks', { date: sel, text: v, done: false, order: list.length, createdAt: Date.now() });
    await rerender();
    view.querySelector('#day-card .add input').focus();
  };
  card.querySelectorAll('[data-href]').forEach(b => b.onclick = () => location.hash = b.dataset.href);
}

/* ---------- care: sleep & water ---------- */
let goals = { sleep: 8, water: 8, glass: 250 };   // hours, glasses, ml per glass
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
const DROP = (on, w = 26, h = 33) => `<svg viewBox="0 0 15 19" width="${w}" height="${h}"><path d="M7.5 1S1.5 7.6 1.5 12a6 6 0 0 0 12 0C13.5 7.6 7.5 1 7.5 1z" fill="${on ? '#e3c27f' : 'none'}" stroke="${on ? '#e3c27f' : 'rgba(166,174,205,.5)'}" stroke-width="1.2"/></svg>`;

async function sleepCard() {
  const rec = await getSleep(sel);
  const m = sleepMins(rec), goal = goals.sleep * 60;
  const pct = m == null ? 0 : Math.min(100, Math.round(m / goal * 100));
  const d = parse(sel);
  let status = 'Отметьте, во сколько легли и встали';
  if (m != null) status = m >= goal ? 'Цель выполнена ✦' : 'До цели не хватило ' + fmtGap(goal - m);
  return `<div class="card" id="sleep-card">
    <div class="card-h"><h2>Сон</h2><span class="date">Цель ${String(goals.sleep).replace('.', ',')} ч</span></div>
    <p class="hint" style="margin-top:2px">Ночь на ${human(d)}</p>
    <div class="sleep-big">${m == null ? '—' : fmtDur(m)}</div>
    <div class="night"><span class="ico">${svg('moon')}</span>
      <div class="track"><i style="width:${pct}%"></i>${m == null ? '' : `<b style="left:${pct}%"></b>`}</div>
      <span class="ico sun">${svg('sun')}</span></div>
    <div class="times">
      <label>Отбой<input type="time" id="bed" value="${rec && !rec.deleted ? rec.bed || '' : ''}"></label>
      <label>Подъём<input type="time" id="wake" value="${rec && !rec.deleted ? rec.wake || '' : ''}"></label>
    </div>
    <p class="hint">${status}</p>
  </div>`;
}
function bindSleep(rerender) {
  const bed = view.querySelector('#bed'), wake = view.querySelector('#wake');
  const save = async () => {
    await DB.put('sleep', { id: 'sleep-' + sel, date: sel, bed: bed.value, wake: wake.value });
    rerender();
  };
  bed.onchange = save; wake.onchange = save;
}

async function waterCard() {
  const n = await getWater(sel);
  const total = Math.max(goals.water, n);
  let drops = '';
  for (let i = 0; i < total; i++) drops += `<button class="drop" data-drop="${i}" aria-label="${i + 1} ${glassesWord(i + 1)}">${DROP(i < n)}</button>`;
  return `<div class="card" id="water-card">
    <div class="card-h"><h2>Вода</h2><span class="date">${liters(n)}</span></div>
    <div class="drops-row">${drops}</div>
    <div class="water-ctl">
      <button class="round" data-water="-1" aria-label="Минус стакан">−</button>
      <span>${n} из ${goals.water} ${glassesWord(goals.water)}</span>
      <button class="round plus" data-water="1" aria-label="Плюс стакан">+</button>
    </div>
    <p class="hint" style="text-align:center">${n >= goals.water ? 'Цель на сегодня выполнена ✦' : 'Один стакан — ' + goals.glass + ' мл'}</p>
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

async function screenCare() {
  chrome(true, 'care');
  const d = parse(sel);
  view.innerHTML = `<section class="narrow">
    <div class="top">${brand}</div>
    <h1>Забота</h1><p class="sub">${DOW[d.getDay()].toLowerCase()}, ${human(d)}</p>
    ${await weekBlock()}
    ${await sleepCard()}
    ${await waterCard()}
    <div class="card"><div class="card-h"><h2>Питание</h2></div><p class="hint">Появится совсем скоро.</p></div>
  </section>`;
  bindWeek(screenCare); bindSleep(screenCare); bindWater(screenCare);
}

/* ---------- screens ---------- */
async function screenHome() {
  chrome(true, 'today');
  const h = new Date().getHours();
  const g = h < 5 ? 'Доброй ночи' : h < 12 ? 'Доброе утро' : h < 18 ? 'Добрый день' : 'Добрый вечер';
  const t = new Date();
  const sm = sleepMins(await getSleep(sel)), sr = await getSleep(sel);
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
        <button class="card mini" data-href="#/care"><h3>Питание</h3><div class="big">—</div><div class="small">Скоро</div></button>
        <button class="card mini" data-href="#/balance"><h3>Баланс</h3><div class="big">—</div><div class="small">Скоро</div></button>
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
    <div class="stub"><svg class="sparkle" viewBox="0 0 24 24" fill="#e3c27f"><path d="${STAR_PATH}"/></svg>
    <h1>${title}</h1><p class="sub">${text}</p></div></section>`;
  view.querySelectorAll('[data-href]').forEach(b => b.onclick = () => location.hash = b.dataset.href);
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
    <div class="card"><div class="label">Цели</div>
      <label class="row">Сон, часов<select id="g-sleep">${opts([6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10], goals.sleep, v => String(v).replace('.', ','))}</select></label>
      <label class="row">Вода, стаканов в день<select id="g-water">${opts([4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 16], goals.water)}</select></label>
      <label class="row">Объём стакана<select id="g-glass">${opts([150, 200, 250, 300, 330, 400, 500], goals.glass, v => v + ' мл')}</select></label>
    </div>
    <div class="card"><div class="label">Установка</div>${installHint()}</div>
    <div class="card"><div class="label">Где хранятся записи</div>
      <p class="hint">Пока только на этом устройстве. Подключение своей Google Таблицы появится в одном из следующих обновлений.</p></div>
  </section>`;
  view.querySelector('.back').onclick = () => location.hash = '#/more';
  view.querySelector('#name-form').onsubmit = async e => {
    e.preventDefault();
    const v = view.querySelector('#name').value.trim(); if (!v) return;
    name = v; await DB.setSetting('name', v); toast('Сохранено');
  };
  [['g-sleep', 'sleep'], ['g-water', 'water'], ['g-glass', 'glass']].forEach(([id, k]) => {
    view.querySelector('#' + id).onchange = async e => {
      goals[k] = +e.target.value; await DB.setSetting('goals', goals); toast('Сохранено');
    };
  });
  const ib = view.querySelector('#install');
  if (ib) ib.onclick = async () => { installEvt.prompt(); await installEvt.userChoice; installEvt = null; screenSettings(); };
}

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
  </section>`;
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
  if (!name) return screenWelcome();
  const r = (location.hash.replace(/^#\/?/, '') || 'today').split('/')[0];
  window.scrollTo(0, 0);
  switch (r) {
    case 'today': return screenHome();
    case 'day': return screenDay();
    case 'care': return screenCare();
    case 'goals': return screenStub('goals', 'Большие дела', 'Цели с картинкой и шагами появятся здесь совсем скоро.');
    case 'diary': return screenStub('diary', 'Дневник', 'Заметки с фото появятся здесь совсем скоро.');
    case 'more': return screenMore();
    case 'balance': return screenStub('more', 'Колесо баланса', 'Восемь сфер жизни появятся здесь совсем скоро.', '#/more');
    case 'library': return screenStub('more', 'Библиотека', 'Читалка PDF появится здесь совсем скоро.', '#/more');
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

Promise.all([DB.getSetting('name', ''), DB.getSetting('goals', null)]).then(([n, g]) => {
  name = n; if (g) goals = Object.assign(goals, g); route();
});
})();
