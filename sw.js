// Service worker minimo: salva i file gia' visti per riaprire il gioco anche offline.
// Cambia VERSION a ogni release per forzare l'aggiornamento della cache.
const VERSION = 'v1';
const CACHE = 'night-shift-' + VERSION;
const CORE = ['./', 'index.html', 'manifest.json', 'src/main.js', 'src/locomotion.js', 'src/layout.js', 'src/world.js', 'src/avatar.js', 'src/terminal.js', 'src/net.js', 'src/remote.js'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res && (res.ok || res.type === 'opaque')) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});
