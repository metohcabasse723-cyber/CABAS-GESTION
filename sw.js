const CACHE_NAME = "cabas-gestion-v4"; // Change ce numéro à chaque mise à jour (v3, v4, v5...)

const ASSETS_A_METTRE_EN_CACHE = [
  "./",
  "./index.html",
  "./style.css",
  "./nouveau 1.js",
  "./index.js",
  "./install.js",
  "./manifest.json",
  "./LOGO.png",
  "./nouveau 2.html"
];

// Installation : mise en cache des nouveaux fichiers
self.addEventListener("install", function (event) {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(ASSETS_A_METTRE_EN_CACHE);
    })
  );
});

// Activation : suppression des anciens caches
self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (cles) {
      return Promise.all(
        cles.map(function (cle) {
          if (cle !== CACHE_NAME) {
            return caches.delete(cle);
          }
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

// Interception des requêtes : réseau d'abord pour HTML/JS/CSS, secours sur le cache
self.addEventListener("fetch", function (event) {
  if (event.request.method !== "GET") return;

  event.respondWith(
    fetch(event.request)
      .then(function (reponseReseau) {
        if (reponseReseau && reponseReseau.status === 200) {
          let copie = reponseReseau.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(event.request, copie);
          });
        }
        return reponseReseau;
      })
      .catch(function () {
        return caches.match(event.request);
      })
  );
});
