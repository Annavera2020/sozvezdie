// Созвездие — service worker: makes the app work offline.
// Bump VERSION on every release so devices pick up the new files.
const VERSION = 'v3';
const CACHE = 'sozvezdie-' + VERSION;
const FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/app.css',
  'js/db.js',
  'js/foods.js',
  'js/app.js',
  'fonts/fonts.css',
  'fonts/CormorantGaramond-cyrillic-0.woff2',
  'fonts/CormorantGaramond-latin-ext-1.woff2',
  'fonts/CormorantGaramond-latin-2.woff2',
  'fonts/Manrope-cyrillic-3.woff2',
  'fonts/Manrope-latin-ext-4.woff2',
  'fonts/Manrope-latin-5.woff2',
  'img/bg-phone.jpg',
  'img/bg-desktop.jpg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/maskable-512.png',
  'icons/apple-touch-icon.png',
  'icons/favicon.png'
];

self.addEventListener('install', e => {
  // cache: 'reload' skips the browser's HTTP cache, so a new version never stores old files
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('sozvezdie-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(hit => {
      if (hit) return hit;
      return fetch(req).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      }).catch(() => req.mode === 'navigate' ? caches.match('index.html') : Response.error());
    })
  );
});
