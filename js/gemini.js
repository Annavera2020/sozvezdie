// Созвездие — calories from a photo of food, with Gemini (Google AI) and the student's own free API key.
// The photo goes straight from the device to Google; nothing passes through anyone else.
const Gemini = (() => {
  // the first model that answers is remembered; the next ones are spares if Google retires a name
  const MODELS = ['gemini-flash-latest', 'gemini-3.6-flash', 'gemini-3.5-flash-lite'];
  const API = 'https://generativelanguage.googleapis.com/v1beta/models/';

  const PROMPT = 'На фото еда. Перечисли каждое блюдо или продукт, который видно. Для каждого оцени вес порции на фото в граммах ' +
    'и калорийность именно этой порции (ккал). Названия — по-русски, коротко и привычно (например: «гречка», «котлета куриная», ' +
    '«салат из огурцов и помидоров», «хлеб белый»). Соусы и масло учитывай в калорийности блюда. Напитки тоже включай. ' +
    'Если еды на фото нет, верни пустой список.';

  const SCHEMA = {
    type: 'OBJECT',
    properties: {
      items: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: { name: { type: 'STRING' }, grams: { type: 'NUMBER' }, kcal: { type: 'NUMBER' } },
          required: ['name', 'grams', 'kcal']
        }
      }
    },
    required: ['items']
  };

  class GeminiError extends Error { constructor(code, msg) { super(msg || code); this.code = code; } }

  function explain(e) {
    switch (e && e.code) {
      case 'offline': return 'Нет интернета. Для фото нужен интернет.';
      case 'key': return 'Ключ не подходит. Проверьте, что он скопирован целиком (Ещё → Настройки → Калории по фото).';
      case 'region': return 'Gemini недоступен в вашей стране (он не работает в России, Беларуси и на Кубе). Можно добавить еду поиском или голосом.';
      case 'quota': return 'Лимит бесплатных запросов на сегодня закончился. Попробуйте позже или добавьте еду поиском.';
      case 'network': return 'Google не ответил. Проверьте интернет и попробуйте ещё раз.';
      case 'empty': return 'Еды на фото не нашла. Попробуйте снять ближе и при хорошем свете.';
      default: return 'Не получилось: ' + ((e && e.message) || 'неизвестная ошибка');
    }
  }

  async function ask(key, model, parts, json) {
    const body = { contents: [{ parts }], generationConfig: { temperature: 0.2 } };
    if (json) { body.generationConfig.responseMimeType = 'application/json'; body.generationConfig.responseSchema = SCHEMA; }
    let res;
    try {
      res = await fetch(API + model + ':generateContent', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(body)
      });
    } catch (e) { throw new GeminiError(navigator.onLine ? 'network' : 'offline', e.message); }
    let data = {};
    try { data = await res.json(); } catch (e) { /* not JSON */ }
    if (!res.ok) {
      const err = data.error || {}, msg = String(err.message || ''), st = err.status || '';
      if (res.status === 404 || st === 'NOT_FOUND') throw new GeminiError('model', msg);
      if (res.status === 429 || st === 'RESOURCE_EXHAUSTED') throw new GeminiError('quota', msg);
      if (/location is not supported|not available in your country|region/i.test(msg)) throw new GeminiError('region', msg);
      if (/API key|API_KEY/i.test(msg) || res.status === 401 || res.status === 403) throw new GeminiError('key', msg);
      throw new GeminiError('server', msg || ('ошибка ' + res.status));
    }
    const c = data.candidates && data.candidates[0];
    const text = c && c.content && c.content.parts ? c.content.parts.map(p => p.text || '').join('') : '';
    return text;
  }

  // tries the remembered model first, then the spares
  async function withModel(key, fn) {
    const saved = await DB.getSetting('geminiModel', '');
    const list = saved ? [saved].concat(MODELS.filter(m => m !== saved)) : MODELS;
    let last;
    for (const m of list) {
      try {
        const out = await fn(m);
        if (m !== saved) await DB.setSetting('geminiModel', m);
        return out;
      } catch (e) { if (e.code !== 'model') throw e; last = e; }
    }
    throw last || new GeminiError('server', 'модель недоступна');
  }

  async function check(key) {
    if (!navigator.onLine) throw new GeminiError('offline');
    await withModel(key, m => ask(key, m, [{ text: 'Ответь одним словом: да' }], false));
  }

  // shrink the photo: 1024 px on the long side is enough to see the plate
  async function shrink(file) {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 1024 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const url = c.toDataURL('image/jpeg', 0.8);
    return url.split(',')[1];
  }

  // → [{ name, grams, kcal }]
  async function analyze(file) {
    const key = await DB.getSetting('geminiKey', '');
    if (!key) throw new GeminiError('key');
    if (!navigator.onLine) throw new GeminiError('offline');
    const data = await shrink(file);
    const text = await withModel(key, m => ask(key, m, [{ text: PROMPT }, { inlineData: { mimeType: 'image/jpeg', data } }], true));
    let items = [];
    try { items = (JSON.parse(text).items || []); } catch (e) { throw new GeminiError('server', 'непонятный ответ'); }
    items = items.map(x => ({ name: String(x.name || '').trim(), grams: Math.max(1, Math.round(+x.grams || 0)), kcal: Math.max(0, Math.round(+x.kcal || 0)) }))
      .filter(x => x.name);
    if (!items.length) throw new GeminiError('empty');
    return items;
  }

  return { analyze, check, explain, MODELS };
})();
