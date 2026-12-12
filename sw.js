const CACHE_NAME = 'logiciel-caisse-v1';
const FICHIERS_A_GARDER = [
  './',
  './index.html',
  './manifest.json',
  './install.js',
  './nouveau 1.js',
  './style.css',
  './index.js',
  './nouveau 2.html'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(FICHIERS_A_GARDER))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cles) =>
      Promise.all(cles.filter((c) => c !== CACHE_NAME).map((c) => caches.delete(c)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((reponseEnCache) => {
      return reponseEnCache || fetch(event.request).then((reponseReseau) => {
        return caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, reponseReseau.clone());
          return reponseReseau;
        });
      });
    }).catch(() => caches.match('./index.html'))
  );
});
