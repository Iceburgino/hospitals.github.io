/* Offline support for hospitals.html. Only used when the page is hosted on a
   web address; keep this file in the same folder as the page.
   - The page itself: network first, so an updated page replaces the stored
     one; the stored copy is served when there is no connection.
   - Street-map tiles: stored as they are viewed and served from the store
     afterwards, so areas looked at once stay visible without a connection. */
var PAGE = 'hosp-v2';
var TILES = 'hosp-tiles-v1';
var TILE_HOST = 'tile.openstreetmap.org';
var MAX_TILES = 4000;

self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== PAGE && k !== TILES; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function trim(cache) {
  return cache.keys().then(function (keys) {
    if (keys.length <= MAX_TILES) return;
    return Promise.all(keys.slice(0, keys.length - MAX_TILES + 500).map(function (k) { return cache.delete(k); }));
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.hostname === TILE_HOST) {
    e.respondWith(caches.open(TILES).then(function (cache) {
      return cache.match(req).then(function (hit) {
        return hit || fetch(req).then(function (res) {
          if (res.ok) {
            cache.put(req, res.clone());
            if (Math.random() < 0.02) trim(cache);
          }
          return res;
        });
      });
    }));
    return;
  }
  if (url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(req).then(function (res) {
      if (res.ok) {
        var copy = res.clone();
        caches.open(PAGE).then(function (c) { c.put(req, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(req, {ignoreSearch: true});
    })
  );
});
